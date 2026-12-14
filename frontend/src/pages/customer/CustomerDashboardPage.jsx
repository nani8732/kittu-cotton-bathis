import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Package, ShoppingCart, Heart, MapPin, ArrowRight, FileDown } from 'lucide-react';
import api from '../../lib/api';
import { downloadOrderInvoicePdf } from '../../lib/downloadInvoice';
import { addToast } from '../../store/slices/uiSlice';

export default function CustomerDashboardPage() {
  const dispatch = useDispatch();
  const { user, recentlyViewed } = useSelector((state) => state.auth);
  const cartItems = useSelector((state) => state.cart.items);
  const wishlist = useSelector((state) => state.wishlist.products);
  const [orders, setOrders] = useState([]);
  const [addressesCount, setAddressesCount] = useState(0);

  useEffect(() => {
    api.get('/orders/my-orders').then((res) => setOrders(res.data.orders || [])).catch(() => {});
    api.get('/addresses').then((res) => setAddressesCount(res.data.addresses?.length || 0)).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-orange-600 to-saffron-500 p-6 text-white shadow-soft">
        <h1 className="font-display text-2xl font-bold">Namaste, {user?.name}!</h1>
        <p className="mt-1 text-sm text-orange-50">
          Manage your cotton wick orders, saved addresses, wishlist, and GST invoices in one place.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Orders', value: orders.length, icon: Package, to: '/customer/orders' },
          {
            label: 'Cart Items',
            value: cartItems.reduce((s, i) => s + i.quantity, 0),
            icon: ShoppingCart,
            to: '/customer/cart',
          },
          { label: 'Wishlist', value: wishlist.length, icon: Heart, to: '/customer/wishlist' },
          { label: 'Saved Addresses', value: addressesCount, icon: MapPin, to: '/customer/addresses' },
        ].map((card) => (
          <Link key={card.label} to={card.to} className="card p-4 hover:border-orange-200">
            <card.icon className="h-5 w-5 text-orange-600" />
            <p className="mt-2 text-2xl font-extrabold text-gray-900">{card.value}</p>
            <p className="text-xs font-medium text-gray-500">{card.label}</p>
          </Link>
        ))}
      </div>

      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
          <Link to="/customer/orders" className="text-xs font-bold text-orange-600 hover:underline">
            View All →
          </Link>
        </div>
        {orders.length === 0 ? (
          <div className="py-8 text-center text-sm text-gray-500">
            You haven&apos;t placed any orders yet.{' '}
            <Link to="/products" className="font-bold text-orange-600 hover:underline">
              Explore Cotton Wicks
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {orders.slice(0, 4).map((ord) => (
              <div key={ord._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-bold text-gray-900">{ord.orderNumber}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN')} • {ord.items.length} item(s)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                    {ord.orderStatus}
                  </span>
                  <span className="text-sm font-bold text-gray-900">₹{ord.pricing.grandTotal}</span>
                  <button
                    onClick={() =>
                      downloadOrderInvoicePdf(ord._id, ord.orderNumber).catch((err) =>
                        dispatch(addToast({ type: 'error', message: err.message }))
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700 hover:bg-orange-100"
                    title="Download PDF Invoice"
                  >
                    <FileDown className="h-3.5 w-3.5" /> Invoice
                  </button>
                  <Link
                    to={`/customer/orders/${ord._id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
                  >
                    Details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {recentlyViewed?.length > 0 && (
        <div className="card p-5">
          <h2 className="mb-4 text-lg font-bold text-gray-900">Recently Viewed Cotton Wicks</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((p) => (
              <Link
                key={p._id}
                to={`/products/${p._id}`}
                className="rounded-xl border border-gray-100 p-3 hover:border-orange-200"
              >
                <img
                  src={p.images?.[0]?.url || '/images/wicks/regular.svg'}
                  alt={p.name}
                  className="mx-auto h-20 w-full object-contain"
                />
                <p className="mt-2 truncate text-xs font-bold text-gray-900">{p.name}</p>
                <p className="text-xs font-bold text-orange-600">₹{p.sellingPrice}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
