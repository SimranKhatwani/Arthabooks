import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import InvoicePreviewModal from '../../components/common/InvoicePreviewModal';
import { calculateDocumentTotals } from '../../utils/gstEngine';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function CreditNotesPage() {
  const { state, saveCreditNote, addToast } = useApp();
  const [searchParams] = useSearchParams();

  const [open, setOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  const finalizedInvoices = state.invoices.filter((i) => i.invoiceStatus === 'Finalized');

  const defaultCN = `${state.businessProfile.invoiceSettings.creditNotePrefix}${String(
    state.businessProfile.invoiceSettings.nextCreditNoteNumber
  ).padStart(4, '0')}`;

  const [noteNumber, setNoteNumber] = useState(defaultCN);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [customerId, setCustomerId] = useState(state.customers[0]?.id || '');
  const [invoiceId, setInvoiceId] = useState(finalizedInvoices[0]?.id || '');
  const [reason, setReason] = useState('Post-sale discount / price adjustment');
  const [taxableValue, setTaxableValue] = useState('1000');
  const [gstRate, setGstRate] = useState(18);

  useEffect(() => {
    const paramInv = searchParams.get('invoiceId');
    if (paramInv) {
      const inv = finalizedInvoices.find((i) => i.id === paramInv);
      if (inv) {
        setCustomerId(inv.customerId);
        setInvoiceId(inv.id);
        setOpen(true);
      }
    }
  }, [searchParams]);

  const customer = state.customers.find((c) => c.id === customerId);
  const linkedInvoice = finalizedInvoices.find((i) => i.id === invoiceId);

  const calc = useMemo(() => {
    return calculateDocumentTotals({
      items: [
        {
          productId: 'adj',
          name: reason || 'Credit Note Adjustment',
          hsnSac: '998314',
          unit: 'NOS',
          quantity: 1,
          rate: Number(taxableValue || 0),
          discountPercent: 0,
          gstRate: Number(gstRate || 0),
        },
      ],
      supplierState: state.businessProfile.state || 'Rajasthan',
      placeOfSupply: linkedInvoice?.placeOfSupply || customer?.state || 'Rajasthan',
    });
  }, [taxableValue, gstRate, reason, linkedInvoice, customer, state.businessProfile.state]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!customer) {
      addToast('Select a customer', 'error');
      return;
    }
    if (Number(taxableValue) <= 0) {
      addToast('Adjustment taxable value must be greater than zero', 'error');
      return;
    }
    saveCreditNote({
      noteNumber,
      date,
      customerId: customer.id,
      customerName: customer.name,
      customerGstin: customer.gstin || '',
      placeOfSupply: linkedInvoice?.placeOfSupply || customer.state,
      invoiceId: linkedInvoice?.id || '',
      invoiceNumber: linkedInvoice?.invoiceNumber || 'General Credit',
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
      label: 'Credit Note #',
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
    { key: 'date', label: 'Date', sortable: true, render: (r) => formatDate(r.date) },
    { key: 'customerName', label: 'Customer', sortable: true },
    {
      key: 'invoiceNumber',
      label: 'Linked Invoice',
      render: (r) => <span className="font-mono-num text-xs">{r.invoiceNumber}</span>,
    },
    { key: 'reason', label: 'Reason' },
    {
      key: 'taxableAmount',
      label: 'Taxable',
      align: 'right',
      render: (r) => formatCurrency(r.taxableAmount),
    },
    {
      key: 'grandTotal',
      label: 'Total Credit',
      align: 'right',
      render: (r) => <span className="font-semibold text-amber-700">{formatCurrency(r.grandTotal)}</span>,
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
          title="Preview & PDF"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Credit Notes"
        description="Issue GST credit notes against invoices to adjust customer balances, sales returns, and output tax."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Credit Notes' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => {
              setNoteNumber(defaultCN);
              setOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Issue Credit Note</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.creditNotes}
        searchPlaceholder="Search credit note #, invoice #, or customer..."
        searchKeys={['noteNumber', 'invoiceNumber', 'customerName']}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Issue GST Credit Note"
        subtitle="Automatically adjusts linked invoice balance, customer ledger, and output GST"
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
              form="cn-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Credit Note
            </button>
          </>
        }
      >
        <form id="cn-form" onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Credit Note #</label>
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Customer *</label>
            <select
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                const firstInv = finalizedInvoices.find((i) => i.customerId === e.target.value);
                setInvoiceId(firstInv?.id || '');
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Original Sales Invoice
            </label>
            <select
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="">-- General Credit Adjustment --</option>
              {finalizedInvoices
                .filter((i) => i.customerId === customerId)
                .map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.invoiceNumber} (Total: {formatCurrency(i.grandTotal)})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Adjustment Reason *</label>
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
                Taxable Adjustment (₹) *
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

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-600">
                GST ({calc.isInterState ? 'IGST' : 'CGST + SGST'})
              </span>
              <span className="font-mono-num">{formatCurrency(calc.totalTax)}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
              <span>Total Credit Note Amount</span>
              <span className="font-mono-num text-blue-700">{formatCurrency(calc.grandTotal)}</span>
            </div>
          </div>
        </form>
      </Modal>

      <InvoicePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        documentData={previewDoc}
        documentTitle="CREDIT NOTE"
      />
    </div>
  );
}
