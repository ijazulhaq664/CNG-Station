const path = require('path');
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch (err) {
  console.error('.env file load nahi hui:', err.message);
}
if (!process.env.DB_PASSWORD) {
  console.error('DB_PASSWORD nahi mila. .env file check karein.');
  process.exit(1);
}
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const db = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});
const app = express();
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }
}));
app.use(express.static('public')); // put your HTML and JS files in public/

const route = fn => (req, res) => fn(req, res).catch(err => {
  console.error(err);
  res.status(500).json({ error: err.message });
});
const loggedIn = (req, res, next) =>
  req.session.user ? next() : res.status(401).json({ error: 'Please log in' });
const adminOnly = (req, res, next) =>
  req.session.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Admins only' });

app.post('/api/login', route(async (req, res) => {
  const { name, password } = req.body;
  const { rows } = await db.query('SELECT * FROM users WHERE name = $1', [name]);
  if (!rows[0] || !(await bcrypt.compare(password || '', rows[0].password)))
    return res.status(401).json({ error: 'Wrong username or password' });
  req.session.user = { id: rows[0].id, role: rows[0].role };
  res.json({ ok: true });
}));

app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/me', loggedIn, (req, res) => res.json(req.session.user));

app.get('/api/station', route(async (req, res) => {
  const { rows } = await db.query('SELECT price, is_open FROM station LIMIT 1');
  res.json(rows[0]);
}));

app.get('/api/reports', loggedIn, adminOnly, route(async (req, res) => {
  const report = async table =>
    (await db.query(`SELECT * FROM ${table} ORDER BY id DESC LIMIT 20`)).rows;
  res.json({
    Sales: await report('sales'),
    Expenses: await report('expenses'),
    Feedback: await report('feedback')
  });
}));

app.post('/api/feedback', route(async (req, res) => {
  const { name, message } = req.body;
  await db.query('INSERT INTO feedback (name, message) VALUES ($1, $2)', [name, message]);
  res.json({ ok: true });
}));

app.post('/api/sales', loggedIn, route(async (req, res) => {
  const { nozzle, opening, closing } = req.body;
  if (Number(closing) < Number(opening))
    return res.status(400).json({ error: 'Closing reading is less than opening reading' });
  await db.query('INSERT INTO sales (nozzle, opening, closing) VALUES ($1, $2, $3)',
    [nozzle, opening, closing]);
  res.json({ ok: true });
}));

app.post('/api/station', loggedIn, adminOnly, route(async (req, res) => {
  const { price, is_open } = req.body;
  await db.query('UPDATE station SET price = $1, is_open = $2', [price, is_open]);
  res.json({ ok: true });
}));

app.post('/api/expenses', loggedIn, adminOnly, route(async (req, res) => {
  const { type, amount } = req.body;
  await db.query('INSERT INTO expenses (type, amount, expense_date) VALUES ($1, $2, CURRENT_DATE)',
    [type, amount]);
  res.json({ ok: true });
}));

app.post('/api/staff', loggedIn, adminOnly, route(async (req, res) => {
  const { name, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  await db.query("INSERT INTO users (name, password, role) VALUES ($1, $2, 'staff')", [name, hash]);
  res.json({ ok: true });
}));

async function start() {
  await db.query(`CREATE TABLE IF NOT EXISTS station (
    id INT PRIMARY KEY,
    price NUMERIC(10,2) NOT NULL,
    is_open BOOLEAN NOT NULL)`);
  await db.query('INSERT INTO station VALUES (1, 0, true) ON CONFLICT DO NOTHING');
  app.listen(3000, () => console.log('Open http://localhost:3000/login.html'));
}
start().catch(err => { console.error('Database error:', err.message); process.exit(1); });