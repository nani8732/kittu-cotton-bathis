import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Trash2, Plus } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export default function AdminBannersPage() {
  const dispatch = useDispatch();
  const [banners, setBanners] = useState([]);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    badgeText: 'Festival Special',
    ctaText: 'Shop Now',
    image: '/images/banners/hero-diya.svg',
    linkUrl: '/products',
    placement: 'hero',
  });

  const load = () => {
    api.get('/admin/banners').then((res) => setBanners(res.data.banners || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append('image', file);
      await api.post('/admin/banners', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      dispatch(addToast({ message: 'Banner published!' }));
      setForm({ ...form, title: '', subtitle: '' });
      setFile(null);
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const toggleBanner = async (b) => {
    await api.put(`/admin/banners/${b._id}`, { isActive: !b.isActive });
    load();
  };

  const deleteBanner = async (id) => {
    await api.delete(`/admin/banners/${id}`);
    dispatch(addToast({ message: 'Banner deleted.' }));
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">Promotional Banners</h1>

      <form onSubmit={handleCreate} className="card grid gap-4 p-5 sm:grid-cols-2">
        <input
          type="text"
          required
          placeholder="Banner Headline"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="input-field"
        />
        <input
          type="text"
          placeholder="Subtitle"
          value={form.subtitle}
          onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
          className="input-field"
        />
        <input
          type="text"
          placeholder="Link URL (e.g. /products)"
          value={form.linkUrl}
          onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
          className="input-field"
        />
        <select
          value={form.placement}
          onChange={(e) => setForm({ ...form, placement: e.target.value })}
          className="input-field"
        >
          <option value="hero">Hero Carousel</option>
          <option value="promo_strip">Promo Strip</option>
          <option value="festival_offer">Festival Offer</option>
        </select>
        <input
          type="text"
          placeholder="Banner Image URL"
          value={form.image}
          onChange={(e) => setForm({ ...form, image: e.target.value })}
          className="input-field"
        />
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="text-xs text-gray-600 self-center"
        />
        <button type="submit" className="btn-primary sm:col-span-2 w-fit">
          <Plus className="h-4 w-4" /> Add Banner
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {banners.map((b) => (
          <div key={b._id} className="card overflow-hidden p-4">
            <img src={b.image} alt={b.title} className="h-32 w-full rounded-xl object-cover" />
            <h3 className="mt-3 text-sm font-bold text-gray-900">{b.title}</h3>
            <p className="text-xs text-gray-500">{b.subtitle}</p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <button
                onClick={() => toggleBanner(b)}
                className={`rounded-full px-2.5 py-0.5 font-bold ${
                  b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                }`}
              >
                {b.isActive ? 'Active' : 'Inactive'}
              </button>
              <button onClick={() => deleteBanner(b._id)} className="text-red-500">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
