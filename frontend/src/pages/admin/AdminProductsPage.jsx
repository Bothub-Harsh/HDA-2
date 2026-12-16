import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Star,
  Search,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import { formatCurrency } from '../../utils/formatters';

const EMPTY_FORM = {
  name: '',
  sku: '',
  categoryId: '',
  price: '',
  compareAtPrice: '',
  stockQuantity: '10',
  lowStockThreshold: '5',
  shortDescription: '',
  description: '',
  isFeatured: false,
  isTrending: false,
  isBestseller: false,
  isActive: true,
  specsText: 'Material: Anodized Aluminum\nWarranty: 2 Years',
};

export default function AdminProductsPage() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get(`/admin/products?page=${page}&limit=10&search=${encodeURIComponent(search)}`),
        api.get('/admin/categories'),
      ]);
      setProducts(prodRes.data?.data || []);
      setPagination(prodRes.data?.pagination || null);
      setCategories(catRes.data?.data?.categories || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id || '',
    });
    setUploadedImages([]);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    const specsLines = Object.entries(product.specifications || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');
    setForm({
      name: product.name,
      sku: product.sku,
      categoryId: product.categoryId,
      price: String(product.price),
      compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
      stockQuantity: String(product.stockQuantity ?? 0),
      lowStockThreshold: String(product.lowStockThreshold ?? 5),
      shortDescription: product.shortDescription || '',
      description: product.description,
      isFeatured: product.isFeatured,
      isTrending: product.isTrending,
      isBestseller: product.isBestseller,
      isActive: product.isActive,
      specsText: specsLines,
    });
    setUploadedImages([]);
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('images', f));
      const res = await api.post('/uploads/product-images', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const filesMeta = res.data?.data?.files || [];
      setUploadedImages((prev) => [...prev, ...filesMeta]);
      toast.success(`Uploaded ${filesMeta.length} image(s)`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const parseSpecifications = (text) => {
    const specs = {};
    text.split('\n').forEach((line) => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key && val) specs[key] = val;
      }
    });
    return specs;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        categoryId: form.categoryId,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        stockQuantity: Number(form.stockQuantity),
        lowStockThreshold: Number(form.lowStockThreshold || 5),
        shortDescription: form.shortDescription.trim() || null,
        description: form.description.trim(),
        specifications: parseSpecifications(form.specsText),
        isFeatured: form.isFeatured,
        isTrending: form.isTrending,
        isBestseller: form.isBestseller,
        isActive: form.isActive,
        ...(uploadedImages.length > 0 ? { images: uploadedImages } : {}),
      };

      if (editingProduct) {
        await api.put(`/admin/products/${editingProduct.id}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/admin/products', payload);
        toast.success('Product created');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete or archive "${product.name}"?`)) return;
    try {
      const res = await api.delete(`/admin/products/${product.id}`);
      toast.success(res.data?.message || 'Product removed');
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteExistingImage = async (productId, imageId) => {
    try {
      await api.delete(`/admin/products/${productId}/images/${imageId}`);
      setEditingProduct((prev) => ({
        ...prev,
        images: prev.images.filter((img) => img.id !== imageId),
      }));
      toast.info('Image deleted');
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSetPrimaryImage = async (productId, imageId) => {
    try {
      await api.patch(`/admin/products/${productId}/images/${imageId}/primary`);
      setEditingProduct((prev) => ({
        ...prev,
        images: prev.images.map((img) => ({ ...img, isPrimary: img.id === imageId })),
      }));
      toast.success('Primary image updated');
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Product Catalog</h2>
          <p className="text-sm text-muted">Create, edit, and upload multi-image galleries to storage.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search SKU or name..."
              className="pl-9 pr-3 py-2 rounded-xl bg-white border border-line text-sm"
            />
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-accent transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Product
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas text-xs uppercase text-muted border-b border-line">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-canvas/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.primaryImage || ''}
                          alt={p.name}
                          className="w-11 h-11 rounded-lg object-cover bg-canvas border border-line shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-ink">{p.name}</p>
                          <p className="text-xs font-mono text-muted">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-muted">{p.category?.name}</td>
                    <td className="py-3 px-4 font-semibold text-ink">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="py-3 px-4 text-xs font-bold">{p.stockQuantity}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          p.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {p.isActive ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="p-1.5 rounded-lg border border-line hover:border-ink text-ink"
                        aria-label="Edit product"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="p-1.5 rounded-lg border border-line hover:border-rose-500 text-rose-600"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination pagination={pagination} onPageChange={setPage} />

      {/* Product Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProduct ? `Edit ${editingProduct.name}` : 'Create New Product'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-muted mb-1">Product Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">SKU *</label>
              <input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Category *</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Price (₹) *</label>
              <input
                type="number"
                required
                min="1"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Compare-at Price (₹)
              </label>
              <input
                type="number"
                min="1"
                value={form.compareAtPrice}
                onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.stockQuantity}
                onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Low Stock Threshold
              </label>
              <input
                type="number"
                min="0"
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-muted mb-1">
                Short Summary
              </label>
              <input
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-muted mb-1">Description *</label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-muted mb-1">
                Specifications (Key: Value per line)
              </label>
              <textarea
                rows={3}
                value={form.specsText}
                onChange={(e) => setForm({ ...form, specsText: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-xs font-mono"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
              {[
                { key: 'isFeatured', label: 'Featured' },
                { key: 'isTrending', label: 'Trending' },
                { key: 'isBestseller', label: 'Bestseller' },
                { key: 'isActive', label: 'Active in Storefront' },
              ].map((flag) => (
                <label key={flag.key} className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form[flag.key]}
                    onChange={(e) => setForm({ ...form, [flag.key]: e.target.checked })}
                    className="accent-accent"
                  />
                  {flag.label}
                </label>
              ))}
            </div>

            {/* Existing Images (Edit Mode) */}
            {editingProduct?.images?.length > 0 && (
              <div className="sm:col-span-2 space-y-2">
                <p className="text-xs font-semibold text-muted">Existing Gallery Images</p>
                <div className="flex flex-wrap gap-3">
                  {editingProduct.images.map((img) => (
                    <div key={img.id} className="relative w-20 h-20 rounded-xl overflow-hidden border border-line">
                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleSetPrimaryImage(editingProduct.id, img.id)}
                        title="Set Primary"
                        className={`absolute top-1 left-1 p-1 rounded-full ${
                          img.isPrimary ? 'bg-amber-400 text-ink' : 'bg-white/80 text-muted'
                        }`}
                      >
                        <Star className="w-3 h-3 fill-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExistingImage(editingProduct.id, img.id)}
                        title="Remove Image"
                        className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Multi-image upload */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-muted mb-1.5">
                Upload Product Images (S3 / Local Storage)
              </label>
              <label className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border-2 border-dashed border-line bg-canvas cursor-pointer hover:border-ink transition-colors text-xs font-semibold text-ink">
                <Upload className="w-4 h-4 text-accent" />
                {uploading ? 'Uploading to storage...' : 'Select JPG, PNG, or WebP images (multiple allowed)'}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {uploadedImages.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {uploadedImages.map((img, i) => (
                    <img
                      key={i}
                      src={img.url}
                      alt=""
                      className="w-16 h-16 rounded-xl object-cover border border-line"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-3 border-t border-line">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-line text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-6 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
