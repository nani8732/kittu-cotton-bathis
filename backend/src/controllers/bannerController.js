import { Banner } from '../models/Banner.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { uploadImageBuffer } from '../middleware/upload.js';
import { logAdminAction } from '../services/auditService.js';

export const getActiveBanners = asyncHandler(async (req, res) => {
  const now = new Date();
  const filter = {
    isActive: true,
    $or: [{ startDate: { $lte: now } }, { startDate: null }],
    $and: [{ $or: [{ endDate: { $gte: now } }, { endDate: null }] }],
  };
  if (req.query.placement) filter.placement = req.query.placement;

  const banners = await Banner.find(filter).sort({ sortOrder: 1, createdAt: -1 });
  res.json({ success: true, banners });
});

export const adminGetBanners = asyncHandler(async (_req, res) => {
  const banners = await Banner.find().sort({ sortOrder: 1, createdAt: -1 });
  res.json({ success: true, banners });
});

export const createBanner = asyncHandler(async (req, res) => {
  let image = req.body.image || '';
  let publicId = '';
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file, 'cotton-wicks-store/banners');
    image = uploaded.url;
    publicId = uploaded.publicId;
  }
  if (!image) throw new AppError('Banner image is required.', 400);

  const banner = await Banner.create({
    title: req.body.title,
    subtitle: req.body.subtitle || '',
    badgeText: req.body.badgeText || 'Festival Special',
    ctaText: req.body.ctaText || 'Shop Now',
    image,
    publicId,
    linkUrl: req.body.linkUrl || '/products',
    placement: req.body.placement || 'hero',
    startDate: req.body.startDate || new Date(),
    endDate: req.body.endDate || null,
    sortOrder: Number(req.body.sortOrder) || 0,
    isActive: req.body.isActive !== undefined ? req.body.isActive !== 'false' && req.body.isActive !== false : true,
  });

  await logAdminAction({
    req,
    action: 'CREATE_BANNER',
    entityType: 'Banner',
    entityId: banner._id,
    details: { title: banner.title },
  });

  res.status(201).json({ success: true, message: 'Banner created.', banner });
});

export const updateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) throw new AppError('Banner not found.', 404);

  ['title', 'subtitle', 'badgeText', 'ctaText', 'linkUrl', 'placement'].forEach((f) => {
    if (req.body[f] !== undefined) banner[f] = req.body[f];
  });
  if (req.body.startDate !== undefined) banner.startDate = req.body.startDate || null;
  if (req.body.endDate !== undefined) banner.endDate = req.body.endDate || null;
  if (req.body.sortOrder !== undefined) banner.sortOrder = Number(req.body.sortOrder);
  if (req.body.isActive !== undefined) {
    banner.isActive = req.body.isActive !== 'false' && req.body.isActive !== false;
  }
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file, 'cotton-wicks-store/banners');
    banner.image = uploaded.url;
    banner.publicId = uploaded.publicId;
  } else if (req.body.image) {
    banner.image = req.body.image;
  }

  await banner.save();

  await logAdminAction({
    req,
    action: 'UPDATE_BANNER',
    entityType: 'Banner',
    entityId: banner._id,
    details: { title: banner.title },
  });

  res.json({ success: true, message: 'Banner updated.', banner });
});

export const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findByIdAndDelete(req.params.id);
  if (!banner) throw new AppError('Banner not found.', 404);

  await logAdminAction({
    req,
    action: 'DELETE_BANNER',
    entityType: 'Banner',
    entityId: banner._id,
    details: { title: banner.title },
  });

  res.json({ success: true, message: 'Banner deleted.' });
});
