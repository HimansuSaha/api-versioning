'use strict';

/**
 * src/data/seed.js
 *
 * Seeds the in-memory store with realistic demo data.
 * Passwords are hashed with bcrypt at runtime and generated locally unless
 * the operator explicitly provides them through environment variables.
 */

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const store  = require('./store');
const config = require('../config');
const logger = require('../config/logger');

const SALT_ROUNDS = 10;
let generatedSeedPasswords = null;

function buildSeedPasswords() {
  if (generatedSeedPasswords) return generatedSeedPasswords;
  generatedSeedPasswords = {
    admin:  process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url'),
    seller: process.env.SEED_SELLER_PASSWORD || crypto.randomBytes(9).toString('base64url'),
    buyer:  process.env.SEED_BUYER_PASSWORD || crypto.randomBytes(9).toString('base64url'),
  };
  return generatedSeedPasswords;
}

// ── Stable IDs for cross-reference ──────────────────────────────
const IDS = {
  users: {
    admin:   'usr_admin_001',
    alice:   'usr_alice_002',
    bob:     'usr_bob_003',
    charlie: 'usr_charlie_004',
    diana:   'usr_diana_005',
  },
  products: {
    macbook:   'prod_macbook_001',
    iphone:    'prod_iphone_002',
    headphones:'prod_headphones_003',
    watch:     'prod_watch_004',
    keyboard:  'prod_keyboard_005',
    monitor:   'prod_monitor_006',
    tablet:    'prod_tablet_007',
    camera:    'prod_camera_008',
    speaker:   'prod_speaker_009',
    drone:     'prod_drone_010',
  },
};

async function seedUsers() {
  const now = new Date().toISOString();
  const passwords = buildSeedPasswords();

  const users = [
    {
      id:           IDS.users.admin,
      username:     'admin',
      email:        'admin@shopstream.example',
      passwordHash: await bcrypt.hash(passwords.admin, SALT_ROUNDS),
      role:         'admin',
      profile: {
        firstName: 'System',
        lastName:  'Admin',
        avatar:    'https://ui-avatars.com/api/?name=System+Admin&background=e74c3c&color=fff',
        bio:       'Platform administrator',
        website:   'https://shopstream.example',
      },
      phone: '+1-555-000-0001',
      addresses: [],
      preferences: { currency: 'USD', language: 'en', notifications: true },
      metadata: { lastLogin: now, loginCount: 42, ipAddress: '127.0.0.1' },
      createdAt: '2023-01-01T00:00:00.000Z',
      updatedAt: now,
    },
    {
      id:           IDS.users.alice,
      username:     'alice_shop',
      email:        'alice@shopstream.example',
      passwordHash: await bcrypt.hash(passwords.seller, SALT_ROUNDS),
      role:         'seller',
      profile: {
        firstName: 'Alice',
        lastName:  'Chen',
        avatar:    'https://ui-avatars.com/api/?name=Alice+Chen&background=3498db&color=fff',
        bio:       'Premium tech gadgets curator. Fast shipping. 5-star rated.',
        website:   'https://alicestech.example',
      },
      phone: '+1-555-100-0001',
      addresses: [
        {
          id: uuidv4(), type: 'shipping', street: '123 Tech Avenue',
          city: 'San Francisco', state: 'CA', country: 'US',
          zipCode: '94105', isDefault: true,
        },
      ],
      seller: {
        shopName:        "Alice's Tech Emporium",
        shopDescription: 'Curated tech gadgets with same-day dispatch.',
        rating:          4.9,
        totalSales:      1847,
        joinedAt:        '2023-02-15T00:00:00.000Z',
      },
      preferences: { currency: 'USD', language: 'en', notifications: true },
      metadata: { lastLogin: now, loginCount: 320, ipAddress: '10.0.0.1' },
      createdAt: '2023-02-15T00:00:00.000Z',
      updatedAt: now,
    },
    {
      id:           IDS.users.bob,
      username:     'bob_buyer',
      email:        'bob@shopstream.example',
      passwordHash: await bcrypt.hash(passwords.buyer, SALT_ROUNDS),
      role:         'buyer',
      profile: {
        firstName: 'Bob',
        lastName:  'Martinez',
        avatar:    'https://ui-avatars.com/api/?name=Bob+Martinez&background=2ecc71&color=fff',
        bio:       'Tech enthusiast and early adopter.',
        website:   '',
      },
      phone: '+1-555-200-0001',
      addresses: [
        {
          id: uuidv4(), type: 'billing', street: '456 Oak Street',
          city: 'Austin', state: 'TX', country: 'US',
          zipCode: '78701', isDefault: true,
        },
        {
          id: uuidv4(), type: 'shipping', street: '789 Pine Road',
          city: 'Austin', state: 'TX', country: 'US',
          zipCode: '78702', isDefault: false,
        },
      ],
      preferences: { currency: 'USD', language: 'en', notifications: false },
      metadata: { lastLogin: now, loginCount: 87, ipAddress: '10.0.0.2' },
      createdAt: '2023-03-20T00:00:00.000Z',
      updatedAt: now,
    },
    {
      id:           IDS.users.charlie,
      username:     'charlie_tech',
      email:        'charlie@shopstream.example',
      passwordHash: await bcrypt.hash(passwords.seller, SALT_ROUNDS),
      role:         'seller',
      profile: {
        firstName: 'Charlie',
        lastName:  'Kim',
        avatar:    'https://ui-avatars.com/api/?name=Charlie+Kim&background=9b59b6&color=fff',
        bio:       'Professional photography & audio equipment.',
        website:   'https://charlievisuals.example',
      },
      phone: '+1-555-300-0001',
      addresses: [],
      seller: {
        shopName:        "Charlie's Visual Pro",
        shopDescription: 'Professional-grade cameras, drones and audio.',
        rating:          4.7,
        totalSales:      623,
        joinedAt:        '2023-05-10T00:00:00.000Z',
      },
      preferences: { currency: 'USD', language: 'en', notifications: true },
      metadata: { lastLogin: now, loginCount: 150, ipAddress: '10.0.0.3' },
      createdAt: '2023-05-10T00:00:00.000Z',
      updatedAt: now,
    },
    {
      id:           IDS.users.diana,
      username:     'diana_dev',
      email:        'diana@shopstream.example',
      passwordHash: await bcrypt.hash(passwords.buyer, SALT_ROUNDS),
      role:         'buyer',
      profile: {
        firstName: 'Diana',
        lastName:  'Patel',
        avatar:    'https://ui-avatars.com/api/?name=Diana+Patel&background=e67e22&color=fff',
        bio:       'Software engineer. Productivity gear collector.',
        website:   '',
      },
      phone: '+1-555-400-0001',
      addresses: [
        {
          id: uuidv4(), type: 'shipping', street: '321 Maple Lane',
          city: 'Seattle', state: 'WA', country: 'US',
          zipCode: '98101', isDefault: true,
        },
      ],
      preferences: { currency: 'USD', language: 'en', notifications: true },
      metadata: { lastLogin: now, loginCount: 44, ipAddress: '10.0.0.4' },
      createdAt: '2023-07-01T00:00:00.000Z',
      updatedAt: now,
    },
  ];

  for (const user of users) {
    store.create('users', user.id, user);
  }
  logger.info(`Seeded ${users.length} users`);
}

async function seedProducts() {
  const now = new Date().toISOString();

  const products = [
    {
      id:       IDS.products.macbook,
      sellerId: IDS.users.alice,
      name:     'ProBook Ultra 16" Laptop',
      slug:     'probook-ultra-16-laptop',
      description: 'The ProBook Ultra 16" redefines professional computing. Featuring an M3 Pro chip delivering up to 22-core GPU performance, a stunning Liquid Retina XDR display with 3456x2234 resolution and ProMotion technology up to 120Hz. With 22-hour battery life, advanced thermal architecture, and MagSafe charging, this is the ultimate workstation for creative professionals and engineers.',
      shortDescription: 'M3 Pro chip, 16" Retina XDR display, 22-hour battery – built for professionals.',
      pricing: { base: 2499.00, sale: 2299.00, currency: 'USD', compareAt: 2799.00 },
      category: { id: 'cat_laptops', name: 'Laptops', path: ['Electronics', 'Computers', 'Laptops'] },
      inventory: { sku: 'PBU-16-M3PRO-32GB', quantity: 47, warehouse: 'WH-SFO-01', lowStockThreshold: 5, trackInventory: true },
      variants: [
        { id: uuidv4(), name: '32GB / 512GB', sku: 'PBU-16-32-512', price: 2299.00, inventory: 20, attributes: { ram: '32GB', storage: '512GB', color: 'Space Black' } },
        { id: uuidv4(), name: '64GB / 1TB',   sku: 'PBU-16-64-1TB', price: 2899.00, inventory: 15, attributes: { ram: '64GB', storage: '1TB',   color: 'Silver'      } },
        { id: uuidv4(), name: '96GB / 2TB',   sku: 'PBU-16-96-2TB', price: 3499.00, inventory: 12, attributes: { ram: '96GB', storage: '2TB',   color: 'Space Black' } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/probook-ultra-16-front.jpg',    alt: 'ProBook Ultra 16 front view',   isPrimary: true,  type: 'image' },
        { id: uuidv4(), url: 'https://images.shopstream.example/probook-ultra-16-side.jpg',     alt: 'ProBook Ultra 16 side profile', isPrimary: false, type: 'image' },
        { id: uuidv4(), url: 'https://images.shopstream.example/probook-ultra-16-keyboard.jpg', alt: 'ProBook Ultra 16 keyboard',     isPrimary: false, type: 'image' },
      ],
      tags: ['laptop', 'professional', 'M3', 'ultrabook', 'apple-alternative'],
      seo: { title: 'ProBook Ultra 16" Laptop – M3 Pro | ShopStream', description: 'Buy the ProBook Ultra 16" laptop with M3 Pro chip. 22hr battery, Retina XDR display. Free shipping.', keywords: ['pro laptop', 'ultrabook', 'M3 Pro', 'professional laptop'] },
      shipping: { weight: 2.14, dimensions: { length: 35.6, width: 24.8, height: 1.68 }, freeShipping: true, estimatedDays: 2 },
      ratings: { average: 4.8, count: 312, distribution: { 1: 3, 2: 5, 3: 12, 4: 78, 5: 214 } },
      status: 'active', featured: true, views: 15420,
      createdAt: '2023-09-01T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.iphone,
      sellerId: IDS.users.alice,
      name:     'NexPhone 15 Pro Max',
      slug:     'nexphone-15-pro-max',
      description: 'Experience the pinnacle of smartphone engineering. The NexPhone 15 Pro Max features a titanium frame, ProMotion 6.7" Super AMOLED display (2778x1284, 460ppi), and our revolutionary NX3 chip capable of desktop-class performance. The 200MP camera system with AI-powered computational photography captures photos and 8K ProRes video professionally. 5G connectivity, USB 3.2 Gen 2, and a 4,900mAh battery with 45W fast charging complete this package.',
      shortDescription: 'Titanium frame, 200MP camera, NX3 chip, 6.7" ProMotion display.',
      pricing: { base: 1299.00, sale: null, currency: 'USD', compareAt: 1399.00 },
      category: { id: 'cat_phones', name: 'Smartphones', path: ['Electronics', 'Mobile', 'Smartphones'] },
      inventory: { sku: 'NXP-15-PRO-MAX', quantity: 234, warehouse: 'WH-SFO-01', lowStockThreshold: 10, trackInventory: true },
      variants: [
        { id: uuidv4(), name: '256GB – Natural Titanium', sku: 'NXP-15-256-NT', price: 1299.00, inventory: 80, attributes: { storage: '256GB', color: 'Natural Titanium' } },
        { id: uuidv4(), name: '512GB – Black Titanium',   sku: 'NXP-15-512-BT', price: 1499.00, inventory: 90, attributes: { storage: '512GB', color: 'Black Titanium'   } },
        { id: uuidv4(), name: '1TB – White Titanium',     sku: 'NXP-15-1TB-WT', price: 1699.00, inventory: 64, attributes: { storage: '1TB',   color: 'White Titanium'   } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/nexphone-15-pro.jpg',      alt: 'NexPhone 15 Pro Max', isPrimary: true,  type: 'image' },
        { id: uuidv4(), url: 'https://images.shopstream.example/nexphone-15-camera.jpg',   alt: 'Camera system',       isPrimary: false, type: 'image' },
      ],
      tags: ['smartphone', '5G', 'flagship', 'pro-camera', 'titanium'],
      seo: { title: 'NexPhone 15 Pro Max | ShopStream', description: '200MP camera, NX3 chip smartphone. Titanium build. Free 2-day shipping.', keywords: ['flagship phone', 'pro smartphone', '200MP camera'] },
      shipping: { weight: 0.240, dimensions: { length: 16.0, width: 7.7, height: 0.83 }, freeShipping: true, estimatedDays: 1 },
      ratings: { average: 4.7, count: 891, distribution: { 1: 8, 2: 15, 3: 45, 4: 210, 5: 613 } },
      status: 'active', featured: true, views: 42300,
      createdAt: '2023-09-15T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.headphones,
      sellerId: IDS.users.alice,
      name:     'SonicWave Pro ANC Headphones',
      slug:     'sonicwave-pro-anc-headphones',
      description: 'Studio-quality sound with 40mm titanium-coated drivers and industry-leading adaptive noise cancellation. The SonicWave Pro uses AI to continuously analyze your auditory environment at 48,000 samples/sec, dynamically adjusting ANC intensity. Features include: Transparency mode, Spatial Audio, 30-hour battery, quick charge (15min → 5hrs), USB-C lossless audio, and premium protein leather ear cups with memory foam padding.',
      shortDescription: 'AI adaptive ANC, 30hr battery, studio-quality 40mm titanium drivers.',
      pricing: { base: 449.00, sale: 379.00, currency: 'USD', compareAt: 499.00 },
      category: { id: 'cat_audio', name: 'Headphones', path: ['Electronics', 'Audio', 'Headphones'] },
      inventory: { sku: 'SW-PRO-ANC-BLK', quantity: 89, warehouse: 'WH-SFO-01', lowStockThreshold: 10, trackInventory: true },
      variants: [
        { id: uuidv4(), name: 'Midnight Black', sku: 'SW-PRO-ANC-BLK', price: 379.00, inventory: 45, attributes: { color: 'Midnight Black' } },
        { id: uuidv4(), name: 'Pearl White',    sku: 'SW-PRO-ANC-WHT', price: 379.00, inventory: 30, attributes: { color: 'Pearl White'    } },
        { id: uuidv4(), name: 'Space Silver',   sku: 'SW-PRO-ANC-SLV', price: 399.00, inventory: 14, attributes: { color: 'Space Silver'   } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/sonicwave-pro-black.jpg', alt: 'SonicWave Pro ANC', isPrimary: true, type: 'image' },
      ],
      tags: ['headphones', 'ANC', 'wireless', 'noise-cancelling', 'premium-audio'],
      seo: { title: 'SonicWave Pro ANC Headphones | ShopStream', description: 'Best ANC headphones with 30hr battery and studio sound. Ships in 1 business day.', keywords: ['ANC headphones', 'noise cancelling', 'wireless headphones'] },
      shipping: { weight: 0.385, dimensions: { length: 18.5, width: 16.0, height: 9.0 }, freeShipping: true, estimatedDays: 2 },
      ratings: { average: 4.6, count: 543, distribution: { 1: 5, 2: 18, 3: 40, 4: 180, 5: 300 } },
      status: 'active', featured: false, views: 22100,
      createdAt: '2023-10-01T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.watch,
      sellerId: IDS.users.alice,
      name:     'SmartTime Pro Series 9',
      slug:     'smarttime-pro-series-9',
      description: 'Advanced health & fitness tracking meets premium smartwatch design. SmartTime Pro Series 9 features: ECG & Blood Oxygen monitoring, always-on LTPO OLED display (Always On 60Hz, interactive 300Hz), dual-frequency GPS, 18-hour battery with fast charging, and crash/fall detection. Water resistant to 50m. Compatible with iOS and Android. New: Blood Glucose monitoring and advanced sleep analysis with sleep stages tracking.',
      shortDescription: 'ECG, Blood O2, Blood Glucose, dual-GPS, 18hr battery smartwatch.',
      pricing: { base: 599.00, sale: 549.00, currency: 'USD', compareAt: 649.00 },
      category: { id: 'cat_wearables', name: 'Smartwatches', path: ['Electronics', 'Wearables', 'Smartwatches'] },
      inventory: { sku: 'STP-S9-45-BLK', quantity: 156, warehouse: 'WH-SFO-01', lowStockThreshold: 15, trackInventory: true },
      variants: [
        { id: uuidv4(), name: '41mm – Starlight', sku: 'STP-S9-41-STL', price: 499.00, inventory: 60, attributes: { size: '41mm', color: 'Starlight' } },
        { id: uuidv4(), name: '45mm – Midnight',  sku: 'STP-S9-45-MID', price: 549.00, inventory: 55, attributes: { size: '45mm', color: 'Midnight'  } },
        { id: uuidv4(), name: '45mm – Red',       sku: 'STP-S9-45-RED', price: 549.00, inventory: 41, attributes: { size: '45mm', color: 'Red'       } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/smarttime-pro-s9.jpg', alt: 'SmartTime Pro Series 9', isPrimary: true, type: 'image' },
      ],
      tags: ['smartwatch', 'health', 'fitness', 'ECG', 'GPS', 'wearable'],
      seo: { title: 'SmartTime Pro Series 9 Smartwatch | ShopStream', description: 'Health monitoring smartwatch with ECG, Blood Glucose & dual GPS. Free shipping.', keywords: ['smartwatch', 'health watch', 'ECG watch'] },
      shipping: { weight: 0.075, dimensions: { length: 5.0, width: 4.5, height: 1.2 }, freeShipping: true, estimatedDays: 2 },
      ratings: { average: 4.5, count: 278, distribution: { 1: 4, 2: 10, 3: 34, 4: 90, 5: 140 } },
      status: 'active', featured: false, views: 18900,
      createdAt: '2023-10-15T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.keyboard,
      sellerId: IDS.users.alice,
      name:     'TypeMaster Pro Mechanical Keyboard',
      slug:     'typemaster-pro-mechanical-keyboard',
      description: 'The TypeMaster Pro is engineered for developers and power users who demand precision, durability, and customization. Features Gateron G Pro 3.0 mechanical switches (rated 100M keystrokes), 8000Hz polling rate for near-zero input lag, per-key RGB illumination with 16.8M colors, hot-swap switch sockets (no soldering), aluminium top plate, and full N-Key rollover. Includes a programmable macro engine with 6 dedicated macro keys and onboard memory for 5 profiles.',
      shortDescription: 'Gateron switches, 8000Hz polling, hot-swap, per-key RGB, programmable macros.',
      pricing: { base: 189.00, sale: null, currency: 'USD', compareAt: 219.00 },
      category: { id: 'cat_peripherals', name: 'Keyboards', path: ['Electronics', 'Peripherals', 'Keyboards'] },
      inventory: { sku: 'TMP-PRO-TKL-RED', quantity: 312, warehouse: 'WH-NYC-01', lowStockThreshold: 20, trackInventory: true },
      variants: [
        { id: uuidv4(), name: 'Red Switches – Tenkeyless', sku: 'TMP-PRO-TKL-RED', price: 189.00, inventory: 120, attributes: { switches: 'Red', layout: 'TKL' } },
        { id: uuidv4(), name: 'Blue Switches – Full-size',  sku: 'TMP-PRO-FULL-BLU', price: 199.00, inventory: 100, attributes: { switches: 'Blue', layout: 'Full' } },
        { id: uuidv4(), name: 'Brown Switches – 65%',       sku: 'TMP-PRO-65-BRN',  price: 179.00, inventory: 92,  attributes: { switches: 'Brown', layout: '65%' } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/typemaster-pro-tkl.jpg', alt: 'TypeMaster Pro TKL', isPrimary: true, type: 'image' },
      ],
      tags: ['keyboard', 'mechanical', 'gaming', 'developer', 'RGB', 'hot-swap'],
      seo: { title: 'TypeMaster Pro Mechanical Keyboard | ShopStream', description: 'Premium mechanical keyboard with hot-swap switches and 8000Hz polling. Free shipping.', keywords: ['mechanical keyboard', 'gaming keyboard', 'programmable keyboard'] },
      shipping: { weight: 1.02, dimensions: { length: 36.0, width: 13.0, height: 4.0 }, freeShipping: false, estimatedDays: 3 },
      ratings: { average: 4.7, count: 445, distribution: { 1: 3, 2: 8, 3: 24, 4: 100, 5: 310 } },
      status: 'active', featured: false, views: 31200,
      createdAt: '2023-08-01T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.monitor,
      sellerId: IDS.users.alice,
      name:     'VisionPro 32" 4K OLED Monitor',
      slug:     'visionpro-32-4k-oled-monitor',
      description: 'Award-winning 32" OLED display for professionals and gamers. The VisionPro delivers perfect blacks, infinite contrast ratio, and factory-calibrated Delta E < 1 colour accuracy. 3840x2160 resolution at 240Hz, 0.03ms response time, 600 nits HDR1000, covering 99% DCI-P3 and 99% Adobe RGB colour spaces. Features include: USB-C 90W PD, built-in KVM switch, height/tilt/swivel/pivot adjustment, and integrated USB hub.',
      shortDescription: '32" OLED, 4K 240Hz, 0.03ms, 99% DCI-P3, USB-C 90W – perfect blacks.',
      pricing: { base: 1299.00, sale: 1149.00, currency: 'USD', compareAt: 1499.00 },
      category: { id: 'cat_monitors', name: 'Monitors', path: ['Electronics', 'Displays', 'Monitors'] },
      inventory: { sku: 'VP-32-4K-OLED', quantity: 28, warehouse: 'WH-NYC-01', lowStockThreshold: 5, trackInventory: true },
      variants: [],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/visionpro-32-oled.jpg', alt: 'VisionPro 32" OLED', isPrimary: true, type: 'image' },
      ],
      tags: ['monitor', 'OLED', '4K', 'UHD', '240Hz', 'professional-display'],
      seo: { title: 'VisionPro 32" 4K OLED 240Hz Monitor | ShopStream', description: 'Professional 32-inch OLED monitor with 4K 240Hz and perfect colour accuracy. Shop now.', keywords: ['4K monitor', 'OLED monitor', 'professional monitor', '240Hz'] },
      shipping: { weight: 8.4, dimensions: { length: 74.0, width: 55.0, height: 15.0 }, freeShipping: true, estimatedDays: 4 },
      ratings: { average: 4.9, count: 189, distribution: { 1: 1, 2: 2, 3: 6, 4: 30, 5: 150 } },
      status: 'active', featured: true, views: 28700,
      createdAt: '2023-11-01T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.tablet,
      sellerId: IDS.users.alice,
      name:     'TabPro 13" Ultra',
      slug:     'tabpro-13-ultra',
      description: 'The most powerful tablet ever created. TabPro 13" Ultra is powered by our latest M4 chip with a 12-core CPU and 20-core GPU. Features an Ultra Retina XDR OLED display with tandem OLED technology (1000 nit SDR, 1600 nit HDR), 2604x2752 resolution, ProMotion 120Hz, and nano-texture glass option. 16GB unified memory standard. Supports the latest Pencil Pro with squeeze, double-tap, and Apple Intelligence integration.',
      shortDescription: 'M4 chip, 13" tandem OLED 120Hz, 16GB RAM – the most powerful tablet.',
      pricing: { base: 1399.00, sale: null, currency: 'USD', compareAt: null },
      category: { id: 'cat_tablets', name: 'Tablets', path: ['Electronics', 'Computers', 'Tablets'] },
      inventory: { sku: 'TP-13-ULTRA-M4-16GB', quantity: 73, warehouse: 'WH-SFO-01', lowStockThreshold: 10, trackInventory: true },
      variants: [
        { id: uuidv4(), name: '16GB / 256GB – Silver',  sku: 'TP-13-16-256-SLV', price: 1399.00, inventory: 25, attributes: { ram: '16GB', storage: '256GB', color: 'Silver'  } },
        { id: uuidv4(), name: '16GB / 512GB – Space Black', sku: 'TP-13-16-512-BLK', price: 1599.00, inventory: 30, attributes: { ram: '16GB', storage: '512GB', color: 'Space Black' } },
        { id: uuidv4(), name: '32GB / 1TB – Silver',    sku: 'TP-13-32-1TB-SLV',  price: 1999.00, inventory: 18, attributes: { ram: '32GB', storage: '1TB',   color: 'Silver'  } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/tabpro-13-ultra.jpg', alt: 'TabPro 13 Ultra', isPrimary: true, type: 'image' },
      ],
      tags: ['tablet', 'iPad-alternative', 'M4', 'OLED', 'productivity'],
      seo: { title: 'TabPro 13" Ultra Tablet – M4 | ShopStream', description: 'Most powerful tablet with M4 chip and 13" OLED display. Free 2-day shipping.', keywords: ['tablet', 'pro tablet', 'M4 tablet', 'OLED tablet'] },
      shipping: { weight: 0.579, dimensions: { length: 28.1, width: 21.5, height: 0.51 }, freeShipping: true, estimatedDays: 2 },
      ratings: { average: 4.8, count: 97, distribution: { 1: 1, 2: 1, 3: 5, 4: 20, 5: 70 } },
      status: 'active', featured: false, views: 14300,
      createdAt: '2023-12-01T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.camera,
      sellerId: IDS.users.charlie,
      name:     'PixelPro Mirrorless Camera Alpha 7V',
      slug:     'pixelpro-mirrorless-alpha-7v',
      description: 'Full-frame mirrorless camera redefining professional photography. The Alpha 7V boasts a 61MP back-illuminated Exmor R CMOS sensor (full-frame, 35.7x23.8mm), 759-point phase-detection AF covering 94% of frame, 8K/30p and 4K/120p video capability, 10fps continuous shooting, 15-stop dynamic range, and in-body 5-axis image stabilisation (8 stops). Dual CFexpress Type B card slots. Full weather-sealing with magnesium alloy body.',
      shortDescription: '61MP full-frame, 8K video, 759-point AF, dual CFexpress slots, weather-sealed.',
      pricing: { base: 3499.00, sale: 3199.00, currency: 'USD', compareAt: 3799.00 },
      category: { id: 'cat_cameras', name: 'Mirrorless Cameras', path: ['Electronics', 'Photography', 'Mirrorless Cameras'] },
      inventory: { sku: 'PP-A7V-BODY', quantity: 34, warehouse: 'WH-LAX-01', lowStockThreshold: 3, trackInventory: true },
      variants: [
        { id: uuidv4(), name: 'Body Only', sku: 'PP-A7V-BODY', price: 3199.00, inventory: 20, attributes: { kit: 'Body Only' } },
        { id: uuidv4(), name: 'Kit – 24-70mm f/2.8', sku: 'PP-A7V-KIT-2470', price: 4499.00, inventory: 14, attributes: { kit: '24-70mm f/2.8 Kit' } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/pixelpro-alpha7v.jpg', alt: 'PixelPro Alpha 7V', isPrimary: true, type: 'image' },
      ],
      tags: ['camera', 'mirrorless', 'full-frame', '61MP', 'pro-photo', '8K-video'],
      seo: { title: 'PixelPro Alpha 7V Mirrorless Camera | ShopStream', description: 'Professional 61MP full-frame mirrorless with 8K video. Shop camera bodies and kits.', keywords: ['mirrorless camera', 'full-frame camera', 'professional camera'] },
      shipping: { weight: 0.910, dimensions: { length: 14.0, width: 11.5, height: 8.5 }, freeShipping: true, estimatedDays: 2 },
      ratings: { average: 4.9, count: 67, distribution: { 1: 0, 2: 1, 3: 2, 4: 10, 5: 54 } },
      status: 'active', featured: true, views: 9800,
      createdAt: '2024-01-10T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.speaker,
      sellerId: IDS.users.charlie,
      name:     'BassStorm 360° Wireless Speaker',
      slug:     'bassstorm-360-wireless-speaker',
      description: 'Omnidirectional room-filling sound from a compact form factor. BassStorm 360° delivers 360W peak power through 11 individual transducers with Dolby Atmos and DTS:X spatial audio. Features adaptive EQ that uses built-in mics to tune sound to your room geometry in real-time, lossless Hi-Res Audio (24-bit/192kHz via USB), aptX Lossless Bluetooth 5.3, and AirPlay 3. IPX7 water-resistant. 24-hour battery with solar charging panel on top.',
      shortDescription: '360W spatial audio, Dolby Atmos, solar charging, 24hr battery, IPX7.',
      pricing: { base: 549.00, sale: 499.00, currency: 'USD', compareAt: 599.00 },
      category: { id: 'cat_speakers', name: 'Bluetooth Speakers', path: ['Electronics', 'Audio', 'Bluetooth Speakers'] },
      inventory: { sku: 'BS-360-MID', quantity: 117, warehouse: 'WH-LAX-01', lowStockThreshold: 15, trackInventory: true },
      variants: [
        { id: uuidv4(), name: 'Slate Gray',   sku: 'BS-360-GRY', price: 499.00, inventory: 55, attributes: { color: 'Slate Gray'   } },
        { id: uuidv4(), name: 'Sand White',   sku: 'BS-360-WHT', price: 499.00, inventory: 40, attributes: { color: 'Sand White'   } },
        { id: uuidv4(), name: 'Arctic Blue',  sku: 'BS-360-BLU', price: 519.00, inventory: 22, attributes: { color: 'Arctic Blue'  } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/bassstorm-360.jpg', alt: 'BassStorm 360 Speaker', isPrimary: true, type: 'image' },
      ],
      tags: ['speaker', 'bluetooth', 'wireless', 'Dolby-Atmos', 'spatial-audio', 'solar'],
      seo: { title: 'BassStorm 360° Wireless Speaker | ShopStream', description: 'Dolby Atmos 360° speaker with solar charging and 24hr battery. Ships free.', keywords: ['360 speaker', 'bluetooth speaker', 'Dolby Atmos speaker'] },
      shipping: { weight: 2.3, dimensions: { length: 20.0, width: 20.0, height: 24.0 }, freeShipping: true, estimatedDays: 3 },
      ratings: { average: 4.5, count: 204, distribution: { 1: 2, 2: 8, 3: 24, 4: 70, 5: 100 } },
      status: 'active', featured: false, views: 16800,
      createdAt: '2024-02-01T00:00:00.000Z', updatedAt: now,
    },
    {
      id:       IDS.products.drone,
      sellerId: IDS.users.charlie,
      name:     'SkyView Pro 4K Racing Drone',
      slug:     'skyview-pro-4k-racing-drone',
      description: 'Professional-grade FPV racing drone that doubles as a cinema-quality aerial photography platform. SkyView Pro features a 1/1.3" CMOS 48MP sensor capable of shooting 4K 60fps and 1080p 240fps slow-motion. 3-axis gimbal stabilisation, 12km OcuSync 3.0 transmission with < 20ms latency, obstacle avoidance in 6 directions, and 46-minute flight time (industry-leading). Intelligent flight modes: ActiveTrack 5.0, MasterShots, QuickShots, Hyperlapse, and FPV mode.',
      shortDescription: '48MP 4K 60fps, 46min flight, 6-way obstacle avoidance, 12km range.',
      pricing: { base: 1799.00, sale: 1599.00, currency: 'USD', compareAt: 1999.00 },
      category: { id: 'cat_drones', name: 'Drones', path: ['Electronics', 'Photography', 'Drones'] },
      inventory: { sku: 'SV-PRO-4K-COMBO', quantity: 22, warehouse: 'WH-LAX-01', lowStockThreshold: 3, trackInventory: true },
      variants: [
        { id: uuidv4(), name: 'Standard Bundle',    sku: 'SV-PRO-4K-STD',   price: 1599.00, inventory: 12, attributes: { bundle: 'Standard'    } },
        { id: uuidv4(), name: 'Fly More Combo',     sku: 'SV-PRO-4K-COMBO', price: 1999.00, inventory: 10, attributes: { bundle: 'Fly More'    } },
      ],
      media: [
        { id: uuidv4(), url: 'https://images.shopstream.example/skyview-pro-drone.jpg', alt: 'SkyView Pro 4K Drone', isPrimary: true, type: 'image' },
      ],
      tags: ['drone', 'FPV', '4K-video', 'aerial-photography', 'professional', 'GPS-drone'],
      seo: { title: 'SkyView Pro 4K Drone | ShopStream', description: 'Pro aerial drone with 48MP camera, 46-min flight, ActiveTrack 5.0. Free shipping.', keywords: ['drone', 'FPV drone', '4K drone', 'aerial camera drone'] },
      shipping: { weight: 1.09, dimensions: { length: 33.0, width: 26.0, height: 12.5 }, freeShipping: true, estimatedDays: 3 },
      ratings: { average: 4.6, count: 88, distribution: { 1: 1, 2: 3, 3: 8, 4: 22, 5: 54 } },
      status: 'active', featured: false, views: 11200,
      createdAt: '2024-02-15T00:00:00.000Z', updatedAt: now,
    },
  ];

  for (const product of products) {
    store.create('products', product.id, product);
  }
  logger.info(`Seeded ${products.length} products`);
}

async function seedReviews() {
  const now = new Date().toISOString();

  const reviews = [
    {
      id:        'rev_001',
      productId: IDS.products.macbook,
      userId:    IDS.users.bob,
      orderId:   'ord_1001',
      rating:    5,
      title:     'Best laptop I have ever owned',
      body:      'Switched from a Windows workstation and the performance is night and day. The M3 Pro handles compiling our large monorepo in under a minute. Battery life is legitimately 20+ hours for my use case (mostly coding + Slack + browser). The display is breathtaking – colours are vibrant and accurate out of the box.',
      media:     [],
      helpful:   { count: 47, voters: [] },
      verified:  true,
      sellerResponse: null,
      status:    'published',
      createdAt: '2024-01-15T00:00:00.000Z',
      updatedAt: now,
    },
    {
      id:        'rev_002',
      productId: IDS.products.macbook,
      userId:    IDS.users.diana,
      orderId:   'ord_1002',
      rating:    4,
      title:     'Excellent but expensive',
      body:      'The hardware is flawless – build quality, keyboard feel, trackpad are all class-leading. Only reason for 4 stars is the price premium. If budget is not a concern: buy it without hesitation.',
      media:     [],
      helpful:   { count: 32, voters: [] },
      verified:  true,
      sellerResponse: {
        body:        'Thank you for your kind review Diana! We understand the investment – happy to offer our loyalty discount on your next purchase.',
        respondedAt: '2024-01-16T00:00:00.000Z',
      },
      status:    'published',
      createdAt: '2024-01-20T00:00:00.000Z',
      updatedAt: now,
    },
    {
      id:        'rev_003',
      productId: IDS.products.headphones,
      userId:    IDS.users.bob,
      orderId:   'ord_1003',
      rating:    5,
      title:     'ANC is leagues above the competition',
      body:      'I use these on a 3-hour commute every day. The AI-driven ANC adapts to the environment – on the subway it blocks more aggressively, during a meeting at the coffee shop it allows some ambient noise. Sound signature is warm and detailed. No listening fatigue in 8-hour sessions.',
      media:     [],
      helpful:   { count: 89, voters: [] },
      verified:  true,
      sellerResponse: null,
      status:    'published',
      createdAt: '2024-02-01T00:00:00.000Z',
      updatedAt: now,
    },
    {
      id:        'rev_004',
      productId: IDS.products.keyboard,
      userId:    IDS.users.diana,
      orderId:   'ord_1004',
      rating:    5,
      title:     'Endgame keyboard for developers',
      body:      'The hot-swap sockets let me experiment with switches without a soldering iron. Started with Browns, moved to Boba U4 silents, now rocking Gateron Oil Kings. The 8000Hz polling makes every keystroke feel instantaneous. Per-key RGB is a bonus. Build quality is impressive for the price range.',
      media:     [],
      helpful:   { count: 64, voters: [] },
      verified:  true,
      sellerResponse: null,
      status:    'published',
      createdAt: '2024-02-10T00:00:00.000Z',
      updatedAt: now,
    },
    {
      id:        'rev_005',
      productId: IDS.products.camera,
      userId:    IDS.users.bob,
      orderId:   'ord_1005',
      rating:    5,
      title:     'Worth every penny for professional work',
      body:      'I shoot commercial product photography and the 61MP sensor delivers files that can be cropped aggressively without quality loss. The real-time eye-tracking AF is uncanny – it just never misses. 8K video is useful for delivering 4K with framing flexibility in post. You will need fast CFexpress cards.',
      media:     [],
      helpful:   { count: 41, voters: [] },
      verified:  true,
      sellerResponse: null,
      status:    'published',
      createdAt: '2024-03-01T00:00:00.000Z',
      updatedAt: now,
    },
  ];

  for (const review of reviews) {
    store.create('reviews', review.id, review);
  }
  logger.info(`Seeded ${reviews.length} reviews`);
}

async function seedOrders() {
  const now = new Date().toISOString();

  const orders = [
    {
      id:          'ord_1001',
      orderNumber: 'SS-2024-001001',
      buyerId:     IDS.users.bob,
      sellerId:    IDS.users.alice,
      lineItems: [
        {
          productId: IDS.products.macbook, variantId: null,
          productSnapshot: { name: 'ProBook Ultra 16" Laptop', sku: 'PBU-16-M3PRO-32GB', image: 'https://images.shopstream.example/probook-ultra-16-front.jpg' },
          quantity: 1, unitPrice: 2299.00, subtotal: 2299.00,
        },
      ],
      pricing: { subtotal: 2299.00, discount: 0, tax: 172.43, shipping: 0, total: 2471.43, currency: 'USD' },
      status: 'delivered',
      payment: { method: 'card', status: 'paid', transactionId: 'txn_xyz_001', paidAt: '2023-12-15T14:30:00.000Z' },
      fulfillment: {
        shippingAddress: { street: '456 Oak Street', city: 'Austin', state: 'TX', country: 'US', zipCode: '78701' },
        carrier: 'FedEx', trackingNumber: 'FX-789456123', shippedAt: '2023-12-16T10:00:00.000Z',
        estimatedDelivery: '2023-12-18T00:00:00.000Z', deliveredAt: '2023-12-18T14:22:00.000Z',
      },
      notes: '',
      metadata: { ipAddress: '10.0.0.2', userAgent: 'Mozilla/5.0', source: 'web' },
      history: [
        { status: 'pending',    timestamp: '2023-12-15T14:29:00.000Z', note: 'Order placed' },
        { status: 'confirmed',  timestamp: '2023-12-15T14:30:00.000Z', note: 'Payment confirmed' },
        { status: 'processing', timestamp: '2023-12-15T16:00:00.000Z', note: 'Order being packed' },
        { status: 'shipped',    timestamp: '2023-12-16T10:00:00.000Z', note: 'Shipped via FedEx' },
        { status: 'delivered',  timestamp: '2023-12-18T14:22:00.000Z', note: 'Delivered to recipient' },
      ],
      createdAt: '2023-12-15T14:29:00.000Z', updatedAt: now,
    },
    {
      id:          'ord_1002',
      orderNumber: 'SS-2024-001002',
      buyerId:     IDS.users.diana,
      sellerId:    IDS.users.alice,
      lineItems: [
        {
          productId: IDS.products.macbook, variantId: null,
          productSnapshot: { name: 'ProBook Ultra 16" Laptop', sku: 'PBU-16-M3PRO-32GB', image: 'https://images.shopstream.example/probook-ultra-16-front.jpg' },
          quantity: 1, unitPrice: 2299.00, subtotal: 2299.00,
        },
        {
          productId: IDS.products.keyboard, variantId: null,
          productSnapshot: { name: 'TypeMaster Pro Mechanical Keyboard', sku: 'TMP-PRO-TKL-RED', image: 'https://images.shopstream.example/typemaster-pro-tkl.jpg' },
          quantity: 1, unitPrice: 189.00, subtotal: 189.00,
        },
      ],
      pricing: { subtotal: 2488.00, discount: 50.00, tax: 183.61, shipping: 0, total: 2621.61, currency: 'USD' },
      status: 'delivered',
      payment: { method: 'card', status: 'paid', transactionId: 'txn_xyz_002', paidAt: '2024-01-10T09:15:00.000Z' },
      fulfillment: {
        shippingAddress: { street: '321 Maple Lane', city: 'Seattle', state: 'WA', country: 'US', zipCode: '98101' },
        carrier: 'UPS', trackingNumber: 'UPS-456789012', shippedAt: '2024-01-11T08:00:00.000Z',
        estimatedDelivery: '2024-01-13T00:00:00.000Z', deliveredAt: '2024-01-13T11:45:00.000Z',
      },
      notes: 'Please leave at doorstep',
      metadata: { ipAddress: '10.0.0.4', userAgent: 'Mozilla/5.0', source: 'web' },
      history: [
        { status: 'pending',    timestamp: '2024-01-10T09:14:00.000Z', note: 'Order placed' },
        { status: 'confirmed',  timestamp: '2024-01-10T09:15:00.000Z', note: 'Payment confirmed' },
        { status: 'shipped',    timestamp: '2024-01-11T08:00:00.000Z', note: 'Shipped via UPS' },
        { status: 'delivered',  timestamp: '2024-01-13T11:45:00.000Z', note: 'Delivered' },
      ],
      createdAt: '2024-01-10T09:14:00.000Z', updatedAt: now,
    },
    {
      id:          'ord_1003',
      orderNumber: 'SS-2024-001003',
      buyerId:     IDS.users.bob,
      sellerId:    IDS.users.alice,
      lineItems: [
        {
          productId: IDS.products.headphones, variantId: null,
          productSnapshot: { name: 'SonicWave Pro ANC Headphones', sku: 'SW-PRO-ANC-BLK', image: 'https://images.shopstream.example/sonicwave-pro-black.jpg' },
          quantity: 1, unitPrice: 379.00, subtotal: 379.00,
        },
      ],
      pricing: { subtotal: 379.00, discount: 0, tax: 28.43, shipping: 0, total: 407.43, currency: 'USD' },
      status: 'delivered',
      payment: { method: 'paypal', status: 'paid', transactionId: 'txn_xyz_003', paidAt: '2024-01-20T16:00:00.000Z' },
      fulfillment: {
        shippingAddress: { street: '456 Oak Street', city: 'Austin', state: 'TX', country: 'US', zipCode: '78701' },
        carrier: 'USPS', trackingNumber: 'USPS-987654321', shippedAt: '2024-01-21T07:30:00.000Z',
        estimatedDelivery: '2024-01-23T00:00:00.000Z', deliveredAt: '2024-01-23T15:10:00.000Z',
      },
      notes: '',
      metadata: { ipAddress: '10.0.0.2', userAgent: 'ShopStream-Mobile/2.1', source: 'mobile' },
      history: [
        { status: 'pending',   timestamp: '2024-01-20T15:59:00.000Z', note: 'Order placed' },
        { status: 'confirmed', timestamp: '2024-01-20T16:00:00.000Z', note: 'PayPal payment confirmed' },
        { status: 'shipped',   timestamp: '2024-01-21T07:30:00.000Z', note: 'Shipped via USPS' },
        { status: 'delivered', timestamp: '2024-01-23T15:10:00.000Z', note: 'Delivered' },
      ],
      createdAt: '2024-01-20T15:59:00.000Z', updatedAt: now,
    },
    {
      id:          'ord_1004',
      orderNumber: 'SS-2024-001004',
      buyerId:     IDS.users.diana,
      sellerId:    IDS.users.alice,
      lineItems: [
        {
          productId: IDS.products.keyboard, variantId: null,
          productSnapshot: { name: 'TypeMaster Pro Mechanical Keyboard', sku: 'TMP-PRO-TKL-RED', image: '' },
          quantity: 2, unitPrice: 189.00, subtotal: 378.00,
        },
      ],
      pricing: { subtotal: 378.00, discount: 0, tax: 28.35, shipping: 9.99, total: 416.34, currency: 'USD' },
      status: 'delivered',
      payment: { method: 'card', status: 'paid', transactionId: 'txn_xyz_004', paidAt: '2024-02-05T11:00:00.000Z' },
      fulfillment: {
        shippingAddress: { street: '321 Maple Lane', city: 'Seattle', state: 'WA', country: 'US', zipCode: '98101' },
        carrier: 'FedEx', trackingNumber: 'FX-111222333', shippedAt: '2024-02-06T09:00:00.000Z',
        estimatedDelivery: '2024-02-08T00:00:00.000Z', deliveredAt: '2024-02-08T12:30:00.000Z',
      },
      notes: 'Gift wrapping please',
      metadata: { ipAddress: '10.0.0.4', userAgent: 'Mozilla/5.0', source: 'api' },
      history: [
        { status: 'pending',   timestamp: '2024-02-05T10:59:00.000Z', note: 'Order placed via API' },
        { status: 'confirmed', timestamp: '2024-02-05T11:00:00.000Z', note: 'Payment confirmed' },
        { status: 'shipped',   timestamp: '2024-02-06T09:00:00.000Z', note: 'Shipped with gift wrapping' },
        { status: 'delivered', timestamp: '2024-02-08T12:30:00.000Z', note: 'Delivered' },
      ],
      createdAt: '2024-02-05T10:59:00.000Z', updatedAt: now,
    },
    {
      id:          'ord_1005',
      orderNumber: 'SS-2024-001005',
      buyerId:     IDS.users.bob,
      sellerId:    IDS.users.charlie,
      lineItems: [
        {
          productId: IDS.products.camera, variantId: null,
          productSnapshot: { name: 'PixelPro Mirrorless Camera Alpha 7V', sku: 'PP-A7V-BODY', image: 'https://images.shopstream.example/pixelpro-alpha7v.jpg' },
          quantity: 1, unitPrice: 3199.00, subtotal: 3199.00,
        },
      ],
      pricing: { subtotal: 3199.00, discount: 150.00, tax: 227.92, shipping: 0, total: 3276.92, currency: 'USD' },
      status: 'shipped',
      payment: { method: 'card', status: 'paid', transactionId: 'txn_xyz_005', paidAt: '2024-03-01T14:00:00.000Z' },
      fulfillment: {
        shippingAddress: { street: '456 Oak Street', city: 'Austin', state: 'TX', country: 'US', zipCode: '78701' },
        carrier: 'DHL', trackingNumber: 'DHL-555666777', shippedAt: '2024-03-02T10:00:00.000Z',
        estimatedDelivery: '2024-03-04T00:00:00.000Z', deliveredAt: null,
      },
      notes: '',
      metadata: { ipAddress: '10.0.0.2', userAgent: 'Mozilla/5.0', source: 'web' },
      history: [
        { status: 'pending',    timestamp: '2024-03-01T13:59:00.000Z', note: 'Order placed' },
        { status: 'confirmed',  timestamp: '2024-03-01T14:00:00.000Z', note: 'Payment confirmed' },
        { status: 'processing', timestamp: '2024-03-01T16:00:00.000Z', note: 'Preparing shipment' },
        { status: 'shipped',    timestamp: '2024-03-02T10:00:00.000Z', note: 'Shipped via DHL' },
      ],
      createdAt: '2024-03-01T13:59:00.000Z', updatedAt: now,
    },
  ];

  for (const order of orders) {
    store.create('orders', order.id, order);
  }
  logger.info(`Seeded ${orders.length} orders`);
}

let seeded = false;

async function seedDatabase() {
  if (seeded) return;
  seeded = true;
  logger.info('Seeding in-memory database…');
  await seedUsers();
  await seedProducts();
  await seedOrders();
  await seedReviews();
  const passwords = buildSeedPasswords();
  logger.info('Local demo credentials generated for this run', {
    adminEmail: 'admin@shopstream.example',
    adminPassword: passwords.admin,
    sellerEmail: 'alice@shopstream.example',
    sellerPassword: passwords.seller,
    buyerEmail: 'bob@shopstream.example',
    buyerPassword: passwords.buyer,
  });
  logger.info('Database seeding complete');
}

module.exports = { seedDatabase, IDS };
