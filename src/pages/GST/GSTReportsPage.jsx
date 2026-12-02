import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import { exportToCSV, formatCurrency, formatDate, round2 } from '../../utils/formatters';
import { buildGSTR1Summary, reconcileGSTR2B } from '../../utils/gstEngine';

const REPORT_TYPES = [
  { id: 'sales_reg', label: 'GST Sales Register' },
  { id: 'purchase_reg', label: 'GST Purchase Register' },
  { id: 'output_tax', label: 'Output Tax Report' },
  { id: 'itc_report', label: 'Input Tax Credit Report' },
  { id: 'hsn_summary', label: 'HSN / SAC Summary' },
  { id: 'rate_wise', label: 'Tax Rate-wise Summary' },
  { id: 'liability', label: 'GST Liability Summary' },
  { id: 'recon', label: 'GST Reconciliation Summary' },
];

export default function GSTReportsPage() {
  const { state } = useApp();
  const [reportType, setReportType] = useState('sales_reg');

  const gstr1 = useMemo(
    () =>
      buildGSTR1Summary({
        invoices: state.invoices,
        creditNotes: state.creditNotes,
        debitNotes: state.debitNotes,
        customers: state.customers,
      }),
    [state]
  );

  const finalizedSales = state.invoices.filter((i) => i.invoiceStatus === 'Finalized');
  const finalizedPurchases = state.purchaseBills.filter((b) => b.status === 'Finalized');

  const rateSummary = useMemo(() => {
    const map = new Map();
    finalizedSales.forEach((inv) => {
      (inv.items || []).forEach((it) => {
        const rate = Number(it.gstRate || 0);
        const cur = map.get(rate) || { rate: `${rate}%`, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
        cur.taxable = round2(cur.taxable + Number(it.taxableValue || 0));
        cur.cgst = round2(cur.cgst + Number(it.cgst || 0));
        cur.sgst = round2(cur.sgst + Number(it.sgst || 0));
        cur.igst = round2(cur.igst + Number(it.igst || 0));
        cur.totalTax = round2(cur.cgst + cur.sgst + cur.igst);
        map.set(rate, cur);
      });
    });
    return Array.from(map.values());
  }, [finalizedSales]);

  const { columns, rows, title } = useMemo(() => {
    if (reportType === 'sales_reg' || reportType === 'output_tax') {
      return {
        title: reportType === 'sales_reg' ? 'GST Sales Register' : 'Output Tax Report',
        columns: [
          { key: 'invoiceNumber', label: 'Invoice #' },
          { key: 'invoiceDate', label: 'Date', render: (r) => formatDate(r.invoiceDate) },
          { key: 'customerName', label: 'Customer' },
          { key: 'customerGstin', label: 'GSTIN', render: (r) => r.customerGstin || 'Unregistered' },
          { key: 'taxableAmount', label: 'Taxable', align: 'right', render: (r) => formatCurrency(r.taxableAmount) },
          { key: 'cgst', label: 'CGST', align: 'right', render: (r) => formatCurrency(r.cgst) },
          { key: 'sgst', label: 'SGST', align: 'right', render: (r) => formatCurrency(r.sgst) },
          { key: 'igst', label: 'IGST', align: 'right', render: (r) => formatCurrency(r.igst) },
          { key: 'grandTotal', label: 'Total', align: 'right', render: (r) => formatCurrency(r.grandTotal) },
        ],
        rows: finalizedSales,
      };
    }
    if (reportType === 'purchase_reg' || reportType === 'itc_report') {
      return {
        title: reportType === 'purchase_reg' ? 'GST Purchase Register' : 'Input Tax Credit Report',
        columns: [
          { key: 'billNumber', label: 'Bill #' },
          { key: 'billDate', label: 'Date', render: (r) => formatDate(r.billDate) },
          { key: 'supplierName', label: 'Supplier' },
          { key: 'supplierGstin', label: 'GSTIN' },
          { key: 'taxableAmount', label: 'Taxable', align: 'right', render: (r) => formatCurrency(r.taxableAmount) },
          { key: 'cgst', label: 'Input CGST', align: 'right', render: (r) => formatCurrency(r.cgst) },
          { key: 'sgst', label: 'Input SGST', align: 'right', render: (r) => formatCurrency(r.sgst) },
          { key: 'igst', label: 'Input IGST', align: 'right', render: (r) => formatCurrency(r.igst) },
          { key: 'grandTotal', label: 'Total', align: 'right', render: (r) => formatCurrency(r.grandTotal) },
        ],
        rows: finalizedPurchases,
      };
    }
    if (reportType === 'hsn_summary') {
      return {
        title: 'HSN / SAC Summary',
        columns: [
          { key: 'hsnSac', label: 'HSN/SAC' },
          { key: 'description', label: 'Description' },
          { key: 'uqc', label: 'Unit' },
          { key: 'totalQty', label: 'Qty', align: 'right' },
          { key: 'taxableValue', label: 'Taxable', align: 'right', render: (r) => formatCurrency(r.taxableValue) },
          { key: 'totalTax', label: 'Total GST', align: 'right', render: (r) => formatCurrency(r.totalTax) },
          { key: 'totalValue', label: 'Total Value', align: 'right', render: (r) => formatCurrency(r.totalValue) },
        ],
        rows: gstr1.hsnSummary,
      };
    }
    if (reportType === 'rate_wise') {
      return {
        title: 'Tax Rate-wise Summary',
        columns: [
          { key: 'rate', label: 'GST Slab' },
          { key: 'taxable', label: 'Taxable Value', align: 'right', render: (r) => formatCurrency(r.taxable) },
          { key: 'cgst', label: 'CGST', align: 'right', render: (r) => formatCurrency(r.cgst) },
          { key: 'sgst', label: 'SGST', align: 'right', render: (r) => formatCurrency(r.sgst) },
          { key: 'igst', label: 'IGST', align: 'right', render: (r) => formatCurrency(r.igst) },
          { key: 'totalTax', label: 'Total Tax', align: 'right', render: (r) => formatCurrency(r.totalTax) },
        ],
        rows: rateSummary,
      };
    }
    if (reportType === 'recon') {
      const recon = reconcileGSTR2B(state.purchaseBills, state.gstr2bPortalRecords);
      return {
        title: 'GST Reconciliation Report',
        columns: [
          { key: 'billNumber', label: 'Bill #' },
          { key: 'supplierName', label: 'Supplier' },
          { key: 'booksGst', label: 'Books GST', align: 'right', render: (r) => formatCurrency(r.booksGst) },
          { key: 'portalGst', label: '2B GST', align: 'right', render: (r) => formatCurrency(r.portalGst) },
          { key: 'difference', label: 'Difference', align: 'right', render: (r) => formatCurrency(r.difference) },
          { key: 'status', label: 'Status' },
        ],
        rows: recon,
      };
    }
    // GST Liability
    const outTax = round2(finalizedSales.reduce((s, i) => s + Number(i.totalTax || 0), 0));
    const inTax = round2(finalizedPurchases.reduce((s, b) => s + Number(b.totalTax || 0), 0));
    return {
      title: 'GST Liability Report',
      columns: [
        { key: 'head', label: 'Tax Head' },
        { key: 'output', label: 'Output Tax', align: 'right', render: (r) => formatCurrency(r.output) },
        { key: 'itc', label: 'Input Credit', align: 'right', render: (r) => formatCurrency(r.itc) },
        { key: 'net', label: 'Net Payable', align: 'right', render: (r) => formatCurrency(r.net) },
      ],
      rows: [
        {
          id: 'cgst',
          head: 'CGST',
          output: round2(finalizedSales.reduce((s, i) => s + Number(i.cgst || 0), 0)),
          itc: round2(finalizedPurchases.reduce((s, b) => s + Number(b.cgst || 0), 0)),
          net: Math.max(0, round2(finalizedSales.reduce((s, i) => s + Number(i.cgst || 0), 0) - finalizedPurchases.reduce((s, b) => s + Number(b.cgst || 0), 0))),
        },
        {
          id: 'sgst',
          head: 'SGST',
          output: round2(finalizedSales.reduce((s, i) => s + Number(i.sgst || 0), 0)),
          itc: round2(finalizedPurchases.reduce((s, b) => s + Number(b.sgst || 0), 0)),
          net: Math.max(0, round2(finalizedSales.reduce((s, i) => s + Number(i.sgst || 0), 0) - finalizedPurchases.reduce((s, b) => s + Number(b.sgst || 0), 0))),
        },
        {
          id: 'igst',
          head: 'IGST',
          output: round2(finalizedSales.reduce((s, i) => s + Number(i.igst || 0), 0)),
          itc: round2(finalizedPurchases.reduce((s, b) => s + Number(b.igst || 0), 0)),
          net: Math.max(0, round2(finalizedSales.reduce((s, i) => s + Number(i.igst || 0), 0) - finalizedPurchases.reduce((s, b) => s + Number(b.igst || 0), 0))),
        },
        { id: 'total', head: 'Total GST', output: outTax, itc: inTax, net: Math.max(0, round2(outTax - inTax)) },
      ],
    };
  }, [reportType, finalizedSales, finalizedPurchases, gstr1.hsnSummary, rateSummary, state]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="GST Registers &amp; Reports"
        description="Analyze sales & purchase GST registers, HSN summaries, rate-wise tax slabs, and net GST liability."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'GST & Taxation', to: '/gst' },
          { label: 'GST Reports' },
        ]}
      />

      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => setReportType(rt.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              reportType === rt.id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder={`Search ${title}...`}
        onExportCSV={(exportRows) =>
          exportToCSV(
            `gst_${reportType}`,
            columns.map((c) => c.label),
            exportRows.map((r) => columns.map((c) => r[c.key] ?? ''))
          )
        }
      />
    </div>
  );
}
