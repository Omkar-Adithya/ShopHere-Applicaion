import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { isMongoConnected } from '../config/db.js';
import { UserModel, type IAddress } from '../models/User.js';
import { CategoryModel } from '../models/Category.js';
import { ProductModel } from '../models/Product.js';
import { CartModel } from '../models/Cart.js';
import { WishlistModel } from '../models/Wishlist.js';
import { OrderModel, type IOrderItem, type IShippingAddress } from '../models/Order.js';
import { NewsletterModel, ContactModel } from '../models/Misc.js';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../utils/seedData.js';

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: 'customer' | 'admin';
  addresses: IAddress[];
  createdAt: string;
}

export interface CategoryRecord {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  createdAt: string;
}

export interface ProductReviewRecord {
  _id: string;
  user: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ProductRecord {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountPrice?: number;
  category: string;
  categoryName: string;
  brand: string;
  images: string[];
  stock: number;
  ratings: number;
  numReviews: number;
  reviews: ProductReviewRecord[];
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  soldCount: number;
  createdAt: string;
}

export interface CartItemPopulated {
  product: ProductRecord;
  quantity: number;
}

export interface CartRecord {
  _id: string;
  user: string;
  items: Array<{ product: string; quantity: number }>;
  updatedAt: string;
}

export interface WishlistRecord {
  _id: string;
  user: string;
  products: string[];
  updatedAt: string;
}

export interface OrderRecord {
  _id: string;
  user: string;
  orderNumber: string;
  orderItems: Array<Omit<IOrderItem, 'product'> & { product: string }>;
  shippingAddress: IShippingAddress;
  paymentMethod: 'COD' | 'Razorpay';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  paymentDetails?: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
  };
  itemsPrice: number;
  discountAmount: number;
  shippingPrice: number;
  totalPrice: number;
  orderStatus: 'Processing' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';
  createdAt: string;
}

interface LocalDatabaseSnapshot {
  users: UserRecord[];
  categories: CategoryRecord[];
  products: ProductRecord[];
  carts: CartRecord[];
  wishlists: WishlistRecord[];
  orders: OrderRecord[];
  newsletter: Array<{ _id: string; email: string; createdAt: string }>;
  contacts: Array<{ _id: string; name: string; email: string; subject: string; message: string; createdAt: string }>;
  orderCounter: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'shophere-db.json');

function createObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function serializeDoc<T>(doc: unknown): T {
  return JSON.parse(JSON.stringify(doc)) as T;
}

class Repository {
  private localData: LocalDatabaseSnapshot = {
    users: [],
    categories: [],
    products: [],
    carts: [],
    wishlists: [],
    orders: [],
    newsletter: [],
    contacts: [],
    orderCounter: 1040,
  };

  private loadedLocal = false;

  private loadLocal(): void {
    if (this.loadedLocal) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      try {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<LocalDatabaseSnapshot>;
        this.localData = {
          users: parsed.users || [],
          categories: parsed.categories || [],
          products: parsed.products || [],
          carts: parsed.carts || [],
          wishlists: parsed.wishlists || [],
          orders: parsed.orders || [],
          newsletter: parsed.newsletter || [],
          contacts: parsed.contacts || [],
          orderCounter: parsed.orderCounter || 1040,
        };
      } catch {
        // Re-initialize corrupted file cleanly
      }
    }
    this.loadedLocal = true;
  }

  private saveLocal(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.localData, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
  }

  async ensureSeeded(): Promise<void> {
    if (isMongoConnected()) {
      const catCount = await CategoryModel.countDocuments();
      if (catCount === 0) {
        const slugToCat = new Map<string, { _id: string; name: string }>();
        for (const cat of SEED_CATEGORIES) {
          const created = await CategoryModel.create(cat);
          slugToCat.set(cat.slug, { _id: created._id.toString(), name: created.name });
        }
        const prodCount = await ProductModel.countDocuments();
        if (prodCount === 0) {
          for (const p of SEED_PRODUCTS) {
            const cat = slugToCat.get(p.categorySlug);
            if (!cat) continue;
            await ProductModel.create({
              name: p.name,
              description: p.description,
              price: p.price,
              discountPrice: p.discountPrice,
              category: cat._id,
              categoryName: cat.name,
              brand: p.brand,
              images: p.images,
              stock: p.stock,
              ratings: p.ratings,
              numReviews: p.numReviews,
              reviews: p.reviews,
              isFeatured: p.isFeatured,
              isTrending: p.isTrending,
              isBestSeller: p.isBestSeller,
              soldCount: p.soldCount,
            });
          }
        }
      }
      return;
    }

    this.loadLocal();
    if (this.localData.categories.length === 0) {
      const slugToCat = new Map<string, CategoryRecord>();
      const now = new Date().toISOString();
      for (const cat of SEED_CATEGORIES) {
        const record: CategoryRecord = {
          _id: createObjectId(),
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          image: cat.image,
          createdAt: now,
        };
        this.localData.categories.push(record);
        slugToCat.set(cat.slug, record);
      }
      if (this.localData.products.length === 0) {
        SEED_PRODUCTS.forEach((p, idx) => {
          const cat = slugToCat.get(p.categorySlug);
          if (!cat) return;
          const createdAt = new Date(Date.now() - (SEED_PRODUCTS.length - idx) * 86400000).toISOString();
          this.localData.products.push({
            _id: createObjectId(),
            name: p.name,
            description: p.description,
            price: p.price,
            discountPrice: p.discountPrice,
            category: cat._id,
            categoryName: cat.name,
            brand: p.brand,
            images: p.images,
            stock: p.stock,
            ratings: p.ratings,
            numReviews: p.numReviews,
            reviews: p.reviews.map((r) => ({ ...r, _id: createObjectId() })),
            isFeatured: p.isFeatured,
            isTrending: p.isTrending,
            isBestSeller: p.isBestSeller,
            soldCount: p.soldCount,
            createdAt,
          });
        });
      }
      this.saveLocal();
    }
  }

  // ---- USERS ----
  async hasAnyAdmin(): Promise<boolean> {
    if (isMongoConnected()) {
      const count = await UserModel.countDocuments({ role: 'admin' });
      return count > 0;
    }
    this.loadLocal();
    return this.localData.users.some((u) => u.role === 'admin');
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.toLowerCase().trim();
    if (isMongoConnected()) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? serializeDoc<UserRecord>(doc) : null;
    }
    this.loadLocal();
    return this.localData.users.find((u) => u.email === normalized) || null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    if (isMongoConnected()) {
      const doc = await UserModel.findById(id).lean();
      return doc ? serializeDoc<UserRecord>(doc) : null;
    }
    this.loadLocal();
    return this.localData.users.find((u) => u._id === id) || null;
  }

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role?: 'customer' | 'admin';
  }): Promise<UserRecord> {
    const normalizedEmail = input.email.toLowerCase().trim();
    if (isMongoConnected()) {
      const doc = await UserModel.create({
        name: input.name.trim(),
        email: normalizedEmail,
        password: input.password,
        phone: input.phone?.trim() || '',
        role: input.role || 'customer',
      });
      return serializeDoc<UserRecord>(doc);
    }
    this.loadLocal();
    if (this.localData.users.some((u) => u.email === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const user: UserRecord = {
      _id: createObjectId(),
      name: input.name.trim(),
      email: normalizedEmail,
      password: input.password,
      phone: input.phone?.trim() || '',
      role: input.role || 'customer',
      addresses: [],
      createdAt: new Date().toISOString(),
    };
    this.localData.users.push(user);
    this.saveLocal();
    return user;
  }

  async updateUser(
    id: string,
    updates: Partial<Pick<UserRecord, 'name' | 'phone' | 'password' | 'role' | 'addresses'>>
  ): Promise<UserRecord | null> {
    if (isMongoConnected()) {
      const doc = await UserModel.findByIdAndUpdate(id, updates, { new: true }).lean();
      return doc ? serializeDoc<UserRecord>(doc) : null;
    }
    this.loadLocal();
    const user = this.localData.users.find((u) => u._id === id);
    if (!user) return null;
    if (updates.name !== undefined) user.name = updates.name;
    if (updates.phone !== undefined) user.phone = updates.phone;
    if (updates.password !== undefined) user.password = updates.password;
    if (updates.role !== undefined) user.role = updates.role;
    if (updates.addresses !== undefined) {
      user.addresses = updates.addresses.map((addr) => ({
        ...addr,
        _id: addr._id || createObjectId(),
      }));
    }
    this.saveLocal();
    return user;
  }

  async listUsers(): Promise<UserRecord[]> {
    if (isMongoConnected()) {
      const docs = await UserModel.find().sort({ createdAt: -1 }).lean();
      return serializeDoc<UserRecord[]>(docs);
    }
    this.loadLocal();
    return [...this.localData.users].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  // ---- CATEGORIES ----
  async listCategories(): Promise<CategoryRecord[]> {
    if (isMongoConnected()) {
      const docs = await CategoryModel.find().sort({ name: 1 }).lean();
      return serializeDoc<CategoryRecord[]>(docs);
    }
    this.loadLocal();
    return [...this.localData.categories].sort((a, b) => a.name.localeCompare(b.name));
  }

  async findCategoryById(id: string): Promise<CategoryRecord | null> {
    if (isMongoConnected()) {
      const doc = await CategoryModel.findById(id).lean();
      return doc ? serializeDoc<CategoryRecord>(doc) : null;
    }
    this.loadLocal();
    return this.localData.categories.find((c) => c._id === id) || null;
  }

  async createCategory(input: {
    name: string;
    description?: string;
    image?: string;
  }): Promise<CategoryRecord> {
    const slug = toSlug(input.name);
    if (isMongoConnected()) {
      const doc = await CategoryModel.create({
        name: input.name.trim(),
        slug,
        description: input.description?.trim() || '',
        image: input.image || '',
      });
      return serializeDoc<CategoryRecord>(doc);
    }
    this.loadLocal();
    if (this.localData.categories.some((c) => c.slug === slug)) {
      throw new Error('A category with this name already exists.');
    }
    const cat: CategoryRecord = {
      _id: createObjectId(),
      name: input.name.trim(),
      slug,
      description: input.description?.trim() || '',
      image: input.image || '',
      createdAt: new Date().toISOString(),
    };
    this.localData.categories.push(cat);
    this.saveLocal();
    return cat;
  }

  async updateCategory(
    id: string,
    updates: { name?: string; description?: string; image?: string }
  ): Promise<CategoryRecord | null> {
    if (isMongoConnected()) {
      const payload: Record<string, unknown> = {};
      if (updates.name !== undefined) {
        payload.name = updates.name.trim();
        payload.slug = toSlug(updates.name);
      }
      if (updates.description !== undefined) payload.description = updates.description.trim();
      if (updates.image !== undefined) payload.image = updates.image;
      const doc = await CategoryModel.findByIdAndUpdate(id, payload, { new: true }).lean();
      if (doc && updates.name) {
        await ProductModel.updateMany({ category: id }, { categoryName: doc.name });
      }
      return doc ? serializeDoc<CategoryRecord>(doc) : null;
    }
    this.loadLocal();
    const cat = this.localData.categories.find((c) => c._id === id);
    if (!cat) return null;
    if (updates.name !== undefined) {
      cat.name = updates.name.trim();
      cat.slug = toSlug(updates.name);
      for (const p of this.localData.products) {
        if (p.category === id) p.categoryName = cat.name;
      }
    }
    if (updates.description !== undefined) cat.description = updates.description.trim();
    if (updates.image !== undefined) cat.image = updates.image;
    this.saveLocal();
    return cat;
  }

  async deleteCategory(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const res = await CategoryModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    this.loadLocal();
    const idx = this.localData.categories.findIndex((c) => c._id === id);
    if (idx === -1) return false;
    this.localData.categories.splice(idx, 1);
    this.saveLocal();
    return true;
  }

  // ---- PRODUCTS ----
  async listProducts(filters: {
    search?: string;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    sort?: string;
    featured?: boolean;
    trending?: boolean;
    bestSeller?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ products: ProductRecord[]; total: number; page: number; pages: number }> {
    let all: ProductRecord[];
    if (isMongoConnected()) {
      const docs = await ProductModel.find().lean();
      all = serializeDoc<ProductRecord[]>(docs);
    } else {
      this.loadLocal();
      all = [...this.localData.products];
    }

    const categories = await this.listCategories();
    const catSlugMap = new Map(categories.map((c) => [c.slug, c._id]));

    let filtered = all;

    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      );
    }

    if (filters.category && filters.category !== 'all') {
      const mappedId = catSlugMap.get(filters.category) || filters.category;
      filtered = filtered.filter(
        (p) =>
          p.category === mappedId ||
          p.categoryName.toLowerCase() === filters.category?.toLowerCase()
      );
    }

    if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) {
      filtered = filtered.filter((p) => (p.discountPrice ?? p.price) >= filters.minPrice!);
    }

    if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
      filtered = filtered.filter((p) => (p.discountPrice ?? p.price) <= filters.maxPrice!);
    }

    if (filters.minRating !== undefined && !Number.isNaN(filters.minRating)) {
      filtered = filtered.filter((p) => p.ratings >= filters.minRating!);
    }

    if (filters.featured) filtered = filtered.filter((p) => p.isFeatured);
    if (filters.trending) filtered = filtered.filter((p) => p.isTrending);
    if (filters.bestSeller) filtered = filtered.filter((p) => p.isBestSeller);

    switch (filters.sort) {
      case 'price_asc':
        filtered.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
        break;
      case 'price_desc':
        filtered.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
        break;
      case 'popular':
        filtered.sort((a, b) => b.soldCount - a.soldCount || b.ratings - a.ratings);
        break;
      case 'rating':
        filtered.sort((a, b) => b.ratings - a.ratings);
        break;
      case 'newest':
      default:
        filtered.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
    }

    const total = filtered.length;
    const limit = Math.max(1, Math.min(filters.limit || 12, 50));
    const page = Math.max(1, filters.page || 1);
    const pages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const products = filtered.slice(start, start + limit);

    return { products, total, page, pages };
  }

  async findProductById(id: string): Promise<ProductRecord | null> {
    if (isMongoConnected()) {
      try {
        const doc = await ProductModel.findById(id).lean();
        return doc ? serializeDoc<ProductRecord>(doc) : null;
      } catch {
        return null;
      }
    }
    this.loadLocal();
    return this.localData.products.find((p) => p._id === id) || null;
  }

  async createProduct(input: {
    name: string;
    description: string;
    price: number;
    discountPrice?: number;
    category: string;
    categoryName: string;
    brand: string;
    images: string[];
    stock: number;
    isFeatured?: boolean;
    isTrending?: boolean;
    isBestSeller?: boolean;
  }): Promise<ProductRecord> {
    if (isMongoConnected()) {
      const doc = await ProductModel.create({
        ...input,
        ratings: 0,
        numReviews: 0,
        reviews: [],
      });
      return serializeDoc<ProductRecord>(doc);
    }
    this.loadLocal();
    const product: ProductRecord = {
      _id: createObjectId(),
      name: input.name,
      description: input.description,
      price: input.price,
      discountPrice: input.discountPrice,
      category: input.category,
      categoryName: input.categoryName,
      brand: input.brand,
      images: input.images,
      stock: input.stock,
      ratings: 0,
      numReviews: 0,
      reviews: [],
      isFeatured: Boolean(input.isFeatured),
      isTrending: Boolean(input.isTrending),
      isBestSeller: Boolean(input.isBestSeller),
      soldCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.localData.products.unshift(product);
    this.saveLocal();
    return product;
  }

  async updateProduct(
    id: string,
    updates: Partial<Omit<ProductRecord, '_id' | 'createdAt'>>
  ): Promise<ProductRecord | null> {
    if (isMongoConnected()) {
      const doc = await ProductModel.findByIdAndUpdate(id, updates, { new: true }).lean();
      return doc ? serializeDoc<ProductRecord>(doc) : null;
    }
    this.loadLocal();
    const product = this.localData.products.find((p) => p._id === id);
    if (!product) return null;
    Object.assign(product, updates);
    this.saveLocal();
    return product;
  }

  async deleteProduct(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      const res = await ProductModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    this.loadLocal();
    const idx = this.localData.products.findIndex((p) => p._id === id);
    if (idx === -1) return false;
    this.localData.products.splice(idx, 1);
    this.saveLocal();
    return true;
  }

  async addProductReview(
    productId: string,
    review: { user: string; name: string; rating: number; comment: string }
  ): Promise<ProductRecord | null> {
    if (isMongoConnected()) {
      const product = await ProductModel.findById(productId);
      if (!product) return null;
      const existingIdx = product.reviews.findIndex(
        (r: { user: { toString: () => string } }) => r.user.toString() === review.user
      );
      if (existingIdx >= 0) {
        product.reviews[existingIdx].rating = review.rating;
        product.reviews[existingIdx].comment = review.comment;
        product.reviews[existingIdx].createdAt = new Date();
      } else {
        product.reviews.push({
          user: review.user,
          name: review.name,
          rating: review.rating,
          comment: review.comment,
          createdAt: new Date(),
        });
      }
      product.numReviews = product.reviews.length;
      const sum = product.reviews.reduce((acc: number, r: { rating: number }) => acc + r.rating, 0);
      product.ratings = Number((sum / product.numReviews).toFixed(1));
      await product.save();
      return serializeDoc<ProductRecord>(product);
    }

    this.loadLocal();
    const product = this.localData.products.find((p) => p._id === productId);
    if (!product) return null;
    const existingIdx = product.reviews.findIndex((r) => r.user === review.user);
    if (existingIdx >= 0) {
      product.reviews[existingIdx].rating = review.rating;
      product.reviews[existingIdx].comment = review.comment;
      product.reviews[existingIdx].createdAt = new Date().toISOString();
    } else {
      product.reviews.push({
        _id: createObjectId(),
        user: review.user,
        name: review.name,
        rating: review.rating,
        comment: review.comment,
        createdAt: new Date().toISOString(),
      });
    }
    product.numReviews = product.reviews.length;
    const sum = product.reviews.reduce((acc, r) => acc + r.rating, 0);
    product.ratings = Number((sum / product.numReviews).toFixed(1));
    this.saveLocal();
    return product;
  }

  // ---- CART ----
  async getCart(userId: string): Promise<CartItemPopulated[]> {
    if (isMongoConnected()) {
      const cart = await CartModel.findOne({ user: userId }).populate('items.product').lean();
      if (!cart) return [];
      return (cart.items as unknown as Array<{ product: ProductRecord | null; quantity: number }>)
        .filter((i) => i.product !== null)
        .map((i) => ({ product: serializeDoc<ProductRecord>(i.product), quantity: i.quantity }));
    }

    this.loadLocal();
    const cart = this.localData.carts.find((c) => c.user === userId);
    if (!cart) return [];
    const populated: CartItemPopulated[] = [];
    for (const item of cart.items) {
      const prod = this.localData.products.find((p) => p._id === item.product);
      if (prod) {
        populated.push({ product: prod, quantity: item.quantity });
      }
    }
    return populated;
  }

  async setCartItem(userId: string, productId: string, quantity: number, mode: 'add' | 'set'): Promise<CartItemPopulated[]> {
    const product = await this.findProductById(productId);
    if (!product) {
      throw new Error('Product not found.');
    }

    if (isMongoConnected()) {
      let cart = await CartModel.findOne({ user: userId });
      if (!cart) {
        cart = await CartModel.create({ user: userId, items: [] });
      }
      const existing = cart.items.find(
        (i: { product: { toString: () => string } }) => i.product.toString() === productId
      );
      if (existing) {
        const nextQty = mode === 'add' ? existing.quantity + quantity : quantity;
        if (nextQty <= 0) {
          cart.items = cart.items.filter(
            (i: { product: { toString: () => string } }) => i.product.toString() !== productId
          );
        } else {
          existing.quantity = Math.min(nextQty, Math.max(1, product.stock));
        }
      } else if (quantity > 0) {
        cart.items.push({
          product: productId,
          quantity: Math.min(quantity, Math.max(1, product.stock)),
        });
      }
      cart.updatedAt = new Date();
      await cart.save();
      return this.getCart(userId);
    }

    this.loadLocal();
    let cart = this.localData.carts.find((c) => c.user === userId);
    if (!cart) {
      cart = {
        _id: createObjectId(),
        user: userId,
        items: [],
        updatedAt: new Date().toISOString(),
      };
      this.localData.carts.push(cart);
    }
    const existing = cart.items.find((i) => i.product === productId);
    if (existing) {
      const nextQty = mode === 'add' ? existing.quantity + quantity : quantity;
      if (nextQty <= 0) {
        cart.items = cart.items.filter((i) => i.product !== productId);
      } else {
        existing.quantity = Math.min(nextQty, Math.max(1, product.stock));
      }
    } else if (quantity > 0) {
      cart.items.push({
        product: productId,
        quantity: Math.min(quantity, Math.max(1, product.stock)),
      });
    }
    cart.updatedAt = new Date().toISOString();
    this.saveLocal();
    return this.getCart(userId);
  }

  async removeCartItem(userId: string, productId: string): Promise<CartItemPopulated[]> {
    if (isMongoConnected()) {
      const cart = await CartModel.findOne({ user: userId });
      if (cart) {
        cart.items = cart.items.filter(
          (i: { product: { toString: () => string } }) => i.product.toString() !== productId
        );
        cart.updatedAt = new Date();
        await cart.save();
      }
      return this.getCart(userId);
    }

    this.loadLocal();
    const cart = this.localData.carts.find((c) => c.user === userId);
    if (cart) {
      cart.items = cart.items.filter((i) => i.product !== productId);
      cart.updatedAt = new Date().toISOString();
      this.saveLocal();
    }
    return this.getCart(userId);
  }

  async clearCart(userId: string): Promise<void> {
    if (isMongoConnected()) {
      await CartModel.findOneAndUpdate({ user: userId }, { items: [], updatedAt: new Date() });
      return;
    }
    this.loadLocal();
    const cart = this.localData.carts.find((c) => c.user === userId);
    if (cart) {
      cart.items = [];
      cart.updatedAt = new Date().toISOString();
      this.saveLocal();
    }
  }

  // ---- WISHLIST ----
  async getWishlist(userId: string): Promise<ProductRecord[]> {
    if (isMongoConnected()) {
      const wl = await WishlistModel.findOne({ user: userId }).populate('products').lean();
      if (!wl) return [];
      return serializeDoc<ProductRecord[]>(
        (wl.products as unknown[]).filter((p) => p !== null)
      );
    }

    this.loadLocal();
    const wl = this.localData.wishlists.find((w) => w.user === userId);
    if (!wl) return [];
    return wl.products
      .map((pid) => this.localData.products.find((p) => p._id === pid))
      .filter((p): p is ProductRecord => Boolean(p));
  }

  async addToWishlist(userId: string, productId: string): Promise<ProductRecord[]> {
    const product = await this.findProductById(productId);
    if (!product) throw new Error('Product not found.');

    if (isMongoConnected()) {
      let wl = await WishlistModel.findOne({ user: userId });
      if (!wl) {
        wl = await WishlistModel.create({ user: userId, products: [productId] });
      } else if (!wl.products.some((id: { toString: () => string }) => id.toString() === productId)) {
        wl.products.push(productId);
        wl.updatedAt = new Date();
        await wl.save();
      }
      return this.getWishlist(userId);
    }

    this.loadLocal();
    let wl = this.localData.wishlists.find((w) => w.user === userId);
    if (!wl) {
      wl = {
        _id: createObjectId(),
        user: userId,
        products: [productId],
        updatedAt: new Date().toISOString(),
      };
      this.localData.wishlists.push(wl);
    } else if (!wl.products.includes(productId)) {
      wl.products.push(productId);
      wl.updatedAt = new Date().toISOString();
    }
    this.saveLocal();
    return this.getWishlist(userId);
  }

  async removeFromWishlist(userId: string, productId: string): Promise<ProductRecord[]> {
    if (isMongoConnected()) {
      const wl = await WishlistModel.findOne({ user: userId });
      if (wl) {
        wl.products = wl.products.filter(
          (id: { toString: () => string }) => id.toString() !== productId
        );
        wl.updatedAt = new Date();
        await wl.save();
      }
      return this.getWishlist(userId);
    }

    this.loadLocal();
    const wl = this.localData.wishlists.find((w) => w.user === userId);
    if (wl) {
      wl.products = wl.products.filter((id) => id !== productId);
      wl.updatedAt = new Date().toISOString();
      this.saveLocal();
    }
    return this.getWishlist(userId);
  }

  // ---- ORDERS ----
  async createOrder(input: Omit<OrderRecord, '_id' | 'orderNumber' | 'createdAt'>): Promise<OrderRecord> {
    // Verify and decrement stock atomically
    for (const item of input.orderItems) {
      const prod = await this.findProductById(item.product);
      if (!prod) {
        throw new Error(`Product "${item.name}" is no longer available.`);
      }
      if (prod.stock < item.quantity) {
        throw new Error(`Insufficient stock for "${prod.name}". Available: ${prod.stock}`);
      }
    }

    for (const item of input.orderItems) {
      const prod = await this.findProductById(item.product);
      if (prod) {
        await this.updateProduct(prod._id, {
          stock: prod.stock - item.quantity,
          soldCount: (prod.soldCount || 0) + item.quantity,
        });
      }
    }

    if (isMongoConnected()) {
      const count = await OrderModel.countDocuments();
      const orderNumber = `SH-${1041 + count}`;
      const doc = await OrderModel.create({
        ...input,
        orderNumber,
      });
      return serializeDoc<OrderRecord>(doc);
    }

    this.loadLocal();
    this.localData.orderCounter += 1;
    const order: OrderRecord = {
      _id: createObjectId(),
      orderNumber: `SH-${this.localData.orderCounter}`,
      ...input,
      createdAt: new Date().toISOString(),
    };
    this.localData.orders.unshift(order);
    this.saveLocal();
    return order;
  }

  async listOrdersByUser(userId: string): Promise<OrderRecord[]> {
    if (isMongoConnected()) {
      const docs = await OrderModel.find({ user: userId }).sort({ createdAt: -1 }).lean();
      return serializeDoc<OrderRecord[]>(docs);
    }
    this.loadLocal();
    return this.localData.orders
      .filter((o) => o.user === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async listAllOrders(): Promise<Array<OrderRecord & { customerName?: string; customerEmail?: string }>> {
    let orders: OrderRecord[];
    let users: UserRecord[];
    if (isMongoConnected()) {
      orders = serializeDoc<OrderRecord[]>(await OrderModel.find().sort({ createdAt: -1 }).lean());
      users = serializeDoc<UserRecord[]>(await UserModel.find().lean());
    } else {
      this.loadLocal();
      orders = [...this.localData.orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      users = this.localData.users;
    }
    const userMap = new Map(users.map((u) => [u._id, u]));
    return orders.map((o) => {
      const u = userMap.get(o.user);
      return {
        ...o,
        customerName: u?.name || o.shippingAddress.fullName,
        customerEmail: u?.email || '',
      };
    });
  }

  async findOrderById(id: string): Promise<OrderRecord | null> {
    if (isMongoConnected()) {
      try {
        const doc = await OrderModel.findById(id).lean();
        return doc ? serializeDoc<OrderRecord>(doc) : null;
      } catch {
        return null;
      }
    }
    this.loadLocal();
    return this.localData.orders.find((o) => o._id === id) || null;
  }

  async updateOrder(
    id: string,
    updates: Partial<Pick<OrderRecord, 'orderStatus' | 'paymentStatus'>>
  ): Promise<OrderRecord | null> {
    if (isMongoConnected()) {
      const doc = await OrderModel.findByIdAndUpdate(id, updates, { new: true }).lean();
      return doc ? serializeDoc<OrderRecord>(doc) : null;
    }
    this.loadLocal();
    const order = this.localData.orders.find((o) => o._id === id);
    if (!order) return null;
    if (updates.orderStatus !== undefined) order.orderStatus = updates.orderStatus;
    if (updates.paymentStatus !== undefined) order.paymentStatus = updates.paymentStatus;
    this.saveLocal();
    return order;
  }

  async cancelOrder(order: OrderRecord): Promise<OrderRecord | null> {
    if (!['Processing', 'Confirmed'].includes(order.orderStatus)) {
      throw new Error('Only orders in Processing or Confirmed state can be cancelled.');
    }
    // Restore stock
    for (const item of order.orderItems) {
      const prod = await this.findProductById(item.product);
      if (prod) {
        await this.updateProduct(prod._id, {
          stock: prod.stock + item.quantity,
          soldCount: Math.max(0, (prod.soldCount || 0) - item.quantity),
        });
      }
    }
    return this.updateOrder(order._id, {
      orderStatus: 'Cancelled',
      paymentStatus: order.paymentStatus === 'Paid' ? 'Refunded' : order.paymentStatus,
    });
  }

  // ---- MISC ----
  async subscribeNewsletter(email: string): Promise<{ alreadySubscribed: boolean }> {
    const normalized = email.toLowerCase().trim();
    if (isMongoConnected()) {
      const existing = await NewsletterModel.findOne({ email: normalized });
      if (existing) return { alreadySubscribed: true };
      await NewsletterModel.create({ email: normalized });
      return { alreadySubscribed: false };
    }
    this.loadLocal();
    if (this.localData.newsletter.some((n) => n.email === normalized)) {
      return { alreadySubscribed: true };
    }
    this.localData.newsletter.push({
      _id: createObjectId(),
      email: normalized,
      createdAt: new Date().toISOString(),
    });
    this.saveLocal();
    return { alreadySubscribed: false };
  }

  async saveContactMessage(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<void> {
    if (isMongoConnected()) {
      await ContactModel.create(input);
      return;
    }
    this.loadLocal();
    this.localData.contacts.push({
      _id: createObjectId(),
      ...input,
      createdAt: new Date().toISOString(),
    });
    this.saveLocal();
  }
}

export const repository = new Repository();
