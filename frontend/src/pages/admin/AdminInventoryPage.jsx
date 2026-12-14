import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export default function AdminInventoryPage() {
  const dispatch = useDispatch();
  const [inventory, setInventory] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState('all');
  const [restockModal, setRestockModal] = useState(null);
  const [qtyChange, setQtyChange] = useState(50);
  const [reason, setReason] = useState('New factory batch restocked');

  const load = () => {
    api.get(`/admin/inventory?filter=${filter}`).then((res) => setInventory(res.data.inventory || []));
    api.get('/admin/inventory/transactions?limit=25').then((res) => setTransactions(res.data.transactions || []));
  };

  useEffect(() => {
    load();
  }, [filter]);

  const handleStockUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/inventory/update', {
        productId: restockModal._id,
        type: Number(qtyChange) >= 0 ? 'RESTOCK' : 'ADJUSTMENT',
        quantity: Number(qtyChange),
        reason,
      });
      dispatch(addToast({ message: 'Stock updated and transaction logged.' }));
      setRestockModal(null);
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-gray-900">Inventory & Stock Control</h1>
        <div className="flex gap-2">
          {['all', 'low', 'out'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold capitalize ${
                filter === f ? 'bg-orange-600 text-white' : 'border border-gray-200 text-gray-700'
              }`}
            >
              {f === 'all' ? 'All SKUs' : f === 'low' ? 'Low Stock' : 'Out of Stock'}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-x-auto p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="py-2 pr-3">SKU</th>
              <th className="py-2 pr-3">Product</th>
              <th className="py-2 pr-3">Available</th>
              <th className="py-2 pr-3">Reserved</th>
              <th className="py-2 pr-3">Sold</th>
              <th className="py-2 pr-3">Alert State</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {inventory.map((item) => (
              <tr key={item._id}>
                <td className="py-2.5 pr-3 font-mono">{item.sku}</td>
                <td className="py-2.5 pr-3 font-bold text-gray-900">{item.name}</td>
                <td className="py-2.5 pr-3 font-extrabold">{item.availableStock}</td>
                <td className="py-2.5 pr-3">{item.reservedStock}</td>
                <td className="py-2.5 pr-3">{item.soldQuantity}</td>
                <td className="py-2.5 pr-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      item.stockState === 'OUT_OF_STOCK'
                        ? 'bg-red-100 text-red-700'
                        : item.stockState === 'LOW_STOCK'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {item.stockState.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="py-2.5 text-right">
                  <button
                    onClick={() => {
                      setRestockModal(item);
                      setQtyChange(50);
                    }}
                    className="btn-secondary !px-3 !py-1 text-[11px]"
                  >
                    Restock / Adjust
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {restockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleStockUpdate} className="card w-full max-w-md space-y-4 p-6">
            <h3 className="font-bold text-gray-900">Adjust Stock: {restockModal.name}</h3>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">
                Quantity Change (positive to restock, negative to deduct)
              </label>
              <input
                type="number"
                required
                value={qtyChange}
                onChange={(e) => setQtyChange(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">Reason</label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" className="btn-primary">Save Stock Update</button>
              <button type="button" onClick={() => setRestockModal(null)} className="btn-outline">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card p-5">
        <h3 className="mb-3 text-base font-bold text-gray-900">Recent Stock Transactions</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-gray-500">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Change</th>
                <th className="py-2 pr-3">New Stock</th>
                <th className="py-2">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transactions.map((tx) => (
                <tr key={tx._id}>
                  <td className="py-2 pr-3 text-gray-500">
                    {new Date(tx.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2 pr-3 font-semibold">{tx.product?.name}</td>
                  <td className="py-2 pr-3 font-bold">{tx.type}</td>
                  <td
                    className={`py-2 pr-3 font-bold ${
                      tx.quantityChange >= 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {tx.quantityChange >= 0 ? `+${tx.quantityChange}` : tx.quantityChange}
                  </td>
                  <td className="py-2 pr-3">{tx.newStock}</td>
                  <td className="py-2 text-gray-500">{tx.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
