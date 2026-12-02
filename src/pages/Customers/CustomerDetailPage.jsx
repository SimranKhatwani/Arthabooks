import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Edit, Printer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import QuickCustomerModal from '../../components/modals/QuickCustomerModal';
import { computeCustomerSummary } from '../../utils/accountingEngine';
import { exportToCSV, formatCurrency, formatDate, printElementById, round2 } from '../../utils/formatters';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'invoices', label: 'Sales Invoices' },
  { id: 'payments', label: 'Payments' },
  { id: 'creditnotes', label: 'Credit Notes' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'statements', label: 'Statements' },
];

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useApp();

  const [tab, setTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);

  const customer = state.customers.find((c) => c.id === id);

  const summary = useMemo(() => {
    if (!customer) return null;
    return computeCustomerSummary(
      customer,
      state.invoices,
      state.payments,
      state.creditNotes,
      state.debitNotes
    );
  }, [customer, state]);

  const custInvoices = useMemo(
    () => state.invoices.filter((i) => i.customerId === id),
    [state.invoices, id]
  );
  const custPayments = useMemo(
    () => state.payments.filter((p) => p.customerId === id),
    [state.payments, id]
  );
  const custCreditNotes = useMemo(
    () => state.creditNotes.filter((c) => c.customerId === id),
    [state.creditNotes, id]
  );

  // Chronological Party Ledger with running balance
  const ledgerRows = useMemo(() => {
    if (!customer) return [];
    const rows = [];
    if (Number(customer.openingBalance || 0) !== 0) {
      rows.push({
        id: 'opening',
        date: '2026-04-01',
        docNumber: 'OPENING',
        type: 'Opening Balance',
        debit: Number(customer.openingBalance || 0),
        credit: 0,
      });
    }
    custInvoices
      .filter((i) => i.invoiceStatus === 'Finalized')
      .forEach((i) => {
        rows.push({
          id: `inv_${i.id}`,
          date: i.invoiceDate,
          docNumber: i.invoiceNumber,
          type: 'Sales Invoice',
          debit: Number(i.grandTotal || 0),
          credit: 0,
        });
      });
    state.debitNotes
      .filter((d) => d.customerId === id && d.status !== 'Cancelled')
      .forEach((d) => {
        rows.push({
          id: `dn_${d.id}`,
          date: d.date,
          docNumber: d.noteNumber,
          type: 'Debit Note',
          debit: Number(d.grandTotal || 0),
          credit: 0,
        });
      });
    custPayments
      .filter((p) => p.status !== 'Cancelled')
      .forEach((p) => {
        rows.push({
          id: `pmt_${p.id}`,
          date: p.date,
          docNumber: p.receiptNumber,
          type: `Payment (${p.paymentMode})`,
          debit: 0,
          credit: Number(p.amount || 0),
        });
      });
    custCreditNotes
      .filter((c) => c.status !== 'Cancelled')
      .forEach((c) => {
        rows.push({
          id: `cn_${c.id}`,
          date: c.date,
          docNumber: c.noteNumber,
          type: 'Credit Note',
          debit: 0,
          credit: Number(c.grandTotal || 0),
        });
      });

    rows.sort((a, b) => new Date(a.date) - new Date(b.date));
    let running = 0;
    return rows.map((r) => {
      running = round2(running + r.debit - r.credit);
      return { ...r, balance: running };
    });
  }, [customer, custInvoices, custPayments, custCreditNotes, state.debitNotes, id]);

  if (!customer) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm font-semibold text-slate-800">Customer record not found</p>
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg"
        >
          Back to Customers
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={customer.name}
        description={`${customer.code} · GSTIN: ${customer.gstin || 'Unregistered'} (Demo) · ${customer.city}, ${customer.state}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Customers', to: '/customers' },
          { label: customer.name },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/customers')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Customers</span>
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit Customer</span>
            </button>
          </>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales"
          value={formatCurrency(summary.totalSales)}
          subtitle={`${summary.invoiceCount} finalized invoices`}
          accentColor="blue"
        />
        <StatCard
          title="Total Received"
          value={formatCurrency(summary.totalReceived)}
          subtitle={`${custPayments.length} payment receipts`}
          accentColor="green"
        />
        <StatCard
          title="Current Outstanding"
          value={formatCurrency(summary.outstanding)}
          subtitle={`Credit Limit: ${formatCurrency(customer.creditLimit)}`}
          accentColor={summary.outstanding > 0 ? 'amber' : 'green'}
        />
        <StatCard
          title="Overdue Amount"
          value={formatCurrency(summary.overdueAmount)}
          subtitle={`Terms: ${customer.paymentTerms}`}
          accentColor={summary.overdueAmount > 0 ? 'red' : 'slate'}
        />
      </div>

      {/* Tabs Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 pt-3 border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900 pb-1 border-b border-slate-100">
                  Contact &amp; Compliance Profile
                </h3>
                <div className="flex justify-between">
                  <span className="text-slate-500">Contact Person</span>
                  <span className="font-medium text-slate-900">{customer.contactPerson || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mobile</span>
                  <span className="font-mono-num">{customer.mobile}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Email</span>
                  <span>{customer.email || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">GST Registration</span>
                  <span>{customer.gstRegistrationType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">GSTIN (Demo)</span>
                  <span className="font-mono-num font-semibold">{customer.gstin || 'Unregistered'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PAN</span>
                  <span className="font-mono-num">{customer.pan || '—'}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900 pb-1 border-b border-slate-100">
                  Addresses &amp; Credit Terms
                </h3>
                <div>
                  <span className="text-slate-500 block">Billing Address</span>
                  <span className="text-slate-800">
                    {customer.billingAddress}, {customer.city}, {customer.state} - {customer.pinCode}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Shipping Address</span>
                  <span className="text-slate-800">
                    {customer.shippingAddress || customer.billingAddress}, {customer.city},{' '}
                    {customer.state}
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-slate-500">Opening Balance</span>
                  <span className="font-mono-num">{formatCurrency(customer.openingBalance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Credit Limit / Terms</span>
                  <span className="font-mono-num">
                    {formatCurrency(customer.creditLimit)} · {customer.paymentTerms}
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 'invoices' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-2.5">Invoice #</th>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5 text-right">Total</th>
                    <th className="p-2.5 text-right">Paid</th>
                    <th className="p-2.5 text-right">Balance Due</th>
                    <th className="p-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="p-2.5 font-mono-num font-semibold text-blue-700">
                        {inv.invoiceNumber}
                      </td>
                      <td className="p-2.5">{formatDate(inv.invoiceDate)}</td>
                      <td className="p-2.5 text-right font-mono-num">
                        {formatCurrency(inv.grandTotal)}
                      </td>
                      <td className="p-2.5 text-right font-mono-num text-emerald-700">
                        {formatCurrency(inv.amountPaid)}
                      </td>
                      <td className="p-2.5 text-right font-mono-num text-red-600">
                        {formatCurrency(inv.balanceDue)}
                      </td>
                      <td className="p-2.5 text-right">
                        <StatusBadge status={inv.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                  {custInvoices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-500">
                        No invoices for this customer yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'payments' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-2.5">Receipt #</th>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Invoice #</th>
                    <th className="p-2.5">Mode</th>
                    <th className="p-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="p-2.5 font-mono-num font-semibold text-emerald-700">
                        {p.receiptNumber}
                      </td>
                      <td className="p-2.5">{formatDate(p.date)}</td>
                      <td className="p-2.5 font-mono-num">{p.invoiceNumber}</td>
                      <td className="p-2.5">{p.paymentMode}</td>
                      <td className="p-2.5 text-right font-mono-num font-semibold">
                        {formatCurrency(p.amount)}
                      </td>
                    </tr>
                  ))}
                  {custPayments.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-500">
                        No payments recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'creditnotes' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-2.5">Credit Note #</th>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Invoice #</th>
                    <th className="p-2.5">Reason</th>
                    <th className="p-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custCreditNotes.map((cn) => (
                    <tr key={cn.id}>
                      <td className="p-2.5 font-mono-num font-semibold text-blue-700">
                        {cn.noteNumber}
                      </td>
                      <td className="p-2.5">{formatDate(cn.date)}</td>
                      <td className="p-2.5 font-mono-num">{cn.invoiceNumber}</td>
                      <td className="p-2.5">{cn.reason}</td>
                      <td className="p-2.5 text-right font-mono-num font-semibold">
                        {formatCurrency(cn.grandTotal)}
                      </td>
                    </tr>
                  ))}
                  {custCreditNotes.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-500">
                        No credit notes issued.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {(tab === 'ledger' || tab === 'statements') && (
            <div className="space-y-4">
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportToCSV(
                      `statement_${customer.code}`,
                      ['Date', 'Document #', 'Particulars', 'Debit', 'Credit', 'Balance'],
                      ledgerRows.map((r) => [r.date, r.docNumber, r.type, r.debit, r.credit, r.balance])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Statement CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printElementById('customer-statement-print', `Statement - ${customer.name}`)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF Statement</span>
                </button>
              </div>

              <div id="customer-statement-print" className="overflow-x-auto">
                <div className="mb-3 hidden print:block">
                  <h3 className="text-base font-bold">{state.businessProfile.name}</h3>
                  <p className="text-xs">Customer Statement of Account: {customer.name}</p>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Document #</th>
                      <th className="p-2.5">Particulars</th>
                      <th className="p-2.5 text-right">Debit (Dr)</th>
                      <th className="p-2.5 text-right">Credit (Cr)</th>
                      <th className="p-2.5 text-right">Running Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgerRows.map((r) => (
                      <tr key={r.id}>
                        <td className="p-2.5">{formatDate(r.date)}</td>
                        <td className="p-2.5 font-mono-num font-medium">{r.docNumber}</td>
                        <td className="p-2.5">{r.type}</td>
                        <td className="p-2.5 text-right font-mono-num">
                          {r.debit > 0 ? formatCurrency(r.debit) : '—'}
                        </td>
                        <td className="p-2.5 text-right font-mono-num text-emerald-700">
                          {r.credit > 0 ? formatCurrency(r.credit) : '—'}
                        </td>
                        <td className="p-2.5 text-right font-mono-num font-semibold">
                          {formatCurrency(r.balance)} {r.balance >= 0 ? 'Dr' : 'Cr'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <QuickCustomerModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={customer}
      />
    </div>
  );
}
