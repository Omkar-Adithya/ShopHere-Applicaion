import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { asCleanString } from '../middleware/sanitize.js';
import { repository } from '../services/repository.js';

export async function getCart(req: AuthenticatedRequest, res: Response): Promise<void> {
  const items = await repository.getCart(req.user!._id);
  res.json({ items });
}

export async function addToCart(req: AuthenticatedRequest, res: Response): Promise<void> {
  const productId = asCleanString(req.body?.productId, 64);
  const quantity = Math.max(1, Math.min(50, Math.floor(Number(req.body?.quantity) || 1)));

  if (!productId) {
    res.status(400).json({ message: 'Product ID is required.' });
    return;
  }

  const items = await repository.setCartItem(req.user!._id, productId, quantity, 'add');
  res.json({ items });
}

export async function updateCartItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  const productId = asCleanString(req.params.productId, 64);
  const quantity = Math.floor(Number(req.body?.quantity));

  if (!productId || !Number.isFinite(quantity)) {
    res.status(400).json({ message: 'Valid product ID and quantity are required.' });
    return;
  }

  const items = await repository.setCartItem(req.user!._id, productId, quantity, 'set');
  res.json({ items });
}

export async function removeFromCart(req: AuthenticatedRequest, res: Response): Promise<void> {
  const productId = asCleanString(req.params.productId, 64);
  const items = await repository.removeCartItem(req.user!._id, productId);
  res.json({ items });
}
