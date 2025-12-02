const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkUsers() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME
  });

  try {
    const [users] = await conn.query(
      `SELECT id, name, email FROM users LIMIT 5`
    );
    
    console.log('Users in DB:');
    users.forEach(u => {
      console.log(`  ID: ${u.id}, Name: ${u.name}, Email: ${u.email}`);
    });
    
  } finally {
    await conn.end();
  }
}

checkUsers();
