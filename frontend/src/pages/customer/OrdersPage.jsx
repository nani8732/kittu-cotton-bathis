import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Package, FileDown, RotateCcw, ArrowRight } from 'lucide-react';
import api from '../../lib/api';
import { downloadOrderInvoicePdf } from '../../lib/downloadInvoice';
import { fetchCart } from '../../store/slices/cartSlice';
import { addToast } from '../../store/slices/uiSlice';
import { TableSkeleton } from '../../components/Skeletons';

export default function OrdersPage() {
  const dispatch = useDispatch();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/my-orders')
      .then((res) => setOrders(res.data.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const downloadInvoice = async (order) => {
    try {
      await downloadOrderInvoicePdf(order._id, order.orderNumber);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleReorder = async (orderId) => {
    try {
      const { data } = await api.post(`/orders/${orderId}/reorder`);
      dispatch(fetchCart());
      dispatch(addToast({ message: data.message }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">My Orders</h1>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center">
          <Package className="mx-auto mb-3 h-14 w-14 text-orange-200" />
          <h2 className="text-lg font-bold text-gray-900">No orders placed yet</h2>
          <Link to="/products" className="btn-primary mt-4">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
                <div>
                  <p className="text-sm font-extrabold text-gray-900">{order.orderNumber}</p>
                  <p className="text-xs text-gray-500">
                    Placed on {new Date(order.createdAt).toLocaleString('en-IN')} •{' '}
                    {order.paymentMethod} ({order.paymentStatus})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      order.orderStatus === 'Delivered'
                        ? 'bg-emerald-100 text-emerald-800'
                        : order.orderStatus === 'Cancelled'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-orange-100 text-orange-800'
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                  <span className="text-base font-extrabold text-gray-900">
                    ₹{order.pricing.grandTotal}
                  </span>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs text-gray-700">
                    <span>
                      <strong>{item.name}</strong> × {item.quantity}
                    </span>
                    <span className="font-semibold">₹{item.lineTotal}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => downloadInvoice(order)}
                    className="btn-outline !px-3 !py-1.5 text-xs"
                  >
                    <FileDown className="h-3.5 w-3.5 text-orange-600" /> Download Invoice
                  </button>
                  <button
                    onClick={() => handleReorder(order._id)}
                    className="btn-outline !px-3 !py-1.5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-orange-600" /> Reorder
                  </button>
                </div>

                <Link
                  to={`/customer/orders/${order._id}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
                >
                  Track & Manage <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
