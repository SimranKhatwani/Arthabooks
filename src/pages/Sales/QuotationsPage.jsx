import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRightLeft, Copy, Edit, Eye, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SalesDocumentFormModal from '../../components/modals/SalesDocumentFormModal';
import InvoicePreviewModal from '../../components/common/InvoicePreviewModal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function QuotationsPage() {
  const { state, saveQuotation, deleteQuotation } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [delTarget, setDelTarget] = useState(null);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEditTarget(null);
      setFormOpen(true);
    }
  }, [searchParams]);

  const data =
    statusFilter === 'ALL'
      ? state.quotations
      : state.quotations.filter((q) => q.status === statusFilter);

  const handleDuplicate = (qt) => {
    const nextNum = `${state.businessProfile.invoiceSettings.quotationPrefix}${String(
      state.businessProfile.invoiceSettings.nextQuotationNumber
    ).padStart(4, '0')}`;
    saveQuotation({
      ...qt,
      id: undefined,
      quotationNumber: nextNum,
      invoiceNumber: nextNum,
      invoiceDate: new Date().toISOString().slice(0, 10),
      status: 'Draft',
    });
  };

  const columns = [
    {
      key: 'quotationNumber',
      label: 'Quotation #',
      sortable: true,
      nowrap: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setPreviewDoc(r)}
          className="font-mono-num font-semibold text-blue-700 hover:underline"
        >
          {r.quotationNumber}
        </button>
      ),
    },
    {
      key: 'invoiceDate',
      label: 'Date',
      sortable: true,
      render: (r) => formatDate(r.invoiceDate),
    },
    {
      key: 'validUntil',
      label: 'Valid Until',
      render: (r) => formatDate(r.validUntil),
    },
    { key: 'customerName', label: 'Customer', sortable: true },
    {
      key: 'taxableAmount',
      label: 'Taxable',
      align: 'right',
      render: (r) => formatCurrency(r.taxableAmount),
    },
    {
      key: 'grandTotal',
      label: 'Total',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      nowrap: true,
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            title="Preview & PDF"
            onClick={() => setPreviewDoc(r)}
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Edit"
            onClick={() => {
              setEditTarget(r);
              setFormOpen(true);
            }}
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
          >
            <Edit className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Duplicate"
            onClick={() => handleDuplicate(r)}
            className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Convert to Tax Invoice"
            onClick={() => navigate(`/sales/invoices/new?fromQuotation=${r.id}`)}
            className="p-1.5 rounded text-emerald-600 hover:bg-emerald-50"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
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
        title="Quotations &amp; Estimates"
        description="Prepare customer price quotations and convert accepted quotes directly into GST Tax Invoices."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Quotations' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => {
              setEditTarget(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Create Quotation</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={data}
        searchPlaceholder="Search quotation # or customer..."
        searchKeys={['quotationNumber', 'customerName']}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
            <option value="Expired">Expired</option>
          </select>
        }
      />

      <SalesDocumentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        docType="Quotation"
        initialData={editTarget}
        onSave={saveQuotation}
      />

      <InvoicePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        documentData={previewDoc}
        documentTitle="QUOTATION"
      />

      <ConfirmationModal
        open={Boolean(delTarget)}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && deleteQuotation(delTarget.id)}
        title="Delete Quotation"
        message={`Delete quotation ${delTarget?.quotationNumber}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
