import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SilkSpinner } from '../../components/common/HeritageMotifs';
import { formatINR, formatDate, CUSTOM_STATUS_STYLES, resolveImageUrl } from '../../utils/formatters';

export default function AdminCustomRequestsPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quoteForms, setQuoteForms] = useState({});
  const [noteDrafts, setNoteDrafts] = useState({});

  const load = () => {
    setLoading(true);
    adminAPI
      .getCustomRequests()
      .then((r) => {
        setRequests(r.requests || []);
        setStatuses(r.statuses || []);
      })
      .catch((err) => showToast(err.message || 'MongoDB service unavailable', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleSendQuote = async (reqDoc, sendQuotation = true) => {
    const q = quoteForms[reqDoc._id] || {};
    const unitPrice = Number(q.unitPrice || reqDoc.budgetInr || 1500);
    try {
      await adminAPI.updateCustomRequest(reqDoc._id, {
        sendQuotation,
        quotation: {
          unitPrice,
          quantity: reqDoc.quantity || 1,
          customizationFee: Number(q.customizationFee || 150),
          estimatedShipping: Number(q.estimatedShipping || 0),
          productionDays: Number(q.productionDays || 6),
          notes: q.notes || 'Handcrafted to your exact saree shade in Bengaluru.',
        },
      });
      showToast(sendQuotation ? 'Quotation sent to customer!' : 'Quotation saved!', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await adminAPI.updateCustomRequest(id, { status });
      showToast(`Status updated to ${status.replace(/_/g, ' ')}`, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddNote = async (id) => {
    const note = (noteDrafts[id] || '').trim();
    if (!note) return;
    try {
      await adminAPI.addProductionNote(id, { note });
      setNoteDrafts((p) => ({ ...p, [id]: '' }));
      showToast('Internal production note saved to MongoDB!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConvert = async (id) => {
    try {
      const res = await adminAPI.convertCustomToOrder(id);
      showToast(res.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <SilkSpinner label="Loading MongoDB custom design requests..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
          Custom Design Requests ({requests.length})
        </h1>
        <p className="text-xs text-[#887F8E] mt-1">
          Powered by MongoDB Atlas flexible design documents with seamless conversion to PostgreSQL orders.
        </p>
      </div>

      <div className="space-y-5">
        {requests.map((req) => {
          const qForm = quoteForms[req._id] || {
            unitPrice: req.quotation?.unitPrice || req.budgetInr || 1500,
            customizationFee: req.quotation?.customizationFee ?? 150,
            estimatedShipping: req.quotation?.estimatedShipping ?? 0,
            productionDays: req.quotation?.productionDays ?? 6,
            notes: req.quotation?.notes || '',
          };
          return (
            <div key={req._id} className="p-5 sm:p-6 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F8F3EA]">
                <div>
                  <p className="font-semibold text-base text-[#9277B7]">{req.requestCode}</p>
                  <p className="text-[#887F8E]">
                    {req.customerName} ({req.email} • {req.phone}) • {formatDate(req.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full border font-medium ${CUSTOM_STATUS_STYLES[req.status] || ''}`}>
                    {req.status.replace(/_/g, ' ')}
                  </span>
                  <select
                    value={req.status}
                    onChange={(e) => handleStatusChange(req._id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E7D8C5] bg-white"
                  >
                    {statuses.map((st) => (
                      <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-8 space-y-1.5">
                  <p><strong>Category:</strong> {req.productCategory} • <strong>Size:</strong> {req.bangleSize} • <strong>Qty:</strong> {req.quantity} • <strong>Target Budget:</strong> {formatINR(req.budgetInr)}</p>
                  <p><strong>Preferred Colours:</strong> {req.preferredColors?.join(', ')}</p>
                  <p><strong>Stones / Beads:</strong> {req.stonePreferences || 'Any'} / {req.beadPreferences || 'Any'}</p>
                  <p className="text-[#332C38] pt-1">{req.designDescription}</p>
                  {req.linkedOrderNumber && (
                    <p className="text-emerald-700 font-semibold pt-1">
                      Converted to PostgreSQL Order: {req.linkedOrderNumber}
                    </p>
                  )}
                </div>

                {req.referenceImages?.length > 0 && (
                  <div className="md:col-span-4 flex flex-wrap gap-2">
                    {req.referenceImages.map((img, i) => (
                      <img
                        key={i}
                        src={resolveImageUrl(img)}
                        alt="Reference"
                        className="w-20 h-20 rounded-xl object-cover border border-[#E7D8C5]"
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Quotation Preparation Form */}
              <div className="p-4 rounded-xl bg-[#F8F3EA]/75 border border-[#E7D8C5] space-y-3">
                <p className="font-semibold text-[#332C38]">Prepare / Send Quotation</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] text-[#887F8E]">Unit Price (₹)</label>
                    <input
                      type="number"
                      value={qForm.unitPrice}
                      onChange={(e) => setQuoteForms({ ...quoteForms, [req._id]: { ...qForm, unitPrice: e.target.value } })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7D8C5] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#887F8E]">Craft Fee (₹)</label>
                    <input
                      type="number"
                      value={qForm.customizationFee}
                      onChange={(e) => setQuoteForms({ ...quoteForms, [req._id]: { ...qForm, customizationFee: e.target.value } })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7D8C5] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#887F8E]">Shipping (₹)</label>
                    <input
                      type="number"
                      value={qForm.estimatedShipping}
                      onChange={(e) => setQuoteForms({ ...quoteForms, [req._id]: { ...qForm, estimatedShipping: e.target.value } })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7D8C5] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#887F8E]">Days to Craft</label>
                    <input
                      type="number"
                      value={qForm.productionDays}
                      onChange={(e) => setQuoteForms({ ...quoteForms, [req._id]: { ...qForm, productionDays: e.target.value } })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7D8C5] bg-white"
                    />
                  </div>
                </div>
                <input
                  placeholder="Quotation notes for customer..."
                  value={qForm.notes}
                  onChange={(e) => setQuoteForms({ ...quoteForms, [req._id]: { ...qForm, notes: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E7D8C5] bg-white"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSendQuote(req, true)}
                    className="px-4 py-1.5 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium hover:bg-[#7A5DA0]"
                  >
                    Send Quotation to Customer
                  </button>
                  {!req.linkedOrderId && req.quotation && (
                    <button
                      type="button"
                      onClick={() => handleConvert(req._id)}
                      className="px-4 py-1.5 rounded-full bg-[#332C38] text-[#FFFEFC] font-medium hover:bg-emerald-700"
                    >
                      Convert to PostgreSQL Order
                    </button>
                  )}
                </div>
              </div>

              {/* Internal Production Note (MongoDB CustomProductionNotes) */}
              <div className="flex gap-2">
                <input
                  value={noteDrafts[req._id] || ''}
                  onChange={(e) => setNoteDrafts({ ...noteDrafts, [req._id]: e.target.value })}
                  placeholder="Add internal Bengaluru artisan production note (not visible to customer)..."
                  className="flex-1 px-3 py-2 rounded-xl border border-[#E7D8C5]"
                />
                <button
                  type="button"
                  onClick={() => handleAddNote(req._id)}
                  className="px-4 py-2 rounded-xl border border-[#E7D8C5] hover:border-[#9277B7] font-medium"
                >
                  Save Note
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
