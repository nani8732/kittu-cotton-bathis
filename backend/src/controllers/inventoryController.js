import { Inventory } from '../models/Inventory.js';
import { StockTransaction } from '../models/StockTransaction.js';
import { Product } from '../models/Product.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { adjustInventoryStock } from '../services/inventoryService.js';
import { logAdminAction } from '../services/auditService.js';

export const getInventoryList = asyncHandler(async (req, res) => {
  const { filter } = req.query;
  const products = await Product.find().populate('category', 'name').sort({ stockQuantity: 1 });

  const enriched = products.map((p) => {
    const availableStock = Math.max(0, p.stockQuantity - p.reservedStock);
    const stockState =
      availableStock === 0
        ? 'OUT_OF_STOCK'
        : availableStock <= p.lowStockThreshold
          ? 'LOW_STOCK'
          : 'IN_STOCK';
    return {
      _id: p._id,
      name: p.name,
      sku: p.sku,
      category: p.category?.name || 'Uncategorized',
      weight: p.weight,
      packSize: p.packSize,
      totalStock: p.stockQuantity,
      reservedStock: p.reservedStock,
      availableStock,
      soldQuantity: p.soldCount,
      lowStockThreshold: p.lowStockThreshold,
      stockState,
      status: p.status,
    };
  });

  const filtered =
    filter === 'low'
      ? enriched.filter((i) => i.stockState === 'LOW_STOCK')
      : filter === 'out'
        ? enriched.filter((i) => i.stockState === 'OUT_OF_STOCK')
        : enriched;

  res.json({
    success: true,
    inventory: filtered,
    summary: {
      totalSkus: enriched.length,
      totalUnitsAvailable: enriched.reduce((a, b) => a + b.availableStock, 0),
      lowStockCount: enriched.filter((i) => i.stockState === 'LOW_STOCK').length,
      outOfStockCount: enriched.filter((i) => i.stockState === 'OUT_OF_STOCK').length,
    },
  });
});

export const updateStock = asyncHandler(async (req, res) => {
  const { productId, type = 'RESTOCK', quantity, reason } = req.body;
  if (!productId || quantity === undefined) {
    throw new AppError('productId and quantity are required.', 400);
  }

  const result = await adjustInventoryStock({
    productId,
    type,
    quantity: Number(quantity),
    reason,
    actorId: req.user._id,
  });

  await logAdminAction({
    req,
    action: `INVENTORY_${type}`,
    entityType: 'Inventory',
    entityId: result.inventory._id,
    details: { productId, quantity: Number(quantity), reason },
  });

  res.json({
    success: true,
    message: 'Inventory updated successfully.',
    ...result,
  });
});

export const getStockTransactions = asyncHandler(async (req, res) => {
  const { productId, limit = 50 } = req.query;
  const query = productId ? { product: productId } : {};

  const transactions = await StockTransaction.find(query)
    .populate('product', 'name sku')
    .populate('performedBy', 'name email role')
    .sort({ createdAt: -1 })
    .limit(Number(limit) || 50);

  res.json({ success: true, transactions });
});
