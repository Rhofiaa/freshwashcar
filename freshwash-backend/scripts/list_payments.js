const pool = require('../config/db');

async function list() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query('SELECT id, order_id, amount, status, created_at FROM payments ORDER BY created_at DESC LIMIT 20');
    console.table(rows);
  } catch (err) {
    console.error(err);
  } finally {
    conn.release();
  }
  process.exit(0);
}

list();
