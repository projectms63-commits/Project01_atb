import { useState, useEffect, useCallback } from 'react';
import { Trash2, Plus, CheckCircle2, Upload, Search, Pencil, Power, History, X } from 'lucide-react';
import { adminAPI, shippingAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SilkSpinner } from '../../components/common/HeritageMotifs';
import { formatINR, formatDate, formatDateTime } from '../../utils/formatters';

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
  const [districts, setDistricts] = useState([]);
  const [summary, setSummary] = useState({ totalMatched: 0, totalActiveKarnataka: 0, districtsCount: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [newPin, setNewPin] = useState({
    pincode: '',
    city: '',
    area: '',
    district: '',
    zoneId: '',
    deliveryCharge: '',
    estimatedDeliveryDays: '2-4 business days',
  });
  const [editingPin, setEditingPin] = useState(null);

  const [showBulkModal, setShowBulkModal] = useState(false);
  const [csvText, setCsvText] = useState(
    'pincode,city,district,area,deliveryCharge,estimatedDeliveryDays,isServiceable\n560045,Bengaluru,Bengaluru Urban,Arabic College,59,1-2 business days,true'
  );
  const [importing, setImporting] = useState(false);

  const [showAudit, setShowAudit] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [zRes, pRes] = await Promise.all([
        adminAPI.getShippingZones(),
        shippingAPI.getServiceablePincodes({
          includeInactive: 'true',
          search: search.trim() || undefined,
          district: districtFilter || undefined,
          city: cityFilter.trim() || undefined,
          status: statusFilter,
          page,
          limit: 50,
        }),
      ]);
      setZones(zRes.zones || []);
      setPincodes(pRes.pincodes || []);
      setDistricts(pRes.districts || []);
      setSummary(pRes.summary || { totalMatched: 0, totalActiveKarnataka: 0, districtsCount: 0 });
      setPagination(pRes.pagination || { page: 1, totalPages: 1, total: 0 });
      if (zRes.zones?.[0]) {
        setNewPin((p) => (p.zoneId ? p : { ...p, zoneId: zRes.zones[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, [search, districtFilter, cityFilter, statusFilter, page]);

  useEffect(() => { load(); }, [load]);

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
      setNewPin((p) => ({ ...p, pincode: '', city: '', area: '', district: '', deliveryCharge: '' }));
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdatePin = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.updatePincode(editingPin.id, {
        city: editingPin.city,
        area: editingPin.area,
        district: editingPin.district,
        zoneId: editingPin.zoneId,
        deliveryCharge: editingPin.deliveryCharge,
        estimatedDeliveryDays: editingPin.estimatedDeliveryDays,
        isServiceable: editingPin.isServiceable,
      });
      showToast(`Updated PIN ${editingPin.pincode}!`, 'success');
      setEditingPin(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleTogglePin = async (p) => {
    try {
      const res = await adminAPI.togglePincode(p.id, !p.isServiceable);
      showToast(res.message, 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBulkImport = async (e) => {
    e.preventDefault();
    setImporting(true);
    try {
      const res = await adminAPI.bulkImportPincodes({ csv: csvText, zoneId: zones[0]?.id });
      showToast(res.message, 'success');
      setShowBulkModal(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const toggleAuditPanel = async () => {
    const next = !showAudit;
    setShowAudit(next);
    if (next) {
      const res = await adminAPI.getPincodeAudit();
      setAuditLogs(res.logs || []);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
            Karnataka Shipping & Serviceable PIN Codes
          </h1>
          <p className="text-xs text-[#887F8E] mt-1">
            {summary.totalActiveKarnataka} active Karnataka PINs across {summary.districtsCount} Karnataka districts • Authoritative India Post dataset.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowBulkModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#332C38] text-[#FFFEFC] text-xs font-medium hover:bg-[#9277B7]"
          >
            <Upload className="w-3.5 h-3.5" /> Bulk Import CSV
          </button>
          <button
            type="button"
            onClick={toggleAuditPanel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E7D8C5] bg-[#FFFEFC] text-xs font-medium text-[#332C38] hover:border-[#9277B7]"
          >
            <History className="w-3.5 h-3.5 text-[#9277B7]" /> Audit Log
          </button>
        </div>
      </div>

      {/* Zones */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {zones.map((z) => (
          <div key={z.id} className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-3 text-xs">
            <p className="font-display text-base font-semibold text-[#332C38]">{z.name}</p>
            <p className="text-[#887F8E]">{z._count?.pincodes || 0} Karnataka PINs assigned</p>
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

      {/* Audit Log Panel */}
      {showAudit && (
        <div className="p-5 rounded-2xl bg-[#F8F3EA] border border-[#E7D8C5] space-y-2 text-xs">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-base font-semibold text-[#332C38]">
              Recent Serviceability Audit History
            </h2>
            <button type="button" onClick={() => setShowAudit(false)}><X className="w-4 h-4" /></button>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {auditLogs.length === 0 ? (
              <p className="text-[#887F8E]">No serviceability changes recorded yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="p-2.5 rounded-xl bg-[#FFFEFC] border border-[#E7D8C5] flex justify-between gap-2">
                  <span>
                    <strong className="text-[#9277B7]">{log.action}</strong> • PIN <code>{log.pincode}</code> by {log.performedByName}
                  </span>
                  <span className="text-[#887F8E]">{formatDateTime(log.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Add Single Karnataka PIN */}
      <form onSubmit={handleAddPin} className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 text-xs">
        <input required maxLength={6} placeholder="PIN (56-59xxxx)" value={newPin.pincode} onChange={(e) => setNewPin({ ...newPin, pincode: e.target.value.replace(/\D/g, '') })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <input required placeholder="City" value={newPin.city} onChange={(e) => setNewPin({ ...newPin, city: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <input placeholder="Area / Post Office" value={newPin.area} onChange={(e) => setNewPin({ ...newPin, area: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <input required placeholder="District" value={newPin.district} onChange={(e) => setNewPin({ ...newPin, district: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <input type="number" placeholder="Fee ₹ (optional)" value={newPin.deliveryCharge} onChange={(e) => setNewPin({ ...newPin, deliveryCharge: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <select required value={newPin.zoneId} onChange={(e) => setNewPin({ ...newPin, zoneId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5] bg-white">
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
        <button type="submit" className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium">
          <Plus className="w-3.5 h-3.5" /> Add PIN
        </button>
      </form>

      {/* Search & Filters */}
      <div className="p-4 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#887F8E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search PIN, area, city..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E7D8C5]"
          />
        </div>
        <select
          value={districtFilter}
          onChange={(e) => { setDistrictFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-xl border border-[#E7D8C5] bg-white"
        >
          <option value="">All Districts ({districts.length})</option>
          {districts.map((d) => (
            <option key={d.name} value={d.name}>{d.name} ({d.count})</option>
          ))}
        </select>
        <input
          value={cityFilter}
          onChange={(e) => { setCityFilter(e.target.value); setPage(1); }}
          placeholder="Filter by City (e.g., Bengaluru)"
          className="px-3 py-2 rounded-xl border border-[#E7D8C5]"
        />
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-xl border border-[#E7D8C5] bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active / Serviceable Only</option>
          <option value="inactive">Inactive / Paused Only</option>
        </select>
      </div>

      {/* PIN Table */}
      {loading ? (
        <SilkSpinner />
      ) : (
        <>
          <div className="bg-[#FFFEFC] rounded-2xl border border-[#E7D8C5] overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8F3EA] text-[#887F8E] border-b border-[#E7D8C5]">
                <tr>
                  <th className="p-3">PIN Code</th>
                  <th className="p-3">City / Area</th>
                  <th className="p-3">District</th>
                  <th className="p-3">Charge</th>
                  <th className="p-3">Est. Delivery</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F3EA]">
                {pincodes.map((p) => (
                  <tr key={p.id} className={!p.isServiceable ? 'bg-rose-50/35' : ''}>
                    <td className="p-3 font-semibold text-[#9277B7] font-mono">{p.pincode}</td>
                    <td className="p-3">
                      <span className="font-medium text-[#332C38]">{p.city}</span>
                      {p.area && p.area !== p.city && (
                        <span className="block text-[11px] text-[#887F8E]">{p.area}</span>
                      )}
                    </td>
                    <td className="p-3">{p.district}</td>
                    <td className="p-3">
                      {formatINR(p.deliveryCharge ?? p.shippingFeeOverride ?? p.zone?.baseShippingFee ?? 79)}
                    </td>
                    <td className="p-3 text-[#887F8E]">
                      {p.estimatedDeliveryDays || `${p.zone?.estimatedDaysMin}-${p.zone?.estimatedDaysMax} days`}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          p.isServiceable
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {p.isServiceable ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(p)}
                        title={p.isServiceable ? 'Deactivate PIN' : 'Activate PIN'}
                        className="p-1.5 rounded-lg border border-[#E7D8C5] hover:border-[#9277B7]"
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPin({ ...p })}
                        title="Edit PIN"
                        className="p-1.5 rounded-lg border border-[#E7D8C5] hover:border-[#9277B7]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminAPI.deletePincode(p.id);
                          showToast(`Removed ${p.pincode}`, 'info');
                          load();
                        }}
                        title="Delete PIN"
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs text-[#887F8E]">
            <span>
              Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} matching Karnataka PINs)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3.5 py-1.5 rounded-full border border-[#E7D8C5] disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3.5 py-1.5 rounded-full border border-[#E7D8C5] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* Edit PIN Modal */}
      {editingPin && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleUpdatePin} className="bg-[#FFFEFC] rounded-3xl border border-[#E7D8C5] max-w-md w-full p-6 space-y-3.5 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-[#E7D8C5]">
              <h2 className="font-display text-lg font-semibold">Edit PIN {editingPin.pincode}</h2>
              <button type="button" onClick={() => setEditingPin(null)}><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="City" value={editingPin.city || ''} onChange={(e) => setEditingPin({ ...editingPin, city: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
            <input placeholder="Area" value={editingPin.area || ''} onChange={(e) => setEditingPin({ ...editingPin, area: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
            <input required placeholder="District" value={editingPin.district || ''} onChange={(e) => setEditingPin({ ...editingPin, district: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
            <input type="number" placeholder="Delivery Charge (INR ₹)" value={editingPin.deliveryCharge ?? ''} onChange={(e) => setEditingPin({ ...editingPin, deliveryCharge: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
            <input placeholder="Estimated Delivery Days (e.g., 1-2 business days)" value={editingPin.estimatedDeliveryDays || ''} onChange={(e) => setEditingPin({ ...editingPin, estimatedDeliveryDays: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={Boolean(editingPin.isServiceable)} onChange={(e) => setEditingPin({ ...editingPin, isServiceable: e.target.checked })} />
              Active & Serviceable for Karnataka Checkout
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingPin(null)} className="px-4 py-2 rounded-full border border-[#E7D8C5]">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium">Save PIN</button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleBulkImport} className="bg-[#FFFEFC] rounded-3xl border border-[#E7D8C5] max-w-xl w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-[#E7D8C5]">
              <h2 className="font-display text-lg font-semibold">Bulk Import Karnataka PIN Codes (CSV)</h2>
              <button type="button" onClick={() => setShowBulkModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <p className="text-[#887F8E]">
              Columns: <code>pincode,city,district,area,deliveryCharge,estimatedDeliveryDays,isServiceable</code>. Non-Karnataka PINs are automatically skipped.
            </p>
            <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="text-xs" />
            <textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full p-3 rounded-xl border border-[#E7D8C5] font-mono text-[11px]"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowBulkModal(false)} className="px-4 py-2 rounded-full border border-[#E7D8C5]">Cancel</button>
              <button type="submit" disabled={importing} className="px-6 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium">
                {importing ? 'Importing...' : 'Run Bulk Import'}
              </button>
            </div>
          </form>
        </div>
      )}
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
