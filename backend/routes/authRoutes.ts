import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  changePassword,
  claimAdmin,
  getAdminStatus,
  getMe,
  getSession,
  login,
  logout,
  register,
  updateAddresses,
  updateProfile,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const router = Router();

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.get('/session', asyncHandler(getSession));
router.get('/me', requireAuth, asyncHandler(getMe));
router.post('/logout', asyncHandler(logout));
router.get('/admin-status', asyncHandler(getAdminStatus));
router.post('/claim-admin', asyncHandler(claimAdmin));
router.put('/profile', requireAuth, asyncHandler(updateProfile));
router.put('/password', requireAuth, asyncHandler(changePassword));
router.put('/addresses', requireAuth, asyncHandler(updateAddresses));

export default router;
