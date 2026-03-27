'use strict';

const { v4: uuidv4 }  = require('uuid');
const store  = require('../data/store');
const { AppError } = require('../middleware/errorHandler');

async function getOrderById(id, userId, role) {
  const order = store.findById('orders', id);
  if (!order) throw AppError(`Order "${id}" not found.`, { status: 404, code: 'NOT_FOUND' });
  // Non-admins can only see their own orders
  if (role !== 'admin' && order.buyerId !== userId && order.sellerId !== userId) {
    throw AppError('You do not have access to this order.', { status: 403, code: 'FORBIDDEN' });
  }
  return order;
}

async function listOrders(userId, role, query = {}) {
  const filter = {};
  if (role === 'buyer')  filter.buyerId  = userId;
  if (role === 'seller') filter.sellerId = userId;
  if (query.status)      filter.status   = query.status;
  return store.findAll('orders', { filter, sort: { createdAt: 'desc' } });
}

async function createOrder(data, buyerId) {
  const now   = new Date().toISOString();
  const id    = uuidv4();
  const count = store.nextCounter('orders');
  const orderNumber = `SS-${new Date().getFullYear()}-${String(count).padStart(6, '0')}`;

  // Resolve products and build line items
  const lineItems   = [];
  let subtotal      = 0;
  let sellerId      = null;

  for (const item of data.lineItems) {
    const product = store.findById('products', item.productId);
    if (!product) throw AppError(`Product "${item.productId}" not found.`, { status: 404, code: 'NOT_FOUND' });
    if ((product.inventory?.quantity ?? 0) < item.quantity) {
      throw AppError(`Insufficient stock for product "${product.name}".`, { status: 422, code: 'UNPROCESSABLE' });
    }
    sellerId = product.sellerId;
    const unitPrice = product.pricing?.sale ?? product.pricing?.base ?? 0;
    const itemSubtotal = unitPrice * item.quantity;
    subtotal += itemSubtotal;
    lineItems.push({
      productId:       item.productId,
      variantId:       item.variantId ?? null,
      productSnapshot: {
        name:  product.name,
        sku:   product.inventory?.sku ?? '',
        image: product.media?.[0]?.url ?? '',
      },
      quantity:  item.quantity,
      unitPrice,
      subtotal:  itemSubtotal,
    });
    // Decrement inventory
    store.update('products', item.productId, {
      inventory: { ...product.inventory, quantity: product.inventory.quantity - item.quantity },
    });
  }

  const tax      = parseFloat((subtotal * 0.075).toFixed(2));
  const shipping = subtotal >= 100 ? 0 : 9.99;
  const total    = parseFloat((subtotal + tax + shipping).toFixed(2));

  const order = {
    id, orderNumber, buyerId, sellerId,
    lineItems,
    pricing: { subtotal, discount: 0, tax, shipping, total, currency: 'USD' },
    status: 'pending',
    payment: { method: data.paymentMethod, status: 'pending', transactionId: null, paidAt: null },
    fulfillment: {
      shippingAddress:   data.shippingAddress,
      carrier:           null, trackingNumber: null,
      shippedAt:         null, estimatedDelivery: null, deliveredAt: null,
    },
    notes:    data.notes ?? '',
    metadata: { ipAddress: '', userAgent: '', source: 'api' },
    history: [{ status: 'pending', timestamp: now, note: 'Order placed' }],
    createdAt: now, updatedAt: now,
  };

  return store.create('orders', id, order);
}

async function updateOrderStatus(id, status, note, userId, role) {
  const order = await getOrderById(id, userId, role);
  const now   = new Date().toISOString();
  const updated = store.update('orders', id, {
    status,
    updatedAt: now,
    history: [...(order.history || []), { status, timestamp: now, note: note || `Status updated to ${status}` }],
  });
  return updated;
}

module.exports = { getOrderById, listOrders, createOrder, updateOrderStatus };
