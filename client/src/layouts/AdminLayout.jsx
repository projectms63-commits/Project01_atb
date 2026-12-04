import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderKanban,
  Boxes,
  ShoppingCart,
  Users,
  Sparkles,
  CreditCard,
  Star,
  Truck,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ArchithaLogo } from '../components/common/HeritageMotifs';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/custom-requests', label: 'Custom Requests', icon: Sparkles },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/shipping', label: 'Shipping', icon: Truck },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#332C38] text-[#F8F3EA]">
      <div className="p-5 border-b border-[#E7D8C5]/15 flex items-center justify-between">
        <Link to="/admin" onClick={() => setSidebarOpen(false)}>
          <ArchithaLogo light compact />
          <span className="block mt-1 text-[10px] uppercase tracking-[0.22em] text-[#B9A3D6]">
            Studio Admin Portal
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-[#E7D8C5]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {ADMIN_LINKS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-[#9277B7] text-[#FFFEFC]'
                  : 'text-[#E7D8C5]/85 hover:bg-[#FFFEFC]/10 hover:text-[#FFFEFC]'
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-[#E7D8C5]/15 space-y-1.5">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs text-[#E7D8C5] hover:bg-[#FFFEFC]/10"
        >
          <ExternalLink className="w-4 h-4 text-[#B89A65]" />
          <span>View Storefront</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs text-rose-300 hover:bg-rose-500/15"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F3EA]/65 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 h-full">{SidebarContent}</div>
        </div>
      )}

      {/* Main Panel */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#FFFEFC]/95 backdrop-blur-sm border-b border-[#E7D8C5] px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#332C38] hover:bg-[#F8F3EA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="font-display text-lg font-semibold text-[#332C38]">
              ARCHITHA Management Console
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-[#887F8E]">{user?.email}</span>
            <span className="px-2.5 py-1 rounded-full bg-[#EFEAF7] text-[#6B4E94] font-semibold">
              ADMIN
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
