import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Printer } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { useApp } from '../../context/AppContext';
import { exportToCSV, formatCurrency, printElementById } from '../../utils/formatters';

export default function TrialBalancePage() {
  const { financials, state } = useApp();
  const tb = financials.trialBalance;
  const isBalanced = Math.abs(tb.totalClosingDebit - tb.totalClosingCredit) < 0.05;

  return (
    <div>
      <PageHeader
        title="Trial Balance"
        description={`Summary of all ledger opening balances, period activity, and closing balances · FY ${state.businessProfile.financialYear}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Accounting' },
          { label: 'Trial Balance' },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                exportToCSV(
                  'trial_balance',
                  ['Code', 'Ledger Account', 'Category', 'Opening Dr', 'Opening Cr', 'Period Dr', 'Period Cr', 'Closing Dr', 'Closing Cr'],
                  tb.rows.map((r) => [
                    r.code,
                    r.name,
                    r.category,
                    r.openingDebit,
                    r.openingCredit,
                    r.periodDebit,
                    r.periodCredit,
                    r.closingDebit,
                    r.closingCredit,
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => printElementById('trial-balance-print', 'Trial Balance')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Printer className="w-4 h-4" />
              <span>Print / PDF</span>
            </button>
          </>
        }
      />

      <div
        className={`mb-5 px-4 py-3 rounded-xl border flex items-center justify-between text-xs ${
          isBalanced
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}
      >
        <div className="flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {isBalanced
              ? 'Trial Balance is mathematically balanced (Total Closing Debits = Total Closing Credits).'
              : 'Trial Balance shows a minor rounding or opening variance.'}
          </span>
        </div>
        <span className="font-mono-num font-bold">
          {formatCurrency(tb.totalClosingDebit)} Dr / {formatCurrency(tb.totalClosingCredit)} Cr
        </span>
      </div>

      <div id="trial-balance-print" className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">{state.businessProfile.name}</h2>
            <p className="text-xs text-slate-500">
              Trial Balance for FY {state.businessProfile.financialYear}
            </p>
          </div>
          <span className="text-xs font-mono-num text-slate-500">
            GSTIN: {state.businessProfile.gstin}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-3.5 py-3">Code</th>
                <th className="px-3.5 py-3">Account Name</th>
                <th className="px-3.5 py-3">Category</th>
                <th className="px-3.5 py-3 text-right">Opening Dr</th>
                <th className="px-3.5 py-3 text-right">Opening Cr</th>
                <th className="px-3.5 py-3 text-right">Period Dr</th>
                <th className="px-3.5 py-3 text-right">Period Cr</th>
                <th className="px-3.5 py-3 text-right">Closing Dr</th>
                <th className="px-3.5 py-3 text-right">Closing Cr</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tb.rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2.5 font-mono-num text-slate-600">{r.code}</td>
                  <td className="px-3.5 py-2.5">
                    <Link
                      to={`/accounting/ledger?accountId=${r.id}`}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-500">{r.category}</td>
                  <td className="px-3.5 py-2.5 text-right font-mono-num">
                    {r.openingDebit > 0 ? formatCurrency(r.openingDebit) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-num">
                    {r.openingCredit > 0 ? formatCurrency(r.openingCredit) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-num">
                    {r.periodDebit > 0 ? formatCurrency(r.periodDebit) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-num">
                    {r.periodCredit > 0 ? formatCurrency(r.periodCredit) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-num font-semibold text-slate-900">
                    {r.closingDebit > 0 ? formatCurrency(r.closingDebit) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-num font-semibold text-slate-900">
                    {r.closingCredit > 0 ? formatCurrency(r.closingCredit) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-900">
              <tr>
                <td colSpan={3} className="px-3.5 py-3">
                  GRAND TOTAL
                </td>
                <td className="px-3.5 py-3 text-right font-mono-num">
                  {formatCurrency(tb.totalOpeningDebit)}
                </td>
                <td className="px-3.5 py-3 text-right font-mono-num">
                  {formatCurrency(tb.totalOpeningCredit)}
                </td>
                <td className="px-3.5 py-3 text-right font-mono-num">
                  {formatCurrency(tb.totalPeriodDebit)}
                </td>
                <td className="px-3.5 py-3 text-right font-mono-num">
                  {formatCurrency(tb.totalPeriodCredit)}
                </td>
                <td className="px-3.5 py-3 text-right font-mono-num text-blue-700">
                  {formatCurrency(tb.totalClosingDebit)}
                </td>
                <td className="px-3.5 py-3 text-right font-mono-num text-blue-700">
                  {formatCurrency(tb.totalClosingCredit)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
