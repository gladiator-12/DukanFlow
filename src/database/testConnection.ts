import { pool } from "./connection";

async function test() {
    try {
        const connection = await pool.getConnection();

        console.log("✅ Connected to MySQL!");

        connection.release();
    } catch (err) {
        console.error(err);
    }
}

test();