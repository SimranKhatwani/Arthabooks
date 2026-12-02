import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Modal from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { calculateDocumentTotals } from '../../utils/gstEngine';
import { formatCurrency, getStateCode } from '../../utils/formatters';

export default function SalesDocumentFormModal({
  open,
  onClose,
  docType = 'Quotation', // 'Quotation' | 'SalesOrder' | 'Proforma'
  initialData = null,
  onSave,
}) {
  const { state, addToast } = useApp();

  const defaultNumber =
    docType === 'Quotation'
      ? `${state.businessProfile.invoiceSettings.quotationPrefix}${String(
          state.businessProfile.invoiceSettings.nextQuotationNumber
        ).padStart(4, '0')}`
      : docType === 'SalesOrder'
      ? `${state.businessProfile.invoiceSettings.salesOrderPrefix}${String(
          state.businessProfile.invoiceSettings.nextSalesOrderNumber
        ).padStart(4, '0')}`
      : `${state.businessProfile.invoiceSettings.proformaPrefix}${String(
          state.businessProfile.invoiceSettings.nextProformaNumber
        ).padStart(4, '0')}`;

  const statusOptions =
    docType === 'Quotation'
      ? ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired']
      : docType === 'SalesOrder'
      ? ['Draft', 'Confirmed', 'Pending Dispatch', 'Invoiced', 'Cancelled']
      : ['Draft', 'Sent', 'Accepted'];

  const [customerId, setCustomerId] = useState(state.customers[0]?.id || '');
  const [docNumber, setDocNumber] = useState(defaultNumber);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState(statusOptions[0]);
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setCustomerId(initialData.customerId);
      setDocNumber(
        initialData.quotationNumber ||
          initialData.orderNumber ||
          initialData.proformaNumber ||
          initialData.invoiceNumber
      );
      setDate(initialData.invoiceDate || initialData.date);
      setDueDate(initialData.validUntil || initialData.deliveryDate || initialData.dueDate);
      setStatus(initialData.status);
      setItems(initialData.items || []);
    } else {
      const p = state.products[0];
      setCustomerId(state.customers[0]?.id || '');
      setDocNumber(defaultNumber);
      setDate(new Date().toISOString().slice(0, 10));
      setDueDate(new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
      setStatus(docType === 'SalesOrder' ? 'Confirmed' : 'Sent');
      setItems([
        {
          productId: p?.id || '',
          name: p?.name || '',
          description: p?.description || '',
          hsnSac: p?.hsnSac || '8471',
          unit: p?.unit || 'NOS',
          quantity: 1,
          rate: p?.sellingPrice || 0,
          discountPercent: 0,
          gstRate: p?.gstRate ?? 18,
          cessRate: 0,
        },
      ]);
    }
  }, [open, initialData, docType]);

  const customer = state.customers.find((c) => c.id === customerId);

  const totals = useMemo(
    () =>
      calculateDocumentTotals({
        items,
        supplierState: state.businessProfile.state || 'Rajasthan',
        placeOfSupply: customer?.state || 'Rajasthan',
      }),
    [items, customer, state.businessProfile.state]
  );

  const handleProductPick = (idx, pid) => {
    const p = state.products.find((x) => x.id === pid);
    if (!p) return;
    setItems((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              productId: p.id,
              name: p.name,
              description: p.description || '',
              hsnSac: p.hsnSac,
              unit: p.unit,
              rate: p.sellingPrice,
              gstRate: p.gstRate,
            }
          : row
      )
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!customer) {
      addToast('Select a customer', 'error');
      return;
    }
    if (items.some((i) => Number(i.quantity) <= 0)) {
      addToast('Quantity must be greater than zero', 'error');
      return;
    }

    const base = {
      id: initialData?.id,
      invoiceNumber: docNumber,
      quotationNumber: docType === 'Quotation' ? docNumber : undefined,
      orderNumber: docType === 'SalesOrder' ? docNumber : undefined,
      proformaNumber: docType === 'Proforma' ? docNumber : undefined,
      invoiceDate: date,
      dueDate,
      validUntil: docType === 'Quotation' ? dueDate : undefined,
      deliveryDate: docType === 'SalesOrder' ? dueDate : undefined,
      customerId: customer.id,
      customerName: customer.name,
      customerGstin: customer.gstin || '',
      billingAddress: `${customer.billingAddress}, ${customer.city}, ${customer.state}`,
      placeOfSupply: customer.state,
      placeOfSupplyCode: getStateCode(customer.state),
      isInterState: totals.isInterState,
      items: totals.items,
      subtotal: totals.subtotal,
      totalDiscount: totals.totalDiscount,
      taxableAmount: totals.taxableAmount,
      cgst: totals.cgst,
      sgst: totals.sgst,
      igst: totals.igst,
      totalTax: totals.totalTax,
      roundOff: totals.roundOff,
      grandTotal: totals.grandTotal,
      amountInWords: totals.amountInWords,
      status,
    };

    onSave(base);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${initialData ? 'Edit' : 'Create'} ${
        docType === 'SalesOrder' ? 'Sales Order' : docType === 'Proforma' ? 'Proforma Invoice' : 'Quotation'
      }`}
      size="xl"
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
            form="sales-doc-form"
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Save Document
          </button>
        </>
      }
    >
      <form id="sales-doc-form" onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Customer *</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.state})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document #</label>
            <input
              type="text"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {docType === 'Quotation' ? 'Valid Until' : 'Delivery / Due Date'}
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Items &amp; Pricing</span>
            <button
              type="button"
              onClick={() => {
                const p = state.products[0];
                setItems((prev) => [
                  ...prev,
                  {
                    productId: p?.id || '',
                    name: p?.name || '',
                    hsnSac: p?.hsnSac || '8471',
                    unit: p?.unit || 'NOS',
                    quantity: 1,
                    rate: p?.sellingPrice || 0,
                    discountPercent: 0,
                    gstRate: p?.gstRate ?? 18,
                  },
                ]);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Row</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="p-2 text-left">Item</th>
                  <th className="p-2 text-right w-20">Qty</th>
                  <th className="p-2 text-right w-28">Rate (₹)</th>
                  <th className="p-2 text-right w-20">Disc %</th>
                  <th className="p-2 text-right w-20">GST %</th>
                  <th className="p-2 text-right w-28">Total</th>
                  <th className="p-2 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {totals.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-2">
                      <select
                        value={it.productId}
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
                    <td className="p-2">
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, quantity: Number(e.target.value) } : r
                            )
                          )
                        }
                        className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min="0"
                        value={it.rate}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, rate: Number(e.target.value) } : r
                            )
                          )
                        }
                        className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={it.discountPercent}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, discountPercent: Number(e.target.value) } : r
                            )
                          )
                        }
                        className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                      />
                    </td>
                    <td className="p-2 text-right font-mono-num">{it.gstRate}%</td>
                    <td className="p-2 text-right font-mono-num font-semibold">
                      {formatCurrency(it.total)}
                    </td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-red-600 disabled:opacity-30"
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

        <div className="flex flex-wrap justify-end gap-6 pt-2 text-xs">
          <div>
            <span className="text-slate-500">Taxable: </span>
            <span className="font-mono-num font-semibold">
              {formatCurrency(totals.taxableAmount)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">GST ({totals.isInterState ? 'IGST' : 'CGST+SGST'}): </span>
            <span className="font-mono-num font-semibold">{formatCurrency(totals.totalTax)}</span>
          </div>
          <div className="text-sm">
            <span className="text-slate-700 font-semibold">Grand Total: </span>
            <span className="font-mono-num font-bold text-blue-700">
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>
        </div>
      </form>
    </Modal>
  );
}
