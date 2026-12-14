import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { asCleanString } from '../middleware/sanitize.js';
import { repository } from '../services/repository.js';

export async function getCategories(_req: Request, res: Response): Promise<void> {
  const categories = await repository.listCategories();
  res.json({ categories });
}

export async function createCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const name = asCleanString(req.body?.name, 80);
  const description = asCleanString(req.body?.description, 400);
  const image = asCleanString(req.body?.image, 400);

  if (!name || name.length < 2) {
    res.status(400).json({ message: 'Category name is required.' });
    return;
  }

  const category = await repository.createCategory({ name, description, image });
  res.status(201).json({ category });
}

export async function updateCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const id = asCleanString(req.params.id, 64);
  const name = req.body?.name !== undefined ? asCleanString(req.body.name, 80) : undefined;
  const description =
    req.body?.description !== undefined ? asCleanString(req.body.description, 400) : undefined;
  const image = req.body?.image !== undefined ? asCleanString(req.body.image, 400) : undefined;

  const updated = await repository.updateCategory(id, { name, description, image });
  if (!updated) {
    res.status(404).json({ message: 'Category not found.' });
    return;
  }
  res.json({ category: updated });
}

export async function deleteCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const id = asCleanString(req.params.id, 64);
  const ok = await repository.deleteCategory(id);
  if (!ok) {
    res.status(404).json({ message: 'Category not found.' });
    return;
  }
  res.json({ message: 'Category deleted successfully.' });
}
