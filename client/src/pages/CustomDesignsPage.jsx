import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Upload, CheckCircle2, Palette, ArrowRight } from 'lucide-react';
import { catalogAPI, customDesignAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TempleDivider } from '../components/common/HeritageMotifs';
import { THREAD_COLOR_PALETTE, formatINR } from '../utils/formatters';

const WORKFLOW_STAGES = [
  'Submitted',
  'Under Review',
  'Quotation Prepared',
  'Quotation Sent',
  'Customer Approved',
  'Payment Pending',
  'In Production',
  'Quality Check',
  'Completed',
  'Dispatched',
  'Delivered',
];

const CATEGORIES = [
  'Bridal Collection',
  'Traditional Thread Bangles',
  'Festive Collection',
  'Stone Work Collection',
  'Daily Wear',
  'Custom Designs',
];

export default function CustomDesignsPage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    productCategory: 'Bridal Collection',
    preferredColors: ['Primary Lavender', 'Antique Gold'],
    bangleSize: '2.4',
    customMeasurementMm: '',
    designDescription: '',
    stonePreferences: 'Uncut Gold Kundan',
    beadPreferences: 'Ivory Freshwater Pearls',
    budgetInr: 1800,
    quantity: 1,
    requiredDate: '',
    additionalInstructions: '',
  });
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState(null);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    catalogAPI
      .getDesignTemplates()
      .then((res) => setTemplates(res.templates || []))
      .catch(() => {});
  }, []);

  const toggleColor = (name) => {
    setForm((prev) => {
      const exists = prev.preferredColors.includes(name);
      if (exists && prev.preferredColors.length === 1) return prev;
      return {
        ...prev,
        preferredColors: exists
          ? prev.preferredColors.filter((c) => c !== name)
          : [...prev.preferredColors, name],
      };
    });
  };

  const applyTemplate = (tpl) => {
    setForm((prev) => ({
      ...prev,
      preferredColors: tpl.suggestedColors?.map((c) => c.name) || prev.preferredColors,
      stonePreferences: tpl.stoneOptions?.[0]?.name || prev.stonePreferences,
      beadPreferences: tpl.beadOptions?.[0]?.name || prev.beadPreferences,
      budgetInr: tpl.basePriceInr || prev.budgetInr,
      designDescription: `Inspired by "${tpl.name}": ${tpl.description}`,
    }));
    showToast(`Applied template "${tpl.name}" to your design brief!`, 'info');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please sign in to submit and track your custom design request.', 'info');
      navigate('/login', { state: { from: '/custom-designs' } });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('customerName', form.customerName);
      fd.append('email', form.email);
      fd.append('phone', form.phone);
      fd.append('productCategory', form.productCategory);
      fd.append('preferredColors', JSON.stringify(form.preferredColors));
      fd.append('bangleSize', form.bangleSize);
      if (form.bangleSize === 'CUSTOM' && form.customMeasurementMm) {
        fd.append('customMeasurementMm', form.customMeasurementMm);
      }
      fd.append('designDescription', form.designDescription);
      fd.append('stonePreferences', form.stonePreferences);
      fd.append('beadPreferences', form.beadPreferences);
      fd.append('budgetInr', String(form.budgetInr));
      fd.append('quantity', String(form.quantity));
      if (form.requiredDate) fd.append('requiredDate', form.requiredDate);
      fd.append('additionalInstructions', form.additionalInstructions);
      for (const file of files) {
        fd.append('referenceImages', file);
      }

      const res = await customDesignAPI.createRequest(fd);
      setSubmittedRequest(res.request);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message || 'Could not submit custom design request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFFEFC] min-h-screen pb-20">
      {/* Header */}
      <div className="lavender-mist-bg border-b border-[#E7D8C5] py-14">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <TempleDivider label="Bespoke Bengaluru Studio" />
          <h1 className="mt-4 font-display text-3xl sm:text-5xl font-semibold text-[#332C38]">
            Custom Silk Thread Bangle Requests
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#887F8E] max-w-2xl mx-auto">
            Upload your silk saree swatch or inspiration photo, pick your exact shades and stones, and receive a personal artisanal quotation from our Bengaluru studio.
          </p>
        </div>
      </div>

      {/* 11-Step Workflow Bar */}
      <div className="bg-[#F8F3EA] border-b border-[#E7D8C5] py-5 overflow-x-auto">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-2 min-w-max">
          {WORKFLOW_STAGES.map((stage, i) => (
            <div key={stage} className="flex items-center gap-2 text-[11px]">
              <span className="px-2.5 py-1 rounded-full bg-[#FFFEFC] border border-[#E7D8C5] text-[#332C38] font-medium">
                {i + 1}. {stage}
              </span>
              {i < WORKFLOW_STAGES.length - 1 && <span className="text-[#B89A65]">→</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        {/* MongoDB Design Templates Inspiration */}
        {templates.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center gap-2 mb-4">
              <Palette className="w-4 h-4 text-[#9277B7]" />
              <h2 className="font-display text-2xl font-semibold text-[#332C38]">
                Start From a Signature Design Template
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {templates.map((tpl) => (
                <motion.div
                  key={tpl._id || tpl.code}
                  whileHover={{ y: -3 }}
                  className="p-5 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5] flex flex-col"
                >
                  <div className="flex gap-1.5 mb-3">
                    {tpl.suggestedColors?.map((c) => (
                      <span
                        key={c.name}
                        title={c.name}
                        className="w-5 h-5 rounded-full border border-black/15"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#332C38]">
                    {tpl.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#887F8E] flex-1">{tpl.description}</p>
                  <div className="mt-4 pt-3 border-t border-[#E7D8C5] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#9277B7]">
                      From {formatINR(tpl.basePriceInr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="text-xs font-medium text-[#332C38] hover:text-[#9277B7] underline"
                    >
                      Use Template
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Confirmation Screen or Form */}
        {submittedRequest ? (
          <div className="max-w-2xl mx-auto p-8 rounded-3xl bg-[#F8F3EA]/70 border border-[#E7D8C5] text-center">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h2 className="mt-4 font-display text-3xl font-semibold text-[#332C38]">
              Request {submittedRequest.requestCode} Submitted!
            </h2>
            <p className="mt-2 text-sm text-[#887F8E]">
              Our Bengaluru silk bangle artisans are reviewing your design preferences and reference photos. You will be notified as soon as your quotation is ready.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/account/custom-requests"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
              >
                Track My Custom Requests <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedRequest(null)}
                className="px-6 py-3 rounded-full border border-[#E7D8C5] bg-[#FFFEFC] text-sm"
              >
                Submit Another Request
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="max-w-4xl mx-auto bg-[#FFFEFC] rounded-3xl border border-[#E7D8C5] p-6 sm:p-10 space-y-6"
          >
            <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-[#E7D8C5]">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#332C38]">
                  Bespoke Design Brief
                </h2>
                <p className="text-xs text-[#887F8E]">
                  Stored securely in our flexible design studio (MongoDB) and linked to your ARCHITHA account.
                </p>
              </div>
              <Sparkles className="w-6 h-6 text-[#B89A65]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Customer Name *</label>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Email *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Phone (10 digits) *</label>
                <input
                  required
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Product Category *</label>
                <select
                  value={form.productCategory}
                  onChange={(e) => setForm({ ...form, productCategory: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Bangle Size *</label>
                <select
                  value={form.bangleSize}
                  onChange={(e) => setForm({ ...form, bangleSize: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-sm"
                >
                  {['2.2', '2.4', '2.6', '2.8', '2.10', 'CUSTOM'].map((s) => (
                    <option key={s} value={s}>
                      {s === 'CUSTOM' ? 'Custom Measurement (mm)' : `Size ${s}`}
                    </option>
                  ))}
                </select>
              </div>
              {form.bangleSize === 'CUSTOM' ? (
                <div>
                  <label className="block text-xs font-medium text-[#332C38] mb-1">
                    Inner Diameter (mm)
                  </label>
                  <input
                    type="number"
                    min="45"
                    max="85"
                    step="0.5"
                    required
                    value={form.customMeasurementMm}
                    onChange={(e) => setForm({ ...form, customMeasurementMm: e.target.value })}
                    placeholder="e.g., 58"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#332C38] mb-1">Required Date</label>
                  <input
                    type="date"
                    value={form.requiredDate}
                    onChange={(e) => setForm({ ...form, requiredDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
                  />
                </div>
              )}
            </div>

            {/* Preferred Colours */}
            <div>
              <label className="block text-xs font-medium text-[#332C38] mb-2">
                Preferred Silk Thread Colours * ({form.preferredColors.join(', ')})
              </label>
              <div className="flex flex-wrap gap-2">
                {THREAD_COLOR_PALETTE.map((c) => {
                  const active = form.preferredColors.includes(c.name);
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => toggleColor(c.name)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition-colors ${
                        active
                          ? 'bg-[#332C38] text-[#FFFEFC] border-[#332C38]'
                          : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5] hover:border-[#9277B7]'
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
            </div>

            <div>
              <label className="block text-xs font-medium text-[#332C38] mb-1">
                Detailed Design Description *
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={form.designDescription}
                onChange={(e) => setForm({ ...form, designDescription: e.target.value })}
                placeholder="Describe your saree colour, motif ideas (peacock, jasmine, temple coins, couple initials), width of bangles, and occasion..."
                className="w-full px-4 py-3 rounded-xl border border-[#E7D8C5] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Stone Preferences</label>
                <input
                  value={form.stonePreferences}
                  onChange={(e) => setForm({ ...form, stonePreferences: e.target.value })}
                  placeholder="e.g., Uncut Kundan, Kemp"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Bead Preferences</label>
                <input
                  value={form.beadPreferences}
                  onChange={(e) => setForm({ ...form, beadPreferences: e.target.value })}
                  placeholder="e.g., Ivory Pearls, Ghungroo"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Target Budget (INR ₹) *</label>
                <input
                  type="number"
                  required
                  min="200"
                  value={form.budgetInr}
                  onChange={(e) => setForm({ ...form, budgetInr: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">Quantity (Sets) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="100"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">
                  Reference Saree / Inspiration Photos (Up to 4)
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-[#9277B7] bg-[#F8F3EA]/60 text-xs text-[#9277B7] cursor-pointer hover:bg-[#EFEAF7]/60">
                  <Upload className="w-4 h-4" />
                  <span>
                    {files.length > 0
                      ? `${files.length} image(s) selected`
                      : 'Choose JPG / PNG / WEBP photos'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 4))}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#332C38] mb-1">
                  Additional Instructions
                </label>
                <input
                  value={form.additionalInstructions}
                  onChange={(e) => setForm({ ...form, additionalInstructions: e.target.value })}
                  placeholder="Gift wrapping, urgent ceremony notes, sensitivity notes..."
                  className="w-full px-3.5 py-3 rounded-xl border border-[#E7D8C5] text-xs"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#887F8E]">
                {!isAuthenticated
                  ? 'You will be prompted to sign in before submitting so you can track quotations.'
                  : 'Submitting sends an instant confirmation & alerts our Bengaluru studio.'}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-semibold hover:bg-[#7A5DA0] transition-colors disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {submitting ? 'Submitting Request...' : 'Submit Custom Design Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
