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

export default function SalesReturnsPage() {
  const { state, saveSalesReturn, saveCreditNote, addToast } = useApp();
  const [open, setOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  const finalizedInvoices = state.invoices.filter((i) => i.invoiceStatus === 'Finalized');
  const [invoiceId, setInvoiceId] = useState(finalizedInvoices[0]?.id || '');
  const [returnNumber, setReturnNumber] = useState(
    `SR/26-27/${String(state.salesReturns.length + 1).padStart(4, '0')}`
  );
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('Damaged or defective item');
  const [restockInventory, setRestockInventory] = useState(true);
  const [alsoIssueCreditNote, setAlsoIssueCreditNote] = useState(true);
  const [returnQtys, setReturnQtys] = useState({});

  const selectedInvoice = finalizedInvoices.find((i) => i.id === invoiceId);

  const handleOpen = () => {
    const first = finalizedInvoices[0];
    setInvoiceId(first?.id || '');
    setReturnNumber(`SR/26-27/${String(state.salesReturns.length + 1).padStart(4, '0')}`);
    const initQtys = {};
    (first?.items || []).forEach((it, idx) => {
      initQtys[idx] = idx === 0 ? 1 : 0;
    });
    setReturnQtys(initQtys);
    setOpen(true);
  };

  const handleInvoicePick = (id) => {
    setInvoiceId(id);
    const inv = finalizedInvoices.find((i) => i.id === id);
    const q = {};
    (inv?.items || []).forEach((_, idx) => {
      q[idx] = idx === 0 ? 1 : 0;
    });
    setReturnQtys(q);
  };

  const returnedItemsRaw = useMemo(() => {
    if (!selectedInvoice) return [];
    return (selectedInvoice.items || [])
      .map((it, idx) => ({ ...it, returnQty: Number(returnQtys[idx] || 0) }))
      .filter((it) => it.returnQty > 0)
      .map((it) => ({ ...it, quantity: Math.min(it.returnQty, it.quantity) }));
  }, [selectedInvoice, returnQtys]);

  const calc = useMemo(() => {
    if (!selectedInvoice || returnedItemsRaw.length === 0) {
      return { items: [], taxableAmount: 0, cgst: 0, sgst: 0, igst: 0, grandTotal: 0 };
    }
    return calculateDocumentTotals({
      items: returnedItemsRaw,
      supplierState: state.businessProfile.state || 'Rajasthan',
      placeOfSupply: selectedInvoice.placeOfSupply || 'Rajasthan',
    });
  }, [selectedInvoice, returnedItemsRaw, state.businessProfile.state]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedInvoice || returnedItemsRaw.length === 0) {
      addToast('Select at least one returned item with quantity > 0', 'error');
      return;
    }
    saveSalesReturn({
      returnNumber,
      date,
      customerId: selectedInvoice.customerId,
      customerName: selectedInvoice.customerName,
      customerGstin: selectedInvoice.customerGstin,
      placeOfSupply: selectedInvoice.placeOfSupply,
      invoiceId: selectedInvoice.id,
      invoiceNumber: selectedInvoice.invoiceNumber,
      reason,
      restockInventory,
      items: calc.items,
      taxableAmount: calc.taxableAmount,
      cgst: calc.cgst,
      sgst: calc.sgst,
      igst: calc.igst,
      grandTotal: calc.grandTotal,
      isInterState: calc.isInterState,
    });

    if (alsoIssueCreditNote) {
      const cnNum = `${state.businessProfile.invoiceSettings.creditNotePrefix}${String(
        state.businessProfile.invoiceSettings.nextCreditNoteNumber
      ).padStart(4, '0')}`;
      saveCreditNote({
        noteNumber: cnNum,
        date,
        customerId: selectedInvoice.customerId,
        customerName: selectedInvoice.customerName,
        customerGstin: selectedInvoice.customerGstin,
        placeOfSupply: selectedInvoice.placeOfSupply,
        invoiceId: selectedInvoice.id,
        invoiceNumber: selectedInvoice.invoiceNumber,
        reason: `Sales Return ${returnNumber}: ${reason}`,
        items: calc.items,
        taxableAmount: calc.taxableAmount,
        cgst: calc.cgst,
        sgst: calc.sgst,
        igst: calc.igst,
        grandTotal: calc.grandTotal,
        isInterState: calc.isInterState,
      });
    }
    setOpen(false);
  };

  const columns = [
    {
      key: 'returnNumber',
      label: 'Return #',
      sortable: true,
      render: (r) => <span className="font-mono-num font-semibold text-blue-700">{r.returnNumber}</span>,
    },
    { key: 'date', label: 'Return Date', render: (r) => formatDate(r.date) },
    { key: 'customerName', label: 'Customer', sortable: true },
    {
      key: 'invoiceNumber',
      label: 'Original Invoice',
      render: (r) => <span className="font-mono-num text-xs">{r.invoiceNumber}</span>,
    },
    { key: 'reason', label: 'Reason' },
    {
      key: 'grandTotal',
      label: 'Return Value',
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
          title="Preview"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Returns"
        description="Process returned goods against finalized invoices, restock inventory, and reverse GST."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Sales Returns' },
        ]}
        actions={
          <button
            type="button"
            onClick={handleOpen}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Record Sales Return</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.salesReturns}
        searchPlaceholder="Search return #, invoice #, or customer..."
        searchKeys={['returnNumber', 'invoiceNumber', 'customerName']}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record Sales Return"
        subtitle="Select original invoice items to return and calculate GST reversal"
        size="lg"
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
              form="sr-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Sales Return
            </button>
          </>
        }
      >
        <form id="sr-form" onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Return #</label>
              <input
                type="text"
                value={returnNumber}
                onChange={(e) => setReturnNumber(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Return Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Original Invoice *
              </label>
              <select
                value={invoiceId}
                onChange={(e) => handleInvoicePick(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {finalizedInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.customerName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedInvoice && (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-2 text-left">Item</th>
                    <th className="p-2 text-right">Billed Qty</th>
                    <th className="p-2 text-right">Rate</th>
                    <th className="p-2 text-right w-28">Return Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(selectedInvoice.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2 font-medium text-slate-800">{it.name}</td>
                      <td className="p-2 text-right font-mono-num">{it.quantity}</td>
                      <td className="p-2 text-right font-mono-num">{formatCurrency(it.rate)}</td>
                      <td className="p-2">
                        <input
                          type="number"
                          min="0"
                          max={it.quantity}
                          value={returnQtys[idx] ?? 0}
                          onChange={(e) =>
                            setReturnQtys((prev) => ({
                              ...prev,
                              [idx]: Math.min(it.quantity, Math.max(0, Number(e.target.value))),
                            }))
                          }
                          className="w-full px-2 py-1 border border-slate-200 rounded text-right font-mono-num"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Return Reason</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={restockInventory}
                onChange={(e) => setRestockInventory(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Restock returned goods into available inventory</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={alsoIssueCreditNote}
                onChange={(e) => setAlsoIssueCreditNote(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Automatically generate linked GST Credit Note &amp; adjust customer ledger</span>
            </label>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex justify-between text-xs">
            <span>
              Taxable Return: <strong className="font-mono-num">{formatCurrency(calc.taxableAmount)}</strong>
            </span>
            <span>
              GST Reversal:{' '}
              <strong className="font-mono-num">
                {formatCurrency((calc.cgst || 0) + (calc.sgst || 0) + (calc.igst || 0))}
              </strong>
            </span>
            <span>
              Total Return Credit:{' '}
              <strong className="font-mono-num text-blue-700">{formatCurrency(calc.grandTotal)}</strong>
            </span>
          </div>
        </form>
      </Modal>

      <InvoicePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        documentData={previewDoc}
        documentTitle="SALES RETURN"
      />
    </div>
  );
}
