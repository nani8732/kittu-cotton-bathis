import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { FileDown, Receipt, XCircle, RotateCcw, Truck, QrCode } from 'lucide-react';
import api from '../../lib/api';
import { downloadOrderInvoicePdf } from '../../lib/downloadInvoice';
import { addToast } from '../../store/slices/uiSlice';

const TIMELINE = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export default function OrderDetailsPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const [order, setOrder] = useState(null);
  const [returns, setReturns] = useState([]);
  const [receipt, setReceipt] = useState(null);
  const [upiSession, setUpiSession] = useState(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [showReturnBox, setShowReturnBox] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadOrder = async () => {
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
      setReturns(data.returns || []);
      if (
        data.order &&
        ['pending', 'failed'].includes(data.order.paymentStatus) &&
        data.order.orderStatus !== 'Cancelled'
      ) {
        const upiRes = await api.post('/payments/create-upi', { orderId: data.order._id });
        setUpiSession(upiRes.data);
      } else {
        setUpiSession(null);
      }
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const submitPendingUtr = async (e) => {
    e.preventDefault();
    try {
      await api.post('/payments/submit-upi', { orderId: order._id, utrNumber });
      dispatch(addToast({ message: 'UPI UTR submitted for verification!' }));
      setUtrNumber('');
      loadOrder();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const downloadInvoice = async () => {
    try {
      await downloadOrderInvoicePdf(id, order?.orderNumber);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const viewReceipt = async () => {
    try {
      const { data } = await api.get(`/orders/${id}/receipt`);
      setReceipt(data.receipt);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleCancel = async () => {
    try {
      const { data } = await api.post(`/orders/${id}/cancel`, {
        reason: 'Cancelled by customer from order page',
      });
      setOrder(data.order);
      dispatch(addToast({ message: 'Order cancelled and stock released.' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/orders/${id}/return`, { reason: returnReason });
      dispatch(addToast({ message: 'Return request submitted.' }));
      setShowReturnBox(false);
      loadOrder();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  if (loading) return <div className="card p-8 text-sm text-gray-500">Loading order details...</div>;
  if (!order) return <div className="card p-8 text-sm text-red-600">Order not found.</div>;

  const activeIndex = TIMELINE.indexOf(order.orderStatus);
  const canCancel = ['Order Placed', 'Order Confirmed', 'Processing', 'Packed'].includes(
    order.orderStatus
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/customer/orders" className="text-xs font-bold text-orange-600 hover:underline">
            ← Back to My Orders
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold text-gray-900">
            Order {order.orderNumber}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={downloadInvoice} className="btn-secondary !py-2 text-xs">
            <FileDown className="h-4 w-4" /> Download PDF Invoice
          </button>
          <button onClick={viewReceipt} className="btn-outline !py-2 text-xs">
            <Receipt className="h-4 w-4" /> Payment Receipt
          </button>
          {canCancel && (
            <button
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <XCircle className="h-4 w-4" /> Cancel Order
            </button>
          )}
          {order.orderStatus === 'Delivered' && returns.length === 0 && (
            <button
              onClick={() => setShowReturnBox(!showReturnBox)}
              className="btn-outline !py-2 text-xs"
            >
              <RotateCcw className="h-4 w-4" /> Request Return
            </button>
          )}
        </div>
      </div>

      {/* Pending / Retry UPI & QR Payment Box */}
      {upiSession && (
        <div className="card border-orange-200 bg-orange-50/40 p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-orange-900">
            <QrCode className="h-4 w-4 text-orange-600" /> Complete Your UPI / QR Payment (₹{order.pricing.grandTotal})
          </h3>
          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
            <img
              src={upiSession.customQrImage || upiSession.qrDataUrl}
              alt="UPI QR"
              className="h-36 w-36 rounded-xl border bg-white p-1.5"
            />
            <form onSubmit={submitPendingUtr} className="flex-1 space-y-3 w-full">
              <p className="text-xs text-gray-700">
                Scan QR or pay to UPI ID: <strong>{upiSession.storeUpiId}</strong>
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  minLength={8}
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                  placeholder="Enter 12-digit UPI UTR / Ref ID"
                  className="input-field !py-2 text-xs uppercase font-mono"
                />
                <button type="submit" className="btn-primary !py-2 text-xs shrink-0">
                  Submit UTR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Tracking Stepper */}
      <div className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
            <Truck className="h-5 w-5 text-orange-600" /> Delivery Tracking
          </h2>
          {order.trackingNumber && (
            <span className="text-xs font-semibold text-gray-500">
              {order.courierPartner}: <strong>{order.trackingNumber}</strong>
            </span>
          )}
        </div>

        {order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned' ? (
          <div className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">
            Status: {order.orderStatus} {order.cancelReason ? `— ${order.cancelReason}` : ''}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-7">
            {TIMELINE.map((st, idx) => {
              const reached = idx <= activeIndex;
              return (
                <div key={st} className="text-center">
                  <div
                    className={`mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      reached ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {reached ? '✓' : idx + 1}
                  </div>
                  <p
                    className={`text-[11px] font-semibold ${
                      reached ? 'text-gray-900' : 'text-gray-400'
                    }`}
                  >
                    {st}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Return Form */}
      {showReturnBox && (
        <form onSubmit={handleReturnSubmit} className="card space-y-3 p-5">
          <h3 className="font-bold text-gray-900">Request Return</h3>
          <textarea
            rows={3}
            required
            placeholder="Describe reason for return (e.g. damaged packaging, wrong pack size)..."
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            className="input-field"
          />
          <button type="submit" className="btn-primary">
            Submit Return Request
          </button>
        </form>
      )}

      {/* Payment Receipt Box */}
      {receipt && (
        <div className="card border-orange-200 bg-orange-50/40 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-900">Payment Receipt: {receipt.receiptNumber}</h3>
            <button onClick={() => setReceipt(null)} className="text-xs font-bold text-gray-500">
              Close
            </button>
          </div>
          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
            <p>Method: <strong>{receipt.paymentMethod}</strong></p>
            <p>Status: <strong className="uppercase">{receipt.paymentStatus}</strong></p>
            <p>Amount: <strong>₹{receipt.amountPaid}</strong></p>
            {receipt.utrNumber && (
              <p>UPI UTR #: <strong className="font-mono">{receipt.utrNumber}</strong></p>
            )}
            {receipt.storeUpiId && (
              <p>Paid To UPI: <strong>{receipt.storeUpiId}</strong></p>
            )}
            {receipt.invoiceNumber && (
              <p>Invoice #: <strong>{receipt.invoiceNumber}</strong></p>
            )}
          </div>
        </div>
      )}

      {/* Items & Shipping Address */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 font-bold text-gray-900">Shipping Address</h3>
          <p className="text-sm font-semibold text-gray-900">{order.shippingAddress.fullName}</p>
          <p className="mt-1 text-xs text-gray-600">
            {order.shippingAddress.houseNumber}, {order.shippingAddress.street},{' '}
            {order.shippingAddress.city}, {order.shippingAddress.district},{' '}
            {order.shippingAddress.state} - {order.shippingAddress.pinCode}
          </p>
          <p className="mt-1 text-xs text-gray-500">Phone: {order.shippingAddress.phone}</p>
        </div>

        <div className="card p-5 text-xs space-y-1.5">
          <h3 className="mb-2 text-sm font-bold text-gray-900">Payment & Tax Breakdown</h3>
          <div className="flex justify-between"><span>Taxable Amount</span><span>₹{order.pricing.taxableTotal}</span></div>
          <div className="flex justify-between"><span>GST (CGST+SGST)</span><span>₹{order.pricing.gstTotal}</span></div>
          <div className="flex justify-between"><span>Delivery</span><span>{order.pricing.deliveryCharges === 0 ? 'FREE' : `₹${order.pricing.deliveryCharges}`}</span></div>
          <div className="flex justify-between border-t pt-2 text-sm font-extrabold text-orange-600">
            <span>Grand Total</span><span>₹{order.pricing.grandTotal}</span>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 font-bold text-gray-900">Ordered Cotton Wicks</h3>
        <div className="divide-y divide-gray-100">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-bold text-gray-900">{item.name}</p>
                <p className="text-xs text-gray-500">
                  SKU: {item.sku} • {item.weight} • {item.packSize} wicks • Qty: {item.quantity}
                </p>
              </div>
              <span className="font-bold text-gray-900">₹{item.lineTotal}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
