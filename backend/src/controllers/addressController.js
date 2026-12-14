import { Address } from '../models/Address.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const getMyAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, updatedAt: -1 });
  res.json({ success: true, addresses });
});

export const createAddress = asyncHandler(async (req, res) => {
  const payload = { ...req.body, user: req.user._id };
  const existingCount = await Address.countDocuments({ user: req.user._id });
  if (existingCount === 0 || payload.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
    payload.isDefault = true;
  }

  const address = await Address.create(payload);
  res.status(201).json({ success: true, message: 'Address saved.', address });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) throw new AppError('Address not found.', 404);

  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }

  Object.assign(address, req.body);
  await address.save();

  res.json({ success: true, message: 'Address updated.', address });
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) throw new AppError('Address not found.', 404);

  await Address.updateMany({ user: req.user._id }, { isDefault: false });
  address.isDefault = true;
  await address.save();

  res.json({ success: true, message: 'Default address updated.', address });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) throw new AppError('Address not found.', 404);

  if (address.isDefault) {
    const next = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    if (next) {
      next.isDefault = true;
      await next.save();
    }
  }

  res.json({ success: true, message: 'Address removed.' });
});
