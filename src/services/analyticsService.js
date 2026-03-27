'use strict';

const store = require('../data/store');

async function getSellerDashboard(sellerId) {
  const orders   = store.findAll('orders',   { filter: { sellerId } });
  const products = store.findAll('products', { filter: { sellerId } });
  const reviews  = store.query('reviews', r =>
    products.some(p => p.id === r.productId) && r.status === 'published'
  );

  const revenue    = orders.filter(o => o.payment?.status === 'paid').reduce((s, o) => s + (o.pricing?.total ?? 0), 0);
  const avgRating  = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const statusCounts = {};
  for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;

  return {
    summary: {
      totalRevenue:  parseFloat(revenue.toFixed(2)),
      totalOrders:   orders.length,
      totalProducts: products.length,
      totalReviews:  reviews.length,
      averageRating: parseFloat(avgRating.toFixed(2)),
    },
    ordersByStatus: statusCounts,
    topProducts: [...products]
      .sort((a, b) => (b.ratings?.count ?? 0) - (a.ratings?.count ?? 0))
      .slice(0, 5)
      .map(p => ({ id: p.id, name: p.name, views: p.views, salesCount: p.ratings?.count ?? 0 })),
    recentOrders: orders
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10)
      .map(o => ({ id: o.id, orderNumber: o.orderNumber, total: o.pricing?.total, status: o.status, createdAt: o.createdAt })),
  };
}

module.exports = { getSellerDashboard };
