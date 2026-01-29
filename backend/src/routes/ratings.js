import express from 'express';
import pool from '../db/index.js';

const router = express.Router();

// Submit rating
router.post('/', async (req, res) => {
  try {
    const { participantId, whiskeyId, noseScore, palateScore, finishScore } = req.body;
    
    // Check if rating already exists
    const existing = await pool.query(
      'SELECT * FROM ratings WHERE participant_id = $1 AND whiskey_id = $2',
      [participantId, whiskeyId]
    );
    
    let result;
    if (existing.rows.length > 0) {
      // Update existing
      result = await pool.query(
        `UPDATE ratings 
         SET nose_score = $1, palate_score = $2, finish_score = $3 
         WHERE participant_id = $4 AND whiskey_id = $5 
         RETURNING *`,
        [noseScore, palateScore, finishScore, participantId, whiskeyId]
      );
    } else {
      // Create new
      result = await pool.query(
        `INSERT INTO ratings 
         (participant_id, whiskey_id, nose_score, palate_score, finish_score) 
         VALUES ($1, $2, $3, $4, $5) 
         RETURNING *`,
        [participantId, whiskeyId, noseScore, palateScore, finishScore]
      );
    }
    
    // Get whiskey session ID for socket emit
    const whiskeyResult = await pool.query(
      'SELECT tasting_session_id FROM whiskeys WHERE id = $1',
      [whiskeyId]
    );
    
    if (whiskeyResult.rows.length > 0) {
      const io = req.app.locals.io;
      io.to(`session-${whiskeyResult.rows[0].tasting_session_id}`)
        .emit('rating-submitted', result.rows[0]);
    }
    
    res.json({ rating: result.rows[0] });
  } catch (error) {
    console.error('Error submitting rating:', error);
    res.status(500).json({ error: 'Failed to submit rating' });
  }
});

// Submit value score (after reveal)
router.patch('/:id/value', async (req, res) => {
  try {
    const { id } = req.params;
    const { valueScore } = req.body;
    
    const result = await pool.query(
      `UPDATE ratings 
       SET value_score = $1 
       WHERE id = $2 
       RETURNING *`,
      [valueScore, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Rating not found' });
    }
    
    // Get whiskey session ID
    const whiskeyResult = await pool.query(
      'SELECT tasting_session_id FROM whiskeys WHERE id = $1',
      [result.rows[0].whiskey_id]
    );
    
    if (whiskeyResult.rows.length > 0) {
      const io = req.app.locals.io;
      io.to(`session-${whiskeyResult.rows[0].tasting_session_id}`)
        .emit('value-score-submitted', result.rows[0]);
    }
    
    res.json({ rating: result.rows[0] });
  } catch (error) {
    console.error('Error submitting value score:', error);
    res.status(500).json({ error: 'Failed to submit value score' });
  }
});

// Get rating by participant and whiskey
router.get('/participant/:participantId/whiskey/:whiskeyId', async (req, res) => {
  try {
    const { participantId, whiskeyId } = req.params;
    
    const result = await pool.query(
      'SELECT * FROM ratings WHERE participant_id = $1 AND whiskey_id = $2',
      [participantId, whiskeyId]
    );
    
    if (result.rows.length === 0) {
      return res.json({ rating: null });
    }
    
    res.json({ rating: result.rows[0] });
  } catch (error) {
    console.error('Error fetching rating:', error);
    res.status(500).json({ error: 'Failed to fetch rating' });
  }
});

export default router;
