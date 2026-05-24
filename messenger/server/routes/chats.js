const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const auth = require('../middleware/auth');

// Get all chats for user
router.get('/', auth, (req, res) => {
  const chats = db.prepare(`
    SELECT c.*, cm.role,
      (SELECT COUNT(*) FROM chat_members WHERE chat_id = c.id) as member_count,
      (SELECT content FROM messages WHERE chat_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
      (SELECT type FROM messages WHERE chat_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_type,
      (SELECT created_at FROM messages WHERE chat_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
      (SELECT sender_id FROM messages WHERE chat_id = c.id ORDER BY created_at DESC LIMIT 1) as last_sender_id,
      (SELECT COUNT(*) FROM messages m2 WHERE m2.chat_id = c.id AND m2.sender_id != ? AND m2.id NOT IN (SELECT message_id FROM message_reads WHERE user_id = ?)) as unread_count
    FROM chats c
    JOIN chat_members cm ON c.id = cm.chat_id
    WHERE cm.user_id = ?
    ORDER BY COALESCE(last_message_at, c.created_at) DESC
  `).all(req.user.id, req.user.id, req.user.id);

  // For direct chats, get the other user info
  const enriched = chats.map(chat => {
    if (chat.type === 'direct') {
      const other = db.prepare(`
        SELECT u.id, u.username, u.display_name, u.avatar, u.bio, u.last_seen
        FROM users u
        JOIN chat_members cm ON u.id = cm.user_id
        WHERE cm.chat_id = ? AND u.id != ?
      `).get(chat.id, req.user.id);
      return { ...chat, other_user: other };
    }
    return chat;
  });

  res.json(enriched);
});

// Get single chat
router.get('/:chatId', auth, (req, res) => {
  const member = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.chatId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member' });

  const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(req.params.chatId);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });

  const members = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.avatar, u.last_seen, cm.role, cm.joined_at
    FROM users u JOIN chat_members cm ON u.id = cm.user_id
    WHERE cm.chat_id = ?
  `).all(req.params.chatId);

  res.json({ ...chat, members, my_role: member.role });
});

// Create or get direct chat
router.post('/direct', auth, (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  if (userId === req.user.id) return res.status(400).json({ error: 'Cannot chat with yourself' });

  const targetUser = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!targetUser) return res.status(404).json({ error: 'User not found' });

  // Check if direct chat already exists
  const existing = db.prepare(`
    SELECT c.id FROM chats c
    JOIN chat_members cm1 ON c.id = cm1.chat_id AND cm1.user_id = ?
    JOIN chat_members cm2 ON c.id = cm2.chat_id AND cm2.user_id = ?
    WHERE c.type = 'direct'
    LIMIT 1
  `).get(req.user.id, userId);

  if (existing) {
    return res.json({ chatId: existing.id });
  }

  const chatId = uuidv4();
  db.prepare('INSERT INTO chats (id, type, owner_id) VALUES (?, ?, ?)').run(chatId, 'direct', req.user.id);
  db.prepare('INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)').run(chatId, req.user.id, 'member');
  db.prepare('INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)').run(chatId, userId, 'member');

  res.json({ chatId });
});

// Create group
router.post('/group', auth, (req, res) => {
  const { name, description, memberIds } = req.body;
  if (!name) return res.status(400).json({ error: 'Group name required' });

  const chatId = uuidv4();
  db.prepare('INSERT INTO chats (id, type, name, description, owner_id) VALUES (?, ?, ?, ?, ?)')
    .run(chatId, 'group', name, description || '', req.user.id);
  db.prepare('INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)').run(chatId, req.user.id, 'owner');

  if (memberIds && Array.isArray(memberIds)) {
    for (const uid of memberIds) {
      if (uid !== req.user.id) {
        try {
          db.prepare('INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)').run(chatId, uid, 'member');
        } catch {}
      }
    }
  }

  res.json({ chatId });
});

// Create channel
router.post('/channel', auth, (req, res) => {
  const { name, username, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Channel name required' });

  if (username) {
    const existing = db.prepare('SELECT id FROM chats WHERE username = ?').get(username.toLowerCase());
    if (existing) return res.status(400).json({ error: 'Username already taken' });
  }

  const chatId = uuidv4();
  db.prepare('INSERT INTO chats (id, type, name, username, description, owner_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(chatId, 'channel', name, username ? username.toLowerCase() : null, description || '', req.user.id);
  db.prepare('INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)').run(chatId, req.user.id, 'owner');

  res.json({ chatId });
});

// Join channel by username
router.post('/join/:username', auth, (req, res) => {
  const chat = db.prepare("SELECT * FROM chats WHERE username = ? AND type = 'channel'").get(req.params.username.toLowerCase());
  if (!chat) return res.status(404).json({ error: 'Channel not found' });

  const member = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chat.id, req.user.id);
  if (member) return res.json({ chatId: chat.id, already: true });

  db.prepare('INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)').run(chat.id, req.user.id, 'member');
  res.json({ chatId: chat.id });
});

// Add member to group
router.post('/:chatId/members', auth, (req, res) => {
  const { userId } = req.body;
  const myRole = db.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.chatId, req.user.id);
  if (!myRole || myRole.role === 'member') return res.status(403).json({ error: 'No permission' });

  try {
    db.prepare('INSERT INTO chat_members (chat_id, user_id, role) VALUES (?, ?, ?)').run(req.params.chatId, userId, 'member');
    res.json({ success: true });
  } catch {
    res.status(400).json({ error: 'Already a member' });
  }
});

// Leave chat
router.delete('/:chatId/leave', auth, (req, res) => {
  db.prepare('DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?').run(req.params.chatId, req.user.id);
  res.json({ success: true });
});

// Update chat info
router.put('/:chatId', auth, (req, res) => {
  const { name, description } = req.body;
  const myRole = db.prepare('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.chatId, req.user.id);
  if (!myRole || myRole.role === 'member') return res.status(403).json({ error: 'No permission' });

  db.prepare('UPDATE chats SET name = ?, description = ? WHERE id = ?').run(name, description, req.params.chatId);
  res.json({ success: true });
});

module.exports = router;
