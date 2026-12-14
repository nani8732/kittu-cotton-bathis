import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Boxes,
  ShoppingBag,
  Users,
  Ticket,
  Image,
  MessageSquare,
  BarChart3,
  Settings,
} from 'lucide-react';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders & Returns', icon: ShoppingBag },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { to: '/admin/banners', label: 'Banners', icon: Image },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/reports', label: 'Reports & Export', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings & Logs', icon: Settings },
];

export default function AdminLayout() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="min-w-0 lg:col-span-3">
          <div className="card sticky top-28 p-3">
            <p className="mb-2 px-3 pt-1 text-xs font-bold uppercase tracking-wider text-orange-600">
              Admin Control Center
            </p>
            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {ADMIN_LINKS.map((item) => (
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
