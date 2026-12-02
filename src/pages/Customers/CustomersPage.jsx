import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Edit, Eye, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import QuickCustomerModal from '../../components/modals/QuickCustomerModal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { computeCustomerSummary } from '../../utils/accountingEngine';
import { exportToCSV, formatCurrency } from '../../utils/formatters';

export default function CustomersPage() {
  const { state, deleteCustomer } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [regFilter, setRegFilter] = useState('ALL');

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEditTarget(null);
      setModalOpen(true);
    }
  }, [searchParams]);

  const enriched = useMemo(() => {
    return state.customers
      .filter((c) => regFilter === 'ALL' || c.gstRegistrationType === regFilter)
      .map((c) => {
        const sum = computeCustomerSummary(
          c,
          state.invoices,
          state.payments,
          state.creditNotes,
          state.debitNotes
        );
        return { ...c, ...sum };
      });
  }, [state, regFilter]);

  const columns = [
    {
      key: 'name',
      label: 'Customer Name',
      sortable: true,
      render: (r) => (
        <div>
          <button
            type="button"
            onClick={() => navigate(`/customers/${r.id}`)}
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
      render: (r) => (
        <span className="font-mono-num text-xs">
          {r.gstin || <span className="text-slate-400">Unregistered</span>}
        </span>
      ),
    },
    {
      key: 'mobile',
      label: 'Contact',
      render: (r) => (
        <div className="text-xs">
          <p className="font-mono-num text-slate-800">{r.mobile}</p>
          <p className="text-slate-500 truncate max-w-[160px]">{r.email}</p>
        </div>
      ),
    },
    { key: 'state', label: 'State', sortable: true },
    {
      key: 'openingBalance',
      label: 'Opening Bal',
      align: 'right',
      render: (r) => formatCurrency(r.openingBalance),
    },
    {
      key: 'outstanding',
      label: 'Outstanding',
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
            title="View Ledger & Details"
            onClick={() => navigate(`/customers/${r.id}`)}
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Edit"
            onClick={() => {
              setEditTarget(r);
              setModalOpen(true);
            }}
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
          >
            <Edit className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Delete"
            onClick={() => setDelTarget(r)}
            className="p-1.5 rounded text-red-500 hover:bg-red-50"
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
        title="Customers"
        description="Manage B2B and B2C customers, GSTIN profiles, credit limits, and outstanding receivables."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Customers' }]}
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
            <span>Add Customer</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={enriched}
        searchPlaceholder="Search customer name, code, GSTIN, or mobile..."
        searchKeys={['name', 'code', 'gstin', 'mobile', 'email', 'state']}
        onExportCSV={(rows) =>
          exportToCSV(
            'customers_master',
            ['Code', 'Name', 'GSTIN', 'Mobile', 'Email', 'State', 'Opening Balance', 'Outstanding'],
            rows.map((r) => [
              r.code,
              r.name,
              r.gstin || 'Unregistered',
              r.mobile,
              r.email,
              r.state,
              r.openingBalance,
              r.outstanding,
            ])
          )
        }
        filters={
          <select
            value={regFilter}
            onChange={(e) => setRegFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="ALL">All GST Types</option>
            <option value="Regular">Registered (Regular)</option>
            <option value="Unregistered">Unregistered</option>
          </select>
        }
      />

      <QuickCustomerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editTarget}
      />

      <ConfirmationModal
        open={Boolean(delTarget)}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && deleteCustomer(delTarget.id)}
        title="Delete Customer"
        message={`Delete customer "${delTarget?.name}"? Customers linked to existing invoices or payments cannot be deleted.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
