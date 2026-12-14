import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    invoiceDate: {
      type: Date,
      default: Date.now,
    },
    sellerDetails: {
      legalName: { type: String, required: true },
      gstin: { type: String, default: '' },
      address: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, required: true },
    },
    buyerDetails: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
    },
    items: [
      {
        name: String,
        description: String,
        hsnCode: String,
        quantity: Number,
        unitPrice: Number,
        discount: Number,
        taxableAmount: Number,
        gstRate: Number,
        gstAmount: Number,
        lineTotal: Number,
      },
    ],
    totals: {
      subtotal: Number,
      discount: Number,
      taxableAmount: Number,
      cgst: Number,
      sgst: Number,
      totalGst: Number,
      deliveryCharges: Number,
      grandTotal: Number,
    },
    paymentMethod: String,
    paymentStatus: String,
  },
  { timestamps: true }
);

export const Invoice = mongoose.model('Invoice', invoiceSchema);
