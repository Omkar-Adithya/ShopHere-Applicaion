import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { asCleanString } from '../middleware/sanitize.js';
import { repository } from '../services/repository.js';

export async function getDashboard(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const [users, productsResult, orders, categories] = await Promise.all([
    repository.listUsers(),
    repository.listProducts({ limit: 200, page: 1 }),
    repository.listAllOrders(),
    repository.listCategories(),
  ]);

  const customers = users.filter((u) => u.role === 'customer');
  const activeOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
  const totalRevenue = activeOrders.reduce((acc, o) => acc + o.totalPrice, 0);

  // Build 7-day revenue series
  const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dailyMap.set(key, { date: label, revenue: 0, orders: 0 });
  }
  for (const order of activeOrders) {
    const key = new Date(order.createdAt).toISOString().slice(0, 10);
    const entry = dailyMap.get(key);
    if (entry) {
      entry.revenue = Number((entry.revenue + order.totalPrice).toFixed(2));
      entry.orders += 1;
    }
  }

  // Category breakdown by inventory & revenue
  const categoryStats = categories.map((c) => {
    const catProducts = productsResult.products.filter((p) => p.category === c._id);
    const stock = catProducts.reduce((sum, p) => sum + p.stock, 0);
    const sold = catProducts.reduce((sum, p) => sum + (p.soldCount || 0), 0);
    return {
      _id: c._id,
      name: c.name,
      productCount: catProducts.length,
      stock,
      sold,
    };
  });

  const lowStockProducts = productsResult.products
    .filter((p) => p.stock <= 12)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 6);

  res.json({
    stats: {
      totalCustomers: customers.length,
      totalProducts: productsResult.total,
      totalOrders: orders.length,
      totalRevenue: Number(totalRevenue.toFixed(2)),
    },
    salesSeries: Array.from(dailyMap.values()),
    categoryStats,
    recentOrders: orders.slice(0, 6),
    lowStockProducts,
  });
}

export async function getUsers(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const [users, orders] = await Promise.all([repository.listUsers(), repository.listAllOrders()]);

  const orderAgg = new Map<string, { count: number; spent: number }>();
  for (const order of orders) {
    if (order.orderStatus === 'Cancelled') continue;
    const prev = orderAgg.get(order.user) || { count: 0, spent: 0 };
    prev.count += 1;
    prev.spent += order.totalPrice;
    orderAgg.set(order.user, prev);
  }

  const safeUsers = users.map((u) => {
    const agg = orderAgg.get(u._id) || { count: 0, spent: 0 };
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      addresses: u.addresses || [],
      orderCount: agg.count,
      totalSpent: Number(agg.spent.toFixed(2)),
      createdAt: u.createdAt,
    };
  });

  res.json({ users: safeUsers });
}

export async function getOrders(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const orders = await repository.listAllOrders();
  res.json({ orders });
}

export async function updateOrderStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const orderId = asCleanString(req.params.id, 64);
  const orderStatus = asCleanString(req.body?.orderStatus, 40) as
    | 'Processing'
    | 'Confirmed'
    | 'Shipped'
    | 'Delivered'
    | 'Cancelled';
  const paymentStatus = req.body?.paymentStatus
    ? (asCleanString(req.body.paymentStatus, 40) as 'Pending' | 'Paid' | 'Failed' | 'Refunded')
    : undefined;

  const validStatuses = ['Processing', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
  if (!validStatuses.includes(orderStatus)) {
    res.status(400).json({ message: 'Invalid order status.' });
    return;
  }

  const existing = await repository.findOrderById(orderId);
  if (!existing) {
    res.status(404).json({ message: 'Order not found.' });
    return;
  }

  let updated;
  if (orderStatus === 'Cancelled' && existing.orderStatus !== 'Cancelled') {
    updated = await repository.cancelOrder(existing);
  } else {
    updated = await repository.updateOrder(orderId, {
      orderStatus,
      paymentStatus:
        paymentStatus ||
        (orderStatus === 'Delivered' && existing.paymentMethod === 'COD' ? 'Paid' : undefined),
    });
  }

  res.json({ order: updated });
}

export async function uploadProductImage(req: AuthenticatedRequest, res: Response): Promise<void> {
  const file = req.file;
  if (!file) {
    res.status(400).json({ message: 'No image file provided.' });
    return;
  }
  res.status(201).json({
    url: `/uploads/${file.filename}`,
    filename: file.filename,
  });
}
