import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Trash2, Plus } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export default function AdminCouponsPage() {
  const dispatch = useDispatch();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 199,
    maxDiscountAmount: 150,
    validUntil: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    usageLimit: 500,
    isActive: true,
  });

  const load = () => {
    api.get('/admin/coupons').then((res) => setCoupons(res.data.coupons || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', form);
      dispatch(addToast({ message: 'Coupon created!' }));
      setForm({ ...form, code: '', description: '' });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const toggleActive = async (c) => {
    await api.put(`/admin/coupons/${c._id}`, { isActive: !c.isActive });
    load();
  };

  const handleDelete = async (id) => {
    await api.delete(`/admin/coupons/${id}`);
    dispatch(addToast({ message: 'Coupon deleted.' }));
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">Coupon & Discount Management</h1>

      <form onSubmit={handleCreate} className="card grid gap-4 p-5 sm:grid-cols-3">
        <input
          type="text"
          required
          placeholder="Code (e.g. DIWALI20)"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          className="input-field uppercase"
        />
        <select
          value={form.discountType}
          onChange={(e) => setForm({ ...form, discountType: e.target.value })}
          className="input-field"
        >
          <option value="percentage">Percentage (%)</option>
          <option value="fixed">Fixed Amount (₹)</option>
        </select>
        <input
          type="number"
          required
          min="1"
          placeholder="Discount Value"
          value={form.discountValue}
          onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
          className="input-field"
        />
        <input
          type="number"
          placeholder="Min Order Value (₹)"
          value={form.minOrderValue}
          onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })}
          className="input-field"
        />
        <input
          type="number"
          placeholder="Max Discount (₹)"
          value={form.maxDiscountAmount}
          onChange={(e) => setForm({ ...form, maxDiscountAmount: Number(e.target.value) })}
          className="input-field"
        />
        <input
          type="date"
          required
          value={form.validUntil}
          onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
          className="input-field"
        />
        <input
          type="text"
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="input-field sm:col-span-2"
        />
        <button type="submit" className="btn-primary">
          <Plus className="h-4 w-4" /> Create Coupon
        </button>
      </form>

      <div className="card divide-y divide-gray-100 p-4">
        {coupons.map((c) => (
          <div key={c._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
            <div>
              <p className="text-sm font-extrabold text-orange-600">{c.code}</p>
              <p className="text-gray-600">{c.description}</p>
              <p className="text-gray-400">
                {c.discountType === 'percentage' ? `${c.discountValue}% off` : `₹${c.discountValue} off`} •
                Min ₹{c.minOrderValue} • Used {c.usedCount}/{c.usageLimit}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => toggleActive(c)}
                className={`rounded-full px-3 py-1 font-bold ${
                  c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                }`}
              >
                {c.isActive ? 'Enabled' : 'Disabled'}
              </button>
              <button onClick={() => handleDelete(c._id)} className="text-gray-400 hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
