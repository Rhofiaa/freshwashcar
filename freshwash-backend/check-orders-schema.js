const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkOrders() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME
  });

  try {
    const [cols] = await conn.query('DESCRIBE orders');
    cols.forEach(c => console.log(`${c.Field} (${c.Type})`));
  } finally {
    await conn.end();
  }
}

checkOrders();
