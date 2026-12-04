import { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Loader2, Home, Briefcase, MapPin } from 'lucide-react';
import { shippingAPI } from '../../services/api';
import { formatINR } from '../../utils/formatters';

const DEFAULT_FORM = {
  fullName: '',
  phone: '',
  houseFlat: '',
  street: '',
  area: '',
  landmark: '',
  pincode: '',
  city: '',
  district: '',
  state: 'Karnataka',
  country: 'India',
  addressType: 'HOME',
  isDefault: false,
};

export default function KarnatakaAddressForm({
  initialValues = null,
  defaultName = '',
  defaultPhone = '',
  subtotal = 0,
  onSubmit,
  onCancel,
  submitLabel = 'Verify & Save Karnataka Address',
}) {
  const [form, setForm] = useState({
    ...DEFAULT_FORM,
    fullName: defaultName,
    phone: defaultPhone,
    ...(initialValues || {}),
  });
  const [pinLookup, setPinLookup] = useState(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialValues) {
      setForm({ ...DEFAULT_FORM, ...initialValues });
    }
  }, [initialValues]);

  // Auto-lookup postal location & serviceability whenever 6 digits are entered
  useEffect(() => {
    const clean = String(form.pincode || '').trim();
    if (!/^\d{6}$/.test(clean)) {
      setPinLookup(null);
      return;
    }
    let active = true;
    setLookingUp(true);
    setErrorMsg('');
    shippingAPI
      .lookup(clean, subtotal)
      .then((res) => {
        if (!active) return;
        setPinLookup(res);
        if (res.validPostalLocation && res.city) {
          setForm((prev) => ({
            ...prev,
            city: res.city,
            district: res.district || prev.district,
            area: prev.area || res.area || '',
            state: 'Karnataka',
            country: 'India',
          }));
        }
      })
      .catch((err) => {
        if (active) setPinLookup({ serviceable: false, message: err.message });
      })
      .finally(() => {
        if (active) setLookingUp(false);
      });
    return () => {
      active = false;
    };
  }, [form.pincode, subtotal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!/^[6-9]\d{9}$/.test(String(form.phone).trim())) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (!/^\d{6}$/.test(String(form.pincode).trim())) {
      setErrorMsg('Please enter a valid 6-digit Karnataka PIN code.');
      return;
    }
    if (pinLookup && !pinLookup.serviceable) {
      setErrorMsg(pinLookup.message || 'This PIN code is not currently serviceable.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        pincode: String(form.pincode).trim(),
        phone: String(form.phone).trim(),
      });
    } catch (err) {
      const detailText = Array.isArray(err.details)
        ? err.details.map((d) => `${d.field}: ${d.message}`).join(' • ')
        : '';
      setErrorMsg(detailText || err.message || 'Could not save address.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* PIN Code First for Instant City/District Auto-Fill */}
      <div className="p-3.5 rounded-xl bg-[#F8F3EA]/80 border border-[#E7D8C5] space-y-2.5">
        <label className="block text-xs font-semibold text-[#332C38]">
          Karnataka PIN Code * (Auto-fills City & District)
        </label>
        <div className="relative">
          <input
            required
            name="pincode"
            maxLength={6}
            inputMode="numeric"
            placeholder="Enter 6-digit Karnataka PIN (e.g., 560045, 570001)"
            value={form.pincode}
            onChange={(e) =>
              setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs font-medium"
          />
          {lookingUp && (
            <Loader2 className="w-4 h-4 text-[#9277B7] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
          )}
        </div>

        {pinLookup && (
          <div
            className={`p-2.5 rounded-lg text-xs flex items-start gap-2 ${
              pinLookup.serviceable
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            {pinLookup.serviceable ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div>
              {pinLookup.serviceable ? (
                <>
                  <p className="font-semibold">
                    Verified Karnataka PIN: {pinLookup.city}
                    {pinLookup.area ? ` (${pinLookup.area})` : ''}, {pinLookup.district}
                  </p>
                  <p className="mt-0.5">
                    Delivery:{' '}
                    {pinLookup.shippingFee === 0
                      ? 'FREE'
                      : formatINR(pinLookup.deliveryCharge ?? pinLookup.shippingFee)}{' '}
                    • Est. {pinLookup.estimatedDeliveryDays}
                  </p>
                </>
              ) : (
                <p>{pinLookup.message}</p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">Full Name *</label>
          <input
            required
            name="fullName"
            placeholder="Recipient full name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">
            Mobile Number (10 digits) *
          </label>
          <input
            required
            name="phone"
            maxLength={10}
            inputMode="numeric"
            placeholder="e.g., 9845012345"
            value={form.phone}
            onChange={(e) =>
              setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">
            House / Flat / Building No. *
          </label>
          <input
            required
            name="houseFlat"
            placeholder="e.g., #42, 2nd Floor"
            value={form.houseFlat}
            onChange={(e) => setForm({ ...form, houseFlat: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">
            Street / Cross / Main Road *
          </label>
          <input
            required
            name="street"
            placeholder="e.g., 4th Cross, Nagawara Main Rd"
            value={form.street}
            onChange={(e) => setForm({ ...form, street: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">
            Area / Locality *
          </label>
          <input
            required
            name="area"
            placeholder="e.g., Arabic College / Jayanagar"
            value={form.area}
            onChange={(e) => setForm({ ...form, area: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">
            Landmark (Optional)
          </label>
          <input
            name="landmark"
            placeholder="Near park, temple, etc."
            value={form.landmark || ''}
            onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">City *</label>
          <input
            required
            name="city"
            placeholder="e.g., Bengaluru, Mysuru"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">District *</label>
          <input
            required
            name="district"
            placeholder="e.g., Bengaluru Urban"
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">
            State (Karnataka Only) *
          </label>
          <input
            required
            name="state"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#F8F3EA] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#332C38] mb-1">Country</label>
          <input
            disabled
            value={form.country}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#F8F3EA] text-xs text-[#887F8E]"
          />
        </div>
      </div>

      {/* Address Type & Set as Default */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-[#332C38]">Type:</span>
          {[
            { id: 'HOME', label: 'Home', icon: Home },
            { id: 'WORK', label: 'Work', icon: Briefcase },
            { id: 'OTHER', label: 'Other', icon: MapPin },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setForm({ ...form, addressType: t.id })}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs border transition-colors ${
                form.addressType === t.id
                  ? 'bg-[#332C38] text-[#FFFEFC] border-[#332C38]'
                  : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5] hover:border-[#9277B7]'
              }`}
            >
              <t.icon className="w-3 h-3" />
              {t.label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#332C38] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.isDefault)}
            onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
            className="accent-[#9277B7]"
          />
          Set as default address
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-2">
        <button
          type="submit"
          disabled={submitting || lookingUp}
          className="px-6 py-2.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-semibold hover:bg-[#7A5DA0] transition-colors disabled:opacity-50"
        >
          {submitting ? 'Verifying & Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-full border border-[#E7D8C5] text-xs font-medium text-[#332C38] hover:bg-[#F8F3EA]"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
