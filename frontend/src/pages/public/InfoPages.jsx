import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Flame, Phone, Mail, MapPin, ChevronDown } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-br from-orange-50 to-amber-50 p-8 sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
          <Flame className="h-3.5 w-3.5" /> Our Sacred Heritage
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold text-gray-900 sm:text-4xl">
          Pure Cotton Wicks for Every Sacred Moment
        </h1>
        <p className="mt-4 text-base leading-relaxed text-gray-700">
          Cotton Wicks Store was founded with a simple devotion: every home diya and temple lamp
          deserves pure, unbleached, chemical-free cotton battis. Working directly with cotton
          farming cooperatives and rural artisan women groups across Maharashtra and Tamil Nadu, we
          deliver hygienically packed Regular, Long Phool, Round Gol, Saffron-Tipped, and
          Ready-to-Use Ghee Wicks across India.
        </p>
      </div>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            title: '100% Unbleached Cotton',
            text: 'No chlorine bleach, synthetic polyester mix, or artificial brighteners — ensuring a calm, soot-free golden flame.',
          },
          {
            title: 'Artisan Livelihoods',
            text: 'Every handmade pack empowers women self-help groups practicing traditional wick-rolling.',
          },
          {
            title: 'Temple & Wholesale Supply',
            text: 'Dedicated 1kg and 5kg bulk cartons with GST invoicing for mandirs, ashrams, and spiritual trusts.',
          },
        ].map((item) => (
          <div key={item.title} className="card p-6">
            <h3 className="font-bold text-gray-900">{item.title}</h3>
            <p className="mt-2 text-sm text-gray-600">{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const dispatch = useDispatch();
  const storeInfo = useSelector((state) => state.ui.storeInfo);
  const [form, setForm] = useState({
    type: 'contact',
    name: '',
    email: '',
    phone: '',
    organization: '',
    estimatedQuantity: '',
    subject: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/public/inquiries', form);
      dispatch(addToast({ message: data.message }));
      setForm({
        type: 'contact',
        name: '',
        email: '',
        phone: '',
        organization: '',
        estimatedQuantity: '',
        subject: '',
        message: '',
      });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-gray-900">
        Contact Us & Temple Bulk Enquiries
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Reach out for customer support, temple wholesale pricing, or custom festival packs.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="card p-6 space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-gray-900">Store Headquarters</p>
                <p className="text-sm text-gray-600">{storeInfo.businessAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-gray-900">Phone & WhatsApp</p>
                <p className="text-sm text-gray-600">{storeInfo.contactPhone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-gray-900">Support Email</p>
                <p className="text-sm text-gray-600">{storeInfo.contactEmail}</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4 p-6 lg:col-span-7">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setForm({ ...form, type: 'contact' })}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                form.type === 'contact' ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              General Enquiry
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, type: 'bulk_order' })}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                form.type === 'bulk_order' ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              Wholesale / Bulk Order Enquiry
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Your Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field"
            />
            <input
              type="tel"
              placeholder="Mobile Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input-field"
            />
            <input
              type="text"
              placeholder="Subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="input-field"
            />
          </div>

          {form.type === 'bulk_order' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Temple / Ashram / Store Name"
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Estimated Quantity (e.g. 25 kg)"
                value={form.estimatedQuantity}
                onChange={(e) => setForm({ ...form, estimatedQuantity: e.target.value })}
                className="input-field"
              />
            </div>
          )}

          <textarea
            rows={4}
            required
            placeholder="Write your message or bulk cotton wick requirements..."
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="input-field"
          />
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Sending...' : 'Submit Enquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState(0);
  const faqs = [
    {
      q: 'Are your cotton wicks 100% pure and unbleached?',
      a: 'Yes! All Cotton Wicks Store battis are crafted from natural, unbleached Indian cotton without polyester blends or harsh chemical whiteners.',
    },
    {
      q: 'How long does delivery take across India?',
      a: 'Orders are dispatched within 24 hours and typically delivered in 2–5 business days. Shipping is free on orders above ₹499.',
    },
    {
      q: 'Do you provide GST invoices for temple trusts and bulk buyers?',
      a: 'Yes, every confirmed order automatically generates a downloadable GST Tax Invoice with HSN code, CGST/SGST breakdown, and seller GSTIN.',
    },
    {
      q: 'What payment methods are accepted?',
      a: 'We accept secure payments exclusively via UPI ID (GPay, PhonePe, Paytm, BHIM) and Dynamic UPI QR Code scan.',
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-gray-900">Frequently Asked Questions</h1>
      <div className="mt-6 space-y-3">
        {faqs.map((item, idx) => (
          <div key={idx} className="card overflow-hidden">
            <button
              onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="flex w-full items-center justify-between p-5 text-left font-bold text-gray-900"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`h-5 w-5 text-orange-600 transition-transform ${
                  openIdx === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openIdx === idx && <div className="border-t border-gray-100 px-5 py-4 text-sm text-gray-600">{item.a}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PolicyPage({ type }) {
  const storeInfo = useSelector((state) => state.ui.storeInfo);
  const map = {
    privacy: { title: 'Privacy Policy', body: storeInfo.privacyPolicy },
    terms: { title: 'Terms & Conditions', body: storeInfo.termsAndConditions },
    returns: { title: 'Return & Refund Policy', body: storeInfo.returnPolicy },
    shipping: {
      title: 'Shipping Policy',
      body: `Orders above ₹${storeInfo.freeShippingThreshold || 499} qualify for FREE shipping across India. Standard shipping charge of ₹${storeInfo.shippingCharges || 49} applies below the threshold. All orders are moisture-sealed and shipped within 24 business hours.`,
    },
  };
  const info = map[type] || map.privacy;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="card p-8">
        <h1 className="font-display text-3xl font-bold text-gray-900">{info.title}</h1>
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-700">{info.body}</p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-6xl font-extrabold text-orange-600">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-gray-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-gray-500">
        The cotton wicks page you are looking for could not be found.
      </p>
      <Link to="/" className="btn-primary mt-6">
        Return to Storefront
      </Link>
    </div>
  );
}
