import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { asCleanString, asPositiveNumber } from '../middleware/sanitize.js';
import { repository } from '../services/repository.js';

export async function getProducts(req: Request, res: Response): Promise<void> {
  const search = asCleanString(req.query.search, 120);
  const category = asCleanString(req.query.category, 80);
  const sort = asCleanString(req.query.sort, 40);
  const minPrice = req.query.minPrice !== undefined ? Number(req.query.minPrice) : undefined;
  const maxPrice = req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : undefined;
  const minRating = req.query.minRating !== undefined ? Number(req.query.minRating) : undefined;
  const featured = req.query.featured === 'true';
  const trending = req.query.trending === 'true';
  const bestSeller = req.query.bestSeller === 'true';
  const page = req.query.page !== undefined ? Number(req.query.page) : 1;
  const limit = req.query.limit !== undefined ? Number(req.query.limit) : 12;

  const result = await repository.listProducts({
    search,
    category,
    minPrice,
    maxPrice,
    minRating,
    sort,
    featured,
    trending,
    bestSeller,
    page,
    limit,
  });

  res.json(result);
}

export async function searchProducts(req: Request, res: Response): Promise<void> {
  const q = asCleanString(req.query.q || req.query.search, 120);
  const result = await repository.listProducts({ search: q, limit: 20, page: 1 });
  res.json(result);
}

export async function getProductById(req: Request, res: Response): Promise<void> {
  const productId = asCleanString(req.params.id, 64);
  const product = await repository.findProductById(productId);
  if (!product) {
    res.status(404).json({ message: 'Product not found.' });
    return;
  }

  const relatedResult = await repository.listProducts({
    category: product.category,
    limit: 5,
    page: 1,
  });
  const related = relatedResult.products.filter((p) => p._id !== product._id).slice(0, 4);

  res.json({ product, related });
}

export async function createProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const name = asCleanString(req.body?.name, 160);
  const description = asCleanString(req.body?.description, 2000);
  const price = asPositiveNumber(req.body?.price);
  const discountPriceRaw =
    req.body?.discountPrice !== undefined && req.body?.discountPrice !== ''
      ? asPositiveNumber(req.body.discountPrice)
      : undefined;
  const categoryId = asCleanString(req.body?.category, 64);
  const brand = asCleanString(req.body?.brand, 100);
  const stock = asPositiveNumber(req.body?.stock);
  const images = Array.isArray(req.body?.images)
    ? req.body.images
        .filter((img: unknown): img is string => typeof img === 'string' && img.trim().length > 0)
        .map((img: string) => img.trim())
    : [];

  if (!name || !description || price === null || !categoryId || !brand || stock === null) {
    res.status(400).json({
      message: 'Name, description, valid price, category, brand, and stock are required.',
    });
    return;
  }

  if (discountPriceRaw !== undefined && (discountPriceRaw === null || discountPriceRaw >= price)) {
    res.status(400).json({ message: 'Discount price must be lower than the original price.' });
    return;
  }

  const category = await repository.findCategoryById(categoryId);
  if (!category) {
    res.status(400).json({ message: 'Selected category does not exist.' });
    return;
  }

  const product = await repository.createProduct({
    name,
    description,
    price,
    discountPrice: discountPriceRaw ?? undefined,
    category: category._id,
    categoryName: category.name,
    brand,
    images: images.length > 0 ? images : ['/images/products/desktop-speaker.svg'],
    stock: Math.floor(stock),
    isFeatured: Boolean(req.body?.isFeatured),
    isTrending: Boolean(req.body?.isTrending),
    isBestSeller: Boolean(req.body?.isBestSeller),
  });

  res.status(201).json({ product });
}

export async function updateProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const productId = asCleanString(req.params.id, 64);
  const existing = await repository.findProductById(productId);
  if (!existing) {
    res.status(404).json({ message: 'Product not found.' });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (req.body?.name !== undefined) updates.name = asCleanString(req.body.name, 160);
  if (req.body?.description !== undefined)
    updates.description = asCleanString(req.body.description, 2000);
  if (req.body?.brand !== undefined) updates.brand = asCleanString(req.body.brand, 100);
  if (req.body?.price !== undefined) {
    const p = asPositiveNumber(req.body.price);
    if (p === null) {
      res.status(400).json({ message: 'Invalid price.' });
      return;
    }
    updates.price = p;
  }
  if (req.body?.discountPrice !== undefined) {
    if (req.body.discountPrice === '' || req.body.discountPrice === null) {
      updates.discountPrice = undefined;
    } else {
      const dp = asPositiveNumber(req.body.discountPrice);
      const basePrice = (updates.price as number) ?? existing.price;
      if (dp === null || dp >= basePrice) {
        res.status(400).json({ message: 'Discount price must be less than base price.' });
        return;
      }
      updates.discountPrice = dp;
    }
  }
  if (req.body?.stock !== undefined) {
    const s = asPositiveNumber(req.body.stock);
    if (s === null) {
      res.status(400).json({ message: 'Invalid stock count.' });
      return;
    }
    updates.stock = Math.floor(s);
  }
  if (req.body?.category !== undefined) {
    const cat = await repository.findCategoryById(asCleanString(req.body.category, 64));
    if (!cat) {
      res.status(400).json({ message: 'Category not found.' });
      return;
    }
    updates.category = cat._id;
    updates.categoryName = cat.name;
  }
  if (Array.isArray(req.body?.images)) {
    const imgs = req.body.images
      .filter((img: unknown): img is string => typeof img === 'string' && img.trim().length > 0)
      .map((img: string) => img.trim());
    if (imgs.length > 0) updates.images = imgs;
  }
  if (req.body?.isFeatured !== undefined) updates.isFeatured = Boolean(req.body.isFeatured);
  if (req.body?.isTrending !== undefined) updates.isTrending = Boolean(req.body.isTrending);
  if (req.body?.isBestSeller !== undefined) updates.isBestSeller = Boolean(req.body.isBestSeller);

  const product = await repository.updateProduct(productId, updates);
  res.json({ product });
}

export async function deleteProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const productId = asCleanString(req.params.id, 64);
  const ok = await repository.deleteProduct(productId);
  if (!ok) {
    res.status(404).json({ message: 'Product not found.' });
    return;
  }
  res.json({ message: 'Product deleted successfully.' });
}

export async function addReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Sign in required to submit a review.' });
    return;
  }
  const productId = asCleanString(req.params.id, 64);
  const rating = Number(req.body?.rating);
  const comment = asCleanString(req.body?.comment, 800);

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    return;
  }
  if (!comment || comment.length < 3) {
    res.status(400).json({ message: 'Please write a brief review comment.' });
    return;
  }

  const product = await repository.addProductReview(productId, {
    user: req.user._id,
    name: req.user.name,
    rating: Math.round(rating),
    comment,
  });

  if (!product) {
    res.status(404).json({ message: 'Product not found.' });
    return;
  }
  res.status(201).json({ product });
}
