import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.js';
import { requireAuth } from '../middleware/auth.js';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(getWishlist));
router.post('/', asyncHandler(addToWishlist));
router.delete('/:productId', asyncHandler(removeFromWishlist));

export default router;
