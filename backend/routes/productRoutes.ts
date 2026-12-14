import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  addReview,
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  searchProducts,
  updateProduct,
} from '../controllers/productController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const router = Router();

router.get('/', asyncHandler(getProducts));
router.get('/search', asyncHandler(searchProducts));
router.get('/:id', asyncHandler(getProductById));
router.post('/:id/reviews', requireAuth, asyncHandler(addReview));
router.post('/', requireAuth, requireAdmin, asyncHandler(createProduct));
router.put('/:id', requireAuth, requireAdmin, asyncHandler(updateProduct));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(deleteProduct));

export default router;
