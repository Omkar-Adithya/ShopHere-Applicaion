import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  addToCart,
  getCart,
  removeFromCart,
  updateCartItem,
} from '../controllers/cartController.js';
import { requireAuth } from '../middleware/auth.js';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(getCart));
router.post('/', asyncHandler(addToCart));
router.put('/:productId', asyncHandler(updateCartItem));
router.delete('/:productId', asyncHandler(removeFromCart));

export default router;
