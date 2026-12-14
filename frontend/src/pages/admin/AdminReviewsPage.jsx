import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Eye, EyeOff, Send } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export default function AdminReviewsPage() {
  const dispatch = useDispatch();
  const [reviews, setReviews] = useState([]);
  const [replyText, setReplyText] = useState({});

  const load = () => {
    api.get('/admin/reviews').then((res) => setReviews(res.data.reviews || []));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleHide = async (rev) => {
    await api.put(`/admin/reviews/${rev._id}`, { isHidden: !rev.isHidden });
    dispatch(addToast({ message: rev.isHidden ? 'Review restored.' : 'Review hidden.' }));
    load();
  };

  const sendReply = async (revId) => {
    if (!replyText[revId]?.trim()) return;
    await api.put(`/admin/reviews/${revId}`, { adminReply: replyText[revId] });
    dispatch(addToast({ message: 'Admin response posted.' }));
    setReplyText({ ...replyText, [revId]: '' });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">Reviews Moderation</h1>
      {reviews.length === 0 ? (
        <div className="card p-10 text-center text-sm text-gray-500">No customer reviews yet.</div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r._id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                    {r.rating} ★
                  </span>{' '}
                  <strong className="text-sm text-gray-900">{r.product?.name}</strong>
                  <p className="text-xs text-gray-500">
                    By {r.user?.name} ({r.user?.email}) • Reports: {r.reportCount || 0}
                  </p>
                </div>
                <button
                  onClick={() => toggleHide(r)}
                  className="btn-outline !py-1.5 text-xs"
                >
                  {r.isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {r.isHidden ? 'Unhide' : 'Hide'}
                </button>
              </div>
              <p className="mt-2 text-sm text-gray-700">{r.comment}</p>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  placeholder="Write an official store reply..."
                  value={replyText[r._id] || ''}
                  onChange={(e) => setReplyText({ ...replyText, [r._id]: e.target.value })}
                  className="input-field !py-1.5 text-xs"
                />
                <button onClick={() => sendReply(r._id)} className="btn-secondary !py-1.5 text-xs">
                  <Send className="h-3.5 w-3.5" /> Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
