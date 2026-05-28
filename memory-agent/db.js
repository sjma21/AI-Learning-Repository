import pg from "pg";
import dotenv from "dotenv";
import pgvector from "pgvector/pg";

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const client = await pool.connect();
await pgvector.registerType(client);
client.release();