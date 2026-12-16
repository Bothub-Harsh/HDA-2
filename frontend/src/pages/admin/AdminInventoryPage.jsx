import { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function AdminInventoryPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [edits, setEdits] = useState({});

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/admin/inventory?lowStockOnly=${lowStockOnly}`);
      const list = res.data?.data?.inventory || [];
      setItems(list);
      const map = {};
      list.forEach((row) => {
        map[row.productId] = {
          stockQuantity: String(row.stockQuantity),
          lowStockThreshold: String(row.lowStockThreshold),
          warehouseLocation: row.warehouseLocation || 'MUM-WH-01',
        };
      });
      setEdits(map);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }, [lowStockOnly, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (productId) => {
    try {
      const payload = edits[productId];
      await api.patch(`/admin/inventory/${productId}`, {
        stockQuantity: Number(payload.stockQuantity),
        lowStockThreshold: Number(payload.lowStockThreshold),
        warehouseLocation: payload.warehouseLocation,
      });
      toast.success('Inventory updated');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Inventory Control</h2>
          <p className="text-sm text-muted">Monitor available stock, reserved units, and warehouse thresholds.</p>
        </div>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-line text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="accent-accent"
          />
          Low Stock Only
        </label>
      </div>

      <div className="bg-white rounded-2xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas text-xs uppercase text-muted border-b border-line">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Reserved</th>
                <th className="py-3 px-4">Available Stock</th>
                <th className="py-3 px-4">Alert Threshold</th>
                <th className="py-3 px-4">Warehouse</th>
                <th className="py-3 px-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((row) => {
                const edit = edits[row.productId] || {};
                const isLow = row.stockQuantity <= row.lowStockThreshold;
                return (
                  <tr key={row.id} className="hover:bg-canvas/50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-ink">{row.product?.name}</p>
                      <p className="text-xs font-mono text-muted">{row.product?.sku}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-muted">{row.reservedQuantity}</td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min="0"
                        value={edit.stockQuantity || '0'}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [row.productId]: { ...prev[row.productId], stockQuantity: e.target.value },
                          }))
                        }
                        className={`w-24 px-2.5 py-1.5 rounded-lg border text-sm font-bold ${
                          isLow ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-line bg-canvas'
                        }`}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min="0"
                        value={edit.lowStockThreshold || '5'}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [row.productId]: {
                              ...prev[row.productId],
                              lowStockThreshold: e.target.value,
                            },
                          }))
                        }
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-line bg-canvas text-sm"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={edit.warehouseLocation || ''}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [row.productId]: {
                              ...prev[row.productId],
                              warehouseLocation: e.target.value,
                            },
                          }))
                        }
                        className="w-32 px-2.5 py-1.5 rounded-lg border border-line bg-canvas text-xs font-mono"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleSave(row.productId)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-accent"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
