import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { getDashboardStats, listUsersAdmin } from '../controllers/adminController.ts';
import { bootstrapAdmin, getAdminBootstrapStatus } from '../controllers/authController.ts';
import { getAllOrdersAdmin, updateOrderStatus } from '../controllers/orderController.ts';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';

const router = Router();

const uploadsDir = path.resolve(process.cwd(), 'backend', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype] || '.jpg';
    const randomName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, randomName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TO_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images are permitted.'));
    }
  },
});

// First-run / passcode-gated admin setup routes
router.get('/bootstrap-status', getAdminBootstrapStatus);
router.post('/bootstrap', bootstrapAdmin);

// Protected admin dashboard & management routes
router.get('/dashboard', requireAuth, requireAdmin, getDashboardStats);
router.get('/users', requireAuth, requireAdmin, listUsersAdmin);
router.get('/orders', requireAuth, requireAdmin, getAllOrdersAdmin);
router.put('/orders/:id/status', requireAuth, requireAdmin, updateOrderStatus);

router.post('/upload', requireAuth, requireAdmin, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      const message = err instanceof Error ? err.message : 'Image upload failed.';
      res.status(400).json({ error: message });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Please select an image file to upload.' });
      return;
    }
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  });
});

export default router;
