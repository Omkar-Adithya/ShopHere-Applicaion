import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import {
  getDashboard,
  getOrders,
  getUsers,
  updateOrderStatus,
  uploadProductImage,
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const uploadsDir = path.resolve(process.cwd(), 'backend', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const allowedExts = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = allowedExts.has(ext) ? ext : '.png';
    const uniqueName = `prod-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExts.has(ext) || !file.mimetype.startsWith('image/')) {
      cb(new Error('Only JPG, PNG, and WEBP image uploads are allowed.'));
      return;
    }
    cb(null, true);
  },
});

const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/dashboard', asyncHandler(getDashboard));
router.get('/users', asyncHandler(getUsers));
router.get('/orders', asyncHandler(getOrders));
router.put('/orders/:id/status', asyncHandler(updateOrderStatus));
router.post('/upload', upload.single('image'), asyncHandler(uploadProductImage));

export default router;
