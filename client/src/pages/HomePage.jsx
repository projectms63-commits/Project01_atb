import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  Instagram,
  MapPin,
  ShieldCheck,
  Palette,
  Star,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { catalogAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/shop/ProductCard';
import {
  TempleDivider,
  FloatingJasmine,
  SilkSpinner,
} from '../components/common/HeritageMotifs';
import {
  heroHeadlineReveal,
  sectionReveal,
  staggerContainer,
  staggerItem,
  EASE_LUXURY,
} from '../animations/variants';
import { resolveImageUrl } from '../utils/formatters';

const HERO_SLIDES = [
  {
    eyebrow: 'Bengaluru Heritage Atelier • Karnataka',
    headline: 'Every Thread Tells a Story.',
    sub: 'Hand-wrapped mulberry silk thread bangles uniting timeless South Indian temple artistry with refined modern luxury.',
  },
  {
    eyebrow: 'Bridal • Festive • Everyday Silk',
    headline: 'Handcrafted Elegance, Inspired by Tradition.',
    sub: 'Luminous kundan motifs, freshwater-look pearls, and heirloom zari borders crafted to match your Kanchipuram and Mysuru silks.',
  },
  {
    eyebrow: 'Bespoke Custom Bangle Studio',
    headline: 'Beautifully Made. Personally Yours.',
    sub: 'Choose your exact silk shades, wrist size, stones, and motifs—handcrafted to order in Bengaluru and delivered across Karnataka.',
  },
];

const FEATURED_TABS = [
  { key: 'bridal-collection', label: 'Bridal Favourites' },
  { key: 'festive-collection', label: 'Festive Specials' },
  { key: 'daily-wear', label: 'Daily Wear' },
  { key: 'new-arrivals', label: 'New Arrivals' },
];

const TESTIMONIALS = [
  {
    name: 'Ananya Rao',
    city: 'Jayanagar, Bengaluru',
    occasion: 'Varamahalakshmi Puja',
    quote:
      'The silk wrapping tension and neat kundan finish genuinely look like heirloom jewellery. My maroon-and-gold stack arrived in 48 hours packed like a treasure box.',
  },
  {
    name: 'Kavya Gowda',
    city: 'V.V. Mohalla, Mysuru',
    occasion: 'Muhurtham Bridal Stack',
    quote:
      'I shared a photo of my lilac Kanchipuram reception saree and ARCHITHA matched the exact lavender thread! So comfortable and featherlight through every ceremony.',
  },
  {
    name: 'Shreya Kulkarni',
    city: 'Vidyanagar, Hubballi',
    occasion: 'Everyday & Dasara Wear',
    quote:
      'Finally a Karnataka studio that ships reliably beyond Bengaluru! The pastel lavender daily bangles pair seamlessly with all my cotton handloom kurtas.',
  },
];

const INSTAGRAM_TILES = [
  { img: '/images/categories/traditional.jpg', caption: 'Kanchipuram Maroon & Antique Gold' },
  { img: '/images/categories/bridal.jpg', caption: 'Muhurtham Bridal Silk Stacks' },
  { img: '/images/hero/our-craft.jpg', caption: 'Wrapped by Hand in Bengaluru' },
  { img: '/images/categories/daily-wear.jpg', caption: 'Signature Lavender Everyday Grace' },
  { img: '/images/categories/stone-work.jpg', caption: 'Uncut Kundan & Temple Kemp Detail' },
  { img: '/images/categories/festive.jpg', caption: 'Dasara & Deepavali Silk Hues' },
];

export default function HomePage() {
  const { showToast } = useToast();
  const [heroIdx, setHeroIdx] = useState(0);
  const [categories, setCategories] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [featuredTab, setFeaturedTab] = useState('bridal-collection');
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length), 5200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [catRes, bestRes] = await Promise.all([
          catalogAPI.getCategories(),
          catalogAPI.getProducts({ bestSeller: 'true', limit: 8 }),
        ]);
        if (!active) return;
        setCategories(catRes.categories || []);
        setBestSellers(bestRes.products || []);
      } catch {
        // Handled gracefully
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadTab() {
      setTabLoading(true);
      try {
        const params =
          featuredTab === 'new-arrivals'
            ? { sort: 'newest', limit: 4 }
            : { category: featuredTab, limit: 4 };
        const res = await catalogAPI.getProducts(params);
        if (active) setFeaturedProducts(res.products || []);
      } catch {
        if (active) setFeaturedProducts([]);
      } finally {
        if (active) setTabLoading(false);
      }
    }
    loadTab();
    return () => {
      active = false;
    };
  }, [featuredTab]);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await catalogAPI.subscribeNewsletter(newsletterEmail.trim());
      showToast(res.message || 'Subscribed to ARCHITHA updates!', 'success');
      setNewsletterEmail('');
    } catch (err) {
      showToast(err.message || 'Could not subscribe right now.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const activeSlide = HERO_SLIDES[heroIdx];

  return (
    <div className="overflow-x-clip">
      {/* ================= B. HERO SECTION ================= */}
      <section className="relative bg-[#F8F3EA] border-b border-[#E7D8C5] overflow-hidden">
        {/* Subtle floating jasmine motifs */}
        <FloatingJasmine className="hidden md:block absolute top-10 left-8 w-16 h-16 z-10" />
        <FloatingJasmine className="hidden lg:block absolute bottom-12 left-[42%] w-12 h-12 z-10" />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center min-h-[560px] lg:min-h-[640px]">
          {/* Editorial Copy */}
          <div className="lg:col-span-6 px-5 sm:px-8 lg:pl-8 lg:pr-10 py-14 lg:py-20 relative z-10">
            <motion.div
              variants={heroHeadlineReveal}
              initial="hidden"
              animate="visible"
              custom={0}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFEFC] border border-[#E7D8C5] text-[11px] uppercase tracking-[0.2em] text-[#9277B7] font-medium mb-6"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B89A65]" />
              <span>{activeSlide.eyebrow}</span>
            </motion.div>

            <div className="min-h-[168px] sm:min-h-[188px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={heroIdx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.55, ease: EASE_LUXURY }}
                >
                  <h1 className="font-display text-4xl sm:text-5xl xl:text-[56px] leading-[1.12] font-semibold text-[#332C38]">
                    {activeSlide.headline}
                  </h1>
                  <p className="mt-5 text-sm sm:text-base text-[#887F8E] leading-relaxed max-w-xl">
                    {activeSlide.sub}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <motion.div
              variants={heroHeadlineReveal}
              initial="hidden"
              animate="visible"
              custom={2}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium hover:bg-[#7B5FA2] transition-all"
              >
                <span>Shop Collection</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/custom-designs"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FFFEFC] text-[#332C38] border border-[#B89A65] text-sm font-medium hover:bg-[#332C38] hover:text-[#FFFEFC] hover:border-[#332C38] transition-all"
              >
                <Palette className="w-4 h-4 text-[#B89A65]" />
                <span>Customise Your Bangles</span>
              </Link>
            </motion.div>

            {/* Slide dots + Karnataka trust cue */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#E7D8C5]">
              <div className="flex items-center gap-2">
                {HERO_SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    aria-label={`Hero message ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      heroIdx === idx ? 'w-8 bg-[#9277B7]' : 'w-2 bg-[#B9A3D6]/50 hover:bg-[#9277B7]'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs text-[#887F8E]">
                <MapPin className="w-3.5 h-3.5 text-[#B89A65]" />
                <span>Handcrafted in Bengaluru • Karnataka-Only Delivery</span>
              </div>
            </div>
          </div>

          {/* Editorial Hero Photography */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: EASE_LUXURY }}
            className="lg:col-span-6 relative h-[360px] sm:h-[460px] lg:h-full lg:min-h-[640px]"
          >
            <img
              src="/images/hero/hero-banner.jpg"
              alt="ARCHITHA handcrafted South Indian lavender, plum, and antique gold silk thread bangles with fresh jasmine"
              className="w-full h-full object-cover object-right"
            />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#F8F3EA] to-transparent" />
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="absolute bottom-5 right-5 sm:bottom-8 sm:right-8 bg-[#FFFEFC]/92 backdrop-blur-sm border border-[#E7D8C5] rounded-2xl px-4 py-3 max-w-[230px]"
            >
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9277B7] font-semibold">
                100% Hand-Wrapped
              </p>
              <p className="font-display text-sm text-[#332C38] mt-0.5">
                Mulberry Silk, Kundan & Temple Zari
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ================= C. SHOP BY CATEGORY (ALL 6) ================= */}
      <section className="py-18 sm:py-22 bg-[#FFFEFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="text-center max-w-2xl mx-auto"
          >
            <TempleDivider label="Six Curated Lines" />
            <h2 className="mt-4 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
              Shop by Category
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#887F8E]">
              From timeless Kanchipuram-inspired stacks to featherlight daily pastels and bespoke bridal choodas.
            </p>
          </motion.div>

          {loading ? (
            <SilkSpinner label="Loading collections..." />
          ) : (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {categories.map((cat, index) => (
                <motion.div key={cat.id} variants={staggerItem}>
                  <Link
                    to={
                      cat.slug === 'custom-designs'
                        ? '/custom-designs'
                        : `/shop?category=${cat.slug}`
                    }
                    className="group relative block rounded-2xl overflow-hidden border border-[#E7D8C5] bg-[#F8F3EA] aspect-[4/3]"
                  >
                    <img
                      src={resolveImageUrl(cat.imageUrl)}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#332C38]/85 via-[#332C38]/25 to-transparent" />
                    <div className="absolute top-4 left-4">
                      <span className="px-2.5 py-1 rounded-full bg-[#FFFEFC]/90 text-[#332C38] text-[10px] font-semibold tracking-[0.18em]">
                        0{index + 1}
                      </span>
                    </div>
                    <div className="absolute bottom-0 inset-x-0 p-5 text-[#FFFEFC]">
                      <h3 className="font-display text-xl font-semibold group-hover:text-[#E7D8C5] transition-colors">
                        {cat.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#F8F3EA]/85 line-clamp-2">
                        {cat.description}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#E7D8C5] group-hover:gap-2.5 transition-all">
                        Explore {cat._count?.products ? `(${cat._count.products} designs)` : ''}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* ================= D. FEATURED COLLECTIONS ================= */}
      <section className="py-18 sm:py-22 silk-weave-bg border-y border-[#E7D8C5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6"
          >
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-[#9277B7] font-medium">
                Curated Occasion Edits
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
                Featured Collections
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {FEATURED_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFeaturedTab(tab.key)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                    featuredTab === tab.key
                      ? 'bg-[#9277B7] text-[#FFFEFC]'
                      : 'bg-[#FFFEFC] text-[#332C38] border border-[#E7D8C5] hover:border-[#9277B7]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </motion.div>

          <div className="mt-10">
            {tabLoading ? (
              <SilkSpinner label="Selecting silk designs..." />
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={featuredTab}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
                >
                  {featuredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </section>

      {/* ================= E. BEST SELLERS ================= */}
      <section className="py-18 sm:py-22 bg-[#FFFEFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
          >
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-[#B89A65] font-semibold">
                Loved Across Karnataka
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
                Best Sellers
              </h2>
            </div>
            <Link
              to="/shop?sort=popular"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9277B7] hover:text-[#332C38] transition-colors"
            >
              View All Best Sellers <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestSellers.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ================= F. CUSTOM DESIGN SECTION ================= */}
      <section className="py-18 sm:py-22 lavender-mist-bg border-y border-[#E7D8C5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="text-center max-w-2xl mx-auto"
          >
            <TempleDivider label="Bespoke Atelier Workflow" />
            <h2 className="mt-4 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
              Have a Silk Saree in Mind? We Craft to Match.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#887F8E]">
              From bridal muhurtham choodas with couple initials to exact millimetre wrist sizing, our custom design studio brings your vision to life.
            </p>
          </motion.div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01',
                title: 'Share Inspiration',
                desc: 'Upload your silk saree photo, select preferred thread hues, bangle size, kundan stones, and bead trims.',
              },
              {
                step: '02',
                title: 'Receive Quotation',
                desc: 'Our Bengaluru studio reviews your request and sends a transparent INR quotation & crafting timeline.',
              },
              {
                step: '03',
                title: 'Handcrafted for You',
                desc: 'Once approved, our artisans hand-wrap each bangle and pass every piece through strict quality checks.',
              },
              {
                step: '04',
                title: 'Karnataka Delivery',
                desc: 'Cushioned in keepsake packaging and dispatched safely to your serviceable Karnataka PIN code.',
              },
            ].map((item) => (
              <motion.div
                key={item.step}
                whileHover={{ y: -4 }}
                className="bg-[#FFFEFC] rounded-2xl p-6 border border-[#E7D8C5]"
              >
                <span className="font-display text-3xl text-[#B9A3D6] font-semibold">
                  {item.step}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#332C38]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-[#887F8E] leading-relaxed">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/custom-designs"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#332C38] text-[#FFFEFC] text-sm font-medium hover:bg-[#9277B7] transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#B89A65]" />
              Start a Custom Design Request
            </Link>
          </div>
        </div>
      </section>

      {/* ================= G. OUR CRAFT ================= */}
      <section className="py-18 sm:py-22 bg-[#FFFEFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl overflow-hidden border border-[#E7D8C5]">
              <img
                src="/images/hero/our-craft.jpg"
                alt="Bengaluru artisan hand-wrapping lavender and antique gold mulberry silk thread around a bangle"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
          </motion.div>

          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-6"
          >
            <p className="text-xs uppercase tracking-[0.24em] text-[#9277B7] font-semibold">
              Our Craft • Bengaluru, Karnataka
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-semibold text-[#332C38] leading-tight">
              Patience Woven Into Every Silk Strand
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#887F8E] leading-relaxed">
              At ARCHITHA, no bangle is mass-stamped in a factory. Each piece begins with high-lustre South Indian mulberry art silk threads tension-wrapped by hand, finished with smooth snag-free inner seams, and embellished one kundan stone and pearl at a time.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { icon: ShieldCheck, title: 'Snag-Free Comfort', text: 'Silky interior finish safe for delicate Kanchipuram zari.' },
                { icon: Palette, title: '40+ Heritage Shades', text: 'From Mallige ivory & lavender to temple crimson & emerald.' },
                { icon: CheckCircle2, title: 'Precision Sizing', text: 'Standard Indian sizes 2.2 to 2.10 plus custom mm fits.' },
                { icon: MapPin, title: 'Karnataka-Wide Care', text: 'Dedicated delivery across Bengaluru, Mysuru, Mangaluru, Hubballi & more.' },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="p-4 rounded-xl bg-[#F8F3EA]/70 border border-[#E7D8C5]/80"
                >
                  <feat.icon className="w-4 h-4 text-[#9277B7]" />
                  <h3 className="mt-2 font-display text-sm font-semibold text-[#332C38]">
                    {feat.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#887F8E] leading-relaxed">{feat.text}</p>
                </div>
              ))}
            </div>

            <Link
              to="/about"
              className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#9277B7] hover:text-[#332C38] transition-colors"
            >
              Read the ARCHITHA Story <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ================= H. CUSTOMER TESTIMONIALS ================= */}
      <section className="py-18 sm:py-22 bg-[#F8F3EA] border-y border-[#E7D8C5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto">
            <TempleDivider label="Karnataka Voices" />
            <h2 className="mt-4 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
              Adored by Brides & Silk Lovers
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <motion.blockquote
                key={t.name}
                whileHover={{ y: -4 }}
                className="bg-[#FFFEFC] rounded-2xl p-6 sm:p-7 border border-[#E7D8C5] flex flex-col"
              >
                <div className="flex items-center gap-1 text-[#B89A65]">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="mt-4 text-sm text-[#332C38] leading-relaxed italic flex-1">
                  “{t.quote}”
                </p>
                <footer className="mt-5 pt-4 border-t border-[#F8F3EA]">
                  <p className="font-display text-base font-semibold text-[#332C38]">{t.name}</p>
                  <p className="text-xs text-[#887F8E]">
                    {t.occasion} • {t.city}
                  </p>
                </footer>
              </motion.blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* ================= I. INSTAGRAM GALLERY ================= */}
      <section className="py-18 sm:py-22 bg-[#FFFEFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-[#9277B7] font-semibold">
                <Instagram className="w-3.5 h-3.5" /> @architha_thread_bangles
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
                Fresh From Our Instagram
              </h2>
            </div>
            <a
              href="https://instagram.com/architha_thread_bangles"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#E7D8C5] text-xs font-medium text-[#332C38] hover:border-[#9277B7] hover:text-[#9277B7] transition-colors"
            >
              <Instagram className="w-4 h-4" /> Follow @architha_thread_bangles
            </a>
          </div>

          <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {INSTAGRAM_TILES.map((tile, i) => (
              <a
                key={i}
                href="https://instagram.com/architha_thread_bangles"
                target="_blank"
                rel="noreferrer"
                className="group relative aspect-square rounded-2xl overflow-hidden bg-[#F8F3EA] border border-[#E7D8C5]"
              >
                <img
                  src={tile.img}
                  alt={tile.caption}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-[#332C38]/0 group-hover:bg-[#332C38]/60 transition-colors flex flex-col items-center justify-center p-3 text-center">
                  <Instagram className="w-5 h-5 text-[#FFFEFC] opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="mt-1.5 text-[11px] text-[#F8F3EA] opacity-0 group-hover:opacity-100 transition-opacity">
                    {tile.caption}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ================= J. NEWSLETTER SUBSCRIPTION ================= */}
      <section className="py-16 bg-[#EFEAF7]/65 border-t border-[#E7D8C5]">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <TempleDivider label="The Silk Circle" />
          <h2 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
            Receive Festive Drops & Bridal Lookbooks
          </h2>
          <p className="mt-2.5 text-sm text-[#887F8E]">
            Be the first to discover limited-edition Dasara, Varamahalakshmi, and bridal silk thread releases from our Bengaluru atelier.
          </p>

          <form
            onSubmit={handleNewsletter}
            className="mt-7 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-5 py-3.5 rounded-full bg-[#FFFEFC] border border-[#E7D8C5] text-sm text-[#332C38] placeholder:text-[#887F8E]"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium hover:bg-[#7B5FA2] transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {subscribing ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
