import React, { useMemo, useState } from 'react';
import { Eye, Plus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { calculateDocumentTotals } from '../../utils/gstEngine';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function PurchaseReturnsPage() {
  const { state, savePurchaseReturn, addToast } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [viewReturn, setViewReturn] = useState(null);

  const [billId, setBillId] = useState('');
  const [returnNumber, setReturnNumber] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(1);
  const [rate, setRate] = useState(0);
  const [gstRate, setGstRate] = useState(18);

  const validBills = state.purchaseBills.filter((b) => b.status !== 'Cancelled');
  const selectedBill = validBills.find((b) => b.id === billId);
  const selectedSupplier = state.suppliers.find((s) => s.id === selectedBill?.supplierId);

  const liveCalc = useMemo(() => {
    const prod = state.products.find((p) => p.id === productId);
    return calculateDocumentTotals({
      items: [
        {
          productId,
          name: prod?.name || 'Returned Item',
          hsnSac: prod?.hsnSac || '8471',
          unit: prod?.unit || 'NOS',
          quantity: Number(qty || 1),
          rate: Number(rate || 0),
          discountType: 'percent',
          discountPercent: 0,
          gstRate: Number(gstRate || 0),
          cessRate: 0,
        },
      ],
      supplierState: selectedSupplier?.state || 'Rajasthan',
      placeOfSupply: state.businessProfile.state || 'Rajasthan',
      additionalCharges: 0,
      autoRoundOff: true,
    });
  }, [productId, qty, rate, gstRate, selectedSupplier, state.businessProfile.state, state.products]);

  const openCreate = () => {
    const firstBill = validBills[0];
    const firstItem = firstBill?.items?.[0] || state.products[0];
    setBillId(firstBill?.id || '');
    setReturnNumber(`PR/26-27/${String(state.purchaseReturns.length + 1).padStart(3, '0')}`);
    setDate(new Date().toISOString().slice(0, 10));
    setReason('');
    setProductId(firstItem?.productId || firstItem?.id || '');
    setQty(1);
    setRate(firstItem?.rate || firstItem?.purchasePrice || 0);
    setGstRate(firstItem?.gstRate ?? 18);
    setFormOpen(true);
  };

  const handleBillSelect = (id) => {
    setBillId(id);
    const b = validBills.find((x) => x.id === id);
    const it = b?.items?.[0];
    if (it) {
      setProductId(it.productId);
      setRate(it.rate);
      setGstRate(it.gstRate);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedBill || !selectedSupplier) {
      addToast('Please select a supplier purchase bill', 'error');
      return;
    }
    if (liveCalc.grandTotal <= 0) {
      addToast('Return value must be greater than zero', 'error');
      return;
    }
    savePurchaseReturn({
      returnNumber: returnNumber.trim(),
      date,
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.name,
      billId: selectedBill.id,
      billNumber: selectedBill.billNumber,
      reason: reason.trim() || 'Defective goods returned to supplier',
      items: liveCalc.items,
      taxableAmount: liveCalc.taxableAmount,
      cgst: liveCalc.cgst,
      sgst: liveCalc.sgst,
      igst: liveCalc.igst,
      grandTotal: liveCalc.grandTotal,
    });
    setFormOpen(false);
  };

  const columns = [
    {
      key: 'returnNumber',
      label: 'Return #',
      sortable: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setViewReturn(r)}
          className="font-semibold text-blue-600 hover:underline"
        >
          {r.returnNumber}
        </button>
      ),
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (r) => formatDate(r.date),
    },
    { key: 'supplierName', label: 'Supplier', sortable: true },
    { key: 'billNumber', label: 'Linked Bill #', sortable: true },
    {
      key: 'taxableAmount',
      label: 'Taxable',
      align: 'right',
      render: (r) => formatCurrency(r.taxableAmount),
    },
    {
      key: 'grandTotal',
      label: 'Total Debit',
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
      label: 'View',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => setViewReturn(r)}
          className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Purchase Returns"
        description="Record goods returned to suppliers and automatically adjust Accounts Payable and Input GST"
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Purchase', to: '/purchase' },
          { label: 'Purchase Returns' },
        ]}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            <span>Record Purchase Return</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.purchaseReturns}
        searchPlaceholder="Search return #, supplier, or bill #..."
        searchKeys={['returnNumber', 'supplierName', 'billNumber', 'reason']}
        onExportCSV={(rows) =>
          exportToCSV(
            'purchase_returns',
            ['Return #', 'Date', 'Supplier', 'Linked Bill #', 'Taxable', 'CGST', 'SGST', 'IGST', 'Grand Total', 'Reason'],
            rows.map((r) => [
              r.returnNumber,
              r.date,
              r.supplierName,
              r.billNumber,
              r.taxableAmount,
              r.cgst,
              r.sgst,
              r.igst,
              r.grandTotal,
              r.reason,
            ])
          )
        }
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Record Purchase Return"
        subtitle="Posts supplier debit and reverses Input GST credit in accounting ledger"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="pr-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Return
            </button>
          </>
        }
      >
        <form id="pr-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Return # *</label>
              <input
                type="text"
                value={returnNumber}
                onChange={(e) => setReturnNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Against Purchase Bill *
            </label>
            <select
              value={billId}
              onChange={(e) => handleBillSelect(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              required
            >
              {validBills.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.billNumber} · {b.supplierName} ({formatCurrency(b.grandTotal)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-3 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">Product</label>
              <select
                value={productId}
                onChange={(e) => {
                  const p = state.products.find((x) => x.id === e.target.value);
                  setProductId(e.target.value);
                  if (p) {
                    setRate(p.purchasePrice || p.sellingPrice || 0);
                    setGstRate(p.gstRate ?? 18);
                  }
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {state.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Qty *</label>
              <input
                type="number"
                min="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit Cost *</label>
              <input
                type="number"
                step="0.01"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reason for Return *</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Damaged carton or wrong model supplied"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              required
            />
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex justify-between items-center">
            <span className="text-slate-600">
              Taxable: <strong className="font-mono-num">{formatCurrency(liveCalc.taxableAmount)}</strong> + GST:{' '}
              <strong className="font-mono-num">{formatCurrency(liveCalc.totalTax)}</strong>
            </span>
            <span className="text-sm font-bold text-slate-900 font-mono-num">
              Total: {formatCurrency(liveCalc.grandTotal)}
            </span>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewReturn)}
        onClose={() => setViewReturn(null)}
        title={`Purchase Return ${viewReturn?.returnNumber || ''}`}
        subtitle={viewReturn ? `${viewReturn.supplierName} · Bill ${viewReturn.billNumber}` : ''}
        size="md"
      >
        {viewReturn && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-600">
              <strong>Reason:</strong> {viewReturn.reason}
            </p>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2 text-left">Item</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(viewReturn.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2">{it.name}</td>
                      <td className="px-3 py-2 text-right font-mono-num">{it.quantity}</td>
                      <td className="px-3 py-2 text-right font-mono-num font-semibold">
                        {formatCurrency(it.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-between font-bold text-sm pt-2 border-t border-slate-200">
              <span>Total Reversed</span>
              <span className="font-mono-num">{formatCurrency(viewReturn.grandTotal)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
