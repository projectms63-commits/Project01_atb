import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Phone, MapPin, Instagram, Mail, Search, Truck, Sparkles } from 'lucide-react';
import { catalogAPI, shippingAPI } from '../services/api';
import { TempleDivider, SilkSpinner } from '../components/common/HeritageMotifs';
import { formatINR } from '../utils/formatters';

export function AboutPage() {
  return (
    <div className="bg-[#FFFEFC] min-h-screen pb-20">
      <div className="silk-weave-bg border-b border-[#E7D8C5] py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <TempleDivider label="Our Heritage" />
          <h1 className="mt-4 font-display text-3xl sm:text-5xl font-semibold text-[#332C38]">
            Born in Bengaluru. Woven With South Indian Grace.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#887F8E] max-w-2xl mx-auto">
            ARCHITHA THREAD BANGLES celebrates the living artistry of hand-wrapped silk thread bangles—reimagined for today’s South Indian brides, festival celebrations, and everyday handloom lovers.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6">
          <img
            src="/images/hero/our-craft.jpg"
            alt="ARCHITHA artisan hand-wrapping lavender and gold silk thread bangles"
            className="w-full rounded-3xl border border-[#E7D8C5] object-cover aspect-[4/3]"
          />
        </div>
        <div className="lg:col-span-6 space-y-4 text-sm sm:text-base text-[#332C38]/90 leading-relaxed">
          <h2 className="font-display text-3xl font-semibold text-[#332C38]">
            Every Thread Tells a Story
          </h2>
          <p>
            In South Indian homes, the gentle chime of bangles marks life’s most cherished chapters—Ugadi mornings, Varamahalakshmi pujas, Seemantham blessings, and wedding muhurthams.
          </p>
          <p>
            From our Bengaluru studio, we craft each silk thread bangle by hand using smooth high-lustre mulberry art silk, genuine uncut kundan accents, temple kemp stones, and antique zari. Every piece is inspected for snag-free interior comfort before leaving our studio.
          </p>
          <p>
            To preserve delicate craftsmanship and ensure careful transit, <strong>ARCHITHA currently ships exclusively within Karnataka, India</strong>—reaching Bengaluru, Mysuru, Mangaluru, Hubballi, Belagavi, Davanagere, Tumakuru, Shivamogga, Udupi, and neighbouring districts.
          </p>
          <div className="pt-3 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="px-6 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
            >
              Explore Collections
            </Link>
            <Link
              to="/custom-designs"
              className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full border border-[#B89A65] text-[#332C38] text-sm font-medium"
            >
              <Sparkles className="w-4 h-4 text-[#B89A65]" /> Customise Your Bangles
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [pincodes, setPincodes] = useState([]);
  const [zones, setZones] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    shippingAPI
      .getServiceablePincodes()
      .then((res) => {
        setPincodes(res.pincodes || []);
        setZones(res.zones || []);
      })
      .catch(() => {});
  }, []);

  const filtered = pincodes.filter(
    (p) =>
      !search.trim() ||
      p.pincode.includes(search.trim()) ||
      p.city.toLowerCase().includes(search.trim().toLowerCase()) ||
      p.district.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="bg-[#FFFEFC] min-h-screen pb-20">
      <div className="silk-weave-bg border-b border-[#E7D8C5] py-14">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <TempleDivider label="Connect With Our Atelier" />
          <h1 className="mt-4 font-display text-3xl sm:text-5xl font-semibold text-[#332C38]">
            Contact ARCHITHA
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#887F8E]">
            Questions on bangle sizing, saree colour matching, bulk return gifts, or Karnataka shipping? Reach our Bengaluru studio directly.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[
            { icon: Phone, label: 'Phone / WhatsApp', value: '+91 9035023606', href: 'tel:+919035023606' },
            {
              icon: Instagram,
              label: 'Instagram',
              value: '@architha_thread_bangles',
              href: 'https://instagram.com/architha_thread_bangles',
            },
            { icon: MapPin, label: 'Studio Location', value: 'Bengaluru, Karnataka, India' },
            { icon: Mail, label: 'Studio Email', value: 'care@archithabangles.in' },
          ].map((c) => (
            <div key={c.label} className="p-5 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5]">
              <c.icon className="w-5 h-5 text-[#9277B7]" />
              <p className="mt-3 text-xs uppercase tracking-wider text-[#887F8E]">{c.label}</p>
              {c.href ? (
                <a
                  href={c.href}
                  target={c.href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  className="mt-1 block font-semibold text-sm text-[#332C38] hover:text-[#9277B7]"
                >
                  {c.value}
                </a>
              ) : (
                <p className="mt-1 font-semibold text-sm text-[#332C38]">{c.value}</p>
              )}
            </div>
          ))}
        </div>

        {/* Serviceable Karnataka PIN Directory */}
        <section className="p-6 sm:p-8 rounded-3xl bg-[#F8F3EA]/60 border border-[#E7D8C5] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#332C38] flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#9277B7]" /> Karnataka Serviceable PIN Codes
              </h2>
              <p className="text-xs text-[#887F8E] mt-1">
                We deliver exclusively across serviceable Karnataka locations (not Bengaluru alone).
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search city or PIN (e.g., Mysuru, 570001)"
                className="w-full pl-9 pr-4 py-2 rounded-full border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {zones.map((z) => (
              <div key={z.id} className="p-4 rounded-xl bg-[#FFFEFC] border border-[#E7D8C5] text-xs">
                <p className="font-semibold text-sm text-[#332C38]">{z.name}</p>
                <p className="text-[#887F8E] mt-1">
                  Shipping: {formatINR(z.baseShippingFee)} • Free above {formatINR(z.freeShippingThreshold)}
                </p>
                <p className="text-[#9277B7] mt-0.5">
                  Indicative estimate: {z.estimatedDaysMin}–{z.estimatedDaysMax} business days
                </p>
              </div>
            ))}
          </div>

          <div className="max-h-64 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="px-3 py-2 rounded-xl bg-[#FFFEFC] border border-[#E7D8C5] text-xs"
              >
                <span className="font-semibold text-[#9277B7] block">{p.pincode}</span>
                <span className="text-[#332C38]">{p.city}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function PolicyPage() {
  const { type } = useParams();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    catalogAPI
      .getStoreSettings()
      .then((res) => setSettings(res.settings))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SilkSpinner />;

  const map = {
    shipping: { title: 'Karnataka Shipping Policy', body: settings?.shippingPolicy },
    returns: { title: 'Return & Exchange Policy', body: settings?.returnPolicy },
    privacy: { title: 'Privacy Policy', body: settings?.privacyPolicy },
    terms: { title: 'Terms & Conditions', body: settings?.termsConditions },
  };
  const info = map[type] || map.shipping;

  return (
    <div className="bg-[#FFFEFC] min-h-screen py-14">
      <div className="max-w-3xl mx-auto px-4">
        <TempleDivider label="ARCHITHA Policies" />
        <h1 className="mt-4 font-display text-3xl sm:text-4xl font-semibold text-center text-[#332C38]">
          {info.title}
        </h1>
        <div className="mt-8 p-7 sm:p-9 rounded-3xl bg-[#F8F3EA]/70 border border-[#E7D8C5] text-sm text-[#332C38] leading-relaxed space-y-4">
          <p>{info.body}</p>
          <p className="text-xs text-[#887F8E] pt-4 border-t border-[#E7D8C5]">
            ARCHITHA THREAD BANGLES • Bengaluru, Karnataka, India • +91 9035023606 • @architha_thread_bangles
          </p>
        </div>
      </div>
    </div>
  );
}
