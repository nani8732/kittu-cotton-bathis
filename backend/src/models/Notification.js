import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    recipientRole: {
      type: String,
      enum: ['customer', 'admin'],
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'REGISTRATION',
        'ORDER_PLACED',
        'PAYMENT_SUCCESS',
        'PAYMENT_RECEIVED',
        'PAYMENT_FAILED',
        'ORDER_CONFIRMED',
        'ORDER_SHIPPED',
        'ORDER_DELIVERED',
        'ORDER_CANCELLED',
        'REFUND_UPDATE',
        'RETURN_REQUEST',
        'LOW_STOCK',
        'OUT_OF_STOCK',
        'NEW_CUSTOMER',
        'SYSTEM',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    link: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
