import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { sendMessage, getConversation, markSeen } from '../controllers/message.js';
import { upload } from '../middleware/upload.js';

const router = Router();
router.post('/', auth, sendMessage);
router.get('/:userId', auth, getConversation);
router.post('/:userId/seen', auth, markSeen);

router.post('/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  const fileUrl = '/uploads/' + req.file.filename;
  return res.json({ fileUrl, type: req.file.mimetype.startsWith('image') ? 'image' : (req.file.mimetype.startsWith('audio') ? 'audio' : 'file') });
});

export default router;