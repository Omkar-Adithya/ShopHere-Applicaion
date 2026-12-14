import { Router, type Request, type Response, type NextFunction } from 'express';
import { submitContact, subscribeNewsletter } from '../controllers/miscController.js';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const router = Router();

router.post('/newsletter', asyncHandler(subscribeNewsletter));
router.post('/contact', asyncHandler(submitContact));

export default router;
