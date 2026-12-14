import { ContactInquiry } from '../models/ContactInquiry.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { notifyAdmins } from '../services/notificationService.js';

export const getPublicStoreInfo = asyncHandler(async (_req, res) => {
  let settings = await AdminSetting.findOne({ key: 'global' });
  if (!settings) settings = await AdminSetting.create({ key: 'global' });

  res.json({
    success: true,
    store: {
      storeName: settings.storeName,
      tagline: settings.tagline,
      storeLogo: settings.storeLogo,
      businessAddress: settings.businessAddress,
      contactPhone: settings.contactPhone,
      whatsappNumber: settings.whatsappNumber,
      contactEmail: settings.contactEmail,
      gstin: settings.gstin,
      shippingCharges: settings.shippingCharges,
      freeShippingThreshold: settings.freeShippingThreshold,
      upiId: settings.upiId,
      upiPayeeName: settings.upiPayeeName,
      upiQrImage: settings.upiQrImage,
      upiEnabled: settings.upiEnabled,
      qrEnabled: settings.qrEnabled,
      returnPolicy: settings.returnPolicy,
      privacyPolicy: settings.privacyPolicy,
      termsAndConditions: settings.termsAndConditions,
    },
  });
});

export const submitInquiry = asyncHandler(async (req, res) => {
  const { type = 'contact', name, email, phone, organization, estimatedQuantity, subject, message } =
    req.body;
  if (!email) throw new AppError('Email address is required.', 400);

  if (type === 'newsletter') {
    const existing = await ContactInquiry.findOne({ type: 'newsletter', email: email.toLowerCase() });
    if (existing) {
      return res.json({ success: true, message: 'You are already subscribed to our newsletter!' });
    }
  }

  const inquiry = await ContactInquiry.create({
    type,
    name: name || '',
    email: email.toLowerCase(),
    phone: phone || '',
    organization: organization || '',
    estimatedQuantity: estimatedQuantity || '',
    subject: subject || '',
    message: message || '',
  });

  if (type !== 'newsletter') {
    await notifyAdmins({
      type: 'SYSTEM',
      title: type === 'bulk_order' ? 'New Wholesale / Bulk Inquiry' : 'New Contact Message',
      message: `${name || email}: ${subject || message?.slice(0, 80) || 'New inquiry'}`,
      link: '/admin/dashboard',
    });
  }

  res.status(201).json({
    success: true,
    message:
      type === 'newsletter'
        ? 'Subscribed to Cotton Wicks Store updates!'
        : 'Thank you! Our team will respond within 24 hours.',
    inquiry,
  });
});
