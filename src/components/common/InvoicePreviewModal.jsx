import React from 'react';
import { Download, Printer } from 'lucide-react';
import Modal from './Modal';
import { useApp } from '../../context/AppContext';
import {
  amountInWords,
  formatCurrency,
  formatDate,
  printElementById,
} from '../../utils/formatters';

export default function InvoicePreviewModal({
  open,
  onClose,
  documentData,
  documentTitle = 'TAX INVOICE',
}) {
  const { state } = useApp();
  const { businessProfile, bankAccounts } = state;
  const defaultBank = bankAccounts.find((b) => b.isDefault) || bankAccounts[0];

  if (!documentData) return null;

  const docNumber =
    documentData.invoiceNumber ||
    documentData.quotationNumber ||
    documentData.orderNumber ||
    documentData.proformaNumber ||
    documentData.noteNumber ||
    documentData.returnNumber;

  const docDate = documentData.invoiceDate || documentData.date;

  const handlePrint = () => {
    printElementById('printable-gst-invoice', `${documentTitle} - ${docNumber}`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${documentTitle} Preview — ${docNumber}`}
      subtitle="Print-ready GST compliant document layout (Demo Prototype)"
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </>
      }
    >
      <div
        id="printable-gst-invoice"
        className="bg-white border border-slate-300 rounded-lg p-6 text-slate-900 text-xs space-y-5"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-4 border-b border-slate-300">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-lg bg-blue-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
              ST
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{businessProfile.name}</h2>
              <p className="text-slate-600">
                {businessProfile.address}, {businessProfile.city}, {businessProfile.state} -{' '}
                {businessProfile.pinCode}
              </p>
              <p className="text-slate-600 mt-0.5">
                GSTIN: <span className="font-mono-num font-semibold">{businessProfile.gstin}</span>{' '}
                (Demo) · PAN: <span className="font-mono-num">{businessProfile.pan}</span>
              </p>
              <p className="text-slate-500">
                Phone: {businessProfile.phone} · Email: {businessProfile.email}
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <div className="text-base font-bold text-blue-700 tracking-wide">{documentTitle}</div>
            <p className="text-slate-600 mt-1">
              Document No:{' '}
              <span className="font-mono-num font-semibold text-slate-900">{docNumber}</span>
            </p>
            <p className="text-slate-600">
              Date: <span className="font-mono-num">{formatDate(docDate)}</span>
            </p>
            {documentData.dueDate && (
              <p className="text-slate-600">
                Due Date: <span className="font-mono-num">{formatDate(documentData.dueDate)}</span>
              </p>
            )}
            <p className="text-slate-500 mt-0.5">
              Reverse Charge: {documentData.reverseCharge ? 'Yes' : 'No'}
            </p>
          </div>
        </div>

        {/* Party Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Billed To
            </p>
            <p className="text-sm font-semibold text-slate-900">{documentData.customerName}</p>
            {documentData.billingAddress && (
              <p className="text-slate-600 mt-0.5">{documentData.billingAddress}</p>
            )}
            <p className="text-slate-600 mt-0.5">
              GSTIN:{' '}
              <span className="font-mono-num font-medium">
                {documentData.customerGstin || 'Unregistered / Consumer'}
              </span>
            </p>
            <p className="text-slate-600">
              Place of Supply: {documentData.placeOfSupply || businessProfile.state}
              {documentData.placeOfSupplyCode ? ` (${documentData.placeOfSupplyCode})` : ''}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Shipping &amp; Dispatch Details
            </p>
            <p className="text-slate-600">
              {documentData.shippingAddress || documentData.billingAddress || 'Same as Billing Address'}
            </p>
            {documentData.poNumber && (
              <p className="text-slate-600 mt-1">PO Reference: {documentData.poNumber}</p>
            )}
            {documentData.transportDetails && (
              <p className="text-slate-600">
                Transporter: {documentData.transportDetails}
                {documentData.vehicleNumber ? ` (${documentData.vehicleNumber})` : ''}
              </p>
            )}
            {documentData.ewayBillNumber && (
              <p className="text-slate-600">E-Way Bill Ref: {documentData.ewayBillNumber}</p>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border border-slate-200 border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-300">
                <th className="p-2 text-left border-r border-slate-200">#</th>
                <th className="p-2 text-left border-r border-slate-200">Item &amp; Description</th>
                <th className="p-2 text-left border-r border-slate-200">HSN/SAC</th>
                <th className="p-2 text-right border-r border-slate-200">Qty</th>
                <th className="p-2 text-right border-r border-slate-200">Rate</th>
                <th className="p-2 text-right border-r border-slate-200">Disc.</th>
                <th className="p-2 text-right border-r border-slate-200">Taxable</th>
                {documentData.isInterState ? (
                  <th className="p-2 text-right border-r border-slate-200">IGST</th>
                ) : (
                  <>
                    <th className="p-2 text-right border-r border-slate-200">CGST</th>
                    <th className="p-2 text-right border-r border-slate-200">SGST</th>
                  </>
                )}
                <th className="p-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(documentData.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td className="p-2 border-r border-slate-200 tabular-nums">{idx + 1}</td>
                  <td className="p-2 border-r border-slate-200">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    {item.description && (
                      <div className="text-[11px] text-slate-500">{item.description}</div>
                    )}
                  </td>
                  <td className="p-2 border-r border-slate-200 font-mono-num">{item.hsnSac}</td>
                  <td className="p-2 border-r border-slate-200 text-right font-mono-num">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="p-2 border-r border-slate-200 text-right font-mono-num">
                    {formatCurrency(item.rate, false)}
                  </td>
                  <td className="p-2 border-r border-slate-200 text-right font-mono-num">
                    {formatCurrency(item.discountAmount || 0, false)}
                  </td>
                  <td className="p-2 border-r border-slate-200 text-right font-mono-num">
                    {formatCurrency(item.taxableValue, false)}
                  </td>
                  {documentData.isInterState ? (
                    <td className="p-2 border-r border-slate-200 text-right font-mono-num">
                      {formatCurrency(item.igst, false)}
                      <div className="text-[10px] text-slate-400">({item.gstRate}%)</div>
                    </td>
                  ) : (
                    <>
                      <td className="p-2 border-r border-slate-200 text-right font-mono-num">
                        {formatCurrency(item.cgst, false)}
                        <div className="text-[10px] text-slate-400">({item.gstRate / 2}%)</div>
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right font-mono-num">
                        {formatCurrency(item.sgst, false)}
                        <div className="text-[10px] text-slate-400">({item.gstRate / 2}%)</div>
                      </td>
                    </>
                  )}
                  <td className="p-2 text-right font-mono-num font-semibold">
                    {formatCurrency(item.total, false)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary & Words */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2">
          <div className="sm:col-span-7 space-y-3">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Amount in Words</p>
              <p className="font-medium text-slate-900 mt-0.5">
                {documentData.amountInWords || amountInWords(documentData.grandTotal)}
              </p>
            </div>
            {defaultBank && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <p className="text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Bank Account Details
                </p>
                <p className="text-slate-700">
                  {defaultBank.bankName} · A/c Name: {defaultBank.accountHolder}
                </p>
                <p className="text-slate-700 font-mono-num">
                  A/c No: {defaultBank.accountNumber} · IFSC: {defaultBank.ifsc} · {defaultBank.branch}
                </p>
              </div>
            )}
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase mb-0.5">
                Terms &amp; Conditions
              </p>
              <p className="text-slate-600 whitespace-pre-line">
                {documentData.terms || businessProfile.invoiceSettings.defaultTerms}
              </p>
            </div>
          </div>

          <div className="sm:col-span-5">
            <div className="border border-slate-200 rounded p-3 space-y-1.5 bg-slate-50/60">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-mono-num">{formatCurrency(documentData.subtotal)}</span>
              </div>
              {Number(documentData.totalDiscount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-mono-num">-{formatCurrency(documentData.totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between font-medium border-t border-slate-200 pt-1.5">
                <span>Taxable Value</span>
                <span className="font-mono-num">{formatCurrency(documentData.taxableAmount)}</span>
              </div>
              {documentData.isInterState ? (
                <div className="flex justify-between">
                  <span className="text-slate-600">IGST</span>
                  <span className="font-mono-num">{formatCurrency(documentData.igst)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600">CGST</span>
                    <span className="font-mono-num">{formatCurrency(documentData.cgst)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">SGST</span>
                    <span className="font-mono-num">{formatCurrency(documentData.sgst)}</span>
                  </div>
                </>
              )}
              {Number(documentData.additionalCharges) > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Additional Charges</span>
                  <span className="font-mono-num">
                    {formatCurrency(documentData.additionalCharges)}
                  </span>
                </div>
              )}
              {Number(documentData.roundOff) !== 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Round Off</span>
                  <span className="font-mono-num">{formatCurrency(documentData.roundOff)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-300 pt-2">
                <span>Grand Total</span>
                <span className="font-mono-num">{formatCurrency(documentData.grandTotal)}</span>
              </div>
            </div>

            <div className="mt-6 text-right pt-4 border-t border-dashed border-slate-300">
              <p className="font-semibold text-slate-800">For {businessProfile.name}</p>
              <p className="text-slate-400 mt-8">Authorized Signatory</p>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 text-center text-[11px] text-slate-400">
          Demo Prototype Document · Generated locally by ArthaBooks for demonstration purposes only (not filed on GSTN).
        </div>
      </div>
    </Modal>
  );
}
