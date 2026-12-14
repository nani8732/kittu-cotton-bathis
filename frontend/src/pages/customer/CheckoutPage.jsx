import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  CheckCircle2,
  MapPin,
  QrCode,
  Smartphone,
  ShieldCheck,
  FileDown,
  Truck,
  User,
  Copy,
  ExternalLink,
} from 'lucide-react';
import api from '../../lib/api';
import { downloadOrderInvoicePdf } from '../../lib/downloadInvoice';
import { fetchCart } from '../../store/slices/cartSlice';
import { addToast } from '../../store/slices/uiSlice';

const STEPS = [
  'Customer Details',
  'Delivery Address',
  'Order Summary',
  'UPI / QR Payment',
  'Confirmation',
];

export default function CheckoutPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items, pricing } = useSelector((state) => state.cart);

  const [step, setStep] = useState(0);
  const [customerDetails, setCustomerDetails] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
  });
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('new');
  const [addressForm, setAddressForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    houseNumber: '',
    street: '',
    city: '',
    district: '',
    state: '',
    pinCode: '',
    landmark: '',
    saveAddress: true,
  });

  const [paymentMethod, setPaymentMethod] = useState('QR');
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [upiSession, setUpiSession] = useState(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [customerUpiId, setCustomerUpiId] = useState('');
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [submittingUtr, setSubmittingUtr] = useState(false);

  useEffect(() => {
    dispatch(fetchCart());
    api
      .get('/addresses')
      .then((res) => {
        const list = res.data.addresses || [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def._id);
      })
      .catch(() => {});
  }, [dispatch]);

  const activeShippingAddress =
    selectedAddressId !== 'new'
      ? savedAddresses.find((a) => a._id === selectedAddressId) || addressForm
      : addressForm;

  const handleSaveAddressAndNext = async (e) => {
    e.preventDefault();
    if (selectedAddressId === 'new') {
      if (
        !addressForm.houseNumber ||
        !addressForm.street ||
        !addressForm.city ||
        !addressForm.district ||
        !addressForm.state ||
        !/^\d{6}$/.test(addressForm.pinCode)
      ) {
        dispatch(
          addToast({
            type: 'error',
            message: 'Please complete all address fields with a 6-digit PIN code.',
          })
        );
        return;
      }
      if (addressForm.saveAddress) {
        try {
          const { data } = await api.post('/addresses', {
            ...addressForm,
            fullName: addressForm.fullName || customerDetails.fullName,
            phone: addressForm.phone || customerDetails.phone,
          });
          setSavedAddresses((prev) => [data.address, ...prev]);
          setSelectedAddressId(data.address._id);
        } catch (err) {
          dispatch(addToast({ type: 'error', message: err.message }));
          return;
        }
      }
    }
    setStep(2);
  };

  const handleCreateOrderAndShowQr = async () => {
    setCreatingOrder(true);
    try {
      const { data } = await api.post('/orders', {
        customerDetails,
        shippingAddress: activeShippingAddress,
        paymentMethod,
      });
      const order = data.order;
      setActiveOrder(order);

      const upiRes = await api.post('/payments/create-upi', { orderId: order._id });
      setUpiSession(upiRes.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    if (!activeOrder) return;
    setSubmittingUtr(true);
    try {
      const fd = new FormData();
      fd.append('orderId', activeOrder._id);
      fd.append('utrNumber', utrNumber.trim());
      fd.append('customerUpiId', customerUpiId.trim());
      if (screenshotFile) fd.append('screenshot', screenshotFile);

      const { data } = await api.post('/payments/submit-upi', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setActiveOrder(data.order);
      dispatch(fetchCart());
      setStep(4);
      dispatch(addToast({ message: 'UPI UTR submitted! Verification in progress.' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setSubmittingUtr(false);
    }
  };

  const handleCancelPayment = async () => {
    if (!activeOrder) return;
    await api.post('/payments/cancelled', { orderId: activeOrder._id });
    setActiveOrder(null);
    setUpiSession(null);
    dispatch(addToast({ type: 'info', message: 'Order payment cancelled and stock released.' }));
  };

  const copyUpiId = () => {
    if (!upiSession?.storeUpiId) return;
    navigator.clipboard?.writeText(upiSession.storeUpiId);
    dispatch(addToast({ message: `Copied UPI ID: ${upiSession.storeUpiId}` }));
  };

  const handleDownloadInvoice = async () => {
    if (!activeOrder) return;
    try {
      await downloadOrderInvoicePdf(activeOrder._id, activeOrder.orderNumber);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  if (items.length === 0 && step < 4 && !activeOrder) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-xl font-bold text-gray-900">Your cart is empty</h2>
        <Link to="/products" className="btn-primary mt-4">
          Shop Cotton Wicks
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">Secure UPI & QR Checkout</h1>

      {/* Stepper */}
      <div className="card flex flex-wrap items-center justify-between gap-2 p-4">
        {STEPS.map((label, idx) => (
          <div key={label} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                idx < step
                  ? 'bg-emerald-600 text-white'
                  : idx === step
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-100 text-gray-500'
              }`}
            >
              {idx < step ? '✓' : idx + 1}
            </span>
            <span
              className={`text-xs font-semibold sm:text-sm ${
                idx === step ? 'text-orange-700' : 'text-gray-500'
              }`}
            >
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Step 1: Customer Details */}
      {step === 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setStep(1);
          }}
          className="card max-w-2xl space-y-4 p-6"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <User className="h-5 w-5 text-orange-600" /> Step 1: Customer Contact Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-gray-700">Full Name</label>
              <input
                type="text"
                required
                value={customerDetails.fullName}
                onChange={(e) => setCustomerDetails({ ...customerDetails, fullName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">Mobile Number</label>
              <input
                type="tel"
                required
                value={customerDetails.phone}
                onChange={(e) => setCustomerDetails({ ...customerDetails, phone: e.target.value })}
                placeholder="10-digit mobile number"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">Email Address</label>
              <input
                type="email"
                required
                value={customerDetails.email}
                onChange={(e) => setCustomerDetails({ ...customerDetails, email: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            Continue to Delivery Address →
          </button>
        </form>
      )}

      {/* Step 2: Delivery Address */}
      {step === 1 && (
        <form onSubmit={handleSaveAddressAndNext} className="card space-y-5 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <MapPin className="h-5 w-5 text-orange-600" /> Step 2: Select Delivery Address
          </h2>

          {savedAddresses.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {savedAddresses.map((addr) => (
                <label
                  key={addr._id}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    selectedAddressId === addr._id
                      ? 'border-orange-500 bg-orange-50/50 ring-2 ring-orange-100'
                      : 'border-gray-200 hover:border-orange-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="addr"
                      checked={selectedAddressId === addr._id}
                      onChange={() => setSelectedAddressId(addr._id)}
                      className="text-orange-600"
                    />
                    <span className="font-bold text-gray-900">{addr.fullName}</span>
                    <span className="rounded bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                      {addr.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-gray-600">
                    {addr.houseNumber}, {addr.street}, {addr.city}, {addr.district}, {addr.state} -{' '}
                    <strong>{addr.pinCode}</strong>
                  </p>
                  <p className="mt-1 text-xs text-gray-500">Mobile: {addr.phone}</p>
                </label>
              ))}

              <label
                className={`flex cursor-pointer items-center justify-center rounded-2xl border border-dashed p-4 text-sm font-bold ${
                  selectedAddressId === 'new'
                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                    : 'border-gray-300 text-gray-600'
                }`}
              >
                <input
                  type="radio"
                  name="addr"
                  checked={selectedAddressId === 'new'}
                  onChange={() => setSelectedAddressId('new')}
                  className="mr-2"
                />
                + Add a New Delivery Address
              </label>
            </div>
          )}

          {(selectedAddressId === 'new' || savedAddresses.length === 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="House / Flat / Temple No."
                value={addressForm.houseNumber}
                onChange={(e) => setAddressForm({ ...addressForm, houseNumber: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="Street / Colony / Locality"
                value={addressForm.street}
                onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="Village / City"
                value={addressForm.city}
                onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="District"
                value={addressForm.district}
                onChange={(e) => setAddressForm({ ...addressForm, district: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={addressForm.state}
                onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                maxLength={6}
                placeholder="6-Digit PIN Code"
                value={addressForm.pinCode}
                onChange={(e) => setAddressForm({ ...addressForm, pinCode: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Landmark (Optional)"
                value={addressForm.landmark}
                onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                className="input-field sm:col-span-2"
              />
              <label className="flex items-center gap-2 text-xs font-medium text-gray-700 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={addressForm.saveAddress}
                  onChange={(e) => setAddressForm({ ...addressForm, saveAddress: e.target.checked })}
                />
                Save this address to my profile for future orders
              </label>
            </div>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(0)} className="btn-outline">
              ← Back
            </button>
            <button type="submit" className="btn-primary">
              Review Order Summary →
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Order Summary */}
      {step === 2 && (
        <div className="card space-y-5 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <Truck className="h-5 w-5 text-orange-600" /> Step 3: Order Summary
          </h2>

          <div className="rounded-xl bg-orange-50/60 p-4 text-xs text-gray-700">
            <p className="font-bold text-gray-900">Delivering to: {customerDetails.fullName}</p>
            <p className="mt-0.5">
              {activeShippingAddress.houseNumber}, {activeShippingAddress.street},{' '}
              {activeShippingAddress.city}, {activeShippingAddress.district},{' '}
              {activeShippingAddress.state} - {activeShippingAddress.pinCode}
            </p>
            <p className="mt-0.5">
              Phone: {customerDetails.phone} • Email: {customerDetails.email}
            </p>
          </div>

          <div className="divide-y divide-gray-100">
            {items.map(({ product, quantity }) => (
              <div key={product._id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-bold text-gray-900">{product.name}</p>
                  <p className="text-xs text-gray-500">
                    Qty: {quantity} × ₹{product.sellingPrice} ({product.packSize} wicks/pack)
                  </p>
                </div>
                <span className="font-bold text-gray-900">₹{product.sellingPrice * quantity}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-gray-100 pt-4 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Taxable Value</span>
              <span>₹{pricing.taxableTotal}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>CGST + SGST</span>
              <span>₹{pricing.gstTotal}</span>
            </div>
            {pricing.couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount ({pricing.couponCode})</span>
                <span>-₹{pricing.couponDiscount}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Delivery Charges</span>
              <span>{pricing.deliveryCharges === 0 ? 'FREE' : `₹${pricing.deliveryCharges}`}</span>
            </div>
            <div className="flex justify-between pt-2 text-lg font-extrabold text-orange-600">
              <span>Grand Total</span>
              <span>₹{pricing.grandTotal}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="btn-outline">
              ← Back
            </button>
            <button onClick={() => setStep(3)} className="btn-primary">
              Proceed to UPI / QR Payment →
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Payment via UPI or QR ONLY */}
      {step === 3 && (
        <div className="card max-w-3xl space-y-6 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <QrCode className="h-5 w-5 text-orange-600" /> Step 4: Pay via UPI or QR Code
          </h2>

          {!upiSession ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    paymentMethod === 'QR'
                      ? 'border-orange-500 bg-orange-50 text-orange-900 ring-2 ring-orange-100'
                      : 'border-gray-200 text-gray-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'QR'}
                    onChange={() => setPaymentMethod('QR')}
                    className="mt-1 text-orange-600"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold">
                      <QrCode className="h-4 w-4 text-orange-600" /> Scan & Pay via QR Code
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Scan dynamic amount-locked UPI QR using GPay, PhonePe, Paytm, or BHIM.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    paymentMethod === 'UPI'
                      ? 'border-orange-500 bg-orange-50 text-orange-900 ring-2 ring-orange-100'
                      : 'border-gray-200 text-gray-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'UPI'}
                    onChange={() => setPaymentMethod('UPI')}
                    className="mt-1 text-orange-600"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold">
                      <Smartphone className="h-4 w-4 text-orange-600" /> Pay via UPI ID / App
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Pay directly to our verified store UPI ID or open your UPI app with one tap.
                    </p>
                  </div>
                </label>
              </div>

              <p className="flex items-center gap-2 text-xs text-gray-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Direct zero-fee UPI & QR
                transfer. Stock is reserved for your order as soon as you generate the payment QR.
              </p>

              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="btn-outline">
                  ← Back
                </button>
                <button
                  onClick={handleCreateOrderAndShowQr}
                  disabled={creatingOrder}
                  className="btn-primary flex-1 py-3"
                >
                  {creatingOrder
                    ? 'Generating UPI QR...'
                    : `Generate ${paymentMethod === 'QR' ? 'QR Code' : 'UPI Payment'} for ₹${pricing.grandTotal}`}
                </button>
              </div>
            </>
          ) : (
            <div className="grid gap-6 md:grid-cols-12">
              {/* Left: Dynamic Scannable QR & UPI ID */}
              <div className="flex flex-col items-center rounded-2xl border border-orange-200 bg-orange-50/40 p-5 text-center md:col-span-5">
                <span className="rounded-full bg-orange-600 px-3 py-1 text-xs font-bold text-white">
                  Pay ₹{upiSession.amount}
                </span>
                <p className="mt-2 text-xs font-semibold text-gray-600">
                  Order #{upiSession.orderNumber}
                </p>

                <img
                  src={upiSession.customQrImage || upiSession.qrDataUrl}
                  alt="UPI Payment QR Code"
                  className="mt-3 h-52 w-52 rounded-2xl border border-orange-100 bg-white p-2 shadow-sm"
                />

                <div className="mt-3 w-full rounded-xl border border-orange-200 bg-white px-3 py-2">
                  <p className="text-[11px] text-gray-500">Store UPI ID ({upiSession.payeeName})</p>
                  <div className="mt-0.5 flex items-center justify-center gap-2">
                    <span className="text-xs font-extrabold text-gray-900">
                      {upiSession.storeUpiId}
                    </span>
                    <button
                      type="button"
                      onClick={copyUpiId}
                      className="text-orange-600 hover:text-orange-700"
                      title="Copy UPI ID"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <a
                  href={upiSession.upiUri}
                  className="btn-secondary mt-3 w-full !py-2 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open in UPI App
                </a>
              </div>

              {/* Right: Submit UTR Reference */}
              <form onSubmit={handleSubmitUtr} className="space-y-4 md:col-span-7">
                <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Step 1:</strong> Scan the QR code or pay ₹{upiSession.amount} to{' '}
                  <strong>{upiSession.storeUpiId}</strong>.<br />
                  <strong>Step 2:</strong> Enter your 12-digit UPI UTR / Transaction Reference ID
                  below to submit your payment.
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-700">
                    UPI UTR / Transaction Reference Number *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={8}
                    maxLength={30}
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                    placeholder="e.g. 434412345678"
                    className="input-field uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-700">
                    Your UPI ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={customerUpiId}
                    onChange={(e) => setCustomerUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-700">
                    Payment Screenshot (Optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                    className="text-xs text-gray-600"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCancelPayment}
                    className="btn-outline text-red-600"
                  >
                    Cancel Order
                  </button>
                  <button type="submit" disabled={submittingUtr} className="btn-primary flex-1 py-3">
                    {submittingUtr ? 'Submitting UTR...' : 'Submit Payment & Complete Order'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Step 5: Confirmation */}
      {step === 4 && activeOrder && (
        <div className="card mx-auto max-w-2xl p-8 text-center">
          <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" />
          <h2 className="mt-4 font-display text-2xl font-bold text-gray-900">
            Order Placed — Payment Verification Pending
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Order ID: <strong className="text-orange-600">{activeOrder.orderNumber}</strong>
          </p>
          <p className="mt-2 text-sm text-gray-500">
            We received your UPI UTR <strong>{utrNumber}</strong>. As soon as our team verifies the
            UPI receipt, your order status moves to <strong>Order Confirmed</strong>.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={handleDownloadInvoice} className="btn-secondary">
              <FileDown className="h-4 w-4" /> Download GST Invoice (PDF)
            </button>
            <Link to={`/customer/orders/${activeOrder._id}`} className="btn-primary">
              Track Order
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
