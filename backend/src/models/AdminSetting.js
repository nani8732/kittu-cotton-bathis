import mongoose from 'mongoose';

const adminSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    storeName: { type: String, default: 'Cotton Wicks Store' },
    tagline: { type: String, default: 'Pure Cotton Wicks for Every Sacred Moment' },
    storeLogo: { type: String, default: '/logo.svg' },
    businessLegalName: { type: String, default: 'Cotton Wicks Store Pvt. Ltd.' },
    businessAddress: {
      type: String,
      default: '42, Temple Market Road, Sadashiv Peth, Pune, Maharashtra - 411030',
    },
    contactPhone: { type: String, default: '+91 94900 33792' },
    whatsappNumber: { type: String, default: '919490033792' },
    contactEmail: { type: String, default: 'support@cottonwicksstore.com' },
    gstin: { type: String, default: '27AABCU9603R1ZM' },
    defaultGstRate: { type: Number, default: 5 },
    shippingCharges: { type: Number, default: 49 },
    freeShippingThreshold: { type: Number, default: 499 },
    upiId: { type: String, default: 'kittucottonbathis@upi' },
    upiPayeeName: { type: String, default: 'Kittu Cotton Bathis' },
    upiQrImage: { type: String, default: '' },
    upiEnabled: { type: Boolean, default: true },
    qrEnabled: { type: Boolean, default: true },
    emailNotificationsEnabled: { type: Boolean, default: true },
    lowStockAlertEnabled: { type: Boolean, default: true },
    returnPolicy: {
      type: String,
      default:
        'Unopened cotton wick packs can be returned within 7 days of delivery if damaged or incorrect items were received.',
    },
    privacyPolicy: {
      type: String,
      default:
        'We respect your privacy. Customer contact details and addresses are used solely for order fulfillment and sacred store updates.',
    },
    termsAndConditions: {
      type: String,
      default:
        'By placing an order at Cotton Wicks Store, you agree to our pricing, GST invoicing, and shipping terms.',
    },
  },
  { timestamps: true }
);

export const AdminSetting = mongoose.model('AdminSetting', adminSettingSchema);
