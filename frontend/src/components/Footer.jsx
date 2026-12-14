import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Mail, Phone, MapPin, MessageCircle, Send } from 'lucide-react';
import api from '../lib/api';
import { addToast } from '../store/slices/uiSlice';

export default function Footer() {
  const dispatch = useDispatch();
  const storeInfo = useSelector((state) => state.ui.storeInfo);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/public/inquiries', { type: 'newsletter', email });
      dispatch(addToast({ message: data.message }));
      setEmail('');
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="mt-16 border-t border-orange-100 bg-gray-950 text-gray-300">
      {/* Newsletter Strip */}
      <div className="border-b border-gray-800 bg-gradient-to-r from-orange-950/80 to-gray-950 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:px-6 lg:flex-row">
          <div>
            <h3 className="font-display text-xl font-bold text-white">
              Receive Festival Offers & Sacred Pooja Guides
            </h3>
            <p className="text-sm text-gray-400">
              Get exclusive Diwali, Navratri & wholesale cotton wick discounts directly in your inbox.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="flex w-full max-w-md gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full rounded-xl border border-gray-700 bg-gray-900 px-4 py-2.5 text-sm text-white outline-none focus:border-orange-500"
            />
            <button type="submit" disabled={submitting} className="btn-primary shrink-0">
              <Send className="h-4 w-4" /> Subscribe
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <h4 className="mb-3 font-display text-lg font-bold text-white">Cotton Wicks Store</h4>
          <p className="mb-4 text-sm leading-relaxed text-gray-400">
            {storeInfo.tagline || 'Pure Cotton Wicks for Every Sacred Moment'}. Handpicked natural cotton
            crafted for clean, soot-free daily poojas and temple festivals.
          </p>
          <a
            href={`https://wa.me/${storeInfo.whatsappNumber || '919490033792'}?text=Namaste!%20I%20would%20like%20to%20enquire%20about%20cotton%20wicks.`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" /> WhatsApp Support
          </a>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-orange-400">
            Shop Categories
          </h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/categories/regular-cotton-wicks" className="hover:text-white">Regular Cotton Wicks</Link></li>
            <li><Link to="/categories/long-cotton-wicks" className="hover:text-white">Long Phool Batti</Link></li>
            <li><Link to="/categories/round-cotton-wicks" className="hover:text-white">Round Gol Batti</Link></li>
            <li><Link to="/categories/ready-to-use-cotton-wicks" className="hover:text-white">Ready-to-Use Ghee Wicks</Link></li>
            <li><Link to="/categories/bulk-cotton-wicks" className="hover:text-white">Temple Bulk Cartons</Link></li>
            <li><Link to="/categories/special-festival-packs" className="hover:text-white">Special Festival Packs</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-orange-400">
            Customer Care & Policies
          </h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact Us & Bulk Enquiry</Link></li>
            <li><Link to="/faq" className="hover:text-white">Frequently Asked Questions</Link></li>
            <li><Link to="/policies/shipping" className="hover:text-white">Shipping Policy</Link></li>
            <li><Link to="/policies/returns" className="hover:text-white">Return & Refund Policy</Link></li>
            <li><Link to="/policies/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/policies/terms" className="hover:text-white">Terms & Conditions</Link></li>
            <li><Link to="/admin/login" className="text-orange-400 hover:text-orange-300">Admin Portal</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-orange-400">
            Registered Office
          </h4>
          <ul className="space-y-3 text-sm text-gray-400">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
              <span>{storeInfo.businessAddress}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-orange-500" />
              <span>{storeInfo.contactPhone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-orange-500" />
              <span>{storeInfo.contactEmail}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-gray-800 py-5 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Cotton Wicks Store. All rights reserved. •{' '}
        <a href="/sitemap.xml" className="hover:text-orange-400">
          Sitemap
        </a>
      </div>
    </footer>
  );
}
