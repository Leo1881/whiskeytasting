import express from 'express';
import pool from '../db/index.js';

const router = express.Router();

// Create whiskey
router.post('/', async (req, res) => {
  try {
    const { tastingSessionId, orderIndex, name, distillery, region, abv, actualPriceZAR } = req.body;
    
    const result = await pool.query(
      `INSERT INTO whiskeys 
       (tasting_session_id, order_index, name, distillery, region, abv, actual_price_zar) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING *`,
      [tastingSessionId, orderIndex, name, distillery, region, abv, actualPriceZAR]
    );
    
    const io = req.app.locals.io;
    io.to(`session-${tastingSessionId}`).emit('whiskey-added', result.rows[0]);
    
    res.json({ whiskey: result.rows[0] });
  } catch (error) {
    console.error('Error creating whiskey:', error);
    res.status(500).json({ 
      error: 'Failed to create whiskey',
      details: error.message 
    });
  }
});

// Update whiskey state
router.patch('/:id/state', async (req, res) => {
  try {
    const { id } = req.params;
    const { state } = req.body;
    
    // First, get the session ID
    const whiskeyResult = await pool.query(
      'SELECT tasting_session_id FROM whiskeys WHERE id = $1',
      [id]
    );
    
    if (whiskeyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Whiskey not found' });
    }
    
    const sessionId = whiskeyResult.rows[0].tasting_session_id;
    
    // If setting a new active state, set all others to completed
    if (state === 'rating_open' || state === 'price_guess_open' || state === 'revealed') {
      await pool.query(
        `UPDATE whiskeys 
         SET state = 'completed' 
         WHERE tasting_session_id = $1 
         AND id != $2 
         AND state != 'pending'`,
        [sessionId, id]
      );
    }
    
    const result = await pool.query(
      `UPDATE whiskeys 
       SET state = $1 
       WHERE id = $2 
       RETURNING *`,
      [state, id]
    );
    
    const io = req.app.locals.io;
    io.to(`session-${sessionId}`).emit('whiskey-state-changed', result.rows[0]);
    
    res.json({ whiskey: result.rows[0] });
  } catch (error) {
    console.error('Error updating whiskey state:', error);
    res.status(500).json({ error: 'Failed to update whiskey state' });
  }
});

// Get whiskey with stats
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get whiskey
    const whiskeyResult = await pool.query(
      'SELECT * FROM whiskeys WHERE id = $1',
      [id]
    );
    
    if (whiskeyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Whiskey not found' });
    }
    
    const whiskey = whiskeyResult.rows[0];
    
    // Get ratings
    const ratingsResult = await pool.query(
      `SELECT r.*, p.display_name 
       FROM ratings r
       JOIN participants p ON r.participant_id = p.id
       WHERE r.whiskey_id = $1`,
      [id]
    );
    
    // Get price guesses
    const guessesResult = await pool.query(
      `SELECT pg.*, p.display_name 
       FROM price_guesses pg
       JOIN participants p ON pg.participant_id = p.id
       WHERE pg.whiskey_id = $1`,
      [id]
    );
    
    // Calculate averages
    const ratings = ratingsResult.rows.filter(r => r.nose_score !== null);
    const qualityScores = ratings.map(r => 
      (r.nose_score + r.palate_score + r.finish_score) / 3
    );
    const avgQuality = qualityScores.length > 0
      ? qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length
      : null;
    
    const guesses = guessesResult.rows.map(g => parseFloat(g.guessed_price_zar));
    const avgGuess = guesses.length > 0
      ? guesses.reduce((a, b) => a + b, 0) / guesses.length
      : null;
    const minGuess = guesses.length > 0 ? Math.min(...guesses) : null;
    const maxGuess = guesses.length > 0 ? Math.max(...guesses) : null;
    
    res.json({
      whiskey,
      ratings: ratingsResult.rows,
      priceGuesses: guessesResult.rows,
      stats: {
        avgQuality,
        avgPriceGuess: avgGuess,
        minPriceGuess: minGuess,
        maxPriceGuess: maxGuess,
        participantCount: ratings.length
      }
    });
  } catch (error) {
    console.error('Error fetching whiskey stats:', error);
    res.status(500).json({ error: 'Failed to fetch whiskey stats' });
  }
});

export default router;
