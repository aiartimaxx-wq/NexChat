const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    // Allow images, videos, audio, and documents
    const allowed = /jpeg|jpg|png|gif|webp|mp4|mov|avi|webm|mp3|ogg|wav|pdf|doc|docx|txt|zip/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext || mime) cb(null, true);
    else cb(new Error('File type not allowed'));
  }
});

router.post('/', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const baseUrl = process.env.BASE_URL || `http://localhost:3001`;
  const fileUrl = `${baseUrl}/uploads/${req.file.filename}`;

  // Determine type
  const ext = path.extname(req.file.originalname).toLowerCase();
  let type = 'file';
  if (/\.(jpg|jpeg|png|gif|webp)$/.test(ext)) type = 'image';
  else if (/\.(mp4|mov|avi|webm)$/.test(ext)) type = 'video';
  else if (/\.(mp3|ogg|wav)$/.test(ext)) type = 'audio';

  res.json({
    url: fileUrl,
    type,
    name: req.file.originalname,
    size: req.file.size,
    mimetype: req.file.mimetype
  });
});

module.exports = router;
