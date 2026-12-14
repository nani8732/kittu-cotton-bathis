import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const wholesaleTierSchema = new mongoose.Schema(
  {
    minQty: { type: Number, required: true, min: 2 },
    pricePerUnit: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 180,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'Product SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
      index: true,
    },
    productType: {
      type: String,
      enum: [
        'Regular',
        'Long',
        'Round',
        'Handmade',
        'Machine-Made',
        'Ready-to-Use',
        'Packs',
        'Bulk',
        'Premium',
        'Festival',
      ],
      default: 'Regular',
      index: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    regularPrice: {
      type: Number,
      required: [true, 'Regular price is required'],
      min: [1, 'Regular price must be at least 1'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [1, 'Selling price must be at least 1'],
      index: true,
    },
    discountPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 95,
    },
    weight: {
      type: String,
      required: [true, 'Weight is required'],
      trim: true,
    },
    weightInGrams: {
      type: Number,
      default: 100,
      min: 1,
      index: true,
    },
    packSize: {
      type: Number,
      required: [true, 'Pack size (pieces per pack) is required'],
      min: 1,
    },
    hsnCode: {
      type: String,
      default: '56012190',
      trim: true,
    },
    gstRate: {
      type: Number,
      default: 5,
      min: 0,
      max: 28,
    },
    specifications: {
      material: { type: String, default: '100% Pure Unbleached Sacred Cotton' },
      burnTime: { type: String, default: '45 - 60 minutes per wick' },
      usage: { type: String, default: 'Daily Pooja, Aarti, Temple Diya, Festivals' },
      origin: { type: String, default: 'India' },
      shelfLife: { type: String, default: '36 Months (Keep in dry place)' },
      packagingType: { type: String, default: 'Moisture-proof Hygienic Zip Pouch' },
    },
    stockQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      index: true,
    },
    reservedStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    lowStockThreshold: {
      type: Number,
      default: 20,
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isFlashSale: { type: Boolean, default: false },
    flashSaleEndAt: { type: Date },
    wholesaleTiers: {
      type: [wholesaleTierSchema],
      default: [],
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    deliveryEstimateDays: {
      type: Number,
      default: 3,
      min: 1,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', shortDescription: 'text', description: 'text', sku: 'text' });
productSchema.index({ status: 1, category: 1, sellingPrice: 1 });
productSchema.index({ createdAt: -1 });

productSchema.pre('validate', function (next) {
  if (this.regularPrice && this.sellingPrice) {
    if (this.sellingPrice > this.regularPrice) {
      this.sellingPrice = this.regularPrice;
    }
    this.discountPercentage = Math.round(
      ((this.regularPrice - this.sellingPrice) / this.regularPrice) * 100
    );
  }
  next();
});

productSchema.virtual('availableStock').get(function () {
  return Math.max(0, (this.stockQuantity || 0) - (this.reservedStock || 0));
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

export const Product = mongoose.model('Product', productSchema);
