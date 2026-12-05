import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const pool = new Pool({
  host: process.env.DB_HOST,
  port: 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'postgres',
  ssl: { rejectUnauthorized: false }
});
const r = await pool.query('SELECT email, role, "isActive", "passwordHash" FROM "User" ORDER BY role');
console.log(JSON.stringify(r.rows.map(u => ({ email: u.email, role: u.role, isActive: u.isActive, hasHash: !!u.passwordHash })), null, 2));
await pool.end();
