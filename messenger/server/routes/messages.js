const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const auth = require('../middleware/auth');

// Get messages for a chat
router.get('/:chatId', auth, (req, res) => {
  const member = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.chatId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member' });

  const { before, limit = 50 } = req.query;
  let query = `
    SELECT m.*, u.username, u.display_name, u.avatar,
      r.content as reply_content, r.type as reply_type,
      ru.display_name as reply_sender_name
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    LEFT JOIN messages r ON m.reply_to = r.id
    LEFT JOIN users ru ON r.sender_id = ru.id
    WHERE m.chat_id = ? AND m.deleted = 0
  `;
  const params = [req.params.chatId];

  if (before) {
    query += ' AND m.created_at < ?';
    params.push(parseInt(before));
  }

  query += ` ORDER BY m.created_at DESC LIMIT ?`;
  params.push(parseInt(limit));

  const messages = db.prepare(query).all(...params);
  res.json(messages.reverse());
});

// Send message
router.post('/:chatId', auth, (req, res) => {
  const member = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.chatId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member' });

  // Check if channel - only admins/owners can post
  const chat = db.prepare('SELECT type FROM chats WHERE id = ?').get(req.params.chatId);
  if (chat.type === 'channel' && member.role === 'member') {
    return res.status(403).json({ error: 'Only admins can post in channels' });
  }

  const { content, type = 'text', file_url, file_name, file_size, reply_to } = req.body;
  if (!content && !file_url) return res.status(400).json({ error: 'Content or file required' });

  const msgId = uuidv4();
  const now = Math.floor(Date.now() / 1000);

  db.prepare(`
    INSERT INTO messages (id, chat_id, sender_id, content, type, file_url, file_name, file_size, reply_to, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(msgId, req.params.chatId, req.user.id, content || '', type, file_url || null, file_name || null, file_size || null, reply_to || null, now);

  const message = db.prepare(`
    SELECT m.*, u.username, u.display_name, u.avatar,
      r.content as reply_content, r.type as reply_type,
      ru.display_name as reply_sender_name
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    LEFT JOIN messages r ON m.reply_to = r.id
    LEFT JOIN users ru ON r.sender_id = ru.id
    WHERE m.id = ?
  `).get(msgId);

  // Emit via socket
  const io = req.app.get('io');
  io.to(`chat:${req.params.chatId}`).emit('message:new', message);

  res.json(message);
});

// Edit message
router.put('/:chatId/:messageId', auth, (req, res) => {
  const message = db.prepare('SELECT * FROM messages WHERE id = ? AND chat_id = ?').get(req.params.messageId, req.params.chatId);
  if (!message) return res.status(404).json({ error: 'Message not found' });
  if (message.sender_id !== req.user.id) return res.status(403).json({ error: 'Not your message' });
  if (message.type !== 'text') return res.status(400).json({ error: 'Can only edit text messages' });

  const { content } = req.body;
  db.prepare('UPDATE messages SET content = ?, edited = 1 WHERE id = ?').run(content, req.params.messageId);

  const io = req.app.get('io');
  io.to(`chat:${req.params.chatId}`).emit('message:edited', { messageId: req.params.messageId, content, chatId: req.params.chatId });

  res.json({ success: true });
});

// Delete message
router.delete('/:chatId/:messageId', auth, (req, res) => {
  const message = db.prepare('SELECT * FROM messages WHERE id = ? AND chat_id = ?').get(req.params.messageId, req.params.chatId);
  if (!message) return res.status(404).json({ error: 'Message not found' });
  if (message.sender_id !== req.user.id) return res.status(403).json({ error: 'Not your message' });

  db.prepare('UPDATE messages SET deleted = 1, content = "" WHERE id = ?').run(req.params.messageId);

  const io = req.app.get('io');
  io.to(`chat:${req.params.chatId}`).emit('message:deleted', { messageId: req.params.messageId, chatId: req.params.chatId });

  res.json({ success: true });
});

// Mark messages as read
router.post('/:chatId/read', auth, (req, res) => {
  const member = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(req.params.chatId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member' });

  const unread = db.prepare(`
    SELECT id FROM messages WHERE chat_id = ? AND sender_id != ? AND id NOT IN (
      SELECT message_id FROM message_reads WHERE user_id = ?
    )
  `).all(req.params.chatId, req.user.id, req.user.id);

  const insert = db.prepare('INSERT OR IGNORE INTO message_reads (message_id, user_id) VALUES (?, ?)');
  const insertMany = db.transaction((msgs) => {
    for (const msg of msgs) insert.run(msg.id, req.user.id);
  });
  insertMany(unread);

  res.json({ read: unread.length });
});

module.exports = router;
