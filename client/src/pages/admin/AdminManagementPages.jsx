import { useState, useEffect } from 'react';
import { Trash2, Plus, CheckCircle2 } from 'lucide-react';
import { adminAPI, shippingAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SilkSpinner } from '../../components/common/HeritageMotifs';
import { formatINR, formatDate } from '../../utils/formatters';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    adminAPI.getCustomers().then((r) => setCustomers(r.customers || [])).finally(() => setLoading(false));
  }, []);
  if (loading) return <SilkSpinner />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
        Customers ({customers.length})
      </h1>
      <div className="bg-[#FFFEFC] rounded-2xl border border-[#E7D8C5] overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F8F3EA] text-[#887F8E] border-b border-[#E7D8C5]">
            <tr>
              <th className="p-3.5">Name</th>
              <th className="p-3.5">Email</th>
              <th className="p-3.5">Phone</th>
              <th className="p-3.5">City</th>
              <th className="p-3.5">Orders</th>
              <th className="p-3.5 text-right">Total Spend</th>
              <th className="p-3.5">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F8F3EA]">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5 font-medium">{c.name}</td>
                <td className="p-3.5">{c.email}</td>
                <td className="p-3.5">{c.phone || '—'}</td>
                <td className="p-3.5">{c.city}</td>
                <td className="p-3.5">{c.totalOrders}</td>
                <td className="p-3.5 text-right font-semibold">{formatINR(c.totalSpent)}</td>
                <td className="p-3.5 text-[#887F8E]">{formatDate(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => adminAPI.getReviews().then((r) => setReviews(r.reviews || [])).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  if (loading) return <SilkSpinner />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
        Customer Reviews ({reviews.length})
      </h1>
      <div className="space-y-3">
        {reviews.map((rev) => (
          <div key={rev.id} className="p-4 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] flex flex-wrap items-start justify-between gap-3 text-xs">
            <div className="max-w-2xl">
              <p className="font-semibold text-sm text-[#332C38]">
                {rev.product?.name} • {rev.rating}/5 ★
              </p>
              <p className="text-[#887F8E]">By {rev.user?.name} ({rev.user?.email})</p>
              <p className="mt-1.5 text-[#332C38]">{rev.comment}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await adminAPI.toggleReview(rev.id, !rev.isApproved);
                  showToast('Review visibility updated', 'info');
                  load();
                }}
                className={`px-3 py-1.5 rounded-full font-medium ${
                  rev.isApproved ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {rev.isApproved ? 'Approved' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminAPI.deleteReview(rev.id);
                  showToast('Review deleted', 'info');
                  load();
                }}
                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminShippingPage() {
  const { showToast } = useToast();
  const [zones, setZones] = useState([]);
  const [pincodes, setPincodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPin, setNewPin] = useState({ pincode: '', city: '', district: '', zoneId: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [zRes, pRes] = await Promise.all([
        adminAPI.getShippingZones(),
        shippingAPI.getServiceablePincodes({ includeInactive: 'true' }),
      ]);
      setZones(zRes.zones || []);
      setPincodes(pRes.pincodes || []);
      if (zRes.zones?.[0] && !newPin.zoneId) {
        setNewPin((p) => ({ ...p, zoneId: zRes.zones[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleZoneUpdate = async (z, field, val) => {
    try {
      await adminAPI.updateShippingZone(z.id, { [field]: Number(val) });
      showToast(`Updated ${z.name}`, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddPin = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createPincode(newPin);
      showToast(`Karnataka PIN ${newPin.pincode} added!`, 'success');
      setNewPin((p) => ({ ...p, pincode: '', city: '', district: '' }));
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <SilkSpinner />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
          Karnataka Shipping Configuration
        </h1>
        <p className="text-xs text-[#887F8E] mt-1">
          Strictly enforces Karnataka-only delivery across configurable zones and PIN codes (56xxxx–59xxxx).
        </p>
      </div>

      {/* Zones */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {zones.map((z) => (
          <div key={z.id} className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-3 text-xs">
            <p className="font-display text-base font-semibold text-[#332C38]">{z.name}</p>
            <p className="text-[#887F8E]">{z._count?.pincodes || 0} serviceable PINs</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[#887F8E]">Base Fee (₹)</label>
                <input
                  type="number"
                  defaultValue={z.baseShippingFee}
                  onBlur={(e) => handleZoneUpdate(z, 'baseShippingFee', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7D8C5]"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#887F8E]">Free Above (₹)</label>
                <input
                  type="number"
                  defaultValue={z.freeShippingThreshold}
                  onBlur={(e) => handleZoneUpdate(z, 'freeShippingThreshold', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7D8C5]"
                />
              </div>
            </div>
            <p className="text-[11px] text-[#9277B7]">
              Indicative Estimate: {z.estimatedDaysMin}–{z.estimatedDaysMax} business days
            </p>
          </div>
        ))}
      </div>

      {/* Add Karnataka PIN */}
      <form onSubmit={handleAddPin} className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
        <input required maxLength={6} placeholder="Karnataka PIN (56/57/58/59xxxx)" value={newPin.pincode} onChange={(e) => setNewPin({ ...newPin, pincode: e.target.value.replace(/\D/g, '') })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <input required placeholder="City (e.g., Mysuru)" value={newPin.city} onChange={(e) => setNewPin({ ...newPin, city: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <input required placeholder="District" value={newPin.district} onChange={(e) => setNewPin({ ...newPin, district: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <select required value={newPin.zoneId} onChange={(e) => setNewPin({ ...newPin, zoneId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5] bg-white">
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
        <button type="submit" className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium">
          <Plus className="w-3.5 h-3.5" /> Add PIN
        </button>
      </form>

      {/* PIN Table */}
      <div className="bg-[#FFFEFC] rounded-2xl border border-[#E7D8C5] overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F8F3EA] text-[#887F8E] border-b border-[#E7D8C5] sticky top-0">
            <tr>
              <th className="p-3">PIN Code</th>
              <th className="p-3">City</th>
              <th className="p-3">District</th>
              <th className="p-3">Zone</th>
              <th className="p-3 text-right">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F8F3EA]">
            {pincodes.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-semibold text-[#9277B7]">{p.pincode}</td>
                <td className="p-3">{p.city}</td>
                <td className="p-3">{p.district}</td>
                <td className="p-3">{p.zone?.name}</td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminAPI.deletePincode(p.id);
                      showToast(`Removed ${p.pincode}`, 'info');
                      load();
                    }}
                    className="text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState(null);
  const [sizesStr, setSizesStr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminAPI.getSettings().then((r) => {
      setSettings(r.settings);
      setSizesStr((r.settings?.availableSizes || ['2.2', '2.4', '2.6', '2.8', '2.10']).join(', '));
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAPI.updateSettings({
        ...settings,
        availableSizes: sizesStr.split(',').map((s) => s.trim()).filter(Boolean),
      });
      showToast('Store settings saved!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <SilkSpinner />;

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
        Store Settings
      </h1>
      <form onSubmit={handleSave} className="p-6 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">Business Name</label>
            <input value={settings.businessName || ''} onChange={(e) => setSettings({ ...settings, businessName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
          </div>
          <div>
            <label className="block font-medium mb-1">Location</label>
            <input value={settings.location || ''} onChange={(e) => setSettings({ ...settings, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
          </div>
          <div>
            <label className="block font-medium mb-1">Phone</label>
            <input value={settings.phone || ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
          </div>
          <div>
            <label className="block font-medium mb-1">Instagram Handle</label>
            <input value={settings.instagramHandle || ''} onChange={(e) => setSettings({ ...settings, instagramHandle: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
          </div>
          <div>
            <label className="block font-medium mb-1">Available Standard Bangle Sizes</label>
            <input value={sizesStr} onChange={(e) => setSizesStr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
          </div>
          <div>
            <label className="block font-medium mb-1">Tax Rate (%)</label>
            <input type="number" step="0.1" value={settings.taxRatePercent || 0} onChange={(e) => setSettings({ ...settings, taxRatePercent: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
          </div>
        </div>
        <div>
          <label className="block font-medium mb-1">Karnataka Shipping Policy</label>
          <textarea rows={3} value={settings.shippingPolicy || ''} onChange={(e) => setSettings({ ...settings, shippingPolicy: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        </div>
        <div>
          <label className="block font-medium mb-1">Return Policy</label>
          <textarea rows={3} value={settings.returnPolicy || ''} onChange={(e) => setSettings({ ...settings, returnPolicy: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        </div>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium">
          <CheckCircle2 className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Store Settings'}
        </button>
      </form>
    </div>
  );
}
