import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { MapPin, Plus, Trash2, Check } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export default function AddressesPage() {
  const dispatch = useDispatch();
  const [addresses, setAddresses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    houseNumber: '',
    street: '',
    city: '',
    district: '',
    state: '',
    pinCode: '',
    landmark: '',
    isDefault: false,
  });

  const load = () => {
    api.get('/addresses').then((res) => setAddresses(res.data.addresses || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/addresses', form);
      dispatch(addToast({ message: 'Address saved!' }));
      setShowForm(false);
      setForm({
        label: 'Home',
        fullName: '',
        phone: '',
        houseNumber: '',
        street: '',
        city: '',
        district: '',
        state: '',
        pinCode: '',
        landmark: '',
        isDefault: false,
      });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/addresses/${id}`);
    dispatch(addToast({ message: 'Address removed.' }));
    load();
  };

  const handleSetDefault = async (id) => {
    await api.patch(`/addresses/${id}/default`);
    dispatch(addToast({ message: 'Default delivery address updated.' }));
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-gray-900">Saved Delivery Addresses</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !py-2 text-xs">
          <Plus className="h-4 w-4" /> Add New Address
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="card grid gap-4 p-6 sm:grid-cols-2">
          <select
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            className="input-field"
          >
            <option value="Home">Home</option>
            <option value="Temple">Temple / Mandir</option>
            <option value="Office">Office</option>
            <option value="Other">Other</option>
          </select>
          <input
            type="text"
            required
            placeholder="Recipient Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="input-field"
          />
          <input
            type="tel"
            required
            placeholder="Mobile Number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="House / Flat Number"
            value={form.houseNumber}
            onChange={(e) => setForm({ ...form, houseNumber: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Street / Locality"
            value={form.street}
            onChange={(e) => setForm({ ...form, street: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Village / City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="District"
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="State"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            maxLength={6}
            placeholder="6-Digit PIN Code"
            value={form.pinCode}
            onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            placeholder="Landmark (Optional)"
            value={form.landmark}
            onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            className="input-field"
          />
          <div className="sm:col-span-2 flex gap-3">
            <button type="submit" className="btn-primary">Save Address</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map((addr) => (
          <div key={addr._id} className="card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-orange-600" />
                <span className="font-bold text-gray-900">{addr.fullName}</span>
                <span className="rounded bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                  {addr.label}
                </span>
              </div>
              {addr.isDefault && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  Default
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-gray-600">
              {addr.houseNumber}, {addr.street}, {addr.city}, {addr.district}, {addr.state} -{' '}
              <strong>{addr.pinCode}</strong>
            </p>
            {addr.landmark && <p className="mt-0.5 text-xs text-gray-500">Landmark: {addr.landmark}</p>}
            <p className="mt-1 text-xs text-gray-500">Phone: {addr.phone}</p>
            <div className="mt-4 flex gap-3">
              {!addr.isDefault && (
                <button
                  onClick={() => handleSetDefault(addr._id)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
                >
                  <Check className="h-3.5 w-3.5" /> Set Default
                </button>
              )}
              <button
                onClick={() => handleDelete(addr._id)}
                className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
