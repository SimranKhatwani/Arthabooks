import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { validateHSNSAC } from '../../utils/validators';

export default function QuickProductModal({ open, onClose, initialData = null, onSaved }) {
  const { state, saveProduct, addToast } = useApp();

  const [form, setForm] = useState({
    name: '',
    sku: '',
    productType: 'Goods',
    category: state.categories[0]?.name || 'Computers & Laptops',
    description: '',
    hsnSac: '8471',
    unit: 'NOS',
    sellingPrice: '',
    purchasePrice: '',
    mrp: '',
    defaultDiscount: 0,
    gstRate: 18,
    taxInclusive: false,
    openingStock: 0,
    availableStock: 0,
    minStock: 5,
    warehouse: 'Jaipur Head Office (MI Road)',
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({ ...initialData });
    } else {
      setForm({
        name: '',
        sku: `ITM-${String(state.products.length + 1).padStart(3, '0')}`,
        productType: 'Goods',
        category: state.categories[0]?.name || 'Computers & Laptops',
        description: '',
        hsnSac: '8471',
        unit: 'NOS',
        sellingPrice: '',
        purchasePrice: '',
        mrp: '',
        defaultDiscount: 0,
        gstRate: 18,
        taxInclusive: false,
        openingStock: 10,
        availableStock: 10,
        minStock: 5,
        warehouse: 'Jaipur Head Office (MI Road)',
      });
    }
  }, [open, initialData, state.categories, state.products.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Product/Service name is required', 'error');
      return;
    }
    if (!validateHSNSAC(form.hsnSac)) {
      addToast('HSN/SAC code must be 4 to 8 numeric digits', 'error');
      return;
    }
    if (Number(form.sellingPrice) < 0 || Number(form.purchasePrice) < 0) {
      addToast('Prices cannot be negative', 'error');
      return;
    }

    const newProd = {
      ...form,
      sellingPrice: Number(form.sellingPrice || 0),
      purchasePrice: Number(form.purchasePrice || 0),
      mrp: Number(form.mrp || form.sellingPrice || 0),
      defaultDiscount: Number(form.defaultDiscount || 0),
      gstRate: Number(form.gstRate || 0),
      openingStock: Number(form.openingStock || 0),
      availableStock: initialData ? Number(form.availableStock || 0) : Number(form.openingStock || 0),
      minStock: Number(form.minStock || 0),
    };
    const id = saveProduct(newProd);
    onSaved?.({ ...newProd, id });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? `Edit Item — ${initialData.name}` : 'Add Product / Service'}
      subtitle="Master item configuration for sales billing, purchases, and HSN GST reporting"
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="product-form"
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            {initialData ? 'Update Item' : 'Save Item'}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Item Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
            <select
              value={form.productType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  productType: e.target.value,
                  unit: e.target.value === 'Services' ? 'SRV' : 'NOS',
                  hsnSac: e.target.value === 'Services' ? '998314' : '8471',
                }))
              }
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="Goods">Goods</option>
              <option value="Services">Services</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">SKU Code *</label>
            <input
              type="text"
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value.toUpperCase() }))}
              required
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {state.categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
            <select
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {state.units.map((u) => (
                <option key={u.id} value={u.code}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-200">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">HSN / SAC Code *</label>
            <input
              type="text"
              value={form.hsnSac}
              onChange={(e) => setForm((f) => ({ ...f, hsnSac: e.target.value }))}
              required
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">GST Rate (%)</label>
            <select
              value={form.gstRate}
              onChange={(e) => setForm((f) => ({ ...f, gstRate: Number(e.target.value) }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-num"
            >
              {state.gstRates.map((g) => (
                <option key={g.id} value={g.rate}>
                  {g.rate}%
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Selling Price (₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.sellingPrice}
              onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
              required
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Purchase Price (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.purchasePrice}
              onChange={(e) => setForm((f) => ({ ...f, purchasePrice: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.taxInclusive)}
              onChange={(e) => setForm((f) => ({ ...f, taxInclusive: e.target.checked }))}
              className="rounded border-slate-300 text-blue-600"
            />
            <span>Selling price is GST Inclusive</span>
          </label>
        </div>

        {form.productType === 'Goods' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {initialData ? 'Available Stock' : 'Opening Stock'}
              </label>
              <input
                type="number"
                min="0"
                value={initialData ? form.availableStock : form.openingStock}
                onChange={(e) =>
                  setForm((f) =>
                    initialData
                      ? { ...f, availableStock: e.target.value }
                      : { ...f, openingStock: e.target.value, availableStock: e.target.value }
                  )
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Minimum Reorder Level
              </label>
              <input
                type="number"
                min="0"
                value={form.minStock}
                onChange={(e) => setForm((f) => ({ ...f, minStock: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Warehouse</label>
              <select
                value={form.warehouse}
                onChange={(e) => setForm((f) => ({ ...f, warehouse: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {state.businessProfile.branches.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
