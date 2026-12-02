import React, { useState } from 'react';
import { CreditCard, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import RecordPaymentModal from '../../components/common/RecordPaymentModal';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function PaymentsReceivedPage() {
  const { state } = useApp();
  const [modalOpen, setModalOpen] = useState(false);

  const columns = [
    {
      key: 'receiptNumber',
      label: 'Receipt #',
      sortable: true,
      render: (r) => <span className="font-mono-num font-semibold text-emerald-700">{r.receiptNumber}</span>,
    },
    { key: 'date', label: 'Receipt Date', sortable: true, render: (r) => formatDate(r.date) },
    { key: 'customerName', label: 'Customer', sortable: true },
    {
      key: 'invoiceNumber',
      label: 'Allocated Invoice',
      render: (r) => <span className="font-mono-num text-xs text-blue-700">{r.invoiceNumber}</span>,
    },
    { key: 'paymentMode', label: 'Payment Mode' },
    {
      key: 'reference',
      label: 'UTR / Reference',
      render: (r) => <span className="font-mono-num text-xs text-slate-600">{r.reference || '—'}</span>,
    },
    {
      key: 'amount',
      label: 'Amount Received',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold text-emerald-700">{formatCurrency(r.amount)}</span>,
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const handleExport = (rows) => {
    exportToCSV(
      'payments_received',
      ['Receipt #', 'Date', 'Customer', 'Invoice #', 'Mode', 'Reference', 'Amount'],
      rows.map((r) => [
        r.receiptNumber,
        r.date,
        r.customerName,
        r.invoiceNumber,
        r.paymentMode,
        r.reference,
        r.amount,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments Received"
        description="Track customer payment receipts allocated against GST invoices and bank deposits."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Payments Received' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Record Payment</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.payments}
        searchPlaceholder="Search receipt #, customer, or invoice #..."
        searchKeys={['receiptNumber', 'customerName', 'invoiceNumber', 'reference']}
        onExportCSV={handleExport}
      />

      <RecordPaymentModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
