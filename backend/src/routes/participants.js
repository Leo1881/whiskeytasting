import express from 'express';
import pool from '../db/index.js';

const router = express.Router();

// Join session
router.post('/', async (req, res) => {
  try {
    const { tastingSessionId, displayName } = req.body;
    
    // Check if name already exists in session
    const existing = await pool.query(
      `SELECT * FROM participants 
       WHERE tasting_session_id = $1 AND display_name = $2`,
      [tastingSessionId, displayName]
    );
    
    if (existing.rows.length > 0) {
      return res.json({ participant: existing.rows[0] });
    }
    
    const result = await pool.query(
      `INSERT INTO participants (tasting_session_id, display_name) 
       VALUES ($1, $2) 
       RETURNING *`,
      [tastingSessionId, displayName]
    );
    
    const io = req.app.locals.io;
    io.to(`session-${tastingSessionId}`).emit('participant-joined', result.rows[0]);
    
    res.json({ participant: result.rows[0] });
  } catch (error) {
    console.error('Error joining session:', error);
    res.status(500).json({ error: 'Failed to join session' });
  }
});

// Get participant by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'SELECT * FROM participants WHERE id = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Participant not found' });
    }
    
    res.json({ participant: result.rows[0] });
  } catch (error) {
    console.error('Error fetching participant:', error);
    res.status(500).json({ error: 'Failed to fetch participant' });
  }
});

export default router;
