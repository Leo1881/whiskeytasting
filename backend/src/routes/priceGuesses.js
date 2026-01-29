import express from 'express';
import pool from '../db/index.js';

const router = express.Router();

// Submit price guess
router.post('/', async (req, res) => {
  try {
    const { participantId, whiskeyId, guessedPriceZAR } = req.body;
    
    // Check if guess already exists
    const existing = await pool.query(
      'SELECT * FROM price_guesses WHERE participant_id = $1 AND whiskey_id = $2',
      [participantId, whiskeyId]
    );
    
    let result;
    if (existing.rows.length > 0) {
      // Update existing
      result = await pool.query(
        `UPDATE price_guesses 
         SET guessed_price_zar = $1 
         WHERE participant_id = $2 AND whiskey_id = $3 
         RETURNING *`,
        [guessedPriceZAR, participantId, whiskeyId]
      );
    } else {
      // Create new
      result = await pool.query(
        `INSERT INTO price_guesses 
         (participant_id, whiskey_id, guessed_price_zar) 
         VALUES ($1, $2, $3) 
         RETURNING *`,
        [participantId, whiskeyId, guessedPriceZAR]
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
        .emit('price-guess-submitted', result.rows[0]);
    }
    
    res.json({ priceGuess: result.rows[0] });
  } catch (error) {
    console.error('Error submitting price guess:', error);
    res.status(500).json({ error: 'Failed to submit price guess' });
  }
});

// Get price guess by participant and whiskey
router.get('/participant/:participantId/whiskey/:whiskeyId', async (req, res) => {
  try {
    const { participantId, whiskeyId } = req.params;
    
    const result = await pool.query(
      'SELECT * FROM price_guesses WHERE participant_id = $1 AND whiskey_id = $2',
      [participantId, whiskeyId]
    );
    
    if (result.rows.length === 0) {
      return res.json({ priceGuess: null });
    }
    
    res.json({ priceGuess: result.rows[0] });
  } catch (error) {
    console.error('Error fetching price guess:', error);
    res.status(500).json({ error: 'Failed to fetch price guess' });
  }
});

export default router;
