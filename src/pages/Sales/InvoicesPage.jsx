import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ban,
  Copy,
  CreditCard,
  Download,
  Edit,
  Eye,
  FileMinus2,
  Plus,
  Printer,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import InvoicePreviewModal from '../../components/common/InvoicePreviewModal';
import RecordPaymentModal from '../../components/common/RecordPaymentModal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function InvoicesPage() {
  const { state, cancelInvoice, saveInvoice } = useApp();
  const navigate = useNavigate();

  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [previewInv, setPreviewInv] = useState(null);
  const [payInv, setPayInv] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const filtered = useMemo(() => {
    return state.invoices.filter((inv) => {
      if (paymentFilter !== 'ALL' && inv.paymentStatus !== paymentFilter) return false;
      if (statusFilter !== 'ALL' && inv.invoiceStatus !== statusFilter) return false;
      if (typeFilter !== 'ALL' && inv.invoiceType !== typeFilter) return false;
      if (dateFrom && inv.invoiceDate < dateFrom) return false;
      if (dateTo && inv.invoiceDate > dateTo) return false;
      return true;
    });
  }, [state.invoices, paymentFilter, statusFilter, typeFilter, dateFrom, dateTo]);

  const handleDuplicate = (inv) => {
    const nextNum = `${state.businessProfile.invoiceSettings.prefix}${String(
      state.businessProfile.invoiceSettings.nextNumber
    ).padStart(4, '0')}`;
    saveInvoice({
      ...inv,
      id: undefined,
      invoiceNumber: nextNum,
      invoiceDate: new Date().toISOString().slice(0, 10),
      amountPaid: 0,
      invoiceStatus: 'Draft',
    });
  };

  const handleExport = (rows) => {
    exportToCSV(
      'sales_invoices_sharma_traders',
      [
        'Invoice Number',
        'Date',
        'Customer',
        'GSTIN',
        'Type',
        'Taxable',
        'CGST',
        'SGST',
        'IGST',
        'Total',
        'Paid',
        'Balance Due',
        'Payment Status',
        'Invoice Status',
      ],
      rows.map((r) => [
        r.invoiceNumber,
        r.invoiceDate,
        r.customerName,
        r.customerGstin || 'Unregistered',
        r.invoiceType,
        r.taxableAmount,
        r.cgst,
        r.sgst,
        r.igst,
        r.grandTotal,
        r.amountPaid,
        r.balanceDue,
        r.paymentStatus,
        r.invoiceStatus,
      ])
    );
  };

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      sortable: true,
      nowrap: true,
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewInv(r);
          }}
          className="font-mono-num font-semibold text-blue-700 hover:underline"
        >
          {r.invoiceNumber}
        </button>
      ),
    },
    {
      key: 'invoiceDate',
      label: 'Date',
      sortable: true,
      nowrap: true,
      render: (r) => <span className="text-xs text-slate-600">{formatDate(r.invoiceDate)}</span>,
    },
    {
      key: 'customerName',
      label: 'Customer',
      sortable: true,
      render: (r) => (
        <div className="min-w-[160px]">
          <p className="font-medium text-slate-900 truncate max-w-[200px]">{r.customerName}</p>
          <p className="text-[11px] font-mono-num text-slate-500">
            {r.customerGstin || 'Unregistered B2C'}
          </p>
        </div>
      ),
    },
    {
      key: 'invoiceType',
      label: 'Type',
      nowrap: true,
      render: (r) => <span className="text-xs text-slate-600">{r.invoiceType}</span>,
    },
    {
      key: 'taxableAmount',
      label: 'Taxable',
      align: 'right',
      sortable: true,
      nowrap: true,
      render: (r) => formatCurrency(r.taxableAmount),
    },
    {
      key: 'cgst',
      label: 'CGST',
      align: 'right',
      nowrap: true,
      render: (r) => formatCurrency(r.cgst),
    },
    {
      key: 'sgst',
      label: 'SGST',
      align: 'right',
      nowrap: true,
      render: (r) => formatCurrency(r.sgst),
    },
    {
      key: 'igst',
      label: 'IGST',
      align: 'right',
      nowrap: true,
      render: (r) => formatCurrency(r.igst),
    },
    {
      key: 'grandTotal',
      label: 'Total',
      align: 'right',
      sortable: true,
      nowrap: true,
      render: (r) => <span className="font-semibold text-slate-900">{formatCurrency(r.grandTotal)}</span>,
    },
    {
      key: 'balanceDue',
      label: 'Balance Due',
      align: 'right',
      sortable: true,
      nowrap: true,
      render: (r) => (
        <span className={r.balanceDue > 0 ? 'text-red-600 font-semibold' : 'text-slate-500'}>
          {formatCurrency(r.balanceDue)}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      label: 'Payment',
      nowrap: true,
      render: (r) => <StatusBadge status={r.paymentStatus} />,
    },
    {
      key: 'invoiceStatus',
      label: 'Status',
      nowrap: true,
      render: (r) => <StatusBadge status={r.invoiceStatus} />,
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
            onClick={() => setPreviewInv(r)}
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          {r.invoiceStatus !== 'Cancelled' && (
            <button
              type="button"
              title="Edit Invoice"
              onClick={() => navigate(`/sales/invoices/edit/${r.id}`)}
              className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            title="Duplicate as Draft"
            onClick={() => handleDuplicate(r)}
            className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Print / Download PDF"
            onClick={() => setPreviewInv(r)}
            className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          {r.invoiceStatus === 'Finalized' && r.balanceDue > 0 && (
            <button
              type="button"
              title="Record Payment"
              onClick={() => setPayInv(r)}
              className="p-1.5 rounded text-emerald-600 hover:bg-emerald-50"
            >
              <CreditCard className="w-3.5 h-3.5" />
            </button>
          )}
          {r.invoiceStatus === 'Finalized' && (
            <button
              type="button"
              title="Create Credit Note"
              onClick={() => navigate(`/sales/credit-notes?invoiceId=${r.id}`)}
              className="p-1.5 rounded text-amber-600 hover:bg-amber-50"
            >
              <FileMinus2 className="w-3.5 h-3.5" />
            </button>
          )}
          {r.invoiceStatus !== 'Cancelled' && (
            <button
              type="button"
              title="Cancel Invoice"
              onClick={() => setCancelTarget(r)}
              className="p-1.5 rounded text-red-500 hover:bg-red-50"
            >
              <Ban className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Invoices"
        description="Manage GST tax invoices, track payment status, preview PDFs, and issue credit notes."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Invoices' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => navigate('/sales/invoices/new')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Create Tax Invoice</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={filtered}
        searchPlaceholder="Search invoice #, customer name, or GSTIN..."
        searchKeys={['invoiceNumber', 'customerName', 'customerGstin']}
        onExportCSV={handleExport}
        filters={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">All Payment Status</option>
              <option value="Paid">Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Overdue">Overdue</option>
              <option value="Draft">Draft</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">All Invoice Status</option>
              <option value="Finalized">Finalized</option>
              <option value="Draft">Draft</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">All Types</option>
              <option value="Tax Invoice">Tax Invoice</option>
              <option value="Bill of Supply">Bill of Supply</option>
              <option value="Export">Export</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
              title="From date"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
              title="To date"
            />
          </div>
        }
      />

      <InvoicePreviewModal
        open={Boolean(previewInv)}
        onClose={() => setPreviewInv(null)}
        documentData={previewInv}
        documentTitle="TAX INVOICE"
      />

      <RecordPaymentModal
        open={Boolean(payInv)}
        onClose={() => setPayInv(null)}
        invoice={payInv}
      />

      <ConfirmationModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelTarget && cancelInvoice(cancelTarget.id)}
        title="Cancel Sales Invoice"
        message={`Cancel invoice ${cancelTarget?.invoiceNumber} for ${cancelTarget?.customerName}? This will reverse its accounting entries, GST output impact, and stock deduction.`}
        confirmLabel="Yes, Cancel Invoice"
      />
    </div>
  );
}
