import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';

export default function AdminCategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    imageKey: '',
    imageUrl: '',
    sortOrder: '0',
    isActive: true,
  });

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/categories');
      setCategories(res.data?.data?.categories || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openModal = (cat = null) => {
    setEditing(cat);
    setForm(
      cat
        ? {
            name: cat.name,
            description: cat.description || '',
            imageKey: cat.imageKey || '',
            imageUrl: cat.imageUrl || '',
            sortOrder: String(cat.sortOrder ?? 0),
            isActive: cat.isActive,
          }
        : { name: '', description: '', imageKey: '', imageUrl: '', sortOrder: '0', isActive: true }
    );
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/uploads/category-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({
        ...prev,
        imageKey: res.data.data.file.key,
        imageUrl: res.data.data.file.url,
      }));
      toast.success('Category image uploaded');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        imageKey: form.imageKey || null,
        sortOrder: Number(form.sortOrder || 0),
        isActive: form.isActive,
      };
      if (editing) {
        await api.put(`/admin/categories/${editing.id}`, payload);
        toast.success('Category updated');
      } else {
        await api.post('/admin/categories', payload);
        toast.success('Category created');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/admin/categories/${cat.id}`);
      toast.success('Category deleted');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ink">Categories</h2>
          <p className="text-sm text-muted">Organize catalog taxonomy and display order.</p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-accent"
        >
          <Plus className="w-4 h-4" />
          New Category
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white rounded-2xl border border-line p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {cat.imageUrl && (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-12 h-12 rounded-xl object-cover border border-line"
                  />
                )}
                <div>
                  <h3 className="font-bold text-ink">{cat.name}</h3>
                  <p className="text-xs font-mono text-muted">/{cat.slug}</p>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => openModal(cat)}
                  className="p-1.5 rounded-lg border border-line hover:border-ink"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="p-1.5 rounded-lg border border-line text-rose-600 hover:border-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-muted line-clamp-2">{cat.description}</p>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Create Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Category Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Sort Order</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold pt-5">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="accent-accent"
              />
              Active
            </label>
          </div>

          <div>
            <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-line bg-canvas cursor-pointer text-xs font-semibold">
              <Upload className="w-4 h-4 text-accent" />
              Upload Cover Image
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            {form.imageUrl && (
              <img src={form.imageUrl} alt="" className="mt-2 w-20 h-20 rounded-xl object-cover" />
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-line text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
