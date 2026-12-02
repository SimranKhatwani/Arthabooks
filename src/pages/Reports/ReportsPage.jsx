import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { useApp } from '../../context/AppContext';
import { buildGSTR1Summary, buildGSTR3BSummary } from '../../utils/gstEngine';
import { SYSTEM_ACCOUNTS, computeCustomerSummary } from '../../utils/accountingEngine';
import {
  exportToCSV,
  formatCurrency,
  formatDate,
  printElementById,
  round2,
} from '../../utils/formatters';

const REPORT_GROUPS = [
  {
    group: 'Sales Reports',
    items: [
      { id: 'sales_register', label: 'Sales Register' },
      { id: 'customer_sales', label: 'Customer-wise Sales' },
      { id: 'product_sales', label: 'Product-wise Sales' },
      { id: 'sales_returns', label: 'Sales Return Report' },
    ],
  },
  {
    group: 'GST Reports',
    items: [
      { id: 'gst_summary', label: 'GSTR-1 & GSTR-3B Summary' },
      { id: 'hsn_sales', label: 'HSN / SAC Outward Summary' },
    ],
  },
  {
    group: 'Financial & Books',
    items: [
      { id: 'day_book', label: 'Day Book (All Vouchers)' },
      { id: 'cash_book', label: 'Cash Book' },
      { id: 'bank_book', label: 'Bank Book' },
      { id: 'trial_balance', label: 'Trial Balance Extract' },
    ],
  },
  {
    group: 'Receivables & Payments',
    items: [
      { id: 'ar_aging', label: 'Customer Aging (0-30 / 31-60 / 61-90 / 90+)' },
      { id: 'payment_collection', label: 'Payment Collection Register' },
      { id: 'overdue_invoices', label: 'Overdue Invoices Report' },
    ],
  },
  {
    group: 'Expense Reports',
    items: [
      { id: 'expense_summary', label: 'Category-wise Expense Summary' },
      { id: 'expense_register', label: 'Expense Voucher Register' },
    ],
  },
];

export default function ReportsPage() {
  const { state, journalEntries, financials } = useApp();
  const [selectedReport, setSelectedReport] = useState('sales_register');
  const [fromDate, setFromDate] = useState('2026-04-01');
  const [toDate, setToDate] = useState('2027-03-31');
  const [search, setSearch] = useState('');

  const inRange = (d) => {
    if (!d) return true;
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  };

  const reportData = useMemo(() => {
    const validInvoices = state.invoices.filter(
      (i) => i.invoiceStatus !== 'Draft' && i.invoiceStatus !== 'Cancelled' && inRange(i.invoiceDate)
    );

    switch (selectedReport) {
      case 'sales_register':
        return {
          title: 'Sales Register',
          headers: ['Invoice #', 'Date', 'Customer', 'GSTIN', 'Taxable', 'CGST', 'SGST', 'IGST', 'Grand Total', 'Status'],
          rows: validInvoices.map((i) => [
            i.invoiceNumber,
            formatDate(i.invoiceDate),
            i.customerName,
            i.customerGstin || 'Unregistered',
            formatCurrency(i.taxableAmount),
            formatCurrency(i.cgst),
            formatCurrency(i.sgst),
            formatCurrency(i.igst),
            formatCurrency(i.grandTotal),
            i.paymentStatus,
          ]),
        };

      case 'customer_sales': {
        const rows = state.customers.map((c) => {
          const sum = computeCustomerSummary(
            c,
            validInvoices,
            state.payments.filter((p) => inRange(p.date)),
            state.creditNotes.filter((cn) => inRange(cn.date)),
            state.debitNotes.filter((dn) => inRange(dn.date))
          );
          return [
            c.code,
            c.name,
            c.gstin || 'Unregistered',
            String(sum.invoiceCount),
            formatCurrency(sum.totalSales),
            formatCurrency(sum.totalReceived),
            formatCurrency(sum.outstanding),
          ];
        });
        return {
          title: 'Customer-wise Sales & Outstanding',
          headers: ['Code', 'Customer Name', 'GSTIN', 'Invoices', 'Total Sales', 'Received', 'Outstanding'],
          rows,
        };
      }

      case 'product_sales': {
        const map = new Map();
        validInvoices.forEach((inv) => {
          (inv.items || []).forEach((it) => {
            const cur = map.get(it.name) || { qty: 0, taxable: 0, tax: 0, total: 0, hsn: it.hsnSac };
            cur.qty += Number(it.quantity || 0);
            cur.taxable = round2(cur.taxable + Number(it.taxableValue || 0));
            cur.tax = round2(cur.tax + Number(it.cgst || 0) + Number(it.sgst || 0) + Number(it.igst || 0));
            cur.total = round2(cur.total + Number(it.total || 0));
            map.set(it.name, cur);
          });
        });
        return {
          title: 'Product & Service-wise Sales',
          headers: ['Item / Service', 'HSN/SAC', 'Qty Sold', 'Taxable Value', 'GST Amount', 'Total Revenue'],
          rows: Array.from(map.entries()).map(([name, v]) => [
            name,
            v.hsn,
            String(v.qty),
            formatCurrency(v.taxable),
            formatCurrency(v.tax),
            formatCurrency(v.total),
          ]),
        };
      }

      case 'sales_returns':
        return {
          title: 'Sales Return Report',
          headers: ['Return #', 'Date', 'Customer', 'Invoice #', 'Reason', 'Taxable', 'Total Credited'],
          rows: state.salesReturns
            .filter((r) => inRange(r.date))
            .map((r) => [
              r.returnNumber,
              formatDate(r.date),
              r.customerName,
              r.invoiceNumber,
              r.reason,
              formatCurrency(r.taxableAmount),
              formatCurrency(r.grandTotal),
            ]),
        };

      case 'gst_summary': {
        const g1 = buildGSTR1Summary({
          invoices: validInvoices,
          creditNotes: state.creditNotes.filter((c) => inRange(c.date)),
          debitNotes: state.debitNotes.filter((d) => inRange(d.date)),
          customers: state.customers,
        });
        const g3b = buildGSTR3BSummary({
          invoices: validInvoices,
          creditNotes: state.creditNotes.filter((c) => inRange(c.date)),
          debitNotes: state.debitNotes.filter((d) => inRange(d.date)),
          purchaseBills: state.purchaseBills.filter((b) => inRange(b.billDate)),
          purchaseReturns: state.purchaseReturns.filter((r) => inRange(r.date)),
          expenses: state.expenses.filter((e) => inRange(e.date)),
          customers: state.customers,
        });
        return {
          title: 'GSTR-1 & GSTR-3B Consolidated Summary (Demo)',
          headers: ['Section', 'CGST', 'SGST', 'IGST', 'Total Tax / Value'],
          rows: [
            ['Outward B2B Supplies (GSTR-1)', formatCurrency(g1.b2b.cgst), formatCurrency(g1.b2b.sgst), formatCurrency(g1.b2b.igst), formatCurrency(g1.b2b.totalTax)],
            ['Outward B2C Supplies (GSTR-1)', formatCurrency(g1.b2cOthers.cgst), formatCurrency(g1.b2cOthers.sgst), formatCurrency(g1.b2cOthers.igst), formatCurrency(g1.b2cOthers.totalTax)],
            ['Net Output Tax Liability', formatCurrency(g1.totals.cgst), formatCurrency(g1.totals.sgst), formatCurrency(g1.totals.igst), formatCurrency(g1.totals.totalTax)],
            ['Eligible Input Tax Credit (ITC)', formatCurrency(g3b.eligibleITC.cgst), formatCurrency(g3b.eligibleITC.sgst), formatCurrency(g3b.eligibleITC.igst), formatCurrency(g3b.eligibleITC.total)],
            ['Net GST Payable (Output - ITC)', formatCurrency(g3b.netTaxPayable.cgst), formatCurrency(g3b.netTaxPayable.sgst), formatCurrency(g3b.netTaxPayable.igst), formatCurrency(g3b.netTaxPayable.total)],
          ],
        };
      }

      case 'hsn_sales': {
        const g1 = buildGSTR1Summary({
          invoices: validInvoices,
          creditNotes: [],
          debitNotes: [],
          customers: state.customers,
        });
        return {
          title: 'HSN / SAC Summary (Outward)',
          headers: ['HSN/SAC', 'Description', 'UQC', 'Total Qty', 'Taxable Value', 'Total GST', 'Invoice Value'],
          rows: g1.hsnSummary.map((h) => [
            h.hsnSac,
            h.description,
            h.uqc,
            String(h.totalQty),
            formatCurrency(h.taxableValue),
            formatCurrency(h.totalTax),
            formatCurrency(h.totalValue),
          ]),
        };
      }

      case 'day_book':
        return {
          title: 'Day Book (All Accounting Vouchers)',
          headers: ['Date', 'Voucher #', 'Source', 'Narration', 'Total Dr/Cr'],
          rows: journalEntries
            .filter((j) => inRange(j.date))
            .map((j) => [
              formatDate(j.date),
              j.journalNumber,
              j.sourceType,
              j.narration,
              formatCurrency((j.lines || []).reduce((s, l) => s + Number(l.debit || 0), 0)),
            ]),
        };

      case 'cash_book': {
        const cashLedger = financials.ledgers.find((l) => l.id === SYSTEM_ACCOUNTS.CASH);
        return {
          title: 'Cash Book',
          headers: ['Date', 'Voucher #', 'Particulars', 'Receipt (Dr)', 'Payment (Cr)'],
          rows: (cashLedger?.transactions || [])
            .filter((t) => inRange(t.date))
            .map((t) => [
              formatDate(t.date),
              t.journalNumber,
              t.narration,
              t.debit > 0 ? formatCurrency(t.debit) : '—',
              t.credit > 0 ? formatCurrency(t.credit) : '—',
            ]),
        };
      }

      case 'bank_book': {
        const bankIds = new Set(state.bankAccounts.map((b) => b.id));
        const rows = [];
        journalEntries
          .filter((j) => inRange(j.date))
          .forEach((j) => {
            (j.lines || []).forEach((l) => {
              if (!bankIds.has(l.accountId)) return;
              const acc = state.bankAccounts.find((b) => b.id === l.accountId);
              rows.push([
                formatDate(j.date),
                j.journalNumber,
                acc?.bankName || l.accountId,
                j.narration,
                l.debit > 0 ? formatCurrency(l.debit) : '—',
                l.credit > 0 ? formatCurrency(l.credit) : '—',
              ]);
            });
          });
        return {
          title: 'Bank Book (All Bank Accounts)',
          headers: ['Date', 'Voucher #', 'Bank Account', 'Particulars', 'Deposit (Dr)', 'Withdrawal (Cr)'],
          rows,
        };
      }

      case 'trial_balance':
        return {
          title: 'Trial Balance Extract',
          headers: ['Code', 'Ledger Account', 'Category', 'Closing Dr', 'Closing Cr'],
          rows: financials.trialBalance.rows.map((r) => [
            r.code,
            r.name,
            r.category,
            r.closingDebit > 0 ? formatCurrency(r.closingDebit) : '—',
            r.closingCredit > 0 ? formatCurrency(r.closingCredit) : '—',
          ]),
        };

      case 'ar_aging': {
        const refDate = new Date('2026-12-01');
        const map = new Map();
        state.invoices
          .filter((i) => i.invoiceStatus === 'Finalized' && Number(i.balanceDue) > 0)
          .forEach((inv) => {
            const due = new Date(inv.dueDate || inv.invoiceDate);
            const days = Math.max(0, Math.floor((refDate - due) / 86400000));
            const cur = map.get(inv.customerName) || { b0: 0, b31: 0, b61: 0, b90: 0, total: 0 };
            const amt = Number(inv.balanceDue || 0);
            if (days <= 30) cur.b0 += amt;
            else if (days <= 60) cur.b31 += amt;
            else if (days <= 90) cur.b61 += amt;
            else cur.b90 += amt;
            cur.total += amt;
            map.set(inv.customerName, cur);
          });
        return {
          title: 'Accounts Receivable Aging Report (As of 01 Dec 2026)',
          headers: ['Customer', '0-30 Days', '31-60 Days', '61-90 Days', '90+ Days', 'Total Due'],
          rows: Array.from(map.entries()).map(([name, v]) => [
            name,
            formatCurrency(v.b0),
            formatCurrency(v.b31),
            formatCurrency(v.b61),
            formatCurrency(v.b90),
            formatCurrency(v.total),
          ]),
        };
      }

      case 'payment_collection':
        return {
          title: 'Payment Collection Register',
          headers: ['Receipt #', 'Date', 'Customer', 'Invoice #', 'Mode', 'Reference', 'Amount'],
          rows: state.payments
            .filter((p) => inRange(p.date))
            .map((p) => [
              p.receiptNumber,
              formatDate(p.date),
              p.customerName,
              p.invoiceNumber,
              p.paymentMode,
              p.reference || '—',
              formatCurrency(p.amount),
            ]),
        };

      case 'overdue_invoices':
        return {
          title: 'Overdue & Pending Invoices',
          headers: ['Invoice #', 'Due Date', 'Customer', 'Grand Total', 'Paid', 'Balance Due', 'Status'],
          rows: state.invoices
            .filter((i) => i.invoiceStatus === 'Finalized' && Number(i.balanceDue) > 0)
            .map((i) => [
              i.invoiceNumber,
              formatDate(i.dueDate),
              i.customerName,
              formatCurrency(i.grandTotal),
              formatCurrency(i.amountPaid),
              formatCurrency(i.balanceDue),
              i.paymentStatus,
            ]),
        };

      case 'expense_summary': {
        const map = new Map();
        state.expenses
          .filter((e) => e.status !== 'Cancelled' && inRange(e.date))
          .forEach((e) => {
            const cur = map.get(e.category) || { count: 0, taxable: 0, gst: 0, total: 0 };
            cur.count += 1;
            cur.taxable = round2(cur.taxable + Number(e.taxableValue || 0));
            cur.gst = round2(cur.gst + Number(e.gstAmount || 0));
            cur.total = round2(cur.total + Number(e.amount || 0));
            map.set(e.category, cur);
          });
        return {
          title: 'Category-wise Expense Summary',
          headers: ['Expense Category', 'Vouchers', 'Taxable Value', 'Input GST', 'Total Spend'],
          rows: Array.from(map.entries()).map(([cat, v]) => [
            cat,
            String(v.count),
            formatCurrency(v.taxable),
            formatCurrency(v.gst),
            formatCurrency(v.total),
          ]),
        };
      }

      case 'expense_register':
      default:
        return {
          title: 'Expense Voucher Register',
          headers: ['Voucher #', 'Date', 'Category', 'Vendor', 'Taxable', 'GST', 'Total', 'ITC'],
          rows: state.expenses
            .filter((e) => e.status !== 'Cancelled' && inRange(e.date))
            .map((e) => [
              e.expenseNumber,
              formatDate(e.date),
              e.category,
              e.vendor,
              formatCurrency(e.taxableValue),
              formatCurrency(e.gstAmount),
              formatCurrency(e.amount),
              e.itcEligible ? 'Eligible' : 'No',
            ]),
        };
    }
  }, [selectedReport, fromDate, toDate, state, journalEntries, financials]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reportData.rows;
    return reportData.rows.filter((row) =>
      row.some((cell) => String(cell).toLowerCase().includes(q))
    );
  }, [reportData.rows, search]);

  return (
    <div>
      <PageHeader
        title="Reports Hub"
        description="Consolidated Sales, GST, Financial, Receivables, and Expense analytics with CSV & PDF export"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Reports' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => exportToCSV(selectedReport, reportData.headers, filteredRows)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => printElementById('reports-hub-print', reportData.title)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Printer className="w-4 h-4" />
              <span>Print / PDF</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Report Navigation */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-4">
            {REPORT_GROUPS.map((grp) => (
              <div key={grp.group}>
                <h3 className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  {grp.group}
                </h3>
                <div className="space-y-0.5">
                  {grp.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedReport(item.id)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                        selectedReport === item.id
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Report Content */}
        <div className="lg:col-span-9 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Filter Rows</label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search within report..."
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div id="reports-hub-print" className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">{reportData.title}</h2>
                <p className="text-xs text-slate-500">
                  {state.businessProfile.name} · Period: {formatDate(fromDate)} to {formatDate(toDate)}
                </p>
              </div>
              <span className="text-xs font-mono-num text-slate-500">
                {filteredRows.length} rows
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    {reportData.headers.map((h) => (
                      <th key={h} className="px-4 py-3 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={reportData.headers.length}
                        className="px-4 py-10 text-center text-slate-500"
                      >
                        No records match the selected date range and filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-2.5 text-slate-700 ${
                              String(cell).startsWith('₹') ? 'font-mono-num font-medium text-slate-900' : ''
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
