import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import api from '../../lib/api';
import { addToast, fetchStoreInfo } from '../../store/slices/uiSlice';

export default function AdminSettingsPage() {
  const dispatch = useDispatch();
  const [settings, setSettings] = useState(null);
  const [qrFile, setQrFile] = useState(null);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/admin/settings').then((res) => setSettings(res.data.settings));
    api.get('/admin/audit-logs').then((res) => setLogs(res.data.logs || []));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      [
        'storeName',
        'gstin',
        'contactPhone',
        'whatsappNumber',
        'contactEmail',
        'shippingCharges',
        'freeShippingThreshold',
        'businessAddress',
        'upiId',
        'upiPayeeName',
        'upiEnabled',
        'qrEnabled',
        'emailNotificationsEnabled',
      ].forEach((k) => fd.append(k, settings[k]));
      if (qrFile) fd.append('upiQrImage', qrFile);

      const { data } = await api.put('/admin/settings', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSettings(data.settings);
      setQrFile(null);
      dispatch(fetchStoreInfo());
      dispatch(addToast({ message: 'Store & UPI/QR settings saved!' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  if (!settings) return <div className="card p-8 text-sm text-gray-500">Loading settings...</div>;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">
        Store, UPI/QR Payment & Audit Logs
      </h1>

      <form onSubmit={handleSave} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Store Name</label>
            <input
              type="text"
              value={settings.storeName}
              onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">GSTIN</label>
            <input
              type="text"
              value={settings.gstin}
              onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Contact Phone</label>
            <input
              type="text"
              value={settings.contactPhone}
              onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Contact Email</label>
            <input
              type="email"
              value={settings.contactEmail}
              onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">WhatsApp Number (with 91)</label>
            <input
              type="text"
              value={settings.whatsappNumber || ''}
              onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
              placeholder="919490033792"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Shipping Charge (₹)</label>
            <input
              type="number"
              value={settings.shippingCharges}
              onChange={(e) => setSettings({ ...settings, shippingCharges: Number(e.target.value) })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Free Shipping Above (₹)</label>
            <input
              type="number"
              value={settings.freeShippingThreshold}
              onChange={(e) =>
                setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })
              }
              className="input-field"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4 space-y-4">
          <h3 className="text-sm font-bold text-orange-900">UPI & QR Code Payment Configuration</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">Merchant UPI ID (VPA)</label>
              <input
                type="text"
                required
                value={settings.upiId || ''}
                onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
                placeholder="kittucottonbathis@upi"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">UPI Payee Name</label>
              <input
                type="text"
                required
                value={settings.upiPayeeName || ''}
                onChange={(e) => setSettings({ ...settings, upiPayeeName: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-gray-700">
                Custom Static UPI QR Image (Optional — Dynamic amount-locked QR is auto-generated if empty)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setQrFile(e.target.files?.[0] || null)}
                className="text-xs text-gray-600"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-700">Business Address</label>
          <input
            type="text"
            value={settings.businessAddress}
            onChange={(e) => setSettings({ ...settings, businessAddress: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="flex flex-wrap gap-5 text-xs font-semibold">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.upiEnabled !== false}
              onChange={(e) => setSettings({ ...settings, upiEnabled: e.target.checked })}
            />
            UPI ID Payment Enabled
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.qrEnabled !== false}
              onChange={(e) => setSettings({ ...settings, qrEnabled: e.target.checked })}
            />
            QR Code Payment Enabled
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.emailNotificationsEnabled}
              onChange={(e) =>
                setSettings({ ...settings, emailNotificationsEnabled: e.target.checked })
              }
            />
            Email Notifications Enabled
          </label>
        </div>

        <button type="submit" className="btn-primary">
          Save Store Settings
        </button>
      </form>

      <div className="card p-5">
        <h3 className="mb-3 text-base font-bold text-gray-900">Admin Security Audit Logs</h3>
        <div className="max-h-64 overflow-auto divide-y divide-gray-100 text-xs">
          {logs.map((l) => (
            <div key={l._id} className="flex justify-between py-2">
              <span>
                <strong>{l.action}</strong> ({l.entityType}) by {l.actor?.name || 'Admin'}
              </span>
              <span className="text-gray-400">{new Date(l.createdAt).toLocaleString('en-IN')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
