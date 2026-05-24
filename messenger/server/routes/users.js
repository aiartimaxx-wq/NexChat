const express = require('express');
const router = express.Router();
const db = require('../database');
const auth = require('../middleware/auth');

// Search users
router.get('/search', auth, (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 2) return res.json([]);
  const users = db.prepare(`
    SELECT id, username, display_name, avatar, bio, last_seen
    FROM users
    WHERE (username LIKE ? OR display_name LIKE ?) AND id != ?
    LIMIT 20
  `).all(`%${q}%`, `%${q}%`, req.user.id);
  res.json(users);
});

// Get user by username
router.get('/u/:username', auth, (req, res) => {
  const user = db.prepare(`
    SELECT id, username, display_name, avatar, bio, last_seen, created_at
    FROM users WHERE username = ?
  `).get(req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// Update profile
router.put('/me', auth, (req, res) => {
  const { display_name, bio } = req.body;
  db.prepare('UPDATE users SET display_name = ?, bio = ? WHERE id = ?')
    .run(display_name || req.user.display_name, bio ?? '', req.user.id);
  const updated = db.prepare('SELECT id, username, display_name, avatar, bio FROM users WHERE id = ?').get(req.user.id);
  res.json(updated);
});

// Update avatar
router.put('/me/avatar', auth, (req, res) => {
  const { avatar } = req.body;
  db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(avatar, req.user.id);
  res.json({ avatar });
});

module.exports = router;
