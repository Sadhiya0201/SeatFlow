
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcrypt";
import pool from "./db.js";

const rl = readline.createInterface({ input, output });

async function createAdmin() {
  try {
    console.log("\n=== SeatFlow Administrator Setup ===\n");

    const fullName = (await rl.question("Administrator full name: ")).trim();
    const email = (await rl.question("Administrator email: ")).trim().toLowerCase();
    const password = await rl.question("Administrator password (minimum 8 characters): ");

    if (!fullName || !email || !password) {
      throw new Error("All fields are required.");
    }

    if (password.length < 8) {
      throw new Error("Password must contain at least 8 characters.");
    }

    const existing = await pool.query(
      "SELECT id, role FROM users WHERE email = $1",
      [email]
    );

    if (existing.rows.length > 0) {
      throw new Error(
        `This email already belongs to an account with role '${existing.rows[0].role}'.`
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')
       RETURNING id, full_name, email, role, created_at`,
      [fullName, email, passwordHash]
    );

    console.log("\nAdministrator account created successfully:");
    console.table(result.rows[0]);

  } catch (error) {
    console.error("\nAdministrator setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await pool.end();
  }
}

createAdmin();
