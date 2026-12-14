import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../controllers/categoryController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const router = Router();

router.get('/', asyncHandler(getCategories));
router.post('/', requireAuth, requireAdmin, asyncHandler(createCategory));
router.put('/:id', requireAuth, requireAdmin, asyncHandler(updateCategory));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(deleteCategory));

export default router;
