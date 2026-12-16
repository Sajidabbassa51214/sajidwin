require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const crypto = require('crypto');
const { Server } = require('socket.io');
const db = require('./db');

const authRoutes = require('./routes/auth');
const walletRoutes = require('./routes/wallet');
const gamesRoutes = require('./routes/games');
const referralRoutes = require('./routes/referral');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_ORIGIN || '*', methods: ['GET', 'POST'] }
});

app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/referral', referralRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (_, res) => res.json({ status: 'ok', app: 'SajidWin' }));

function getColorForNumber(n) {
  if (n === 0 || n === 5) return 'violet';
  return [1, 3, 7, 9].includes(n) ? 'green' : 'red';
}

function createNewWingoRound() {
  const now = new Date();
  const period = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
  db.prepare("INSERT OR IGNORE INTO wingo_rounds (period, status) VALUES (?, 'open')").run(period);
  return db.prepare('SELECT * FROM wingo_rounds WHERE period = ?').get(period);
}

let activeRound = db.prepare("SELECT * FROM wingo_rounds WHERE status = 'open' ORDER BY id DESC LIMIT 1").get() || createNewWingoRound();
let secondsLeft = 60;

function settleWingoRound(round) {
  const num = round.admin_override_number !== null && round.admin_override_number !== undefined
    ? round.admin_override_number
    : crypto.randomInt(0, 10);
  const color = getColorForNumber(num);

  db.transaction(() => {
    db.prepare("UPDATE wingo_rounds SET result_number = ?, result_color = ?, status = 'settled' WHERE id = ?")
      .run(num, color, round.id);

    const bets = db.prepare("SELECT * FROM bets WHERE game = 'wingo' AND round_id = ? AND status = 'pending'").all(round.period);
    for (const bet of bets) {
      let mult = 0;
      const c = bet.bet_choice.toLowerCase();
      if (c === String(num)) {
        mult = 9;
      } else if (c === 'violet' && (num === 0 || num === 5)) {
        mult = 4.5;
      } else if (c === 'green' && [1, 3, 7, 9].includes(num)) {
        mult = 2;
      } else if (c === 'green' && num === 5) {
        mult = 1.5;
      } else if (c === 'red' && [2, 4, 6, 8].includes(num)) {
        mult = 2;
      } else if (c === 'red' && num === 0) {
        mult = 1.5;
      }

      const payout = Number((bet.bet_amount * mult).toFixed(2));
      if (payout > 0) {
        db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(payout, bet.user_id);
        db.prepare("UPDATE bets SET status = 'won', multiplier = ?, payout = ? WHERE id = ?").run(mult, payout, bet.id);
      } else {
        db.prepare("UPDATE bets SET status = 'lost', multiplier = 0, payout = 0 WHERE id = ?").run(bet.id);
      }
    }
  })();

  io.emit('wingo:result', { period: round.period, number: num, color });
}

setInterval(() => {
  secondsLeft--;
  if (secondsLeft <= 0) {
    settleWingoRound(activeRound);
    activeRound = createNewWingoRound();
    secondsLeft = 60;
  }
  io.emit('wingo:tick', { period: activeRound.period, secondsLeft });
}, 1000);

io.on('connection', (socket) => {
  socket.emit('wingo:tick', { period: activeRound.period, secondsLeft });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`SajidWin Backend running on http://localhost:${PORT}`);
});
