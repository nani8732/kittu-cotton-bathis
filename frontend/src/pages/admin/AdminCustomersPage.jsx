import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Search, ShieldBan, ShieldCheck } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export default function AdminCustomersPage() {
  const dispatch = useDispatch();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const load = () => {
    api
      .get(`/admin/customers?search=${encodeURIComponent(search)}`)
      .then((res) => setCustomers(res.data.customers || []));
  };

  useEffect(() => {
    load();
  }, [search]);

  const toggleBlock = async (id) => {
    const { data } = await api.patch(`/admin/customers/${id}/toggle-block`);
    dispatch(addToast({ message: data.message }));
    load();
  };

  const viewDetails = async (id) => {
    const { data } = await api.get(`/admin/customers/${id}`);
    setSelected(data);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">Customer Management</h1>

      <div className="card p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or phone..."
            className="input-field !pl-9 !py-2 text-xs"
          />
        </div>
      </div>

      <div className="card overflow-x-auto p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="py-2 pr-3">Customer</th>
              <th className="py-2 pr-3">Auth</th>
              <th className="py-2 pr-3">Orders</th>
              <th className="py-2 pr-3">Total Spent</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {customers.map((c) => (
              <tr key={c._id}>
                <td className="py-3 pr-3">
                  <p className="font-bold text-gray-900">{c.name}</p>
                  <p className="text-[11px] text-gray-500">
                    {c.email} {c.phone ? `• ${c.phone}` : ''}
                  </p>
                </td>
                <td className="py-3 pr-3 uppercase">{c.authProvider}</td>
                <td className="py-3 pr-3 font-bold">{c.orderCount}</td>
                <td className="py-3 pr-3 font-bold text-orange-700">₹{c.totalSpent}</td>
                <td className="py-3 pr-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      c.isBlocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {c.isBlocked ? 'Blocked' : 'Active'}
                  </span>
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex gap-3">
                    <button
                      onClick={() => viewDetails(c._id)}
                      className="font-bold text-orange-600 hover:underline"
                    >
                      History
                    </button>
                    <button
                      onClick={() => toggleBlock(c._id)}
                      className={c.isBlocked ? 'text-emerald-600' : 'text-red-600'}
                      title={c.isBlocked ? 'Unblock' : 'Block'}
                    >
                      {c.isBlocked ? (
                        <ShieldCheck className="h-4 w-4" />
                      ) : (
                        <ShieldBan className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card max-h-[80vh] w-full max-w-xl overflow-auto p-6">
            <div className="flex justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">{selected.customer.name} — Order History</h3>
              <button onClick={() => setSelected(null)} className="text-xs font-bold text-gray-500">
                Close
              </button>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              {selected.orders.length === 0 ? (
                <p className="text-gray-500">No orders placed by this customer yet.</p>
              ) : (
                selected.orders.map((o) => (
                  <div key={o._id} className="flex justify-between rounded-xl border p-3">
                    <div>
                      <p className="font-bold">{o.orderNumber}</p>
                      <p className="text-gray-500">{new Date(o.createdAt).toLocaleDateString('en-IN')}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹{o.pricing.grandTotal}</p>
                      <p className="text-orange-600">{o.orderStatus}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
