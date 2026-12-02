import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRightLeft, Edit, Eye, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SalesDocumentFormModal from '../../components/modals/SalesDocumentFormModal';
import InvoicePreviewModal from '../../components/common/InvoicePreviewModal';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function SalesOrdersPage() {
  const { state, saveSalesOrder } = useApp();
  const navigate = useNavigate();

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const columns = [
    {
      key: 'orderNumber',
      label: 'Order #',
      sortable: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setPreviewDoc(r)}
          className="font-mono-num font-semibold text-blue-700 hover:underline"
        >
          {r.orderNumber}
        </button>
      ),
    },
    { key: 'invoiceDate', label: 'Order Date', render: (r) => formatDate(r.invoiceDate) },
    { key: 'deliveryDate', label: 'Delivery Date', render: (r) => formatDate(r.deliveryDate) },
    { key: 'customerName', label: 'Customer', sortable: true },
    {
      key: 'grandTotal',
      label: 'Order Value',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span>,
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
            title="Preview"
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
          {r.status !== 'Invoiced' && (
            <button
              type="button"
              title="Convert to Tax Invoice"
              onClick={() => navigate(`/sales/invoices/new?fromOrder=${r.id}`)}
              className="p-1.5 rounded text-emerald-600 hover:bg-emerald-50"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Orders"
        description="Track confirmed customer orders and convert them to GST tax invoices upon dispatch."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Sales Orders' },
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
            <span>Create Sales Order</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.salesOrders}
        searchPlaceholder="Search order # or customer..."
        searchKeys={['orderNumber', 'customerName']}
      />

      <SalesDocumentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        docType="SalesOrder"
        initialData={editTarget}
        onSave={saveSalesOrder}
      />

      <InvoicePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        documentData={previewDoc}
        documentTitle="SALES ORDER"
      />
    </div>
  );
}
