import React, { useMemo, useState } from 'react';
import {
  Ban,
  CreditCard,
  Eye,
  Plus,
  Trash2,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { useApp } from '../../context/AppContext';
import { calculateDocumentTotals } from '../../utils/gstEngine';
import { SYSTEM_ACCOUNTS } from '../../utils/accountingEngine';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function PurchaseBillsPage() {
  const {
    state,
    savePurchaseBill,
    cancelPurchaseBill,
    recordSupplierPayment,
    addToast,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [viewBill, setViewBill] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [payBill, setPayBill] = useState(null);

  // New/Edit Bill form state
  const [editingId, setEditingId] = useState(null);
  const [supplierId, setSupplierId] = useState('');
  const [billNumber, setBillNumber] = useState('');
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');
  const [rawItems, setRawItems] = useState([]);

  // Payment modal state
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payMode, setPayMode] = useState('Bank Transfer (NEFT/RTGS)');
  const [payBankId, setPayBankId] = useState(SYSTEM_ACCOUNTS.BANK_DEFAULT);
  const [payRef, setPayRef] = useState('');

  const filteredBills = useMemo(() => {
    if (statusFilter === 'All') return state.purchaseBills;
    return state.purchaseBills.filter((b) => b.paymentStatus === statusFilter);
  }, [state.purchaseBills, statusFilter]);

  const selectedSupplier = state.suppliers.find((s) => s.id === supplierId);

  const liveCalc = useMemo(() => {
    return calculateDocumentTotals({
      items: rawItems,
      supplierState: selectedSupplier?.state || 'Rajasthan',
      placeOfSupply: state.businessProfile.state || 'Rajasthan',
      additionalCharges: 0,
      autoRoundOff: true,
    });
  }, [rawItems, selectedSupplier, state.businessProfile.state]);

  const openCreateModal = () => {
    const firstSup = state.suppliers[0];
    const firstProd = state.products.find((p) => p.productType === 'Goods') || state.products[0];
    setEditingId(null);
    setSupplierId(firstSup?.id || '');
    setBillNumber(`PB/26-27/${String(state.purchaseBills.length + 101)}`);
    setBillDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    setNotes('');
    setRawItems(
      firstProd
        ? [
            {
              productId: firstProd.id,
              name: firstProd.name,
              description: firstProd.description || '',
              hsnSac: firstProd.hsnSac || '8471',
              unit: firstProd.unit || 'NOS',
              quantity: 1,
              rate: firstProd.purchasePrice || firstProd.sellingPrice || 0,
              discountType: 'percent',
              discountPercent: 0,
              gstRate: firstProd.gstRate ?? 18,
              cessRate: 0,
              taxInclusive: false,
            },
          ]
        : []
    );
    setFormOpen(true);
  };

  const handleProductPick = (idx, prodId) => {
    const prod = state.products.find((p) => p.id === prodId);
    if (!prod) return;
    setRawItems((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              productId: prod.id,
              name: prod.name,
              description: prod.description || '',
              hsnSac: prod.hsnSac,
              unit: prod.unit,
              rate: prod.purchasePrice || prod.sellingPrice || 0,
              gstRate: prod.gstRate,
            }
          : row
      )
    );
  };

  const updateRow = (idx, field, val) => {
    setRawItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const addLineRow = () => {
    const prod = state.products[0];
    setRawItems((prev) => [
      ...prev,
      {
        productId: prod?.id || '',
        name: prod?.name || 'Item',
        description: '',
        hsnSac: prod?.hsnSac || '8471',
        unit: prod?.unit || 'NOS',
        quantity: 1,
        rate: prod?.purchasePrice || 0,
        discountType: 'percent',
        discountPercent: 0,
        gstRate: prod?.gstRate ?? 18,
        cessRate: 0,
        taxInclusive: false,
      },
    ]);
  };

  const removeLineRow = (idx) => {
    if (rawItems.length <= 1) return;
    setRawItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveBill = (e) => {
    e.preventDefault();
    if (!selectedSupplier) {
      addToast('Please select a supplier', 'error');
      return;
    }
    if (!billNumber.trim()) {
      addToast('Vendor bill number is required', 'error');
      return;
    }
    if (rawItems.length === 0 || liveCalc.grandTotal <= 0) {
      addToast('Add at least one valid line item', 'error');
      return;
    }

    savePurchaseBill({
      id: editingId,
      billNumber: billNumber.trim(),
      billDate,
      dueDate,
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.name,
      supplierGstin: selectedSupplier.gstin || '',
      supplierState: selectedSupplier.state,
      isInterState: liveCalc.isInterState,
      items: liveCalc.items,
      subtotal: liveCalc.subtotal,
      totalDiscount: liveCalc.totalDiscount,
      taxableAmount: liveCalc.taxableAmount,
      cgst: liveCalc.cgst,
      sgst: liveCalc.sgst,
      igst: liveCalc.igst,
      totalTax: liveCalc.totalTax,
      roundOff: liveCalc.roundOff,
      grandTotal: liveCalc.grandTotal,
      status: 'Finalized',
      notes,
    });
    setFormOpen(false);
  };

  const openPayModal = (bill) => {
    setPayBill(bill);
    setPayAmount(String(bill.balanceDue || 0));
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayMode('Bank Transfer (NEFT/RTGS)');
    setPayBankId(SYSTEM_ACCOUNTS.BANK_DEFAULT);
    setPayRef('');
  };

  const handleSavePayment = (e) => {
    e.preventDefault();
    if (!payBill) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      addToast('Payment amount must be greater than 0', 'error');
      return;
    }
    if (amt > Number(payBill.balanceDue) + 0.01) {
      addToast('Amount exceeds bill balance due', 'error');
      return;
    }
    recordSupplierPayment({
      date: payDate,
      supplierId: payBill.supplierId,
      supplierName: payBill.supplierName,
      billId: payBill.id,
      billNumber: payBill.billNumber,
      amount: amt,
      paymentMode: payMode,
      bankAccountId: payMode === 'Cash' ? SYSTEM_ACCOUNTS.CASH : payBankId,
      reference: payRef,
    });
    setPayBill(null);
  };

  const columns = [
    {
      key: 'billNumber',
      label: 'Bill #',
      sortable: true,
      nowrap: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setViewBill(r)}
          className="font-semibold text-blue-600 hover:underline"
        >
          {r.billNumber}
        </button>
      ),
    },
    {
      key: 'billDate',
      label: 'Bill Date',
      sortable: true,
      nowrap: true,
      render: (r) => formatDate(r.billDate),
    },
    {
      key: 'supplierName',
      label: 'Supplier',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.supplierName}</p>
          <p className="text-xs text-slate-500 font-mono-num">
            {r.supplierGstin || 'Unregistered'} · {r.supplierState}
          </p>
        </div>
      ),
    },
    {
      key: 'taxableAmount',
      label: 'Taxable',
      align: 'right',
      sortable: true,
      render: (r) => formatCurrency(r.taxableAmount),
    },
    {
      key: 'totalTax',
      label: 'Input GST',
      align: 'right',
      sortable: true,
      render: (r) => formatCurrency(r.totalTax),
    },
    {
      key: 'grandTotal',
      label: 'Bill Total',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span>,
    },
    {
      key: 'balanceDue',
      label: 'Balance Due',
      align: 'right',
      sortable: true,
      render: (r) => (
        <span className={r.balanceDue > 0 ? 'text-amber-700 font-semibold' : 'text-slate-500'}>
          {formatCurrency(r.balanceDue)}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.paymentStatus} />,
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
            onClick={() => setViewBill(r)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
            title="View Bill Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          {r.status !== 'Cancelled' && r.balanceDue > 0 && (
            <button
              type="button"
              onClick={() => openPayModal(r)}
              className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600"
              title="Record Supplier Payment"
            >
              <CreditCard className="w-4 h-4" />
            </button>
          )}
          {r.status !== 'Cancelled' && (
            <button
              type="button"
              onClick={() => setCancelTarget(r)}
              className="p-1.5 rounded hover:bg-red-50 text-red-600"
              title="Cancel Bill"
            >
              <Ban className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Purchase Bills"
        description="Record vendor tax invoices, track Input Tax Credit (ITC), and settle accounts payable"
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Purchase', to: '/purchase' },
          { label: 'Purchase Bills' },
        ]}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            <span>Record Purchase Bill</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={filteredBills}
        searchPlaceholder="Search bill #, supplier name or GSTIN..."
        searchKeys={['billNumber', 'supplierName', 'supplierGstin', 'supplierState']}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            {['All', 'Paid', 'Partially Paid', 'Unpaid', 'Cancelled'].map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>
        }
        onExportCSV={(rows) =>
          exportToCSV(
            'purchase_bills',
            ['Bill Number', 'Date', 'Due Date', 'Supplier', 'GSTIN', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total', 'Paid', 'Due', 'Status'],
            rows.map((r) => [
              r.billNumber,
              r.billDate,
              r.dueDate,
              r.supplierName,
              r.supplierGstin,
              r.taxableAmount,
              r.cgst,
              r.sgst,
              r.igst,
              r.grandTotal,
              r.amountPaid,
              r.balanceDue,
              r.paymentStatus,
            ])
          )
        }
      />

      {/* Create Purchase Bill Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Record Purchase Bill"
        subtitle="Automatically posts Purchases, Input GST, and Accounts Payable double-entry and updates inventory"
        size="xl"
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
              form="purchase-bill-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Purchase Bill
            </button>
          </>
        }
      >
        <form id="purchase-bill-form" onSubmit={handleSaveBill} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Supplier *</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                required
              >
                <option value="">-- Select Supplier --</option>
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.state})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Supplier Bill # *
              </label>
              <input
                type="text"
                value={billNumber}
                onChange={(e) => setBillNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bill Date *</label>
              <input
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2 flex items-end">
              <div className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-center justify-between">
                <span>
                  Supply Type:{' '}
                  <strong className="text-slate-900">
                    {liveCalc.isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}
                  </strong>
                </span>
                <span className="font-mono-num">
                  Supplier GSTIN: {selectedSupplier?.gstin || 'Unregistered'}
                </span>
              </div>
            </div>
          </div>

          {/* Items table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Purchased Items</span>
              <button
                type="button"
                onClick={addLineRow}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item Row</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-2.5 py-2 text-left">Product</th>
                    <th className="px-2.5 py-2 text-left w-24">HSN</th>
                    <th className="px-2.5 py-2 text-right w-20">Qty</th>
                    <th className="px-2.5 py-2 text-right w-28">Cost Rate</th>
                    <th className="px-2.5 py-2 text-right w-20">GST %</th>
                    <th className="px-2.5 py-2 text-right w-28">Line Total</th>
                    <th className="px-2 py-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {liveCalc.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-2.5 py-2">
                        <select
                          value={item.productId}
                          onChange={(e) => handleProductPick(idx, e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white"
                        >
                          {state.products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2.5 py-2">
                        <input
                          type="text"
                          value={item.hsnSac}
                          onChange={(e) => updateRow(idx, 'hsnSac', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded font-mono-num"
                        />
                      </td>
                      <td className="px-2.5 py-2">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateRow(idx, 'quantity', Number(e.target.value))}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                        />
                      </td>
                      <td className="px-2.5 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.rate}
                          onChange={(e) => updateRow(idx, 'rate', Number(e.target.value))}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                        />
                      </td>
                      <td className="px-2.5 py-2">
                        <select
                          value={item.gstRate}
                          onChange={(e) => updateRow(idx, 'gstRate', Number(e.target.value))}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white text-right font-mono-num"
                        >
                          {[0, 5, 12, 18, 28].map((r) => (
                            <option key={r} value={r}>
                              {r}%
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2.5 py-2 text-right font-semibold font-mono-num">
                        {formatCurrency(item.total)}
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeLineRow(idx)}
                          disabled={rawItems.length <= 1}
                          className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Supplier challan reference or remarks..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Taxable Value</span>
                <span className="font-mono-num font-medium">{formatCurrency(liveCalc.taxableAmount)}</span>
              </div>
              {liveCalc.isInterState ? (
                <div className="flex justify-between">
                  <span className="text-slate-600">Input IGST</span>
                  <span className="font-mono-num font-medium">{formatCurrency(liveCalc.igst)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Input CGST</span>
                    <span className="font-mono-num font-medium">{formatCurrency(liveCalc.cgst)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Input SGST</span>
                    <span className="font-mono-num font-medium">{formatCurrency(liveCalc.sgst)}</span>
                  </div>
                </>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-slate-900">
                <span>Grand Total</span>
                <span className="font-mono-num">{formatCurrency(liveCalc.grandTotal)}</span>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* View Purchase Bill Modal */}
      <Modal
        open={Boolean(viewBill)}
        onClose={() => setViewBill(null)}
        title={`Purchase Bill ${viewBill?.billNumber || ''}`}
        subtitle={viewBill ? `${viewBill.supplierName} · ${formatDate(viewBill.billDate)}` : ''}
        size="lg"
      >
        {viewBill && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div>
                <span className="text-slate-500 block">Supplier GSTIN</span>
                <span className="font-semibold font-mono-num">{viewBill.supplierGstin || 'Unregistered'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Supplier State</span>
                <span className="font-semibold">{viewBill.supplierState}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Payment Status</span>
                <div className="mt-0.5"><StatusBadge status={viewBill.paymentStatus} /></div>
              </div>
              <div>
                <span className="text-slate-500 block">Balance Due</span>
                <span className="font-semibold font-mono-num text-amber-700">
                  {formatCurrency(viewBill.balanceDue)}
                </span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Item</th>
                    <th className="px-3 py-2 text-left">HSN</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                    <th className="px-3 py-2 text-right">Taxable</th>
                    <th className="px-3 py-2 text-right">GST</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(viewBill.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-medium text-slate-800">{it.name}</td>
                      <td className="px-3 py-2 font-mono-num">{it.hsnSac}</td>
                      <td className="px-3 py-2 text-right font-mono-num">{it.quantity} {it.unit}</td>
                      <td className="px-3 py-2 text-right font-mono-num">{formatCurrency(it.rate)}</td>
                      <td className="px-3 py-2 text-right font-mono-num">{formatCurrency(it.taxableValue)}</td>
                      <td className="px-3 py-2 text-right font-mono-num">
                        {formatCurrency((it.cgst || 0) + (it.sgst || 0) + (it.igst || 0))} ({it.gstRate}%)
                      </td>
                      <td className="px-3 py-2 text-right font-semibold font-mono-num">{formatCurrency(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <div className="w-full max-w-xs space-y-1 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-600">Taxable Amount</span>
                  <span className="font-mono-num">{formatCurrency(viewBill.taxableAmount)}</span>
                </div>
                {viewBill.isInterState ? (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Input IGST</span>
                    <span className="font-mono-num">{formatCurrency(viewBill.igst)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Input CGST</span>
                      <span className="font-mono-num">{formatCurrency(viewBill.cgst)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Input SGST</span>
                      <span className="font-mono-num">{formatCurrency(viewBill.sgst)}</span>
                    </div>
                  </>
                )}
                <div className="pt-1.5 border-t border-slate-200 flex justify-between text-sm font-bold">
                  <span>Grand Total</span>
                  <span className="font-mono-num">{formatCurrency(viewBill.grandTotal)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Record Supplier Payment Modal */}
      <Modal
        open={Boolean(payBill)}
        onClose={() => setPayBill(null)}
        title="Record Supplier Payment"
        subtitle={payBill ? `Bill ${payBill.billNumber} · ${payBill.supplierName}` : ''}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPayBill(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="pay-bill-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Record Payment
            </button>
          </>
        }
      >
        <form id="pay-bill-form" onSubmit={handleSavePayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Date *</label>
              <input
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode</label>
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {state.businessProfile.paymentModes.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            {payMode !== 'Cash' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Paid From Bank</label>
                <select
                  value={payBankId}
                  onChange={(e) => setPayBankId(e.target.value)}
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
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="e.g. HDFC-UTR-99412"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </form>
      </Modal>

      <ConfirmationModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelPurchaseBill(cancelTarget.id)}
        title="Cancel Purchase Bill"
        message={`Cancel Purchase Bill ${cancelTarget?.billNumber}? This will reverse its accounting entry and Input GST credit.`}
        confirmLabel="Yes, Cancel Bill"
      />
    </div>
  );
}
