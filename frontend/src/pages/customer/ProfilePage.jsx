import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { User, Lock, Bell } from 'lucide-react';
import api from '../../lib/api';
import { setUser } from '../../store/slices/authSlice';
import { addToast } from '../../store/slices/uiSlice';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prefs, setPrefs] = useState(
    user?.notificationPreferences || { emailOrders: true, emailPromotions: true, inAppUpdates: true }
  );
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', {
        name,
        phone,
        notificationPreferences: prefs,
      });
      dispatch(setUser(data.user));
      dispatch(addToast({ message: 'Profile updated successfully.' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      dispatch(addToast({ message: data.message }));
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">Profile & Preferences</h1>

      <form onSubmit={handleProfileSave} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
          <User className="h-5 w-5 text-orange-600" /> Personal Information
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Email Address</label>
            <input type="email" disabled value={user?.email || ''} className="input-field bg-gray-50" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="border-t border-gray-100 pt-4">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-900">
            <Bell className="h-4 w-4 text-orange-600" /> Notification Preferences
          </h3>
          <div className="space-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.emailOrders}
                onChange={(e) => setPrefs({ ...prefs, emailOrders: e.target.checked })}
              />
              Email alerts for order status & invoices
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.emailPromotions}
                onChange={(e) => setPrefs({ ...prefs, emailPromotions: e.target.checked })}
              />
              Festival offers & new cotton wick releases
            </label>
          </div>
        </div>

        <button type="submit" className="btn-primary">
          Save Profile Changes
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
          <Lock className="h-5 w-5 text-orange-600" /> Change Password
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="password"
            placeholder="Current Password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            className="input-field"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password (min 6 chars)"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            className="input-field"
          />
        </div>
        <button type="submit" className="btn-secondary">
          Update Password
        </button>
      </form>
    </div>
  );
}
