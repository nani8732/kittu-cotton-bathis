import mongoose from 'mongoose';

const refundSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },
    returnRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Return',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    refundUtrNumber: {
      type: String,
      default: '',
    },
    reason: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Initiated', 'Processing', 'Processed', 'Failed'],
      default: 'Initiated',
      index: true,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    processedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export const Refund = mongoose.model('Refund', refundSchema);
