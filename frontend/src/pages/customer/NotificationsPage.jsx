import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../../lib/api';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);

  const load = () => {
    api.get('/notifications').then((res) => setNotifications(res.data.notifications || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-gray-900">Notifications</h1>
        {notifications.length > 0 && (
          <button onClick={markAll} className="btn-outline !py-1.5 text-xs">
            <CheckCheck className="h-4 w-4 text-orange-600" /> Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell className="mx-auto mb-3 h-12 w-12 text-orange-200" />
          <p className="text-sm text-gray-500">No notifications right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && markRead(n._id)}
              className={`card cursor-pointer p-4 transition ${
                n.isRead ? 'bg-white' : 'border-orange-200 bg-orange-50/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-gray-900">{n.title}</p>
                <span className="text-[11px] text-gray-400">
                  {new Date(n.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-600">{n.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
