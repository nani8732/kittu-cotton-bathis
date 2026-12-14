import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Banner title is required'],
      trim: true,
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
    },
    badgeText: {
      type: String,
      trim: true,
      default: 'Festival Special',
    },
    ctaText: {
      type: String,
      trim: true,
      default: 'Shop Now',
    },
    image: {
      type: String,
      required: [true, 'Banner image URL is required'],
    },
    publicId: {
      type: String,
      default: '',
    },
    linkUrl: {
      type: String,
      default: '/products',
    },
    placement: {
      type: String,
      enum: ['hero', 'promo_strip', 'festival_offer'],
      default: 'hero',
      index: true,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export const Banner = mongoose.model('Banner', bannerSchema);
