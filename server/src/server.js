import supportRoutes from "./routes/supportRoutes.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import path from "path";
import { fileURLToPath } from "url";

import pool from "./db.js";

import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

dotenv.config();

const app = express();

// =====================================
// SERVER DIRECTORY
// =====================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


// =====================================
// CORS CONFIGURATION
// =====================================

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));


// =====================================
// JSON REQUEST PARSER
// =====================================

app.use(express.json());


// =====================================
// EVENT IMAGE STORAGE
// =====================================

app.use(
  "/uploads",
  express.static(path.join(__dirname, "../uploads"))
);


// =====================================
// POSTGRESQL SESSION STORE
// =====================================

const PgSession = connectPgSimple(session);

app.use(session({
  store: new PgSession({
    pool: pool,
    tableName: "user_sessions",
    createTableIfMissing: true
  }),

  secret: process.env.SESSION_SECRET,

  resave: false,
  saveUninitialized: false,

  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000
  }
}));


// =====================================
// API ROUTES
// =====================================

// Authentication
app.use("/api/auth", authRoutes);

// Events
app.use("/api/events", eventRoutes);

// Bookings
app.use("/api/bookings", bookingRoutes);

// Administrator
app.use("/api/admin", adminRoutes);

// Support
app.use("/api/support", supportRoutes);
// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
  res.send("SeatFlow API is running!");
});


// =====================================
// DATABASE HEALTH CHECK
// =====================================

app.get("/api/health", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT current_database() AS database, NOW() AS server_time"
    );

    res.json({
      success: true,
      message: "Database connected successfully!",
      database: result.rows[0].database,
      serverTime: result.rows[0].server_time
    });

  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed"
    });
  }
});


// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`SeatFlow server running on port ${PORT}`);
});
