import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Upload, Info, Check } from 'lucide-react';
import { customDesignAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { THREAD_COLOR_PALETTE, formatINR, resolveImageUrl } from '../../utils/formatters';

const STONE_OPTIONS = [
  { name: 'None', extra: 0 },
  { name: 'Classic Kundan', extra: 120 },
  { name: 'Uncut Gold Kundan', extra: 180 },
  { name: 'Ruby & Emerald Kundan', extra: 220 },
  { name: 'Zircon Sparkle Line', extra: 160 },
  { name: 'Temple Kemp Stones', extra: 240 },
];

const BEAD_OPTIONS = [
  { name: 'None', extra: 0 },
  { name: 'Gold Seed Beads', extra: 40 },
  { name: 'Ivory Freshwater Pearls', extra: 120 },
  { name: 'Antique Brass Ghungroo', extra: 150 },
  { name: 'Gold Ball Chain Trim', extra: 90 },
];

const DECORATION_OPTIONS = [
  { name: 'Temple Coin Charms', extra: 140 },
  { name: 'Jasmine Floral Motif', extra: 100 },
  { name: 'Peacock Filigree Accent', extra: 180 },
  { name: 'Zari Criss-Cross Weave', extra: 80 },
  { name: 'Bridal Hanging Jhumki', extra: 220 },
];

const PATTERN_OPTIONS = [
  { name: 'Classic Silk Wrap', extra: 0 },
  { name: 'Diagonal Zari Weave', extra: 60 },
  { name: 'Kundan Floral Cluster', extra: 120 },
  { name: 'Temple Arch Border', extra: 150 },
  { name: 'Dual-Tone Ombre Wrap', extra: 90 },
];

const BANGLE_COUNTS = [2, 4, 6, 8, 12, 16, 24];

function findHex(colorName) {
  const found = THREAD_COLOR_PALETTE.find(
    (c) => c.name.toLowerCase() === String(colorName || '').toLowerCase()
  );
  return found ? found.hex : '#B9A3D6';
}

export default function BangleCustomizer({
  availableSizes = ['2.2', '2.4', '2.6', '2.8', '2.10'],
  defaultPrimaryColor = 'Primary Lavender',
  onChange,
}) {
  const { showToast } = useToast();
  const [config, setConfig] = useState({
    threadColors: {
      primary: defaultPrimaryColor,
      secondary: 'Antique Gold',
      accent: 'Warm Cream',
    },
    bangleSize: availableSizes[1] || '2.4',
    customMeasurementMm: '',
    stoneSelection: 'Classic Kundan',
    beadSelection: 'Gold Seed Beads',
    decorativeElements: [],
    designPattern: 'Classic Silk Wrap',
    bangleCount: 4,
    preferredCombination: 'Alternating broad & slim stack',
    personalizedInstructions: '',
    referenceImageUrl: '',
  });
  const [uploadingRef, setUploadingRef] = useState(false);

  const estimatedExtra = useMemo(() => {
    let extra = 0;
    extra += STONE_OPTIONS.find((s) => s.name === config.stoneSelection)?.extra || 0;
    extra += BEAD_OPTIONS.find((b) => b.name === config.beadSelection)?.extra || 0;
    extra += PATTERN_OPTIONS.find((p) => p.name === config.designPattern)?.extra || 0;
    for (const d of config.decorativeElements) {
      extra += DECORATION_OPTIONS.find((o) => o.name === d)?.extra || 0;
    }
    if (config.bangleCount > 4) extra += (config.bangleCount - 4) * 55;
    if (config.bangleSize === 'CUSTOM' && Number(config.customMeasurementMm) >= 45) extra += 50;
    return extra;
  }, [config]);

  const update = (nextConfig) => {
    setConfig(nextConfig);
    onChange?.({
      ...nextConfig,
      customMeasurementMm:
        nextConfig.bangleSize === 'CUSTOM' && nextConfig.customMeasurementMm
          ? Number(nextConfig.customMeasurementMm)
          : null,
      estimatedExtraPrice: estimatedExtra,
    });
  };

  const toggleDecoration = (name) => {
    const exists = config.decorativeElements.includes(name);
    const nextDec = exists
      ? config.decorativeElements.filter((x) => x !== name)
      : [...config.decorativeElements, name];
    update({ ...config, decorativeElements: nextDec });
  };

  const handleReferenceUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingRef(true);
    try {
      const res = await customDesignAPI.uploadReference(file);
      update({ ...config, referenceImageUrl: res.url });
      showToast('Reference saree/bangle photo uploaded!', 'success');
    } catch (err) {
      showToast(err.message || 'Please log in to upload a reference image.', 'error');
    } finally {
      setUploadingRef(false);
    }
  };

  const primaryHex = findHex(config.threadColors.primary);
  const secondaryHex = findHex(config.threadColors.secondary);
  const accentHex = findHex(config.threadColors.accent);
  const previewBands = Math.min(config.bangleCount, 8);
  const hasStones = config.stoneSelection !== 'None';
  const hasPearls = config.beadSelection.includes('Pearl');

  return (
    <div className="bg-[#F8F3EA]/70 border border-[#E7D8C5] rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#B89A65]" />
          <h3 className="font-display text-lg font-semibold text-[#332C38]">
            Personalise Your Bangles
          </h3>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#EFEAF7] text-[#6B4E94] text-xs font-semibold">
          Customisation Add-on: +{formatINR(estimatedExtra)}
        </span>
      </div>

      {/* Live Interactive SVG Visual Preview */}
      <div className="bg-[#FFFEFC] rounded-2xl border border-[#E7D8C5] p-5 flex flex-col sm:flex-row items-center gap-6">
        <motion.div
          key={`${primaryHex}-${secondaryHex}-${config.stoneSelection}-${config.bangleCount}`}
          initial={{ scale: 0.96, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="w-48 h-40 flex items-center justify-center shrink-0"
        >
          <svg viewBox="0 0 220 150" className="w-full h-full">
            <defs>
              <linearGradient id="silkShine" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="100%" stopColor="#332C38" stopOpacity="0.22" />
              </linearGradient>
            </defs>
            {/* Stack of illustrated silk thread bangles */}
            {Array.from({ length: previewBands }).map((_, idx) => {
              const x = 110 - ((previewBands - 1) * 14) / 2 + idx * 14;
              const fill =
                idx % 3 === 0 ? primaryHex : idx % 3 === 1 ? secondaryHex : accentHex;
              const width = idx === Math.floor(previewBands / 2) ? 14 : 10;
              return (
                <g key={idx}>
                  <rect
                    x={x - width / 2}
                    y="18"
                    width={width}
                    height="114"
                    rx={width / 2}
                    fill={fill}
                    stroke="#332C38"
                    strokeOpacity="0.14"
                  />
                  <rect
                    x={x - width / 2}
                    y="18"
                    width={width}
                    height="114"
                    rx={width / 2}
                    fill="url(#silkShine)"
                  />
                  {/* Diagonal Zari lines */}
                  {config.designPattern !== 'Classic Silk Wrap' && (
                    <line
                      x1={x - width / 2 + 1}
                      y1="38"
                      x2={x + width / 2 - 1}
                      y2="112"
                      stroke="#B89A65"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                  )}
                  {/* Kundan stone shimmer dots */}
                  {hasStones && (
                    <>
                      <circle cx={x} cy="45" r="2.3" fill="#FFF8E1" stroke="#B89A65" strokeWidth="0.9" />
                      <circle cx={x} cy="75" r="2.8" fill="#FFF8E1" stroke="#B89A65" strokeWidth="1" />
                      <circle cx={x} cy="105" r="2.3" fill="#FFF8E1" stroke="#B89A65" strokeWidth="0.9" />
                    </>
                  )}
                  {/* Pearl dots */}
                  {hasPearls && (
                    <>
                      <circle cx={x} cy="28" r="2" fill="#FFFEFC" stroke="#E7D8C5" strokeWidth="0.7" />
                      <circle cx={x} cy="122" r="2" fill="#FFFEFC" stroke="#E7D8C5" strokeWidth="0.7" />
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        </motion.div>

        <div className="text-xs space-y-1.5 flex-1">
          <p className="font-display text-sm font-semibold text-[#332C38]">
            Live Artistic Concept Preview
          </p>
          <p className="text-[#887F8E]">
            <strong>Shades:</strong> {config.threadColors.primary}
            {config.threadColors.secondary ? ` + ${config.threadColors.secondary}` : ''}
            {config.threadColors.accent ? ` + ${config.threadColors.accent}` : ''}
          </p>
          <p className="text-[#887F8E]">
            <strong>Set Size:</strong> {config.bangleCount} bangles • <strong>Size:</strong>{' '}
            {config.bangleSize === 'CUSTOM'
              ? `Custom (${config.customMeasurementMm || '?'} mm)`
              : config.bangleSize}
          </p>
          <p className="text-[#887F8E]">
            <strong>Pattern & Work:</strong> {config.designPattern} • {config.stoneSelection} •{' '}
            {config.beadSelection}
          </p>
          <p className="pt-2 text-[11px] text-[#887F8E] flex items-start gap-1.5 italic">
            <Info className="w-3.5 h-3.5 text-[#B89A65] shrink-0 mt-0.5" />
            <span>
              Indicative colour & layout preview only — not an exact manufacturing render. Handcrafted mulberry silk pieces may carry subtle artisanal variations.
            </span>
          </p>
        </div>
      </div>

      {/* Primary, Secondary, Accent Thread Colours */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#332C38]">
          Primary Silk Thread Shade
        </label>
        <div className="flex flex-wrap gap-2">
          {THREAD_COLOR_PALETTE.map((c) => {
            const active = config.threadColors.primary === c.name;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() =>
                  update({
                    ...config,
                    threadColors: { ...config.threadColors, primary: c.name },
                  })
                }
                title={c.name}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border transition-all ${
                  active
                    ? 'border-[#332C38] bg-[#332C38] text-[#FFFEFC]'
                    : 'border-[#E7D8C5] bg-[#FFFEFC] text-[#332C38] hover:border-[#9277B7]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: c.hex }}
                />
                {c.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-[11px] text-[#887F8E] mb-1">Secondary Shade</label>
            <select
              value={config.threadColors.secondary}
              onChange={(e) =>
                update({
                  ...config,
                  threadColors: { ...config.threadColors, secondary: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
            >
              <option value="">None (Single Colour)</option>
              {THREAD_COLOR_PALETTE.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#887F8E] mb-1">Accent Shade</label>
            <select
              value={config.threadColors.accent}
              onChange={(e) =>
                update({
                  ...config,
                  threadColors: { ...config.threadColors, accent: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
            >
              <option value="">None</option>
              {THREAD_COLOR_PALETTE.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Size + Custom Measurement + Count */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#332C38] mb-2">
            Bangle Size (Standard / Custom)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {[...availableSizes, 'CUSTOM'].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => update({ ...config, bangleSize: sz })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  config.bangleSize === sz
                    ? 'bg-[#9277B7] text-[#FFFEFC] border-[#9277B7]'
                    : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5]'
                }`}
              >
                {sz === 'CUSTOM' ? 'Custom mm' : sz}
              </button>
            ))}
          </div>
          {config.bangleSize === 'CUSTOM' && (
            <input
              type="number"
              min="45"
              max="85"
              step="0.5"
              placeholder="Inner diameter in mm (e.g., 58)"
              value={config.customMeasurementMm}
              onChange={(e) => update({ ...config, customMeasurementMm: e.target.value })}
              className="mt-2 w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
            />
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#332C38] mb-2">
            Number of Bangles
          </label>
          <div className="flex flex-wrap gap-1.5">
            {BANGLE_COUNTS.map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => update({ ...config, bangleCount: cnt })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  config.bangleCount === cnt
                    ? 'bg-[#332C38] text-[#FFFEFC] border-[#332C38]'
                    : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5]'
                }`}
              >
                {cnt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stones, Beads & Pattern */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#332C38] mb-1">
            Stone Selection
          </label>
          <select
            value={config.stoneSelection}
            onChange={(e) => update({ ...config, stoneSelection: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          >
            {STONE_OPTIONS.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name} {s.extra > 0 ? `(+₹${s.extra})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#332C38] mb-1">
            Bead Selection
          </label>
          <select
            value={config.beadSelection}
            onChange={(e) => update({ ...config, beadSelection: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          >
            {BEAD_OPTIONS.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name} {b.extra > 0 ? `(+₹${b.extra})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#332C38] mb-1">
            Design Pattern
          </label>
          <select
            value={config.designPattern}
            onChange={(e) => update({ ...config, designPattern: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          >
            {PATTERN_OPTIONS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} {p.extra > 0 ? `(+₹${p.extra})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Decorative Elements */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#332C38] mb-2">
          Decorative Elements (Optional)
        </label>
        <div className="flex flex-wrap gap-2">
          {DECORATION_OPTIONS.map((d) => {
            const selected = config.decorativeElements.includes(d.name);
            return (
              <button
                key={d.name}
                type="button"
                onClick={() => toggleDecoration(d.name)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition-colors ${
                  selected
                    ? 'bg-[#9277B7] text-[#FFFEFC] border-[#9277B7]'
                    : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5]'
                }`}
              >
                {selected && <Check className="w-3 h-3" />}
                {d.name} (+₹{d.extra})
              </button>
            );
          })}
        </div>
      </div>

      {/* Preferred Combination, Notes & Reference Image */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#332C38] mb-1">
            Preferred Combination
          </label>
          <input
            type="text"
            value={config.preferredCombination}
            onChange={(e) => update({ ...config, preferredCombination: e.target.value })}
            placeholder="e.g., 2 broad center kadas + 4 slim bangles"
            className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#332C38] mb-1">
            Reference Saree / Design Photo
          </label>
          <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#9277B7] bg-[#FFFEFC] text-xs text-[#9277B7] cursor-pointer hover:bg-[#EFEAF7]/40">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploadingRef ? 'Uploading...' : config.referenceImageUrl ? 'Change Reference Image' : 'Upload Reference Image'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleReferenceUpload}
              className="hidden"
            />
          </label>
          {config.referenceImageUrl && (
            <div className="mt-2 flex items-center gap-2">
              <img
                src={resolveImageUrl(config.referenceImageUrl)}
                alt="Uploaded reference"
                className="w-10 h-10 rounded-lg object-cover border border-[#E7D8C5]"
              />
              <span className="text-[11px] text-emerald-700">Reference attached</span>
            </div>
          )}
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#332C38] mb-1">
          Personalised Instructions
        </label>
        <textarea
          rows={2}
          value={config.personalizedInstructions}
          onChange={(e) => update({ ...config, personalizedInstructions: e.target.value })}
          placeholder="Add saree border notes, initials to weave, or wrist fit preferences..."
          className="w-full px-3 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
        />
      </div>
    </div>
  );
}
