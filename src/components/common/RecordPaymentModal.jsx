import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatters';
import { SYSTEM_ACCOUNTS } from '../../utils/accountingEngine';

export default function RecordPaymentModal({ open, onClose, invoice = null }) {
  const { state, recordCustomerPayment, addToast } = useApp();
  const unpaidInvoices = state.invoices.filter(
    (i) => i.invoiceStatus === 'Finalized' && Number(i.balanceDue) > 0
  );

  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMode, setPaymentMode] = useState('Bank Transfer (NEFT/RTGS)');
  const [bankAccountId, setBankAccountId] = useState(SYSTEM_ACCOUNTS.BANK_DEFAULT);
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (invoice) {
      setSelectedInvoiceId(invoice.id);
      setAmount(String(invoice.balanceDue || 0));
    } else if (unpaidInvoices.length > 0) {
      setSelectedInvoiceId(unpaidInvoices[0].id);
      setAmount(String(unpaidInvoices[0].balanceDue || 0));
    } else {
      setSelectedInvoiceId('');
      setAmount('');
    }
    setDate(new Date().toISOString().slice(0, 10));
    setReference('');
    setNotes('');
  }, [open, invoice]);

  const activeInvoice = state.invoices.find((i) => i.id === selectedInvoiceId);

  const handleInvoiceChange = (invId) => {
    setSelectedInvoiceId(invId);
    const inv = state.invoices.find((i) => i.id === invId);
    if (inv) setAmount(String(inv.balanceDue || 0));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!activeInvoice) {
      addToast('Please select an invoice to allocate payment', 'error');
      return;
    }
    const numAmt = Number(amount);
    if (!numAmt || numAmt <= 0) {
      addToast('Payment amount must be greater than zero', 'error');
      return;
    }
    if (numAmt > Number(activeInvoice.balanceDue) + 0.01) {
      addToast(`Amount exceeds invoice balance due (${formatCurrency(activeInvoice.balanceDue)})`, 'error');
      return;
    }
    recordCustomerPayment({
      date,
      customerId: activeInvoice.customerId,
      customerName: activeInvoice.customerName,
      invoiceId: activeInvoice.id,
      invoiceNumber: activeInvoice.invoiceNumber,
      amount: numAmt,
      paymentMode,
      bankAccountId: paymentMode === 'Cash' ? SYSTEM_ACCOUNTS.CASH : bankAccountId,
      reference,
      notes,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Customer Payment"
      subtitle="Allocate payment against invoice and update bank/cash ledger automatically"
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="record-payment-form"
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Save Payment Receipt
          </button>
        </>
      }
    >
      <form id="record-payment-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Select Unpaid / Partially Paid Invoice *
          </label>
          <select
            value={selectedInvoiceId}
            onChange={(e) => handleInvoiceChange(e.target.value)}
            disabled={Boolean(invoice)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500 disabled:bg-slate-50"
            required
          >
            <option value="">-- Select Invoice --</option>
            {unpaidInvoices.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.invoiceNumber} · {inv.customerName} (Due: {formatCurrency(inv.balanceDue)})
              </option>
            ))}
          </select>
        </div>

        {activeInvoice && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-slate-500 block">Invoice Total</span>
              <span className="font-semibold font-mono-num">
                {formatCurrency(activeInvoice.grandTotal)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Already Paid</span>
              <span className="font-semibold font-mono-num text-emerald-700">
                {formatCurrency(activeInvoice.amountPaid)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Balance Due</span>
              <span className="font-semibold font-mono-num text-red-600">
                {formatCurrency(activeInvoice.balanceDue)}
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Amount Received (₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payment Date *</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode *</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
            >
              {state.businessProfile.paymentModes.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>

          {paymentMode !== 'Cash' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Deposit To Bank Account *
              </label>
              <select
                value={bankAccountId}
                onChange={(e) => setBankAccountId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
              >
                {state.bankAccounts.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} ({b.branch})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Transaction Reference / UTR / Cheque No.
          </label>
          <input
            type="text"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. NEFT88412093 or CHQ-4012"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional receipt remarks..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>
      </form>
    </Modal>
  );
}
