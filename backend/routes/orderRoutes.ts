import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  authorizeRazorpayTestPayment,
  cancelOrder,
  createOrder,
  createRazorpayOrder,
  getMyOrders,
  getOrderById,
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const router = Router();

router.use(requireAuth);
router.post('/razorpay/create-order', asyncHandler(createRazorpayOrder));
router.post('/razorpay/test-authorize', asyncHandler(authorizeRazorpayTestPayment));
router.post('/', asyncHandler(createOrder));
router.get('/my-orders', asyncHandler(getMyOrders));
router.get('/:id', asyncHandler(getOrderById));
router.put('/:id/cancel', asyncHandler(cancelOrder));

export default router;
