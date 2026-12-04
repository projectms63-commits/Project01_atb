import { Link } from 'react-router-dom';
import { Phone, MapPin, Instagram, Mail, Truck } from 'lucide-react';
import { ArchithaLogo } from '../common/HeritageMotifs';

export default function Footer() {
  return (
    <footer className="bg-[#332C38] text-[#F8F3EA] border-t border-[#B89A65]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div>
            <ArchithaLogo light />
            <p className="mt-4 text-sm text-[#E7D8C5]/85 leading-relaxed">
              Handcrafted South Indian mulberry silk thread bangles born in Bengaluru. Every bangle is wrapped with patience, tradition, and personal expression.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#9277B7]/25 border border-[#B9A3D6]/35 text-xs text-[#F8F3EA]">
              <Truck className="w-3.5 h-3.5 text-[#B9A3D6]" />
              <span>Shipping strictly within Karnataka, India</span>
            </div>
          </div>

          {/* Collections */}
          <div>
            <h3 className="font-display text-base text-[#FFFEFC] mb-4 tracking-wide">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E7D8C5]/85">
              <li>
                <Link to="/shop?category=traditional-thread-bangles" className="hover:text-[#B9A3D6] transition-colors">
                  Traditional Thread Bangles
                </Link>
              </li>
              <li>
                <Link to="/shop?category=bridal-collection" className="hover:text-[#B9A3D6] transition-colors">
                  Bridal Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?category=festive-collection" className="hover:text-[#B9A3D6] transition-colors">
                  Festive Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?category=daily-wear" className="hover:text-[#B9A3D6] transition-colors">
                  Daily Wear
                </Link>
              </li>
              <li>
                <Link to="/shop?category=stone-work-collection" className="hover:text-[#B9A3D6] transition-colors">
                  Stone Work Collection
                </Link>
              </li>
              <li>
                <Link to="/custom-designs" className="hover:text-[#B9A3D6] transition-colors">
                  Custom Designs
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Help */}
          <div>
            <h3 className="font-display text-base text-[#FFFEFC] mb-4 tracking-wide">
              Care & Policies
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E7D8C5]/85">
              <li>
                <Link to="/track-order" className="hover:text-[#B9A3D6] transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/policies/shipping" className="hover:text-[#B9A3D6] transition-colors">
                  Karnataka Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/returns" className="hover:text-[#B9A3D6] transition-colors">
                  Return & Exchange Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/privacy" className="hover:text-[#B9A3D6] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/terms" className="hover:text-[#B9A3D6] transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#B9A3D6] transition-colors">
                  Our Craft & Heritage
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#B9A3D6] transition-colors">
                  Contact Studio
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h3 className="font-display text-base text-[#FFFEFC] mb-4 tracking-wide">
              Bengaluru Atelier
            </h3>
            <ul className="space-y-3 text-sm text-[#E7D8C5]/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#B89A65] shrink-0 mt-0.5" />
                <span>Bengaluru, Karnataka, India (Online-First Studio)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#B89A65] shrink-0" />
                <a href="tel:+919035023606" className="hover:text-[#B9A3D6] transition-colors">
                  +91 9035023606
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Instagram className="w-4 h-4 text-[#B89A65] shrink-0" />
                <a
                  href="https://instagram.com/architha_thread_bangles"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#B9A3D6] transition-colors"
                >
                  @architha_thread_bangles
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#B89A65] shrink-0" />
                <span>care@archithabangles.in</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E7D8C5]/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#E7D8C5]/65">
          <p>© {new Date().getFullYear()} ARCHITHA THREAD BANGLES. Handcrafted in Bengaluru, Karnataka.</p>
          <p>Currency: INR (₹) • Delivering across serviceable Karnataka PIN codes only</p>
        </div>
      </div>
    </footer>
  );
}
