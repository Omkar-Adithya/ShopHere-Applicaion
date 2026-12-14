import crypto from 'node:crypto';
import type { Response } from 'express';
import { getRazorpayConfig } from '../config/db.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { asCleanString } from '../middleware/sanitize.js';
import { repository } from '../services/repository.js';

interface RequestedLineItem {
  productId: string;
  quantity: number;
}

async function computeAuthoritativeOrderTotals(
  userId: string,
  requestedItems?: RequestedLineItem[]
) {
  let lineItems: Array<{ productId: string; quantity: number }> = [];

  if (Array.isArray(requestedItems) && requestedItems.length > 0) {
    lineItems = requestedItems.map((i) => ({
      productId: asCleanString(i.productId, 64),
      quantity: Math.max(1, Math.min(20, Math.floor(Number(i.quantity) || 1))),
    }));
  } else {
    const cart = await repository.getCart(userId);
    lineItems = cart.map((c) => ({ productId: c.product._id, quantity: c.quantity }));
  }

  if (lineItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const orderItems = [];
  let originalSubtotal = 0;
  let effectiveSubtotal = 0;

  for (const li of lineItems) {
    const product = await repository.findProductById(li.productId);
    if (!product) {
      throw new Error('One of the items in your order is no longer available.');
    }
    if (product.stock < li.quantity) {
      throw new Error(`Only ${product.stock} unit(s) of "${product.name}" remain in stock.`);
    }
    const unitPrice = product.discountPrice ?? product.price;
    originalSubtotal += product.price * li.quantity;
    effectiveSubtotal += unitPrice * li.quantity;
    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.images[0] || '',
      price: unitPrice,
      quantity: li.quantity,
    });
  }

  const discountAmount = Math.max(0, Number((originalSubtotal - effectiveSubtotal).toFixed(2)));
  const shippingPrice = effectiveSubtotal >= 150 ? 0 : 12;
  const totalPrice = Number((effectiveSubtotal + shippingPrice).toFixed(2));

  return {
    orderItems,
    itemsPrice: Number(effectiveSubtotal.toFixed(2)),
    discountAmount,
    shippingPrice,
    totalPrice,
  };
}

export async function createRazorpayOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { totalPrice } = await computeAuthoritativeOrderTotals(
    req.user!._id,
    req.body?.items
  );
  const amountPaise = Math.round(totalPrice * 100);
  const { keyId, keySecret, isLiveCredentials } = getRazorpayConfig();

  if (isLiveCredentials) {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'USD',
        receipt: `rcpt_${Date.now()}`,
      }),
    });

    if (rzpRes.ok) {
      const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };
      res.json({
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId,
        mode: 'gateway',
      });
      return;
    }
  }

  // Test-mode sandbox order verified with server HMAC secret
  const razorpayOrderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
  res.json({
    razorpayOrderId,
    amount: amountPaise,
    currency: 'USD',
    keyId,
    mode: 'test-sandbox',
  });
}

export async function authorizeRazorpayTestPayment(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const razorpayOrderId = asCleanString(req.body?.razorpayOrderId, 100);
  if (!razorpayOrderId.startsWith('order_test_')) {
    res.status(400).json({ message: 'Invalid test order reference.' });
    return;
  }

  const { keySecret } = getRazorpayConfig();
  const razorpayPaymentId = `pay_test_${crypto.randomBytes(8).toString('hex')}`;
  const razorpaySignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  res.json({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });
}

export async function createOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const addr = req.body?.shippingAddress || {};
  const shippingAddress = {
    fullName: asCleanString(addr.fullName, 100),
    phone: asCleanString(addr.phone, 30),
    street: asCleanString(addr.street, 200),
    city: asCleanString(addr.city, 80),
    state: asCleanString(addr.state, 80),
    postalCode: asCleanString(addr.postalCode, 20),
    country: asCleanString(addr.country, 80) || 'United States',
  };

  if (
    !shippingAddress.fullName ||
    !shippingAddress.phone ||
    !shippingAddress.street ||
    !shippingAddress.city ||
    !shippingAddress.state ||
    !shippingAddress.postalCode
  ) {
    res.status(400).json({ message: 'Please complete all shipping address fields.' });
    return;
  }

  const paymentMethod = req.body?.paymentMethod === 'Razorpay' ? 'Razorpay' : 'COD';
  const totals = await computeAuthoritativeOrderTotals(req.user!._id, req.body?.items);

  let paymentStatus: 'Pending' | 'Paid' = 'Pending';
  let paymentDetails:
    | { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }
    | undefined;

  if (paymentMethod === 'Razorpay') {
    const rzpOrderId = asCleanString(req.body?.paymentDetails?.razorpayOrderId, 120);
    const rzpPaymentId = asCleanString(req.body?.paymentDetails?.razorpayPaymentId, 120);
    const rzpSignature = asCleanString(req.body?.paymentDetails?.razorpaySignature, 200);

    if (!rzpOrderId || !rzpPaymentId || !rzpSignature) {
      res.status(400).json({ message: 'Missing Razorpay payment verification details.' });
      return;
    }

    const { keySecret } = getRazorpayConfig();
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest('hex');

    const bufA = Buffer.from(expectedSignature, 'utf8');
    const bufB = Buffer.from(rzpSignature, 'utf8');
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      res.status(400).json({ message: 'Payment signature verification failed.' });
      return;
    }

    paymentStatus = 'Paid';
    paymentDetails = {
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: rzpPaymentId,
      razorpaySignature: rzpSignature,
    };
  }

  const order = await repository.createOrder({
    user: req.user!._id,
    orderItems: totals.orderItems,
    shippingAddress,
    paymentMethod,
    paymentStatus,
    paymentDetails,
    itemsPrice: totals.itemsPrice,
    discountAmount: totals.discountAmount,
    shippingPrice: totals.shippingPrice,
    totalPrice: totals.totalPrice,
    orderStatus: paymentMethod === 'Razorpay' ? 'Confirmed' : 'Processing',
  });

  if (!req.body?.skipClearCart) {
    await repository.clearCart(req.user!._id);
  }

  res.status(201).json({ order });
}

export async function getMyOrders(req: AuthenticatedRequest, res: Response): Promise<void> {
  const orders = await repository.listOrdersByUser(req.user!._id);
  res.json({ orders });
}

export async function getOrderById(req: AuthenticatedRequest, res: Response): Promise<void> {
  const orderId = asCleanString(req.params.id, 64);
  const order = await repository.findOrderById(orderId);
  if (!order) {
    res.status(404).json({ message: 'Order not found.' });
    return;
  }

  if (order.user !== req.user!._id && req.user!.role !== 'admin') {
    res.status(403).json({ message: 'You do not have permission to view this order.' });
    return;
  }

  res.json({ order });
}

export async function cancelOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const orderId = asCleanString(req.params.id, 64);
  const order = await repository.findOrderById(orderId);
  if (!order) {
    res.status(404).json({ message: 'Order not found.' });
    return;
  }

  if (order.user !== req.user!._id && req.user!.role !== 'admin') {
    res.status(403).json({ message: 'You do not have permission to cancel this order.' });
    return;
  }

  const updated = await repository.cancelOrder(order);
  res.json({ order: updated });
}
