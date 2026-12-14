import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { asCleanString } from '../middleware/sanitize.js';
import { repository } from '../services/repository.js';

export async function getWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
  const products = await repository.getWishlist(req.user!._id);
  res.json({ products });
}

export async function addToWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
  const productId = asCleanString(req.body?.productId, 64);
  if (!productId) {
    res.status(400).json({ message: 'Product ID is required.' });
    return;
  }
  const products = await repository.addToWishlist(req.user!._id, productId);
  res.json({ products });
}

export async function removeFromWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
  const productId = asCleanString(req.params.productId, 64);
  const products = await repository.removeFromWishlist(req.user!._id, productId);
  res.json({ products });
}
