import { pool } from "./connection";

async function test() {
  try {
    const connection = await pool.getConnection();

    const [rows] = await connection.query("SELECT 1 AS connected");

    console.log("✅ Connected to MySQL!");
    console.log("Database test:", rows);

    connection.release();
    await pool.end();
  } catch (err) {
    console.error("❌ MySQL connection failed:");
    console.error(err);
  }
}

test();