'use strict';

/**
 * src/transformers/orderTransformer.js
 *
 * Order shapes per API version.
 *
 * v1: Flat totalPrice, products array of ids, simple status
 * v2: lineItems with snapshots, pricing object, fulfillment object
 * v3: Same as v2 plus HATEOAS links and history
 */

function toV1(order) {
  return {
    id:            order.id,
    userId:        order.buyerId,
    // v1 used a flat products array of product IDs
    products:      (order.lineItems || []).map(li => li.productId),
    // v1 used totalPrice (flat number)
    totalPrice:    order.pricing?.total ?? 0,
    status:        order.status,
    // v1 had shippingAddress at top level
    shippingAddress: order.fulfillment?.shippingAddress ?? null,
    createdAt:     order.createdAt,
  };
}

function toV2(order) {
  return {
    id:          order.id,
    orderNumber: order.orderNumber,
    buyerId:     order.buyerId,
    sellerId:    order.sellerId,
    lineItems:   (order.lineItems || []).map(li => ({
      productId:       li.productId,
      productSnapshot: li.productSnapshot,
      variantId:       li.variantId ?? null,
      quantity:        li.quantity,
      unitPrice:       li.unitPrice,
      subtotal:        li.subtotal,
    })),
    pricing: {
      subtotal: order.pricing?.subtotal  ?? 0,
      discount: order.pricing?.discount  ?? 0,
      tax:      order.pricing?.tax       ?? 0,
      shipping: order.pricing?.shipping  ?? 0,
      total:    order.pricing?.total     ?? 0,
      currency: order.pricing?.currency  ?? 'USD',
    },
    status:     order.status,
    payment: {
      method:        order.payment?.method,
      status:        order.payment?.status,
      transactionId: order.payment?.transactionId,
      paidAt:        order.payment?.paidAt,
    },
    fulfillment: {
      shippingAddress:   order.fulfillment?.shippingAddress,
      carrier:           order.fulfillment?.carrier,
      trackingNumber:    order.fulfillment?.trackingNumber,
      shippedAt:         order.fulfillment?.shippedAt,
      estimatedDelivery: order.fulfillment?.estimatedDelivery,
      deliveredAt:       order.fulfillment?.deliveredAt,
    },
    notes:     order.notes,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

function toV3(order) {
  return {
    ...toV2(order),
    history:  order.history || [],
    metadata: { source: order.metadata?.source ?? 'web' },
    _links: {
      self:    { href: `/api/v3/orders/${order.id}` },
      buyer:   { href: `/api/v3/users/${order.buyerId}` },
      seller:  { href: `/api/v3/users/${order.sellerId}` },
    },
  };
}

function manyToV1(orders) { return orders.map(toV1); }
function manyToV2(orders) { return orders.map(toV2); }
function manyToV3(orders) { return orders.map(toV3); }

module.exports = { toV1, toV2, toV3, manyToV1, manyToV2, manyToV3 };
