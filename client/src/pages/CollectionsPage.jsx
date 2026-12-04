import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { catalogAPI } from '../services/api';
import { SilkSpinner, TempleDivider } from '../components/common/HeritageMotifs';
import { resolveImageUrl } from '../utils/formatters';

export default function CollectionsPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    catalogAPI
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-[#FFFEFC] min-h-screen">
      <div className="silk-weave-bg border-b border-[#E7D8C5] py-14">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <TempleDivider label="Six Signature Editions" />
          <h1 className="mt-4 font-display text-3xl sm:text-5xl font-semibold text-[#332C38]">
            The ARCHITHA Collections
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#887F8E]">
            Six distinct South Indian silk thread bangle worlds—each lovingly hand-wrapped in Bengaluru for bridal grandeur, festival colour, and serene daily elegance.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        {loading ? (
          <SilkSpinner />
        ) : (
          <div className="space-y-10">
            {categories.map((cat, idx) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#F8F3EA]/60 rounded-3xl border border-[#E7D8C5] overflow-hidden p-5 sm:p-8"
              >
                <div className={`lg:col-span-5 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                  <img
                    src={resolveImageUrl(cat.imageUrl)}
                    alt={cat.name}
                    className="w-full aspect-[4/3] object-cover rounded-2xl border border-[#E7D8C5]"
                  />
                </div>
                <div className={`lg:col-span-7 ${idx % 2 === 1 ? 'lg:order-1' : ''} px-1 sm:px-4`}>
                  <span className="text-xs uppercase tracking-[0.24em] text-[#B89A65] font-semibold">
                    Collection 0{idx + 1}
                  </span>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
                    {cat.name}
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-[#887F8E] leading-relaxed">
                    {cat.description}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      to={`/shop?category=${cat.slug}`}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs sm:text-sm font-medium hover:bg-[#7D61A5] transition-colors"
                    >
                      Browse {cat._count?.products || ''} Designs <ArrowRight className="w-4 h-4" />
                    </Link>
                    {cat.slug === 'custom-designs' && (
                      <Link
                        to="/custom-designs"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#B89A65] bg-[#FFFEFC] text-[#332C38] text-xs sm:text-sm font-medium hover:bg-[#332C38] hover:text-[#FFFEFC]"
                      >
                        <Sparkles className="w-4 h-4 text-[#B89A65]" /> Submit Bespoke Request
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
