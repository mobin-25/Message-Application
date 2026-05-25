const router = require('express').Router();
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');

// Get all users (for contacts list) - excluding current user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, username, email, public_key FROM users WHERE id != $1 ORDER BY username ASC`,
      [req.user.id]
    );
    res.json({
      users: result.rows,
    });
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get a specific user's public key (needed to encrypt messages to them)
router.get('/:id/public-key', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, public_key FROM users WHERE id = $1',
      [req.params.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: result.rows[0],
    });
  } catch (err) {
    console.error('Get public key error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get message history between two users
router.get('/messages/:otherUserId', authMiddleware, async (req, res) => {
  try {
    const { otherUserId } = req.params;
    const { userId } = req.user;

    // Validate users exist
    const userCheck = await pool.query(
      'SELECT id FROM users WHERE id = $1',
      [otherUserId]
    );

    if (!userCheck.rows[0]) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Fetch messages between the two users
    const result = await pool.query(
      `SELECT id, sender_id, receiver_id, ciphertext, iv, created_at FROM messages
       WHERE (sender_id = $1 AND receiver_id = $2)
          OR (sender_id = $2 AND receiver_id = $1)
       ORDER BY created_at ASC`,
      [req.user.id, otherUserId]
    );

    res.json({
      messages: result.rows,
    });
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get conversations for a user
router.get('/conversations', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT
         CASE 
           WHEN m.sender_id = $1 THEN m.receiver_id 
           ELSE m.sender_id 
         END as other_user_id,
         u.username,
         u.email,
         MAX(m.created_at) as last_message_time
       FROM messages m
       JOIN users u ON u.id = CASE 
         WHEN m.sender_id = $1 THEN m.receiver_id 
         ELSE m.sender_id 
       END
       WHERE m.sender_id = $1 OR m.receiver_id = $1
       GROUP BY other_user_id, u.username, u.email
       ORDER BY last_message_time DESC`,
      [req.user.id]
    );

    res.json({
      conversations: result.rows,
    });
  } catch (err) {
    console.error('Get conversations error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
