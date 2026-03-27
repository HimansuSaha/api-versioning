'use strict';

/**
 * src/transformers/userTransformer.js
 *
 * Strips sensitive fields (passwordHash) and shapes user data per API version.
 * NEVER expose passwordHash or security metadata to API consumers.
 */

function toV1(user) {
  return {
    id:        user.id,
    name:      `${user.profile?.firstName ?? ''} ${user.profile?.lastName ?? ''}`.trim() || user.username,
    email:     user.email,
    phone:     user.phone,
    // v1 flattens address to single object
    address:   user.addresses?.[0] ? {
      street:  user.addresses[0].street,
      city:    user.addresses[0].city,
      state:   user.addresses[0].state,
      country: user.addresses[0].country,
      zipCode: user.addresses[0].zipCode,
    } : null,
    role:      user.role,
    createdAt: user.createdAt,
    // v1 included seller info at top level for sellers
    ...(user.role === 'seller' ? { shopName: user.seller?.shopName } : {}),
  };
}

function toV2(user) {
  return {
    id:       user.id,
    username: user.username,
    email:    user.email,
    profile:  {
      firstName: user.profile?.firstName,
      lastName:  user.profile?.lastName,
      avatar:    user.profile?.avatar,
      bio:       user.profile?.bio,
      website:   user.profile?.website,
    },
    phone:     user.phone,
    addresses: (user.addresses || []).map(a => ({
      id:        a.id,
      type:      a.type,
      street:    a.street,
      city:      a.city,
      state:     a.state,
      country:   a.country,
      zipCode:   a.zipCode,
      isDefault: a.isDefault,
    })),
    role:   user.role,
    seller: user.role === 'seller' ? {
      shopName:        user.seller?.shopName,
      shopDescription: user.seller?.shopDescription,
      rating:          user.seller?.rating,
      totalSales:      user.seller?.totalSales,
    } : undefined,
    preferences: user.preferences,
    createdAt:   user.createdAt,
    updatedAt:   user.updatedAt,
  };
}

function toV3(user) {
  const base = toV2(user);
  return {
    ...base,
    // v3 adds HATEOAS links
    _links: {
      self:     { href: `/api/v3/users/${user.id}` },
      orders:   { href: `/api/v3/users/${user.id}/orders` },
      reviews:  { href: `/api/v3/users/${user.id}/reviews` },
    },
  };
}

function manyToV1(users) { return users.map(toV1); }
function manyToV2(users) { return users.map(toV2); }
function manyToV3(users) { return users.map(toV3); }

module.exports = { toV1, toV2, toV3, manyToV1, manyToV2, manyToV3 };
