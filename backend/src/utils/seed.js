import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Inventory } from '../models/Inventory.js';
import { StockTransaction } from '../models/StockTransaction.js';
import { Coupon } from '../models/Coupon.js';
import { Banner } from '../models/Banner.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { slugify } from './sanitize.js';

const CATEGORIES = [
  {
    name: 'Regular Cotton Wicks',
    description: 'Pure unbleached cotton wicks for everyday home pooja and evening aarti.',
    icon: 'Flame',
    sortOrder: 1,
    image: '/images/wicks/regular.svg',
  },
  {
    name: 'Long Cotton Wicks',
    description: 'Traditional elongated cotton battis ideal for deep earthen diyas and standing brass lamps.',
    icon: 'Sparkles',
    sortOrder: 2,
    image: '/images/wicks/long.svg',
  },
  {
    name: 'Round Cotton Wicks',
    description: 'Hand-rolled gol batti with sturdy base for steady, long-lasting ghee lamp flames.',
    icon: 'Sun',
    sortOrder: 3,
    image: '/images/wicks/round.svg',
  },
  {
    name: 'Handmade Cotton Wicks',
    description: 'Artisanal cotton wicks gently rolled by temple-craft communities using organic raw cotton.',
    icon: 'Heart',
    sortOrder: 4,
    image: '/images/wicks/handmade.svg',
  },
  {
    name: 'Machine-Made Cotton Wicks',
    description: 'Uniform precision-spun cotton wicks ensuring consistent oil absorption and minimal soot.',
    icon: 'Layers',
    sortOrder: 5,
    image: '/images/wicks/machine.svg',
  },
  {
    name: 'Ready-to-Use Cotton Wicks',
    description: 'Pre-infused cow ghee and camphor cotton wicks — just place in diya and light instantly.',
    icon: 'Zap',
    sortOrder: 6,
    image: '/images/wicks/ready.svg',
  },
  {
    name: 'Cotton Wick Packs',
    description: 'Hygienic zip-lock value pouches in 100, 250, and 500 piece family packs.',
    icon: 'Package',
    sortOrder: 7,
    image: '/images/wicks/packs.svg',
  },
  {
    name: 'Bulk Cotton Wicks',
    description: 'Wholesale 1kg & 5kg cartons crafted for temples, ashrams, and community mandirs.',
    icon: 'Boxes',
    sortOrder: 8,
    image: '/images/wicks/bulk.svg',
  },
  {
    name: 'Premium Pooja Wicks',
    description: 'Saffron-tipped and lotus-fiber sacred wicks for auspicious homams and sankalpam.',
    icon: 'Crown',
    sortOrder: 9,
    image: '/images/wicks/premium.svg',
  },
  {
    name: 'Special Festival Packs',
    description: 'Curated Diwali, Navratri, Karthigai Deepam, and Maha Shivratri diya wick combos.',
    icon: 'Gift',
    sortOrder: 10,
    image: '/images/wicks/festival.svg',
  },
];

export async function seedDatabase({ quiet = false } = {}) {
  const log = (...args) => {
    if (!quiet) console.log(...args);
  };

  // 1. Admin Settings
  await AdminSetting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        storeName: env.storeName,
        tagline: env.storeTagline,
        businessLegalName: env.business.legalName,
        businessAddress: env.business.address,
        contactPhone: env.business.phone,
        contactEmail: env.business.email,
        gstin: env.business.gstin,
        upiId: env.upi.vpa,
        upiPayeeName: env.upi.payeeName,
      },
    },
    { upsert: true, new: true }
  );

  // 2. Admin User
  let adminUser = await User.findOne({ email: env.adminSeed.email.toLowerCase() });
  if (!adminUser) {
    adminUser = await User.create({
      name: env.adminSeed.name,
      email: env.adminSeed.email.toLowerCase(),
      password: env.adminSeed.password,
      role: 'admin',
      isEmailVerified: true,
      phone: '+91 98765 43210',
    });
    log(`Seeded Admin account: ${adminUser.email}`);
  }

  // 3. Categories
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const slug = slugify(cat.name);
    const doc = await Category.findOneAndUpdate(
      { slug },
      { ...cat, slug, isActive: true },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.name, doc);
  }
  log(`Seeded ${categoryMap.size} categories.`);

  // 4. Products + Inventory
  const catalogProducts = [
    {
      name: 'Shuddha Daily Regular Cotton Wicks (Pack of 200)',
      sku: 'CWS-REG-200',
      categoryName: 'Regular Cotton Wicks',
      productType: 'Regular',
      shortDescription: 'Soft 100% pure unbleached cotton wicks for daily morning & evening diya.',
      description:
        'Crafted from hand-picked natural Indian cotton without synthetic bleaches or optical brighteners. Absorbs til oil and cow ghee evenly for a steady, serene flame.',
      images: [{ url: '/images/wicks/regular.svg', alt: 'Shuddha Daily Regular Cotton Wicks' }],
      regularPrice: 99,
      sellingPrice: 69,
      weight: '60g',
      weightInGrams: 60,
      packSize: 200,
      stockQuantity: 450,
      isFeatured: true,
      isBestSeller: true,
      wholesaleTiers: [
        { minQty: 5, pricePerUnit: 62 },
        { minQty: 15, pricePerUnit: 55 },
      ],
    },
    {
      name: 'Kashi Long Phool Batti Cotton Wicks (Pack of 150)',
      sku: 'CWS-LNG-150',
      categoryName: 'Long Cotton Wicks',
      productType: 'Long',
      shortDescription: 'Extra-long 4-inch cotton wicks designed for brass Nilavilakku & Akhand Jyoti.',
      description:
        'Twisted from long-staple organic cotton fibers to burn continuously without breaking. Ideal for standing brass lamps, Kuthuvilakku, and Akhand Diya rituals.',
      images: [{ url: '/images/wicks/long.svg', alt: 'Kashi Long Phool Batti' }],
      regularPrice: 149,
      sellingPrice: 109,
      weight: '90g',
      weightInGrams: 90,
      packSize: 150,
      stockQuantity: 320,
      isFeatured: true,
      isBestSeller: true,
      wholesaleTiers: [{ minQty: 5, pricePerUnit: 98 }],
    },
    {
      name: 'Vrindavan Gol Batti Round Cotton Wicks (Pack of 300)',
      sku: 'CWS-RND-300',
      categoryName: 'Round Cotton Wicks',
      productType: 'Round',
      shortDescription: 'Firm flat-base round wicks that stand upright effortlessly in ghee diyas.',
      description:
        'Traditional Gol Batti with a dense flat base and tapered tip for instant ignition. Designed to hold posture in pure desi ghee without toppling.',
      images: [{ url: '/images/wicks/round.svg', alt: 'Vrindavan Gol Batti' }],
      regularPrice: 179,
      sellingPrice: 129,
      weight: '110g',
      weightInGrams: 110,
      packSize: 300,
      stockQuantity: 380,
      isFeatured: true,
      isBestSeller: true,
    },
    {
      name: 'Artisan Handmade Organic Cotton Wicks (Pack of 250)',
      sku: 'CWS-HND-250',
      categoryName: 'Handmade Cotton Wicks',
      productType: 'Handmade',
      shortDescription: 'Hand-rolled with devotion by rural women artisans using zero-chemical cotton.',
      description:
        'Every wick is hand-rolled with traditional care using 100% organic Vidarbha cotton. Clean, soot-free flame ideal for indoor home mandirs.',
      images: [{ url: '/images/wicks/handmade.svg', alt: 'Artisan Handmade Cotton Wicks' }],
      regularPrice: 199,
      sellingPrice: 149,
      weight: '100g',
      weightInGrams: 100,
      packSize: 250,
      stockQuantity: 210,
      isFeatured: true,
      isNewArrival: true,
    },
    {
      name: 'Precision Machine-Spun Cotton Wicks (Pack of 500)',
      sku: 'CWS-MCH-500',
      categoryName: 'Machine-Made Cotton Wicks',
      productType: 'Machine-Made',
      shortDescription: 'Uniform thickness cotton battis in a convenient value family jar.',
      description:
        'Hygienically processed and precision-spun for identical wick length and thickness. Delivers uniform burn time across every single diya.',
      images: [{ url: '/images/wicks/machine.svg', alt: 'Machine-Spun Cotton Wicks' }],
      regularPrice: 249,
      sellingPrice: 179,
      weight: '180g',
      weightInGrams: 180,
      packSize: 500,
      stockQuantity: 500,
      isBestSeller: true,
    },
    {
      name: 'Ready-to-Use Cow Ghee & Bhimseni Camphor Wicks (Box of 100)',
      sku: 'CWS-RDY-100',
      categoryName: 'Ready-to-Use Cotton Wicks',
      productType: 'Ready-to-Use',
      shortDescription: 'Pre-soaked in A2 cow ghee & Bhimseni camphor — mess-free instant diya.',
      description:
        'Zero preparation needed! Place a ready-to-use ghee wick into any clay or brass diya and light. Leaves a subtle, purifying camphor-sandalwood aroma.',
      images: [{ url: '/images/wicks/ready.svg', alt: 'Ready-to-Use Ghee Wicks' }],
      regularPrice: 299,
      sellingPrice: 229,
      weight: '220g',
      weightInGrams: 220,
      packSize: 100,
      stockQuantity: 180,
      isFeatured: true,
      isNewArrival: true,
      isFlashSale: true,
    },
    {
      name: 'Family Triple Combo Cotton Wick Pack (600 Wicks)',
      sku: 'CWS-PCK-600',
      categoryName: 'Cotton Wick Packs',
      productType: 'Packs',
      shortDescription: 'Combo of 200 Round, 200 Long & 200 Regular wicks in resealable pouches.',
      description:
        'Complete household pooja assortment containing round, long, and regular wicks sealed in moisture-resistant pouches for year-round freshness.',
      images: [{ url: '/images/wicks/packs.svg', alt: 'Family Triple Combo Pack' }],
      regularPrice: 349,
      sellingPrice: 249,
      weight: '250g',
      weightInGrams: 250,
      packSize: 600,
      stockQuantity: 260,
      isNewArrival: true,
      isFlashSale: true,
    },
    {
      name: 'Temple & Ashram Bulk Cotton Wicks Carton (1 kg / ~3200 Wicks)',
      sku: 'CWS-BLK-1KG',
      categoryName: 'Bulk Cotton Wicks',
      productType: 'Bulk',
      shortDescription: 'Wholesale 1kg bulk pack tailored for temples, trust mandirs & event organizers.',
      description:
        'High-volume pure cotton wicks packed in food-grade inner liners inside a durable corrugated box. Wholesale tiered pricing available on 3+ cartons.',
      images: [{ url: '/images/wicks/bulk.svg', alt: 'Temple Bulk Cotton Wicks' }],
      regularPrice: 899,
      sellingPrice: 649,
      weight: '1kg',
      weightInGrams: 1000,
      packSize: 3200,
      stockQuantity: 95,
      lowStockThreshold: 15,
      wholesaleTiers: [
        { minQty: 3, pricePerUnit: 599 },
        { minQty: 10, pricePerUnit: 549 },
      ],
    },
    {
      name: 'Royal Kashmiri Saffron-Tipped Premium Pooja Wicks (Pack of 108)',
      sku: 'CWS-PRM-108',
      categoryName: 'Premium Pooja Wicks',
      productType: 'Premium',
      shortDescription: '108 sacred cotton battis dipped in real saffron & sandalwood essence.',
      description:
        'Curated auspicious count of 108 pure cotton wicks tipped with saffron and chandan paste for Navagraha pooja, Satyanarayan katha, and temple offerings.',
      images: [{ url: '/images/wicks/premium.svg', alt: 'Saffron-Tipped Premium Wicks' }],
      regularPrice: 249,
      sellingPrice: 189,
      weight: '85g',
      weightInGrams: 85,
      packSize: 108,
      stockQuantity: 14,
      lowStockThreshold: 20,
      isFeatured: true,
      isNewArrival: true,
    },
    {
      name: 'Maha Deepavali & Karthigai Festival Grand Box (1000 Wicks)',
      sku: 'CWS-FST-1000',
      categoryName: 'Special Festival Packs',
      productType: 'Festival',
      shortDescription: '1000 assorted festive cotton wicks with complimentary clay diya holder.',
      description:
        'Celebrate Diwali, Navratri, and Karthigai Deepam with 1000 bright-burning wicks including long phool battis, round ghee battis, and saffron-tipped wicks.',
      images: [{ url: '/images/wicks/festival.svg', alt: 'Festival Grand Wick Box' }],
      regularPrice: 549,
      sellingPrice: 379,
      weight: '420g',
      weightInGrams: 420,
      packSize: 1000,
      stockQuantity: 150,
      isFeatured: true,
      isBestSeller: true,
      isFlashSale: true,
    },
  ];

  for (const item of catalogProducts) {
    const category = categoryMap.get(item.categoryName);
    const slug = slugify(`${item.name}-${item.sku}`);
    const existing = await Product.findOne({ sku: item.sku });

    if (!existing) {
      const prod = await Product.create({
        ...item,
        slug,
        category: category._id,
        averageRating: 4.7,
        reviewCount: 0,
      });

      const inv = await Inventory.create({
        product: prod._id,
        sku: prod.sku,
        totalStock: prod.stockQuantity,
        reservedStock: 0,
        soldQuantity: 0,
        lowStockThreshold: prod.lowStockThreshold,
        lastRestockedAt: new Date(),
      });

      await StockTransaction.create({
        product: prod._id,
        inventory: inv._id,
        type: 'RESTOCK',
        quantityChange: prod.stockQuantity,
        previousStock: 0,
        newStock: prod.stockQuantity,
        reason: 'Initial catalog stock setup',
        performedBy: adminUser._id,
      });
    }
  }
  log('Seeded products and inventory.');

  // 5. Coupons
  const coupons = [
    {
      code: 'SACRED10',
      description: '10% off on all pure cotton wick orders above ₹199',
      discountType: 'percentage',
      discountValue: 10,
      minOrderValue: 199,
      maxDiscountAmount: 150,
      validUntil: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      usageLimit: 5000,
    },
    {
      code: 'DIYA50',
      description: 'Flat ₹50 instant discount on orders above ₹449',
      discountType: 'fixed',
      discountValue: 50,
      minOrderValue: 449,
      maxDiscountAmount: 50,
      validUntil: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      usageLimit: 5000,
    },
  ];
  for (const c of coupons) {
    await Coupon.findOneAndUpdate({ code: c.code }, c, { upsert: true, new: true });
  }

  // 6. Banners
  const existingBanners = await Banner.countDocuments();
  if (existingBanners === 0) {
    await Banner.insertMany([
      {
        title: 'Pure Unbleached Cotton Wicks for Every Sacred Moment',
        subtitle: '100% natural, soot-free pooja battis delivered fresh from artisan workshops.',
        badgeText: '100% Pure Sacred Cotton',
        ctaText: 'Shop All Wicks',
        image: '/images/banners/hero-diya.svg',
        linkUrl: '/products',
        placement: 'hero',
        sortOrder: 1,
      },
      {
        title: 'Festival Diya Mega Combos — Up to 30% Off',
        subtitle: 'Stock up on Long Phool Batti, Gol Batti & Ready-to-Use Ghee Wicks.',
        badgeText: 'Festival Special',
        ctaText: 'Explore Festival Packs',
        image: '/images/banners/festival-pack.svg',
        linkUrl: '/categories/special-festival-packs',
        placement: 'hero',
        sortOrder: 2,
      },
      {
        title: 'Temple & Ashram Wholesale Bulk Cartons',
        subtitle: 'Tiered bulk pricing on 1kg & 5kg pure cotton wick cartons with GST invoice.',
        badgeText: 'Wholesale Savings',
        ctaText: 'View Bulk Packs',
        image: '/images/banners/bulk-supply.svg',
        linkUrl: '/categories/bulk-cotton-wicks',
        placement: 'promo_strip',
        sortOrder: 3,
      },
    ]);
  }
  log('Database seed complete.');
}

// Allow CLI execution: node src/utils/seed.js
const isMain = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isMain) {
  connectDB(env.mongodbUri)
    .then(() => seedDatabase())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
