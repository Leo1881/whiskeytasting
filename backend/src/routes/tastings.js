import express from "express";
import pool from "../db/index.js";

const router = express.Router();

// Get active session
router.get("/active", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tasting_sessions 
       WHERE status IN ('setup', 'active') 
       ORDER BY created_at DESC 
       LIMIT 1`,
    );

    if (result.rows.length === 0) {
      return res.json({ session: null });
    }

    const session = result.rows[0];

    // Get whiskeys for this session
    const whiskeysResult = await pool.query(
      `SELECT * FROM whiskeys 
       WHERE tasting_session_id = $1 
       ORDER BY order_index`,
      [session.id],
    );

    // Get participants
    const participantsResult = await pool.query(
      `SELECT * FROM participants 
       WHERE tasting_session_id = $1 
       ORDER BY joined_at`,
      [session.id],
    );

    // Get active whiskey
    const activeWhiskey =
      whiskeysResult.rows.find(
        (w) => w.state !== "pending" && w.state !== "completed",
      ) || whiskeysResult.rows.find((w) => w.state === "pending");

    res.json({
      session: {
        ...session,
        whiskeys: whiskeysResult.rows,
        participants: participantsResult.rows,
        activeWhiskey,
      },
    });
  } catch (error) {
    console.error("Error fetching active session:", error);
    res.status(500).json({ error: "Failed to fetch active session" });
  }
});

// Create new tasting session
router.post("/", async (req, res) => {
  try {
    const { createdBy, name } = req.body;

    const result = await pool.query(
      `INSERT INTO tasting_sessions (created_by, name, status) 
       VALUES ($1, $2, 'setup') 
       RETURNING *`,
      [createdBy || "Admin", name || null],
    );

    const io = req.app.locals.io;
    io.emit("session-created", result.rows[0]);

    res.json({ session: result.rows[0] });
  } catch (error) {
    console.error("Error creating session:", error);
    res.status(500).json({
      error: "Failed to create session",
      details: error.message,
    });
  }
});

// Get session by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const sessionResult = await pool.query(
      "SELECT * FROM tasting_sessions WHERE id = $1",
      [id],
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ error: "Session not found" });
    }

    const session = sessionResult.rows[0];

    // Get whiskeys
    const whiskeysResult = await pool.query(
      `SELECT * FROM whiskeys 
       WHERE tasting_session_id = $1 
       ORDER BY order_index`,
      [id],
    );

    // Get participants
    const participantsResult = await pool.query(
      `SELECT * FROM participants 
       WHERE tasting_session_id = $1 
       ORDER BY joined_at`,
      [id],
    );

    res.json({
      session: {
        ...session,
        whiskeys: whiskeysResult.rows,
        participants: participantsResult.rows,
      },
    });
  } catch (error) {
    console.error("Error fetching session:", error);
    res.status(500).json({ error: "Failed to fetch session" });
  }
});

// Update session status
router.patch("/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await pool.query(
      `UPDATE tasting_sessions 
       SET status = $1 
       WHERE id = $2 
       RETURNING *`,
      [status, id],
    );

    const io = req.app.locals.io;
    io.to(`session-${id}`).emit("session-updated", result.rows[0]);

    res.json({ session: result.rows[0] });
  } catch (error) {
    console.error("Error updating session:", error);
    res.status(500).json({ error: "Failed to update session" });
  }
});

// Get session history
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tasting_sessions 
       ORDER BY created_at DESC`,
    );

    res.json({ sessions: result.rows });
  } catch (error) {
    console.error("Error fetching sessions:", error);
    res.status(500).json({ error: "Failed to fetch sessions" });
  }
});

export default router;
