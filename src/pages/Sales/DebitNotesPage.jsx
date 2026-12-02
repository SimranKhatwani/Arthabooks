import React, { useMemo, useState } from 'react';
import { Eye, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import InvoicePreviewModal from '../../components/common/InvoicePreviewModal';
import { calculateDocumentTotals } from '../../utils/gstEngine';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function DebitNotesPage() {
  const { state, saveDebitNote, addToast } = useApp();
  const [open, setOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  const finalizedInvoices = state.invoices.filter((i) => i.invoiceStatus === 'Finalized');
  const defaultDN = `${state.businessProfile.invoiceSettings.debitNotePrefix}${String(
    state.businessProfile.invoiceSettings.nextDebitNoteNumber
  ).padStart(4, '0')}`;

  const [noteNumber, setNoteNumber] = useState(defaultDN);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceId, setInvoiceId] = useState(finalizedInvoices[0]?.id || '');
  const [reason, setReason] = useState('Additional freight / rate revision recovery');
  const [taxableValue, setTaxableValue] = useState('1500');
  const [gstRate, setGstRate] = useState(18);

  const linkedInv = finalizedInvoices.find((i) => i.id === invoiceId);

  const calc = useMemo(() => {
    return calculateDocumentTotals({
      items: [
        {
          productId: 'dn_adj',
          name: reason || 'Debit Note Charge',
          hsnSac: '998314',
          unit: 'SRV',
          quantity: 1,
          rate: Number(taxableValue || 0),
          discountPercent: 0,
          gstRate: Number(gstRate || 0),
        },
      ],
      supplierState: state.businessProfile.state || 'Rajasthan',
      placeOfSupply: linkedInv?.placeOfSupply || 'Rajasthan',
    });
  }, [taxableValue, gstRate, reason, linkedInv, state.businessProfile.state]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!linkedInv) {
      addToast('Select a reference invoice', 'error');
      return;
    }
    if (Number(taxableValue) <= 0) {
      addToast('Taxable amount must be greater than zero', 'error');
      return;
    }
    saveDebitNote({
      noteNumber,
      date,
      customerId: linkedInv.customerId,
      customerName: linkedInv.customerName,
      customerGstin: linkedInv.customerGstin || '',
      placeOfSupply: linkedInv.placeOfSupply,
      invoiceId: linkedInv.id,
      invoiceNumber: linkedInv.invoiceNumber,
      reason,
      items: calc.items,
      taxableAmount: calc.taxableAmount,
      cgst: calc.cgst,
      sgst: calc.sgst,
      igst: calc.igst,
      grandTotal: calc.grandTotal,
      isInterState: calc.isInterState,
    });
    setOpen(false);
  };

  const columns = [
    {
      key: 'noteNumber',
      label: 'Debit Note #',
      sortable: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setPreviewDoc(r)}
          className="font-mono-num font-semibold text-blue-700 hover:underline"
        >
          {r.noteNumber}
        </button>
      ),
    },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'customerName', label: 'Customer', sortable: true },
    {
      key: 'invoiceNumber',
      label: 'Linked Invoice',
      render: (r) => <span className="font-mono-num text-xs">{r.invoiceNumber}</span>,
    },
    { key: 'reason', label: 'Reason' },
    {
      key: 'grandTotal',
      label: 'Total Amount',
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span>,
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => setPreviewDoc(r)}
          className="p-1.5 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Debit Notes"
        description="Issue GST debit notes for post-billing price upward revisions or extra service recoveries."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Debit Notes' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => {
              setNoteNumber(defaultDN);
              setOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Issue Debit Note</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.debitNotes}
        searchPlaceholder="Search debit note #, customer, or invoice..."
        searchKeys={['noteNumber', 'customerName', 'invoiceNumber']}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Issue GST Debit Note"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="dn-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Debit Note
            </button>
          </>
        }
      >
        <form id="dn-form" onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Debit Note #</label>
              <input
                type="text"
                value={noteNumber}
                onChange={(e) => setNoteNumber(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Relevant Transaction (Invoice) *
            </label>
            <select
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {finalizedInvoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.invoiceNumber} — {i.customerName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reason *</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Taxable Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={taxableValue}
                onChange={(e) => setTaxableValue(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GST Rate (%)</label>
              <select
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-num"
              >
                {state.gstRates.map((g) => (
                  <option key={g.id} value={g.rate}>
                    {g.rate}%
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex justify-between font-semibold">
            <span>Total Debit Note (incl. GST)</span>
            <span className="font-mono-num text-blue-700">{formatCurrency(calc.grandTotal)}</span>
          </div>
        </form>
      </Modal>

      <InvoicePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        documentData={previewDoc}
        documentTitle="DEBIT NOTE"
      />
    </div>
  );
}
