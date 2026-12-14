import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Search, FileDown, CheckCircle2, XCircle } from 'lucide-react';
import api from '../../lib/api';
import { downloadOrderInvoicePdf } from '../../lib/downloadInvoice';
import { addToast } from '../../store/slices/uiSlice';

const STATUSES = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
];

export default function AdminOrdersPage() {
  const dispatch = useDispatch();
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const load = () => {
    const params = new URLSearchParams({
      search,
      orderStatus: statusFilter,
      paymentStatus: paymentFilter,
    });
    api.get(`/admin/orders?${params.toString()}`).then((res) => {
      setOrders(res.data.orders || []);
      setReturns(res.data.pendingReturns || []);
    });
  };

  useEffect(() => {
    load();
  }, [search, statusFilter, paymentFilter]);

  const updateStatus = async (orderId, orderStatus) => {
    try {
      await api.put(`/admin/orders/${orderId}/status`, { orderStatus });
      dispatch(addToast({ message: `Order updated to ${orderStatus}.` }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleVerifyPayment = async (orderId, action) => {
    try {
      const { data } = await api.post(`/admin/payments/${orderId}/verify`, {
        action,
        reason: action === 'reject' ? 'UTR could not be matched' : '',
      });
      dispatch(addToast({ message: data.message }));
      setSelectedOrder(null);
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleReturn = async (returnId, status, initiateRefund) => {
    try {
      await api.put(`/admin/returns/${returnId}`, {
        status,
        initiateRefund,
        adminNote: `Processed as ${status}`,
      });
      dispatch(addToast({ message: 'Return processed.' }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const downloadInvoice = async (order) => {
    try {
      await downloadOrderInvoicePdf(order._id, order.orderNumber);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">
        Order, UPI Verification & Return Management
      </h1>

      {/* Filters */}
      <div className="card grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order #, Customer..."
            className="input-field !pl-9 !py-2 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field !py-2 text-xs"
        >
          <option value="all">All Delivery Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="input-field !py-2 text-xs"
        >
          <option value="all">All Payment Statuses</option>
          <option value="pending">Pending</option>
          <option value="verification_pending">Verification Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Pending Returns */}
      {returns.length > 0 && (
        <div className="card border-amber-200 bg-amber-50/40 p-4">
          <h2 className="mb-3 text-sm font-bold text-amber-900">
            Pending Return Requests ({returns.length})
          </h2>
          <div className="space-y-2 text-xs">
            {returns.map((ret) => (
              <div key={ret._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3">
                <div>
                  <p className="font-bold">
                    {ret.order?.orderNumber} — {ret.user?.name}
                  </p>
                  <p className="text-gray-600">Reason: {ret.reason}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleReturn(ret._id, 'Completed', true)}
                    className="btn-primary !px-3 !py-1.5 text-xs"
                  >
                    Approve & Refund
                  </button>
                  <button
                    onClick={() => handleReturn(ret._id, 'Rejected', false)}
                    className="btn-outline !px-3 !py-1.5 text-xs text-red-600"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="card overflow-x-auto p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="py-2 pr-3">Order #</th>
              <th className="py-2 pr-3">Customer</th>
              <th className="py-2 pr-3">UPI / QR Payment</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2 pr-3">Update Status</th>
              <th className="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((ord) => (
              <tr key={ord._id}>
                <td className="py-3 pr-3">
                  <p className="font-bold text-gray-900">{ord.orderNumber}</p>
                  <p className="text-[10px] text-gray-400">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </td>
                <td className="py-3 pr-3">
                  <p className="font-semibold">{ord.customerDetails.fullName}</p>
                  <p className="text-[11px] text-gray-500">{ord.customerDetails.phone}</p>
                </td>
                <td className="py-3 pr-3">
                  <p className="font-semibold">
                    {ord.paymentMethod} •{' '}
                    <span
                      className={`uppercase ${
                        ord.paymentStatus === 'paid'
                          ? 'text-emerald-700'
                          : ord.paymentStatus === 'verification_pending'
                            ? 'text-amber-700'
                            : 'text-gray-600'
                      }`}
                    >
                      {ord.paymentStatus.replace(/_/g, ' ')}
                    </span>
                  </p>
                  {ord.payment?.utrNumber && (
                    <p className="font-mono text-[11px] text-orange-700">
                      UTR: {ord.payment.utrNumber}
                    </p>
                  )}
                </td>
                <td className="py-3 pr-3 font-bold">₹{ord.pricing.grandTotal}</td>
                <td className="py-3 pr-3">
                  <select
                    value={ord.orderStatus}
                    onChange={(e) => updateStatus(ord._id, e.target.value)}
                    className="rounded-lg border border-gray-200 px-2 py-1 text-xs font-semibold"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    {ord.paymentStatus === 'verification_pending' && (
                      <>
                        <button
                          onClick={() => handleVerifyPayment(ord._id, 'verify')}
                          className="text-emerald-600 hover:text-emerald-700"
                          title="Verify UPI Payment & Confirm Order"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleVerifyPayment(ord._id, 'reject')}
                          className="text-red-600 hover:text-red-700"
                          title="Reject UTR"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => setSelectedOrder(ord)}
                      className="text-orange-600 font-bold hover:underline"
                    >
                      View
                    </button>
                    <button
                      onClick={() => downloadInvoice(ord)}
                      className="text-gray-600 hover:text-orange-600"
                      title="Download PDF Invoice"
                    >
                      <FileDown className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card max-h-[85vh] w-full max-w-2xl overflow-auto p-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">Order {selectedOrder.orderNumber}</h3>
              <button onClick={() => setSelectedOrder(null)} className="text-xs font-bold text-gray-500">
                Close
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <p>
                <strong>Customer:</strong> {selectedOrder.customerDetails.fullName} (
                {selectedOrder.customerDetails.email}, {selectedOrder.customerDetails.phone})
              </p>
              <p>
                <strong>Address:</strong> {selectedOrder.shippingAddress.houseNumber},{' '}
                {selectedOrder.shippingAddress.street}, {selectedOrder.shippingAddress.city},{' '}
                {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.pinCode}
              </p>
              {selectedOrder.payment?.utrNumber && (
                <div className="rounded-xl border border-orange-200 bg-orange-50 p-3">
                  <p>
                    <strong>Submitted UTR:</strong>{' '}
                    <span className="font-mono">{selectedOrder.payment.utrNumber}</span>
                  </p>
                  {selectedOrder.payment.customerUpiId && (
                    <p><strong>Customer UPI ID:</strong> {selectedOrder.payment.customerUpiId}</p>
                  )}
                  {selectedOrder.payment.paymentScreenshot && (
                    <img
                      src={selectedOrder.payment.paymentScreenshot}
                      alt="Payment Proof"
                      className="mt-2 max-h-48 rounded-lg border"
                    />
                  )}
                  {selectedOrder.paymentStatus === 'verification_pending' && (
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => handleVerifyPayment(selectedOrder._id, 'verify')}
                        className="btn-primary !py-1.5 text-xs"
                      >
                        Verify UPI & Confirm Order
                      </button>
                      <button
                        onClick={() => handleVerifyPayment(selectedOrder._id, 'reject')}
                        className="btn-outline !py-1.5 text-xs text-red-600"
                      >
                        Reject Payment
                      </button>
                    </div>
                  )}
                </div>
              )}
              <div className="border-t pt-3">
                <p className="mb-2 font-bold">Items</p>
                {selectedOrder.items.map((i, idx) => (
                  <div key={idx} className="flex justify-between py-1">
                    <span>{i.name} × {i.quantity}</span>
                    <span className="font-bold">₹{i.lineTotal}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
