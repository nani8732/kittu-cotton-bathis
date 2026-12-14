import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Heart,
  MapPin,
  User,
  Bell,
} from 'lucide-react';

const LINKS = [
  { to: '/customer/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/customer/orders', label: 'My Orders', icon: Package },
  { to: '/customer/cart', label: 'Shopping Cart', icon: ShoppingCart },
  { to: '/customer/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/customer/addresses', label: 'Saved Addresses', icon: MapPin },
  { to: '/customer/profile', label: 'Profile & Security', icon: User },
  { to: '/customer/notifications', label: 'Notifications', icon: Bell },
];

export default function CustomerLayout() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="min-w-0 lg:col-span-3">
          <div className="card sticky top-28 p-3">
            <p className="mb-2 px-3 pt-1 text-xs font-bold uppercase tracking-wider text-orange-600">
              Customer Account
            </p>
            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'text-gray-700 hover:bg-orange-50 hover:text-orange-700'
                    }`
                  }
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>

        <main className="min-w-0 lg:col-span-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
