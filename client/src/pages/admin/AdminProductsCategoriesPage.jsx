import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Upload, X, Star } from 'lucide-react';
import { catalogAPI, adminAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SilkSpinner } from '../../components/common/HeritageMotifs';
import { formatINR, resolveImageUrl } from '../../utils/formatters';

const BLANK_PRODUCT = {
  name: '',
  sku: '',
  categoryId: '',
  description: '',
  price: 999,
  discountPrice: '',
  images: ['/images/categories/traditional.jpg'],
  productType: 'READY_MADE',
  threadColors: 'Primary Lavender, Antique Gold',
  materials: 'Mulberry Silk Thread, Gold Zari',
  stoneDetails: '',
  availableSizes: '2.2, 2.4, 2.6, 2.8, 2.10',
  isCustomizable: true,
  productionDays: 3,
  isFeatured: false,
  isBestSeller: false,
  isActive: true,
  tags: 'handmade, silk',
  stockQuantity: 15,
};

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        catalogAPI.getProducts({ limit: 100, includeInactive: 'true', search }),
        catalogAPI.getCategories({ includeInactive: 'true' }),
      ]);
      setProducts(pRes.products || []);
      setCategories(cRes.categories || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...BLANK_PRODUCT, categoryId: categories[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      sku: p.sku,
      categoryId: p.categoryId,
      description: p.description,
      price: p.price,
      discountPrice: p.discountPrice ?? '',
      images: p.images?.length ? p.images : ['/images/categories/traditional.jpg'],
      productType: p.productType,
      threadColors: (p.threadColors || []).join(', '),
      materials: (p.materials || []).join(', '),
      stoneDetails: p.stoneDetails || '',
      availableSizes: (p.availableSizes || ['2.2', '2.4', '2.6', '2.8', '2.10']).join(', '),
      isCustomizable: p.isCustomizable,
      productionDays: p.productionDays || 3,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isActive: p.isActive,
      tags: (p.tags || []).join(', '),
      stockQuantity: p.stockQuantity ?? 15,
    });
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const res = await adminAPI.uploadProductImages(files);
      setForm((prev) => ({ ...prev, images: [...res.urls, ...prev.images] }));
      showToast(`${res.urls.length} image(s) uploaded!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        sku: form.sku,
        categoryId: form.categoryId,
        description: form.description,
        price: Number(form.price),
        discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
        images: form.images,
        productType: form.productType,
        threadColors: form.threadColors.split(',').map((s) => s.trim()).filter(Boolean),
        materials: form.materials.split(',').map((s) => s.trim()).filter(Boolean),
        stoneDetails: form.stoneDetails || null,
        availableSizes: form.availableSizes.split(',').map((s) => s.trim()).filter(Boolean),
        isCustomizable: Boolean(form.isCustomizable),
        productionDays: Number(form.productionDays) || 3,
        isFeatured: Boolean(form.isFeatured),
        isBestSeller: Boolean(form.isBestSeller),
        isActive: Boolean(form.isActive),
        tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
        stockQuantity: Number(form.stockQuantity) || 0,
      };

      if (editingId) {
        await adminAPI.updateProduct(editingId, payload);
        showToast('Product updated!', 'success');
      } else {
        await adminAPI.createProduct(payload);
        showToast('Product created!', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.message || 'Could not save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}" permanently?`)) return;
    try {
      await adminAPI.deleteProduct(id);
      showToast('Product deleted', 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
            Products ({products.length})
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or SKU..."
            className="px-3.5 py-2 rounded-full border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
          />
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium hover:bg-[#7A5DA0]"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {loading ? (
        <SilkSpinner />
      ) : (
        <div className="bg-[#FFFEFC] rounded-2xl border border-[#E7D8C5] overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8F3EA] text-[#887F8E] border-b border-[#E7D8C5]">
              <tr>
                <th className="p-3.5">Product</th>
                <th className="p-3.5">SKU</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Price</th>
                <th className="p-3.5">Stock</th>
                <th className="p-3.5">Featured</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F3EA]">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#F8F3EA]/40">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(p.images?.[0])}
                        alt={p.name}
                        className="w-10 h-10 rounded-lg object-cover border border-[#E7D8C5]"
                      />
                      <span className="font-medium text-[#332C38] max-w-[220px] truncate">{p.name}</span>
                    </div>
                  </td>
                  <td className="p-3.5 font-mono text-[11px]">{p.sku}</td>
                  <td className="p-3.5">{p.category?.name}</td>
                  <td className="p-3.5">{p.productType}</td>
                  <td className="p-3.5 font-semibold">
                    {formatINR(p.discountPrice || p.price)}
                  </td>
                  <td className="p-3.5">{p.stockQuantity}</td>
                  <td className="p-3.5">
                    {p.isFeatured && <Star className="w-4 h-4 fill-[#B89A65] text-[#B89A65]" />}
                  </td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-1.5 rounded-lg border border-[#E7D8C5] hover:border-[#9277B7] text-[#332C38]"
                      aria-label={`Edit ${p.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id, p.name)}
                      className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                      aria-label={`Delete ${p.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFEFC] rounded-3xl border border-[#E7D8C5] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E7D8C5]">
              <h2 className="font-display text-xl font-semibold">
                {editingId ? 'Edit Product' : 'Create New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Product Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
              </div>
              <div>
                <label className="block font-medium mb-1">SKU *</label>
                <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
              </div>
              <div>
                <label className="block font-medium mb-1">Category *</label>
                <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5] bg-white">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Price (INR ₹) *</label>
                <input type="number" required min="50" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
              </div>
              <div>
                <label className="block font-medium mb-1">Discount Price (optional)</label>
                <input type="number" min="0" value={form.discountPrice} onChange={(e) => setForm({ ...form, discountPrice: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
              </div>
              <div>
                <label className="block font-medium mb-1">Product Type</label>
                <select value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5] bg-white">
                  <option value="READY_MADE">Ready Made</option>
                  <option value="MADE_TO_ORDER">Made to Order</option>
                  <option value="CUSTOMISED">Customised</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Stock Quantity</label>
                <input type="number" min="0" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
              </div>
              <div>
                <label className="block font-medium mb-1">Thread Colours (comma separated)</label>
                <input value={form.threadColors} onChange={(e) => setForm({ ...form, threadColors: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
              </div>
              <div>
                <label className="block font-medium mb-1">Available Sizes (comma separated)</label>
                <input value={form.availableSizes} onChange={(e) => setForm({ ...form, availableSizes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Description *</label>
                <textarea rows={3} required minLength={10} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#E7D8C5]" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Product Images</label>
                <div className="flex flex-wrap items-center gap-2">
                  {form.images.map((img, i) => (
                    <img key={i} src={resolveImageUrl(img)} alt="" className="w-12 h-12 rounded-lg object-cover border border-[#E7D8C5]" />
                  ))}
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-[#9277B7] text-[#9277B7] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                    <input type="file" multiple accept="image/*" onChange={handleUpload} className="hidden" />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={form.isCustomizable} onChange={(e) => setForm({ ...form, isCustomizable: e.target.checked })} />
                  Customisable
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
                  Featured
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={form.isBestSeller} onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })} />
                  Best Seller
                </label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-[#E7D8C5]">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-full border border-[#E7D8C5]">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium">
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', imageUrl: '/images/categories/traditional.jpg', displayOrder: 7 });
  const [editingId, setEditingId] = useState(null);

  const load = () => catalogAPI.getCategories({ includeInactive: 'true' }).then((r) => setCategories(r.categories || []));
  useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminAPI.updateCategory(editingId, form);
        showToast('Category updated!', 'success');
      } else {
        await adminAPI.createCategory(form);
        showToast('Category created!', 'success');
      }
      setEditingId(null);
      setForm({ name: '', description: '', imageUrl: '/images/categories/traditional.jpg', displayOrder: categories.length + 1 });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
        Categories ({categories.length})
      </h1>

      <form onSubmit={handleSave} className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <input required placeholder="Category Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <input required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#E7D8C5]" />
        <button type="submit" className="px-4 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium">
          {editingId ? 'Update Category' : '+ Add Category'}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <div key={c.id} className="p-4 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] flex flex-col justify-between gap-3">
            <div>
              <img src={resolveImageUrl(c.imageUrl)} alt={c.name} className="w-full h-36 object-cover rounded-xl mb-3" />
              <h3 className="font-display text-lg font-semibold">{c.name}</h3>
              <p className="text-xs text-[#887F8E] mt-1">{c.description}</p>
              <p className="text-[11px] text-[#9277B7] font-medium mt-2">{c._count?.products || 0} products</p>
            </div>
            <div className="flex gap-2 pt-2 border-t border-[#F8F3EA] text-xs">
              <button
                type="button"
                onClick={() => {
                  setEditingId(c.id);
                  setForm({ name: c.name, description: c.description, imageUrl: c.imageUrl || '', displayOrder: c.displayOrder });
                }}
                className="px-3 py-1.5 rounded-lg border border-[#E7D8C5] hover:border-[#9277B7]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await adminAPI.deleteCategory(c.id);
                    showToast('Category deleted', 'info');
                    load();
                  } catch (err) {
                    showToast(err.message, 'error');
                  }
                }}
                className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
