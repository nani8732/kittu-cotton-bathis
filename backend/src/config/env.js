import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  storeName: process.env.STORE_NAME || 'Cotton Wicks Store',
  storeTagline: process.env.STORE_TAGLINE || 'Pure Cotton Wicks for Every Sacred Moment',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cotton_wicks_store',
  jwtSecret: process.env.JWT_SECRET || 'dev-cotton-wicks-jwt-secret-change-in-production-64chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-cotton-wicks-refresh-secret-change-in-production',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || 'kittu-cotton-bathis',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  },
  upi: {
    vpa: process.env.STORE_UPI_ID || 'kittucottonbathis@upi',
    payeeName: process.env.STORE_UPI_PAYEE_NAME || 'Kittu Cotton Bathis',
  },
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || '"Cotton Wicks Store" <no-reply@cottonwicksstore.com>',
  },
  business: {
    legalName: process.env.BUSINESS_LEGAL_NAME || 'Cotton Wicks Store Pvt. Ltd.',
    gstin: process.env.BUSINESS_GSTIN || '27AABCU9603R1ZM',
    address: process.env.BUSINESS_ADDRESS || '42, Temple Market Road, Sadashiv Peth, Pune, Maharashtra - 411030',
    phone: process.env.BUSINESS_PHONE || '+91 98765 43210',
    email: process.env.BUSINESS_EMAIL || 'support@cottonwicksstore.com',
  },
  adminSeed: {
    email: process.env.ADMIN_EMAIL || 'admin@cottonwicksstore.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123456',
    name: process.env.ADMIN_NAME || 'Store Administrator',
  },
};
