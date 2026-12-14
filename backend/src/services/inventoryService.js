import { Product } from '../models/Product.js';
import { Inventory } from '../models/Inventory.js';
import { StockTransaction } from '../models/StockTransaction.js';
import { notifyAdmins } from './notificationService.js';
import { AppError } from '../utils/errors.js';

export async function ensureInventoryRecord(product) {
  let inv = await Inventory.findOne({ product: product._id });
  if (!inv) {
    inv = await Inventory.create({
      product: product._id,
      sku: product.sku,
      totalStock: product.stockQuantity || 0,
      reservedStock: product.reservedStock || 0,
      soldQuantity: product.soldCount || 0,
      lowStockThreshold: product.lowStockThreshold || 20,
      lastRestockedAt: new Date(),
    });
  }
  return inv;
}

async function checkAndAlertStock(product) {
  const available = Math.max(0, (product.stockQuantity || 0) - (product.reservedStock || 0));
  if (available <= 0) {
    await notifyAdmins({
      type: 'OUT_OF_STOCK',
      title: `Out of Stock: ${product.name}`,
      message: `${product.name} (SKU: ${product.sku}) is now out of stock.`,
      link: '/admin/inventory',
      metadata: { productId: product._id, sku: product.sku },
    });
  } else if (available <= (product.lowStockThreshold || 20)) {
    await notifyAdmins({
      type: 'LOW_STOCK',
      title: `Low Stock Alert: ${product.name}`,
      message: `Only ${available} units left for ${product.name} (SKU: ${product.sku}).`,
      link: '/admin/inventory',
      metadata: { productId: product._id, sku: product.sku, available },
    });
  }
}

export async function reserveStockForItems(items, orderId, userId) {
  const reserved = [];
  try {
    for (const item of items) {
      // Atomic conditional update to prevent overselling under concurrent checkouts
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          status: 'active',
          $expr: {
            $gte: [{ $subtract: ['$stockQuantity', '$reservedStock'] }, item.quantity],
          },
        },
        { $inc: { reservedStock: item.quantity } },
        { new: true }
      );

      if (!updated) {
        const prod = await Product.findById(item.product);
        const avail = prod ? Math.max(0, prod.stockQuantity - prod.reservedStock) : 0;
        throw new AppError(
          `Insufficient stock for "${prod?.name || 'product'}". Only ${avail} unit(s) available.`,
          400
        );
      }

      const inv = await ensureInventoryRecord(updated);
      inv.reservedStock = updated.reservedStock;
      await inv.save();

      await StockTransaction.create({
        product: updated._id,
        inventory: inv._id,
        type: 'RESERVE',
        quantityChange: -item.quantity,
        previousStock: updated.stockQuantity - (updated.reservedStock - item.quantity),
        newStock: updated.stockQuantity - updated.reservedStock,
        referenceOrder: orderId,
        reason: `Stock reserved for checkout`,
        performedBy: userId,
      });

      reserved.push({ productId: updated._id, quantity: item.quantity });
    }
    return reserved;
  } catch (err) {
    // Rollback any partial reservations
    for (const r of reserved) {
      await Product.findByIdAndUpdate(r.productId, { $inc: { reservedStock: -r.quantity } });
      await Inventory.findOneAndUpdate(
        { product: r.productId },
        { $inc: { reservedStock: -r.quantity } }
      );
    }
    throw err;
  }
}

export async function finalizeStockDeduction(items, orderId, userId) {
  for (const item of items) {
    const prod = await Product.findById(item.product);
    if (!prod) continue;
    const prevStock = prod.stockQuantity;
    const releaseQty = Math.min(prod.reservedStock, item.quantity);
    prod.reservedStock = Math.max(0, prod.reservedStock - releaseQty);
    prod.stockQuantity = Math.max(0, prod.stockQuantity - item.quantity);
    prod.soldCount = (prod.soldCount || 0) + item.quantity;
    await prod.save();

    const inv = await ensureInventoryRecord(prod);
    inv.totalStock = prod.stockQuantity;
    inv.reservedStock = prod.reservedStock;
    inv.soldQuantity = prod.soldCount;
    await inv.save();

    await StockTransaction.create({
      product: prod._id,
      inventory: inv._id,
      type: 'SALE',
      quantityChange: -item.quantity,
      previousStock: prevStock,
      newStock: prod.stockQuantity,
      referenceOrder: orderId,
      reason: 'Order confirmed & stock deducted',
      performedBy: userId,
    });

    await checkAndAlertStock(prod);
  }
}

export async function releaseOrRestoreStock(order, userId, reason = 'Order cancelled') {
  for (const item of order.items) {
    const prod = await Product.findById(item.product);
    if (!prod) continue;
    const prevStock = prod.stockQuantity;

    if (order.stockDeducted) {
      prod.stockQuantity += item.quantity;
      prod.soldCount = Math.max(0, (prod.soldCount || 0) - item.quantity);
      await prod.save();

      const inv = await ensureInventoryRecord(prod);
      inv.totalStock = prod.stockQuantity;
      inv.soldQuantity = prod.soldCount;
      await inv.save();

      await StockTransaction.create({
        product: prod._id,
        inventory: inv._id,
        type: 'RETURN',
        quantityChange: item.quantity,
        previousStock: prevStock,
        newStock: prod.stockQuantity,
        referenceOrder: order._id,
        reason,
        performedBy: userId,
      });
    } else if (order.stockReserved) {
      const releaseQty = Math.min(prod.reservedStock, item.quantity);
      prod.reservedStock = Math.max(0, prod.reservedStock - releaseQty);
      await prod.save();

      const inv = await ensureInventoryRecord(prod);
      inv.reservedStock = prod.reservedStock;
      await inv.save();

      await StockTransaction.create({
        product: prod._id,
        inventory: inv._id,
        type: 'RELEASE',
        quantityChange: releaseQty,
        previousStock: prevStock,
        newStock: prod.stockQuantity,
        referenceOrder: order._id,
        reason,
        performedBy: userId,
      });
    }
  }
}

export async function adjustInventoryStock({ productId, type, quantity, reason, actorId }) {
  const prod = await Product.findById(productId);
  if (!prod) throw new AppError('Product not found', 404);

  const prevStock = prod.stockQuantity;
  let newStock = prevStock;

  if (type === 'RESTOCK') {
    if (quantity <= 0) throw new AppError('Restock quantity must be positive', 400);
    newStock = prevStock + quantity;
  } else if (type === 'ADJUSTMENT') {
    newStock = Math.max(0, prevStock + quantity);
  } else {
    throw new AppError('Invalid stock transaction type', 400);
  }

  prod.stockQuantity = newStock;
  await prod.save();

  const inv = await ensureInventoryRecord(prod);
  inv.totalStock = newStock;
  if (type === 'RESTOCK') inv.lastRestockedAt = new Date();
  await inv.save();

  const tx = await StockTransaction.create({
    product: prod._id,
    inventory: inv._id,
    type,
    quantityChange: newStock - prevStock,
    previousStock: prevStock,
    newStock,
    reason: reason || (type === 'RESTOCK' ? 'Manual restock' : 'Stock adjustment'),
    performedBy: actorId,
  });

  await checkAndAlertStock(prod);
  return { product: prod, inventory: inv, transaction: tx };
}
