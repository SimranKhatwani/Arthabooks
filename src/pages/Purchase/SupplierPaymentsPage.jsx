import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { SYSTEM_ACCOUNTS } from '../../utils/accountingEngine';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function SupplierPaymentsPage() {
  const { state, recordSupplierPayment, addToast } = useApp();
  const [open, setOpen] = useState(false);

  const unpaidBills = state.purchaseBills.filter(
    (b) => b.status !== 'Cancelled' && Number(b.balanceDue) > 0
  );

  const [billId, setBillId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMode, setPaymentMode] = useState('Bank Transfer (NEFT/RTGS)');
  const [bankAccountId, setBankAccountId] = useState(SYSTEM_ACCOUNTS.BANK_DEFAULT);
  const [reference, setReference] = useState('');

  const openModal = () => {
    const first = unpaidBills[0];
    setBillId(first?.id || '');
    setAmount(first ? String(first.balanceDue) : '');
    setDate(new Date().toISOString().slice(0, 10));
    setPaymentMode('Bank Transfer (NEFT/RTGS)');
    setBankAccountId(SYSTEM_ACCOUNTS.BANK_DEFAULT);
    setReference('');
    setOpen(true);
  };

  const handleBillChange = (id) => {
    setBillId(id);
    const b = unpaidBills.find((x) => x.id === id);
    if (b) setAmount(String(b.balanceDue));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const target = state.purchaseBills.find((b) => b.id === billId);
    if (!target) {
      addToast('Select a pending purchase bill', 'error');
      return;
    }
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      addToast('Enter a valid positive payment amount', 'error');
      return;
    }
    if (amt > Number(target.balanceDue) + 0.01) {
      addToast('Payment exceeds bill balance due', 'error');
      return;
    }
    recordSupplierPayment({
      date,
      supplierId: target.supplierId,
      supplierName: target.supplierName,
      billId: target.id,
      billNumber: target.billNumber,
      amount: amt,
      paymentMode,
      bankAccountId: paymentMode === 'Cash' ? SYSTEM_ACCOUNTS.CASH : bankAccountId,
      reference,
    });
    setOpen(false);
  };

  const columns = [
    {
      key: 'paymentNumber',
      label: 'Payment #',
      sortable: true,
      render: (r) => <span className="font-semibold text-slate-900">{r.paymentNumber}</span>,
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (r) => formatDate(r.date),
    },
    { key: 'supplierName', label: 'Supplier', sortable: true },
    { key: 'billNumber', label: 'Against Bill #', sortable: true },
    { key: 'paymentMode', label: 'Mode', sortable: true },
    { key: 'reference', label: 'Reference', render: (r) => r.reference || '—' },
    {
      key: 'amount',
      label: 'Amount Paid',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold text-slate-900">{formatCurrency(r.amount)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Supplier Payments"
        description="Track vendor payouts and settle outstanding purchase bills"
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Purchase', to: '/purchase' },
          { label: 'Supplier Payments' },
        ]}
        actions={
          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            <span>Record Supplier Payment</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.supplierPayments}
        searchPlaceholder="Search payment #, supplier, bill #, UTR..."
        searchKeys={['paymentNumber', 'supplierName', 'billNumber', 'reference', 'paymentMode']}
        onExportCSV={(rows) =>
          exportToCSV(
            'supplier_payments',
            ['Payment #', 'Date', 'Supplier', 'Bill #', 'Mode', 'Reference', 'Amount', 'Status'],
            rows.map((r) => [
              r.paymentNumber,
              r.date,
              r.supplierName,
              r.billNumber,
              r.paymentMode,
              r.reference,
              r.amount,
              r.status,
            ])
          )
        }
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record Supplier Payment"
        subtitle="Debits Accounts Payable and credits selected Bank/Cash account"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="spmt-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Payment
            </button>
          </>
        }
      >
        <form id="spmt-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Pending Purchase Bill *
            </label>
            <select
              value={billId}
              onChange={(e) => handleBillChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              required
            >
              <option value="">-- Select Unpaid Bill --</option>
              {unpaidBills.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.billNumber} · {b.supplierName} (Due: {formatCurrency(b.balanceDue)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {state.businessProfile.paymentModes.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            {paymentMode !== 'Cash' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bank Account</label>
                <select
                  value={bankAccountId}
                  onChange={(e) => setBankAccountId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Reference / UTR #</label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="UTR or Cheque number"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
