import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  MapPin,
  ShieldCheck,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { ArchithaLogo } from '../common/HeritageMotifs';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const PROMO_MESSAGES = [
  'Handcrafted in Bengaluru • Shipping Exclusively Across Karnataka, India',
  'Complimentary Karnataka Delivery on Orders ₹1,499+ • Use Code ARCHITHA10',
  'Bespoke Saree-Matched Bridal Silk Thread Bangles • Request a Custom Design',
];

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/collections', label: 'Collections' },
  { to: '/custom-designs', label: 'Custom Designs' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, wishlistIds, cartPulse } = useCart();
  const navigate = useNavigate();

  const [promoIdx, setPromoIdx] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setPromoIdx((i) => (i + 1) % PROMO_MESSAGES.length), 4600);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  return (
    <header className="sticky top-0 z-50">
      {/* Rotating heritage announcement ribbon */}
      <div className="bg-[#332C38] text-[#F8F3EA] text-[11px] sm:text-xs py-2 px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
          <MapPin className="w-3.5 h-3.5 text-[#B9A3D6] shrink-0 hidden sm:inline" />
          <AnimatePresence mode="wait">
            <motion.p
              key={promoIdx}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="tracking-wide"
            >
              {PROMO_MESSAGES[promoIdx]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <nav
        className={`transition-all duration-300 border-b ${
          scrolled
            ? 'bg-[#FFFEFC]/95 backdrop-blur-md border-[#E7D8C5] shadow-xs'
            : 'bg-[#FFFEFC] border-[#E7D8C5]/70'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="lg:hidden p-1.5 rounded-lg text-[#332C38] hover:bg-[#F8F3EA]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Brand Logo */}
          <Link to="/" aria-label="ARCHITHA Home" className="shrink-0">
            <ArchithaLogo />
          </Link>

          {/* Desktop nav links */}
          <div className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-[13px] tracking-wide font-medium transition-colors relative py-1 ${
                    isActive
                      ? 'text-[#9277B7] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#B89A65]'
                      : 'text-[#332C38] hover:text-[#9277B7]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          {/* Right action icons */}
          <div className="flex items-center gap-0.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((o) => !o)}
              aria-label="Search bangles"
              className="p-1.5 sm:p-2 rounded-full text-[#332C38] hover:bg-[#F8F3EA] hover:text-[#9277B7] transition-colors"
            >
              <Search className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            </button>

            <Link
              to="/account/wishlist"
              aria-label="Wishlist"
              className="relative p-1.5 sm:p-2 rounded-full text-[#332C38] hover:bg-[#F8F3EA] hover:text-[#9277B7] transition-colors"
            >
              <Heart className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
              {wishlistIds.size > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#B89A65] text-[#FFFEFC] text-[10px] font-semibold flex items-center justify-center">
                  {wishlistIds.size}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label="Shopping cart"
              className="relative p-1.5 sm:p-2 rounded-full text-[#332C38] hover:bg-[#F8F3EA] hover:text-[#9277B7] transition-colors"
            >
              <motion.div
                animate={cartPulse ? { scale: [1, 1.28, 1] } : { scale: 1 }}
                transition={{ duration: 0.4 }}
              >
                <ShoppingBag className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
              </motion.div>
              {cart.itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#9277B7] text-[#FFFEFC] text-[10px] font-semibold flex items-center justify-center">
                  {cart.itemCount}
                </span>
              )}
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#332C38] text-[#F8F3EA] text-xs font-medium hover:bg-[#9277B7] transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#B9A3D6]" />
                Admin
              </Link>
            )}

            {isAuthenticated ? (
              <Link
                to="/account"
                className="inline-flex items-center gap-1.5 p-1.5 sm:pl-2 sm:pr-3 sm:py-1.5 rounded-full border border-[#E7D8C5] bg-[#F8F3EA]/70 hover:border-[#9277B7] text-xs font-medium text-[#332C38] transition-colors"
              >
                <User className="w-4 h-4 text-[#9277B7]" />
                <span className="hidden sm:inline max-w-[90px] truncate">
                  {user?.name?.split(' ')[0]}
                </span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-[11px] sm:text-xs font-medium hover:bg-[#7D61A5] transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">Sign In</span>
              </Link>
            )}
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-[#E7D8C5] bg-[#F8F3EA]"
            >
              <form
                onSubmit={handleSearch}
                className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2"
              >
                <Search className="w-4 h-4 text-[#887F8E]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search silk thread bangles, bridal sets, kundan, lavender, emerald..."
                  autoFocus
                  className="flex-1 bg-transparent text-sm text-[#332C38] placeholder:text-[#887F8E] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium hover:bg-[#7D61A5]"
                >
                  Search
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden overflow-hidden border-t border-[#E7D8C5] bg-[#FFFEFC]"
            >
              <div className="px-5 py-4 flex flex-col gap-1">
                {NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `py-2.5 px-3 rounded-lg text-sm font-medium ${
                        isActive
                          ? 'bg-[#EFEAF7] text-[#9277B7]'
                          : 'text-[#332C38] hover:bg-[#F8F3EA]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <div className="mt-2 pt-3 border-t border-[#E7D8C5] flex flex-wrap gap-2">
                  <Link
                    to="/custom-designs"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F8F3EA] border border-[#B89A65]/60 text-xs font-medium text-[#332C38]"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#B89A65]" /> Bespoke Custom Request
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#332C38] text-xs font-medium text-[#FFFEFC]"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" /> Admin Dashboard
                    </Link>
                  )}
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-200 text-xs font-medium text-rose-700"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
