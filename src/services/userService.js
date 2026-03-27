'use strict';

const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const store  = require('../data/store');
const { AppError } = require('../middleware/errorHandler');
const { generateToken } = require('../middleware/auth');

const SALT_ROUNDS = 10;

async function register(data) {
  const existing = store.findOne('users', { email: data.email }) ||
                   store.findOne('users', { username: data.username });
  if (existing) {
    throw AppError('A user with that email or username already exists.', { status: 409, code: 'CONFLICT' });
  }
  const id  = uuidv4();
  const now = new Date().toISOString();
  const user = {
    id,
    username:     data.username,
    email:        data.email,
    passwordHash: await bcrypt.hash(data.password, SALT_ROUNDS),
    role:         data.role || 'buyer',
    profile: {
      firstName: data.firstName,
      lastName:  data.lastName,
      avatar:    `https://ui-avatars.com/api/?name=${encodeURIComponent(data.firstName + '+' + data.lastName)}&background=random`,
      bio:       '',
      website:   '',
    },
    phone:       data.phone || '',
    addresses:   [],
    seller:      data.role === 'seller' ? { shopName: data.username, shopDescription: '', rating: 0, totalSales: 0, joinedAt: now } : undefined,
    preferences: { currency: 'USD', language: 'en', notifications: true },
    metadata:    { lastLogin: now, loginCount: 0, ipAddress: '' },
    createdAt:   now,
    updatedAt:   now,
  };
  store.create('users', id, user);
  const token = generateToken(user);
  return { user, token };
}

async function login(email, password) {
  const user = store.findOne('users', { email });
  if (!user) throw AppError('Invalid email or password.', { status: 401, code: 'UNAUTHORIZED' });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw AppError('Invalid email or password.', { status: 401, code: 'UNAUTHORIZED' });

  store.update('users', user.id, {
    metadata: { ...user.metadata, lastLogin: new Date().toISOString(), loginCount: (user.metadata?.loginCount || 0) + 1 },
  });
  const token = generateToken(user);
  return { user, token };
}

async function getUserById(id) {
  const user = store.findById('users', id);
  if (!user) throw AppError(`User with id "${id}" not found.`, { status: 404, code: 'NOT_FOUND' });
  return user;
}

async function updateProfile(id, patch) {
  const user = await getUserById(id);
  const updated = store.update('users', id, {
    profile: { ...user.profile, ...patch.profile },
    phone:   patch.phone ?? user.phone,
    preferences: patch.preferences ? { ...user.preferences, ...patch.preferences } : user.preferences,
    updatedAt: new Date().toISOString(),
  });
  return updated;
}

async function listUsers(query = {}) {
  const filter = {};
  if (query.role) filter.role = query.role;
  return store.findAll('users', { filter });
}

module.exports = { register, login, getUserById, updateProfile, listUsers };
