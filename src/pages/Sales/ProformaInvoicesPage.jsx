import React, { useState } from 'react';
import { Edit, Eye, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SalesDocumentFormModal from '../../components/modals/SalesDocumentFormModal';
import InvoicePreviewModal from '../../components/common/InvoicePreviewModal';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function ProformaInvoicesPage() {
  const { state, saveProformaInvoice } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const columns = [
    {
      key: 'proformaNumber',
      label: 'Proforma #',
      sortable: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setPreviewDoc(r)}
          className="font-mono-num font-semibold text-blue-700 hover:underline"
        >
          {r.proformaNumber}
        </button>
      ),
    },
    { key: 'invoiceDate', label: 'Date', render: (r) => formatDate(r.invoiceDate) },
    { key: 'customerName', label: 'Customer', sortable: true },
    {
      key: 'grandTotal',
      label: 'Total',
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span>,
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            title="View & Download PDF"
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
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Proforma Invoices"
        description="Issue advance proforma invoices for payment confirmation before generating final GST tax invoices."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Proforma Invoices' },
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
            <span>Create Proforma</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.proformaInvoices}
        searchPlaceholder="Search proforma # or customer..."
        searchKeys={['proformaNumber', 'customerName']}
      />

      <SalesDocumentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        docType="Proforma"
        initialData={editTarget}
        onSave={saveProformaInvoice}
      />

      <InvoicePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        documentData={previewDoc}
        documentTitle="PROFORMA INVOICE"
      />
    </div>
  );
}
