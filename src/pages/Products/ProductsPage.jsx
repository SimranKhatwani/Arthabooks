import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import QuickProductModal from '../../components/modals/QuickProductModal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import Modal from '../../components/common/Modal';
import { exportToCSV, formatCurrency } from '../../utils/formatters';

export default function ProductsPage() {
  const {
    state,
    deleteProduct,
    saveCategory,
    deleteCategory,
    saveUnit,
    deleteUnit,
    saveHSN,
    saveGSTRate,
  } = useApp();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState('items'); // items | categories | units | hsn | gstrates
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editProd, setEditProd] = useState(null);
  const [delProd, setDelProd] = useState(null);

  // Master data quick forms
  const [masterModal, setMasterModal] = useState(null); // { kind, data }
  const [masterForm, setMasterForm] = useState({});

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEditProd(null);
      setProdModalOpen(true);
    }
  }, [searchParams]);

  const filteredProducts =
    typeFilter === 'ALL'
      ? state.products
      : state.products.filter((p) => p.productType === typeFilter);

  const itemColumns = [
    {
      key: 'name',
      label: 'Product / Service',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-[11px] font-mono-num text-slate-500">
            {r.sku} · {r.productType}
          </p>
        </div>
      ),
    },
    { key: 'category', label: 'Category', sortable: true },
    {
      key: 'hsnSac',
      label: 'HSN/SAC',
      render: (r) => <span className="font-mono-num text-xs">{r.hsnSac}</span>,
    },
    { key: 'unit', label: 'Unit', render: (r) => <span className="font-mono-num text-xs">{r.unit}</span> },
    {
      key: 'sellingPrice',
      label: 'Selling Price',
      align: 'right',
      sortable: true,
      render: (r) => formatCurrency(r.sellingPrice),
    },
    {
      key: 'purchasePrice',
      label: 'Purchase Price',
      align: 'right',
      render: (r) => (r.productType === 'Services' ? '—' : formatCurrency(r.purchasePrice)),
    },
    {
      key: 'gstRate',
      label: 'GST %',
      align: 'right',
      render: (r) => <span className="font-mono-num">{r.gstRate}%</span>,
    },
    {
      key: 'availableStock',
      label: 'Stock',
      align: 'right',
      render: (r) =>
        r.productType === 'Services' ? (
          <span className="text-slate-400">Service</span>
        ) : (
          <span
            className={`font-mono-num font-semibold ${
              r.availableStock <= r.minStock ? 'text-red-600' : 'text-slate-800'
            }`}
          >
            {r.availableStock}
          </span>
        ),
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      nowrap: true,
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setEditProd(r);
              setProdModalOpen(true);
            }}
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
            title="Edit"
          >
            <Edit className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDelProd(r)}
            className="p-1.5 rounded text-red-500 hover:bg-red-50"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const openMasterModal = (kind, data = null) => {
    setMasterModal({ kind, data });
    if (kind === 'category') {
      setMasterForm(data || { name: '', type: 'Goods', description: '' });
    } else if (kind === 'unit') {
      setMasterForm(data || { code: '', name: '' });
    } else if (kind === 'hsn') {
      setMasterForm(data || { code: '', type: 'HSN', description: '', gstRate: 18 });
    } else if (kind === 'gst') {
      setMasterForm(data || { rate: 18, name: '', cgst: 9, sgst: 9, igst: 18 });
    }
  };

  const handleMasterSave = (e) => {
    e.preventDefault();
    if (!masterModal) return;
    const { kind } = masterModal;
    if (kind === 'category') saveCategory(masterForm);
    else if (kind === 'unit') saveUnit({ ...masterForm, code: masterForm.code.toUpperCase() });
    else if (kind === 'hsn') saveHSN({ ...masterForm, gstRate: Number(masterForm.gstRate) });
    else if (kind === 'gst') {
      const r = Number(masterForm.rate);
      saveGSTRate({
        ...masterForm,
        rate: r,
        cgst: r / 2,
        sgst: r / 2,
        igst: r,
        name: masterForm.name || `${r}% GST`,
      });
    }
    setMasterModal(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products, Services &amp; Masters"
        description="Maintain Goods, Services, HSN/SAC codes, Units of Measurement, Categories, and GST Rate Slabs."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Products & Services' }]}
        actions={
          <button
            type="button"
            onClick={() => {
              if (tab === 'items') {
                setEditProd(null);
                setProdModalOpen(true);
              } else if (tab === 'categories') openMasterModal('category');
              else if (tab === 'units') openMasterModal('unit');
              else if (tab === 'hsn') openMasterModal('hsn');
              else openMasterModal('gst');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>
              {tab === 'items'
                ? 'Add Product / Service'
                : tab === 'categories'
                ? 'Add Category'
                : tab === 'units'
                ? 'Add Unit'
                : tab === 'hsn'
                ? 'Add HSN/SAC'
                : 'Add GST Rate'}
            </span>
          </button>
        }
      />

      {/* Master Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'items', label: `Items (${state.products.length})` },
          { id: 'categories', label: `Product Categories (${state.categories.length})` },
          { id: 'units', label: `Units Master (${state.units.length})` },
          { id: 'hsn', label: `HSN / SAC Master (${state.hsnMaster.length})` },
          { id: 'gstrates', label: `GST Rate Master (${state.gstRates.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              tab === t.id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'items' && (
        <DataTable
          columns={itemColumns}
          data={filteredProducts}
          searchPlaceholder="Search product name, SKU, or HSN/SAC..."
          searchKeys={['name', 'sku', 'hsnSac', 'category']}
          onExportCSV={(rows) =>
            exportToCSV(
              'products_services_master',
              ['SKU', 'Name', 'Type', 'Category', 'HSN/SAC', 'Unit', 'Selling Price', 'GST %', 'Stock'],
              rows.map((r) => [
                r.sku,
                r.name,
                r.productType,
                r.category,
                r.hsnSac,
                r.unit,
                r.sellingPrice,
                r.gstRate,
                r.availableStock,
              ])
            )
          }
          filters={
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">All Goods &amp; Services</option>
              <option value="Goods">Goods Only</option>
              <option value="Services">Services Only</option>
            </select>
          }
        />
      )}

      {tab === 'categories' && (
        <DataTable
          columns={[
            { key: 'name', label: 'Category Name', sortable: true },
            { key: 'type', label: 'Type' },
            { key: 'description', label: 'Description' },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (r) => (
                <div className="inline-flex gap-1">
                  <button
                    type="button"
                    onClick={() => openMasterModal('category', r)}
                    className="p-1.5 text-slate-500 hover:text-blue-600"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(r.id)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
          data={state.categories}
          searchPlaceholder="Search categories..."
        />
      )}

      {tab === 'units' && (
        <DataTable
          columns={[
            {
              key: 'code',
              label: 'UQC Code',
              render: (r) => <span className="font-mono-num font-semibold">{r.code}</span>,
            },
            { key: 'name', label: 'Unit Description' },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (r) => (
                <div className="inline-flex gap-1">
                  <button
                    type="button"
                    onClick={() => openMasterModal('unit', r)}
                    className="p-1.5 text-slate-500 hover:text-blue-600"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteUnit(r.id)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
          data={state.units}
          searchPlaceholder="Search units..."
        />
      )}

      {tab === 'hsn' && (
        <DataTable
          columns={[
            {
              key: 'code',
              label: 'HSN / SAC Code',
              render: (r) => <span className="font-mono-num font-semibold text-blue-700">{r.code}</span>,
            },
            { key: 'type', label: 'Classification' },
            { key: 'description', label: 'Description' },
            {
              key: 'gstRate',
              label: 'Default GST %',
              align: 'right',
              render: (r) => `${r.gstRate}%`,
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => openMasterModal('hsn', r)}
                  className="p-1.5 text-slate-500 hover:text-blue-600"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
              ),
            },
          ]}
          data={state.hsnMaster}
          searchPlaceholder="Search HSN or SAC code..."
        />
      )}

      {tab === 'gstrates' && (
        <DataTable
          columns={[
            {
              key: 'rate',
              label: 'GST Rate',
              render: (r) => <span className="font-mono-num font-bold">{r.rate}%</span>,
            },
            { key: 'name', label: 'Slab Description' },
            { key: 'cgst', label: 'CGST %', align: 'right', render: (r) => `${r.cgst}%` },
            { key: 'sgst', label: 'SGST %', align: 'right', render: (r) => `${r.sgst}%` },
            { key: 'igst', label: 'IGST %', align: 'right', render: (r) => `${r.igst}%` },
          ]}
          data={state.gstRates}
          searchPlaceholder="Search GST slabs..."
        />
      )}

      <QuickProductModal
        open={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        initialData={editProd}
      />

      <ConfirmationModal
        open={Boolean(delProd)}
        onClose={() => setDelProd(null)}
        onConfirm={() => delProd && deleteProduct(delProd.id)}
        title="Delete Product / Service"
        message={`Delete "${delProd?.name}"? Items used in invoices or purchase bills cannot be deleted.`}
        confirmLabel="Delete"
      />

      {/* Master Quick Modal */}
      <Modal
        open={Boolean(masterModal)}
        onClose={() => setMasterModal(null)}
        title="Manage Master Record"
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setMasterModal(null)}
              className="px-4 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="master-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg"
            >
              Save
            </button>
          </>
        }
      >
        <form id="master-form" onSubmit={handleMasterSave} className="space-y-3 text-sm">
          {masterModal?.kind === 'category' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Category Name *</label>
                <input
                  type="text"
                  value={masterForm.name || ''}
                  onChange={(e) => setMasterForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Type</label>
                <select
                  value={masterForm.type || 'Goods'}
                  onChange={(e) => setMasterForm((f) => ({ ...f, type: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Goods">Goods</option>
                  <option value="Services">Services</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <input
                  type="text"
                  value={masterForm.description || ''}
                  onChange={(e) => setMasterForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
            </>
          )}

          {masterModal?.kind === 'unit' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Unit Code (e.g. NOS, KG) *</label>
                <input
                  type="text"
                  value={masterForm.code || ''}
                  onChange={(e) => setMasterForm((f) => ({ ...f, code: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Unit Name *</label>
                <input
                  type="text"
                  value={masterForm.name || ''}
                  onChange={(e) => setMasterForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  required
                />
              </div>
            </>
          )}

          {masterModal?.kind === 'hsn' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">HSN/SAC Code *</label>
                <input
                  type="text"
                  value={masterForm.code || ''}
                  onChange={(e) => setMasterForm((f) => ({ ...f, code: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Type</label>
                  <select
                    value={masterForm.type || 'HSN'}
                    onChange={(e) => setMasterForm((f) => ({ ...f, type: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="HSN">HSN</option>
                    <option value="SAC">SAC</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">GST %</label>
                  <input
                    type="number"
                    value={masterForm.gstRate ?? 18}
                    onChange={(e) => setMasterForm((f) => ({ ...f, gstRate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <input
                  type="text"
                  value={masterForm.description || ''}
                  onChange={(e) => setMasterForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
            </>
          )}

          {masterModal?.kind === 'gst' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">GST Rate (%) *</label>
                <input
                  type="number"
                  min="0"
                  max="28"
                  value={masterForm.rate ?? 18}
                  onChange={(e) => setMasterForm((f) => ({ ...f, rate: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Slab Label</label>
                <input
                  type="text"
                  value={masterForm.name || ''}
                  onChange={(e) => setMasterForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. 18% GST"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
            </>
          )}
        </form>
      </Modal>
    </div>
  );
}
