import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { calculateDocumentTotals } from '../../utils/gstEngine';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function PurchaseOrdersPage() {
  const { state, savePurchaseOrder, savePurchaseBill, addToast } = useApp();
  const [formOpen, setFormOpen] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [supplierId, setSupplierId] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState('Approved');
  const [rawItems, setRawItems] = useState([]);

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

  const openCreate = () => {
    const firstSup = state.suppliers[0];
    const firstProd = state.products.find((p) => p.productType === 'Goods') || state.products[0];
    setEditingId(null);
    setSupplierId(firstSup?.id || '');
    setOrderNumber(`PO/26-27/${String(state.purchaseOrders.length + 1).padStart(3, '0')}`);
    setBillDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
    setStatus('Approved');
    setRawItems(
      firstProd
        ? [
            {
              productId: firstProd.id,
              name: firstProd.name,
              hsnSac: firstProd.hsnSac,
              unit: firstProd.unit,
              quantity: 2,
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

  const handleProductChange = (idx, prodId) => {
    const prod = state.products.find((p) => p.id === prodId);
    if (!prod) return;
    setRawItems((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              productId: prod.id,
              name: prod.name,
              hsnSac: prod.hsnSac,
              unit: prod.unit,
              rate: prod.purchasePrice || prod.sellingPrice || 0,
              gstRate: prod.gstRate,
            }
          : row
      )
    );
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!selectedSupplier || rawItems.length === 0) {
      addToast('Select a supplier and at least one item', 'error');
      return;
    }
    savePurchaseOrder({
      id: editingId,
      orderNumber: orderNumber.trim(),
      billNumber: orderNumber.trim(),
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
      status,
    });
    setFormOpen(false);
  };

  const handleConvertToBill = (po) => {
    const billNo = `PB-${po.orderNumber.replace('PO/', '')}`;
    savePurchaseBill({
      billNumber: billNo,
      billDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      supplierGstin: po.supplierGstin || '',
      supplierState: po.supplierState,
      isInterState: po.isInterState,
      items: po.items,
      subtotal: po.subtotal,
      totalDiscount: po.totalDiscount,
      taxableAmount: po.taxableAmount,
      cgst: po.cgst,
      sgst: po.sgst,
      igst: po.igst,
      totalTax: po.totalTax,
      roundOff: po.roundOff,
      grandTotal: po.grandTotal,
      status: 'Finalized',
      notes: `Converted from ${po.orderNumber}`,
    });
    savePurchaseOrder({ ...po, status: 'Billed' });
  };

  const columns = [
    {
      key: 'orderNumber',
      label: 'PO #',
      sortable: true,
      nowrap: true,
      render: (r) => <span className="font-semibold text-slate-900">{r.orderNumber}</span>,
    },
    {
      key: 'billDate',
      label: 'Order Date',
      sortable: true,
      nowrap: true,
      render: (r) => formatDate(r.billDate),
    },
    {
      key: 'dueDate',
      label: 'Expected Delivery',
      sortable: true,
      nowrap: true,
      render: (r) => formatDate(r.dueDate),
    },
    {
      key: 'supplierName',
      label: 'Supplier',
      sortable: true,
    },
    {
      key: 'grandTotal',
      label: 'Order Value',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      nowrap: true,
      render: (r) =>
        r.status !== 'Billed' && r.status !== 'Cancelled' ? (
          <button
            type="button"
            onClick={() => handleConvertToBill(r)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
          >
            <ArrowRightLeft className="w-3 h-3" />
            <span>Convert to Bill</span>
          </button>
        ) : (
          <span className="text-xs text-slate-400">Converted</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Purchase Orders"
        description="Issue procurement orders to vendors and convert approved orders directly into purchase bills"
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Purchase', to: '/purchase' },
          { label: 'Purchase Orders' },
        ]}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            <span>New Purchase Order</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.purchaseOrders}
        searchPlaceholder="Search PO number or supplier..."
        searchKeys={['orderNumber', 'supplierName', 'status']}
        onExportCSV={(rows) =>
          exportToCSV(
            'purchase_orders',
            ['PO Number', 'Date', 'Expected Delivery', 'Supplier', 'Taxable', 'GST', 'Total', 'Status'],
            rows.map((r) => [
              r.orderNumber,
              r.billDate,
              r.dueDate,
              r.supplierName,
              r.taxableAmount,
              r.totalTax,
              r.grandTotal,
              r.status,
            ])
          )
        }
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Create Purchase Order"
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
              form="po-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Purchase Order
            </button>
          </>
        }
      >
        <form id="po-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Supplier *</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                required
              >
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.state})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PO Number *</label>
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {['Draft', 'Sent', 'Approved'].map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Order Date *</label>
              <input
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expected Delivery</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Order Line Items</span>
              <button
                type="button"
                onClick={() => {
                  const p = state.products[0];
                  setRawItems((prev) => [
                    ...prev,
                    {
                      productId: p?.id || '',
                      name: p?.name || '',
                      hsnSac: p?.hsnSac || '8471',
                      unit: p?.unit || 'NOS',
                      quantity: 1,
                      rate: p?.purchasePrice || 0,
                      discountType: 'percent',
                      discountPercent: 0,
                      gstRate: p?.gstRate ?? 18,
                      cessRate: 0,
                    },
                  ]);
                }}
                className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left">Product</th>
                  <th className="px-3 py-2 text-right w-20">Qty</th>
                  <th className="px-3 py-2 text-right w-28">Unit Cost</th>
                  <th className="px-3 py-2 text-right w-28">Total (Incl. GST)</th>
                  <th className="px-2 py-2 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {liveCalc.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2">
                      <select
                        value={it.productId}
                        onChange={(e) => handleProductChange(idx, e.target.value)}
                        className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white"
                      >
                        {state.products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) =>
                          setRawItems((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, quantity: Number(e.target.value) } : r))
                          )
                        }
                        className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        value={it.rate}
                        onChange={(e) =>
                          setRawItems((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, rate: Number(e.target.value) } : r))
                          )
                        }
                        className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-semibold font-mono-num">
                      {formatCurrency(it.total)}
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        disabled={rawItems.length <= 1}
                        onClick={() => setRawItems((prev) => prev.filter((_, i) => i !== idx))}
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

          <div className="flex justify-end">
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm font-bold text-slate-900 font-mono-num">
              Order Grand Total: {formatCurrency(liveCalc.grandTotal)}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
