import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export default function AdminProductsPage() {
  const dispatch = useDispatch();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');

  const load = () => {
    api
      .get(`/products?status=all&limit=100&search=${encodeURIComponent(search)}`)
      .then((res) => setProducts(res.data.products || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [search]);

  const toggleStatus = async (prod) => {
    const nextStatus = prod.status === 'active' ? 'inactive' : 'active';
    await api.put(`/products/${prod._id}`, { status: nextStatus });
    dispatch(addToast({ message: `Product ${nextStatus === 'active' ? 'activated' : 'deactivated'}.` }));
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this cotton wick product permanently?')) return;
    await api.delete(`/products/${id}`);
    dispatch(addToast({ message: 'Product deleted.' }));
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-gray-900">Product Management</h1>
        <Link to="/admin/products/add" className="btn-primary !py-2 text-xs">
          <Plus className="h-4 w-4" /> Add New Product
        </Link>
      </div>

      <div className="card p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or SKU..."
            className="input-field !pl-9 !py-2 text-xs"
          />
        </div>
      </div>

      <div className="card overflow-x-auto p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="py-2.5 pr-3">Product</th>
              <th className="py-2.5 pr-3">SKU</th>
              <th className="py-2.5 pr-3">Category</th>
              <th className="py-2.5 pr-3">Price</th>
              <th className="py-2.5 pr-3">Stock</th>
              <th className="py-2.5 pr-3">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {products.map((p) => (
              <tr key={p._id}>
                <td className="py-3 pr-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={p.images?.[0]?.url || '/images/wicks/regular.svg'}
                      alt=""
                      className="h-9 w-9 rounded-lg object-contain bg-orange-50"
                    />
                    <div>
                      <p className="font-bold text-gray-900">{p.name}</p>
                      <p className="text-[11px] text-gray-500">
                        {p.weight} • {p.packSize} wicks
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 pr-3 font-mono text-[11px]">{p.sku}</td>
                <td className="py-3 pr-3">{p.category?.name}</td>
                <td className="py-3 pr-3 font-bold">
                  ₹{p.sellingPrice}{' '}
                  <span className="font-normal text-gray-400 line-through">₹{p.regularPrice}</span>
                </td>
                <td className="py-3 pr-3 font-semibold">{Math.max(0, p.stockQuantity - p.reservedStock)}</td>
                <td className="py-3 pr-3">
                  <button
                    onClick={() => toggleStatus(p)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      p.status === 'active'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {p.status}
                  </button>
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex gap-2">
                    <Link
                      to={`/admin/products/edit/${p._id}`}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-orange-50 hover:text-orange-600"
                    >
                      <Edit className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => handleDelete(p._id)}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
