import mongoose from 'mongoose';

const contactInquirySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['contact', 'bulk_order', 'newsletter'],
      required: true,
      index: true,
    },
    name: { type: String, trim: true, default: '' },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    organization: { type: String, trim: true, default: '' },
    estimatedQuantity: { type: String, trim: true, default: '' },
    subject: { type: String, trim: true, default: '' },
    message: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['New', 'In Progress', 'Resolved'],
      default: 'New',
    },
  },
  { timestamps: true }
);

export const ContactInquiry = mongoose.model('ContactInquiry', contactInquirySchema);
