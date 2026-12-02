import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Eye,
  Plus,
  Printer,
  Save,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import InvoicePreviewModal from '../../components/common/InvoicePreviewModal';
import QuickCustomerModal from '../../components/modals/QuickCustomerModal';
import QuickProductModal from '../../components/modals/QuickProductModal';
import { calculateDocumentTotals } from '../../utils/gstEngine';
import { formatCurrency, getStateCode, INDIAN_STATES } from '../../utils/formatters';
import { isUniqueDocumentNumber, validateDateOrder } from '../../utils/validators';

export default function CreateEditInvoicePage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { state, saveInvoice, addToast } = useApp();

  const existing = id ? state.invoices.find((i) => i.id === id) : null;
  const fromQuotationId = searchParams.get('fromQuotation');
  const fromOrderId = searchParams.get('fromOrder');

  const defaultInvNumber = `${state.businessProfile.invoiceSettings.prefix}${String(
    state.businessProfile.invoiceSettings.nextNumber
  ).padStart(4, '0')}`;

  const [customerId, setCustomerId] = useState(state.customers[0]?.id || '');
  const [invoiceNumber, setInvoiceNumber] = useState(defaultInvNumber);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)
  );
  const [invoiceType, setInvoiceType] = useState('Tax Invoice');
  const [placeOfSupply, setPlaceOfSupply] = useState('Rajasthan');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('Net 15');
  const [reverseCharge, setReverseCharge] = useState(false);

  const [items, setItems] = useState([
    {
      productId: state.products[0]?.id || '',
      name: state.products[0]?.name || '',
      description: state.products[0]?.description || '',
      hsnSac: state.products[0]?.hsnSac || '8471',
      unit: state.products[0]?.unit || 'NOS',
      quantity: 1,
      rate: state.products[0]?.sellingPrice || 0,
      discountType: 'percent',
      discountPercent: 0,
      gstRate: state.products[0]?.gstRate ?? 18,
      cessRate: 0,
      taxInclusive: Boolean(state.products[0]?.taxInclusive),
    },
  ]);

  const [additionalCharges, setAdditionalCharges] = useState(0);
  const [autoRoundOff, setAutoRoundOff] = useState(true);
  const [notes, setNotes] = useState(state.businessProfile.invoiceSettings.defaultNotes);
  const [terms, setTerms] = useState(state.businessProfile.invoiceSettings.defaultTerms);
  const [transportDetails, setTransportDetails] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [ewayBillNumber, setEwayBillNumber] = useState('');

  const [previewDoc, setPreviewDoc] = useState(null);
  const [quickCustOpen, setQuickCustOpen] = useState(false);
  const [quickProdOpen, setQuickProdOpen] = useState(false);

  useEffect(() => {
    if (existing) {
      setCustomerId(existing.customerId);
      setInvoiceNumber(existing.invoiceNumber);
      setInvoiceDate(existing.invoiceDate);
      setDueDate(existing.dueDate);
      setInvoiceType(existing.invoiceType || 'Tax Invoice');
      setPlaceOfSupply(existing.placeOfSupply || 'Rajasthan');
      setReferenceNumber(existing.referenceNumber || '');
      setPoNumber(existing.poNumber || '');
      setPaymentTerms(existing.paymentTerms || 'Net 15');
      setReverseCharge(Boolean(existing.reverseCharge));
      setItems(existing.items || []);
      setAdditionalCharges(existing.additionalCharges || 0);
      setNotes(existing.notes || '');
      setTerms(existing.terms || '');
      setTransportDetails(existing.transportDetails || '');
      setVehicleNumber(existing.vehicleNumber || '');
      setEwayBillNumber(existing.ewayBillNumber || '');
    } else if (fromQuotationId) {
      const qt = state.quotations.find((q) => q.id === fromQuotationId);
      if (qt) {
        setCustomerId(qt.customerId);
        setPlaceOfSupply(qt.placeOfSupply || 'Rajasthan');
        setReferenceNumber(qt.quotationNumber);
        setItems(qt.items || []);
      }
    } else if (fromOrderId) {
      const so = state.salesOrders.find((s) => s.id === fromOrderId);
      if (so) {
        setCustomerId(so.customerId);
        setPlaceOfSupply(so.placeOfSupply || 'Rajasthan');
        setReferenceNumber(so.orderNumber);
        setItems(so.items || []);
      }
    }
  }, [existing, fromQuotationId, fromOrderId]);

  const selectedCustomer = useMemo(
    () => state.customers.find((c) => c.id === customerId),
    [state.customers, customerId]
  );

  const handleCustomerSelect = (cid) => {
    setCustomerId(cid);
    const c = state.customers.find((x) => x.id === cid);
    if (c) {
      setPlaceOfSupply(c.state || 'Rajasthan');
      setPaymentTerms(c.paymentTerms || 'Net 15');
    }
  };

  const handleProductChange = (idx, productId) => {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    setItems((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              productId: prod.id,
              name: prod.name,
              description: prod.description || '',
              hsnSac: prod.hsnSac,
              unit: prod.unit,
              rate: prod.sellingPrice,
              gstRate: prod.gstRate,
              taxInclusive: Boolean(prod.taxInclusive),
            }
          : row
      )
    );
  };

  const updateItemField = (idx, field, val) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const addLineItem = () => {
    const p = state.products[0];
    setItems((prev) => [
      ...prev,
      {
        productId: p?.id || '',
        name: p?.name || '',
        description: p?.description || '',
        hsnSac: p?.hsnSac || '8471',
        unit: p?.unit || 'NOS',
        quantity: 1,
        rate: p?.sellingPrice || 0,
        discountType: 'percent',
        discountPercent: 0,
        gstRate: p?.gstRate ?? 18,
        cessRate: 0,
        taxInclusive: Boolean(p?.taxInclusive),
      },
    ]);
  };

  const removeLineItem = (idx) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const totals = useMemo(
    () =>
      calculateDocumentTotals({
        items,
        supplierState: state.businessProfile.state || 'Rajasthan',
        placeOfSupply,
        additionalCharges,
        autoRoundOff,
      }),
    [items, state.businessProfile.state, placeOfSupply, additionalCharges, autoRoundOff]
  );

  const buildPayload = (status = 'Finalized') => ({
    id: existing?.id,
    invoiceNumber: invoiceNumber.trim(),
    invoiceDate,
    dueDate,
    customerId: selectedCustomer?.id || '',
    customerName: selectedCustomer?.name || '',
    customerGstin: selectedCustomer?.gstin || '',
    billingAddress: selectedCustomer
      ? `${selectedCustomer.billingAddress}, ${selectedCustomer.city}, ${selectedCustomer.state} - ${selectedCustomer.pinCode}`
      : '',
    shippingAddress: selectedCustomer
      ? `${selectedCustomer.shippingAddress || selectedCustomer.billingAddress}, ${selectedCustomer.city}, ${selectedCustomer.state} - ${selectedCustomer.pinCode}`
      : '',
    placeOfSupply,
    placeOfSupplyCode: getStateCode(placeOfSupply),
    customerMobile: selectedCustomer?.mobile || '',
    customerEmail: selectedCustomer?.email || '',
    invoiceType,
    referenceNumber,
    poNumber,
    paymentTerms,
    reverseCharge,
    isInterState: totals.isInterState,
    items: totals.items,
    subtotal: totals.subtotal,
    totalDiscount: totals.totalDiscount,
    taxableAmount: totals.taxableAmount,
    cgst: totals.cgst,
    sgst: totals.sgst,
    igst: totals.igst,
    cess: totals.cess,
    totalTax: totals.totalTax,
    additionalCharges: totals.additionalCharges,
    roundOff: totals.roundOff,
    grandTotal: totals.grandTotal,
    amountInWords: totals.amountInWords,
    invoiceStatus: status,
    notes,
    terms,
    transportDetails,
    vehicleNumber,
    ewayBillNumber,
  });

  const validateBeforeSave = () => {
    if (!selectedCustomer) {
      addToast('Please select a customer', 'error');
      return false;
    }
    if (!invoiceNumber.trim()) {
      addToast('Invoice number is required', 'error');
      return false;
    }
    if (!isUniqueDocumentNumber(state.invoices, 'invoiceNumber', invoiceNumber, existing?.id)) {
      addToast(`Invoice number "${invoiceNumber}" already exists`, 'error');
      return false;
    }
    if (!validateDateOrder(invoiceDate, dueDate)) {
      addToast('Due date cannot be earlier than invoice date', 'error');
      return false;
    }
    if (items.some((it) => Number(it.quantity) <= 0 || Number(it.rate) < 0)) {
      addToast('All items must have quantity > 0 and non-negative rate', 'error');
      return false;
    }
    return true;
  };

  const handleSave = (status = 'Finalized', action = 'navigate') => {
    if (!validateBeforeSave()) return;
    const payload = buildPayload(status);
    saveInvoice(payload);
    if (action === 'preview') {
      setPreviewDoc(payload);
    } else if (action === 'send') {
      addToast(`Demo invoice summary prepared for ${selectedCustomer.email || selectedCustomer.name}`, 'info');
      navigate('/sales/invoices');
    } else {
      navigate('/sales/invoices');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={existing ? `Edit Tax Invoice — ${existing.invoiceNumber}` : 'Create Sales Tax Invoice'}
        description="Structured GST invoice builder with automated CGST/SGST or IGST computation."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Invoices', to: '/sales/invoices' },
          { label: existing ? 'Edit' : 'New Invoice' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setPreviewDoc(buildPayload('Draft'))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <Eye className="w-4 h-4" />
            <span>Preview Invoice</span>
          </button>
        }
      />

      {/* Section A & B: Invoice Information + Customer Information */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
            A. Invoice Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-sm">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-700">Customer *</label>
                <button
                  type="button"
                  onClick={() => setQuickCustOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>Quick Add Customer</span>
                </button>
              </div>
              <select
                value={customerId}
                onChange={(e) => handleCustomerSelect(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
              >
                <option value="">-- Select Customer --</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.gstin ? `(${c.gstin})` : '(Unregistered)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Invoice Number *
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Invoice Date *</label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date *</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Invoice Type</label>
              <select
                value={invoiceType}
                onChange={(e) => setInvoiceType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Tax Invoice">Tax Invoice</option>
                <option value="Bill of Supply">Bill of Supply</option>
                <option value="Export">Export</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Place of Supply *
              </label>
              <select
                value={placeOfSupply}
                onChange={(e) => setPlaceOfSupply(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Terms</label>
              <select
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Due on Receipt">Due on Receipt</option>
                <option value="Net 7">Net 7</option>
                <option value="Net 15">Net 15</option>
                <option value="Net 30">Net 30</option>
                <option value="Net 45">Net 45</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PO Number</label>
              <input
                type="text"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                placeholder="Customer PO #"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reference #</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Quotation / SO ref"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reverseCharge}
                  onChange={(e) => setReverseCharge(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Reverse Charge Applicable</span>
              </label>
            </div>
          </div>
        </div>

        {/* Section B: Customer Details */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">B. Customer &amp; Tax Supply Details</h2>
            <span className="text-xs font-medium text-blue-700">
              {totals.isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}
            </span>
          </div>
          {selectedCustomer ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Customer Name</span>
                <span className="font-semibold text-slate-900">{selectedCustomer.name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">GSTIN (Demo)</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {selectedCustomer.gstin || 'Unregistered'}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 block">Billing Address</span>
                <span className="text-slate-700">
                  {selectedCustomer.billingAddress}, {selectedCustomer.city}, {selectedCustomer.state} -{' '}
                  {selectedCustomer.pinCode}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 block">Shipping Address</span>
                <span className="text-slate-700">
                  {selectedCustomer.shippingAddress || selectedCustomer.billingAddress},{' '}
                  {selectedCustomer.city}, {selectedCustomer.state}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">State &amp; Code</span>
                <span className="text-slate-700">
                  {selectedCustomer.state} ({getStateCode(selectedCustomer.state)})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Contact</span>
                <span className="text-slate-700">
                  {selectedCustomer.mobile} · {selectedCustomer.email}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-6 text-center">
              Select a customer to populate GSTIN and address details.
            </p>
          )}
        </div>
      </div>

      {/* Section C: Line Items Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">C. Product &amp; Service Line Items</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQuickProdOpen(true)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              + Quick Add Product
            </button>
            <button
              type="button"
              onClick={addLineItem}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Line Row</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 font-semibold">
                <th className="py-2 px-2 min-w-[200px]">Product / Service</th>
                <th className="py-2 px-2 w-24">HSN/SAC</th>
                <th className="py-2 px-2 w-16 text-right">Qty</th>
                <th className="py-2 px-2 w-24 text-right">Rate (₹)</th>
                <th className="py-2 px-2 w-20 text-right">Disc %</th>
                <th className="py-2 px-2 w-20 text-center">Tax Incl.</th>
                <th className="py-2 px-2 w-24 text-right">Taxable</th>
                <th className="py-2 px-2 w-20 text-right">GST %</th>
                {totals.isInterState ? (
                  <th className="py-2 px-2 w-24 text-right">IGST</th>
                ) : (
                  <>
                    <th className="py-2 px-2 w-20 text-right">CGST</th>
                    <th className="py-2 px-2 w-20 text-right">SGST</th>
                  </>
                )}
                <th className="py-2 px-2 w-24 text-right">Total</th>
                <th className="py-2 px-1 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {totals.items.map((row, idx) => (
                <tr key={idx} className="align-top">
                  <td className="py-2 px-2 space-y-1">
                    <select
                      value={row.productId}
                      onChange={(e) => handleProductChange(idx, e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white text-xs"
                    >
                      <option value="">-- Select Item --</option>
                      {state.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.productType})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={row.description || ''}
                      onChange={(e) => updateItemField(idx, 'description', e.target.value)}
                      placeholder="Line item description"
                      className="w-full px-2 py-1 border border-slate-200 rounded text-[11px] text-slate-600"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={row.hsnSac || ''}
                      onChange={(e) => updateItemField(idx, 'hsnSac', e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded font-mono-num"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={row.quantity}
                      onChange={(e) => updateItemField(idx, 'quantity', Number(e.target.value))}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.rate}
                      onChange={(e) => updateItemField(idx, 'rate', Number(e.target.value))}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={row.discountPercent}
                      onChange={(e) =>
                        updateItemField(idx, 'discountPercent', Number(e.target.value))
                      }
                      className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                    />
                  </td>
                  <td className="py-2 px-2 text-center pt-3">
                    <input
                      type="checkbox"
                      checked={Boolean(row.taxInclusive)}
                      onChange={(e) => updateItemField(idx, 'taxInclusive', e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </td>
                  <td className="py-2 px-2 text-right font-mono-num pt-3">
                    {formatCurrency(row.taxableValue, false)}
                  </td>
                  <td className="py-2 px-2">
                    <select
                      value={row.gstRate}
                      onChange={(e) => updateItemField(idx, 'gstRate', Number(e.target.value))}
                      className="w-full px-1.5 py-1.5 border border-slate-200 rounded bg-white font-mono-num text-right"
                    >
                      {state.gstRates.map((g) => (
                        <option key={g.id} value={g.rate}>
                          {g.rate}%
                        </option>
                      ))}
                    </select>
                  </td>
                  {totals.isInterState ? (
                    <td className="py-2 px-2 text-right font-mono-num pt-3">
                      {formatCurrency(row.igst, false)}
                    </td>
                  ) : (
                    <>
                      <td className="py-2 px-2 text-right font-mono-num pt-3">
                        {formatCurrency(row.cgst, false)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono-num pt-3">
                        {formatCurrency(row.sgst, false)}
                      </td>
                    </>
                  )}
                  <td className="py-2 px-2 text-right font-mono-num font-semibold text-slate-900 pt-3">
                    {formatCurrency(row.total, false)}
                  </td>
                  <td className="py-2 px-1 pt-2.5 text-center">
                    <button
                      type="button"
                      disabled={items.length <= 1}
                      onClick={() => removeLineItem(idx)}
                      className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                      title="Remove line"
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

      {/* Section D & E: Invoice Summary + Additional Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">E. Additional &amp; Logistics Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Transport / Courier</label>
              <input
                type="text"
                value={transportDetails}
                onChange={(e) => setTransportDetails(e.target.value)}
                placeholder="e.g. VRL Logistics"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Vehicle Number</label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                placeholder="RJ14GC4421"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">E-Way Bill Ref</label>
              <input
                type="text"
                value={ewayBillNumber}
                onChange={(e) => setEwayBillNumber(e.target.value)}
                placeholder="Optional ref"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Customer Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Terms &amp; Conditions</label>
              <textarea
                rows={3}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2 text-sm">
            <h2 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
              D. Tax &amp; Invoice Summary
            </h2>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-mono-num">{formatCurrency(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Total Discount</span>
              <span className="font-mono-num text-emerald-700">
                -{formatCurrency(totals.totalDiscount)}
              </span>
            </div>
            <div className="flex justify-between text-xs font-medium pt-1 border-t border-slate-100">
              <span className="text-slate-800">Taxable Value</span>
              <span className="font-mono-num">{formatCurrency(totals.taxableAmount)}</span>
            </div>
            {totals.isInterState ? (
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">IGST</span>
                <span className="font-mono-num">{formatCurrency(totals.igst)}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">CGST</span>
                  <span className="font-mono-num">{formatCurrency(totals.cgst)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">SGST</span>
                  <span className="font-mono-num">{formatCurrency(totals.sgst)}</span>
                </div>
              </>
            )}

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-600">Additional Charges (₹)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={additionalCharges}
                onChange={(e) => setAdditionalCharges(e.target.value)}
                className="w-28 px-2 py-1 border border-slate-200 rounded text-right font-mono-num"
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRoundOff}
                  onChange={(e) => setAutoRoundOff(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Auto Round-off</span>
              </label>
              <span className="font-mono-num">{formatCurrency(totals.roundOff)}</span>
            </div>

            <div className="flex justify-between items-baseline pt-3 border-t border-slate-200">
              <span className="text-base font-bold text-slate-900">Grand Total</span>
              <span className="text-xl font-bold text-blue-700 font-mono-num">
                {formatCurrency(totals.grandTotal)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">{totals.amountInWords}</p>
          </div>

          {/* Section F: Actions */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleSave('Draft')}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSave('Finalized', 'preview')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Save &amp; Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => handleSave('Finalized', 'send')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Save &amp; Send</span>
            </button>
            <button
              type="button"
              onClick={() => handleSave('Finalized')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Finalized Invoice</span>
            </button>
          </div>
        </div>
      </div>

      <InvoicePreviewModal
        open={Boolean(previewDoc)}
        onClose={() => {
          setPreviewDoc(null);
          if (previewDoc?.invoiceStatus === 'Finalized') {
            navigate('/sales/invoices');
          }
        }}
        documentData={previewDoc}
        documentTitle="TAX INVOICE"
      />

      <QuickCustomerModal
        open={quickCustOpen}
        onClose={() => setQuickCustOpen(false)}
        onSaved={(cid) => handleCustomerSelect(cid)}
      />

      <QuickProductModal
        open={quickProdOpen}
        onClose={() => setQuickProdOpen(false)}
        onSaved={(prod) => {
          if (prod) {
            setItems((prev) => [
              ...prev,
              {
                productId: prod.id,
                name: prod.name,
                description: prod.description || '',
                hsnSac: prod.hsnSac,
                unit: prod.unit,
                quantity: 1,
                rate: prod.sellingPrice,
                discountType: 'percent',
                discountPercent: 0,
                gstRate: prod.gstRate,
                cessRate: 0,
                taxInclusive: Boolean(prod.taxInclusive),
              },
            ]);
          }
        }}
      />
    </div>
  );
}
