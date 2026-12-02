import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit, Eye, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { computeSupplierSummary } from '../../utils/accountingEngine';
import { exportToCSV, formatCurrency, INDIAN_STATES } from '../../utils/formatters';
import { validateEmail, validateGSTIN, validateIndianMobile, validatePAN } from '../../utils/validators';

export default function SuppliersPage() {
  const { state, saveSupplier, deleteSupplier, addToast } = useApp();
  const navigate = useNavigate();

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [delTarget, setDelTarget] = useState(null);

  const [form, setForm] = useState({
    name: '',
    contactPerson: '',
    mobile: '',
    email: '',
    pan: '',
    gstin: '',
    address: '',
    city: 'Jaipur',
    state: 'Rajasthan',
    pinCode: '302001',
    openingBalance: 0,
    paymentTerms: 'Net 30',
  });

  useEffect(() => {
    if (!modalOpen) return;
    if (editTarget) {
      setForm({ ...editTarget });
    } else {
      setForm({
        name: '',
        contactPerson: '',
        mobile: '',
        email: '',
        pan: '',
        gstin: '',
        address: '',
        city: 'Jaipur',
        state: 'Rajasthan',
        pinCode: '302001',
        openingBalance: 0,
        paymentTerms: 'Net 30',
      });
    }
  }, [modalOpen, editTarget]);

  const enriched = useMemo(() => {
    return state.suppliers.map((s) => ({
      ...s,
      ...computeSupplierSummary(s, state.purchaseBills, state.supplierPayments, state.purchaseReturns),
    }));
  }, [state]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Supplier name is required', 'error');
      return;
    }
    if (form.mobile && !validateIndianMobile(form.mobile)) {
      addToast('Enter a valid 10-digit Indian mobile number', 'error');
      return;
    }
    if (form.email && !validateEmail(form.email)) {
      addToast('Enter a valid email address', 'error');
      return;
    }
    if (form.gstin && !validateGSTIN(form.gstin).valid) {
      addToast('Invalid 15-character GSTIN format', 'error');
      return;
    }
    if (form.pan && !validatePAN(form.pan)) {
      addToast('Invalid 10-character PAN format', 'error');
      return;
    }
    saveSupplier({ ...form, openingBalance: Number(form.openingBalance || 0) });
    setModalOpen(false);
  };

  const columns = [
    {
      key: 'name',
      label: 'Supplier Name',
      sortable: true,
      render: (r) => (
        <div>
          <button
            type="button"
            onClick={() => navigate(`/suppliers/${r.id}`)}
            className="font-semibold text-blue-700 hover:underline text-left"
          >
            {r.name}
          </button>
          <p className="text-[11px] font-mono-num text-slate-500">{r.code}</p>
        </div>
      ),
    },
    {
      key: 'gstin',
      label: 'GSTIN (Demo)',
      render: (r) => <span className="font-mono-num text-xs">{r.gstin || '—'}</span>,
    },
    {
      key: 'mobile',
      label: 'Contact',
      render: (r) => (
        <div className="text-xs">
          <p className="font-mono-num">{r.mobile}</p>
          <p className="text-slate-500">{r.email}</p>
        </div>
      ),
    },
    { key: 'state', label: 'State', sortable: true },
    {
      key: 'totalPurchases',
      label: 'Total Purchases',
      align: 'right',
      render: (r) => formatCurrency(r.totalPurchases),
    },
    {
      key: 'totalPayments',
      label: 'Paid',
      align: 'right',
      render: (r) => <span className="text-emerald-700">{formatCurrency(r.totalPayments)}</span>,
    },
    {
      key: 'outstanding',
      label: 'Payable',
      align: 'right',
      sortable: true,
      render: (r) => (
        <span className={r.outstanding > 0 ? 'font-semibold text-red-600' : 'text-emerald-700'}>
          {formatCurrency(r.outstanding)}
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
            onClick={() => navigate(`/suppliers/${r.id}`)}
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
            title="Supplier Ledger"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditTarget(r);
              setModalOpen(true);
            }}
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
            title="Edit"
          >
            <Edit className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDelTarget(r)}
            className="p-1.5 rounded text-red-500 hover:bg-red-50"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suppliers &amp; Vendors"
        description="Manage vendor GSTINs, purchase balances, and outstanding accounts payable."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Suppliers' }]}
        actions={
          <button
            type="button"
            onClick={() => {
              setEditTarget(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Add Supplier</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={enriched}
        searchPlaceholder="Search supplier name, GSTIN, or mobile..."
        searchKeys={['name', 'code', 'gstin', 'mobile', 'state']}
        onExportCSV={(rows) =>
          exportToCSV(
            'suppliers_payables',
            ['Code', 'Supplier', 'GSTIN', 'State', 'Total Purchases', 'Paid', 'Outstanding'],
            rows.map((r) => [
              r.code,
              r.name,
              r.gstin,
              r.state,
              r.totalPurchases,
              r.totalPayments,
              r.outstanding,
            ])
          )
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTarget ? `Edit Supplier — ${editTarget.name}` : 'Add New Supplier'}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="supplier-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Supplier
            </button>
          </>
        }
      >
        <form id="supplier-form" onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Supplier Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Contact Person
              </label>
              <input
                type="text"
                value={form.contactPerson}
                onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile *</label>
              <input
                type="text"
                value={form.mobile}
                onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                GSTIN (Demo Format)
              </label>
              <input
                type="text"
                maxLength={15}
                value={form.gstin}
                onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PAN</label>
              <input
                type="text"
                maxLength={10}
                value={form.pan}
                onChange={(e) => setForm((f) => ({ ...f, pan: e.target.value.toUpperCase() }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <select
                value={form.state}
                onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Opening Payable Balance (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={form.openingBalance}
                onChange={(e) => setForm((f) => ({ ...f, openingBalance: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmationModal
        open={Boolean(delTarget)}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && deleteSupplier(delTarget.id)}
        title="Delete Supplier"
        message={`Delete supplier "${delTarget?.name}"? Suppliers with linked purchase bills cannot be deleted.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
