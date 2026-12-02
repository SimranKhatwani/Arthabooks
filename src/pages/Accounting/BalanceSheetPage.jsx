import React from 'react';
import { CheckCircle2, Download, Printer } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { useApp } from '../../context/AppContext';
import { exportToCSV, formatCurrency, printElementById } from '../../utils/formatters';

export default function BalanceSheetPage() {
  const { financials, state } = useApp();
  const bs = financials.balanceSheet;
  const isBalanced = Math.abs(bs.totalAssets - bs.totalLiabilitiesAndEquity) < 0.05;

  const exportRows = [
    ...bs.currentAssets.map((a) => ['Current Asset', a.code, a.name, a.netBalance]),
    ...bs.fixedAssets.map((a) => ['Fixed Asset', a.code, a.name, a.netBalance]),
    ['Total', '', 'Total Assets', bs.totalAssets],
    ...bs.currentLiabilities.map((a) => ['Current Liability', a.code, a.name, a.netBalance]),
    ...bs.longTermLiabilities.map((a) => ['Long Term Liability', a.code, a.name, a.netBalance]),
    ...bs.equityAccounts.map((a) => ['Capital / Equity', a.code, a.name, a.netBalance]),
    ['Equity', '', 'Current Year Net Profit', bs.currentYearProfit],
    ['Total', '', 'Total Liabilities & Equity', bs.totalLiabilitiesAndEquity],
  ];

  return (
    <div>
      <PageHeader
        title="Balance Sheet"
        description={`Statement of financial position as of FY ${state.businessProfile.financialYear}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Accounting' },
          { label: 'Balance Sheet' },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                exportToCSV('balance_sheet', ['Section', 'Code', 'Account', 'Amount'], exportRows)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => printElementById('balance-sheet-print', 'Balance Sheet')}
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
              ? 'Assets strictly equal Liabilities + Owner Equity + Current Year Net Profit.'
              : 'Assets vs Liabilities & Equity variance detected.'}
          </span>
        </div>
        <span className="font-mono-num font-bold">
          Assets: {formatCurrency(bs.totalAssets)} | L+E: {formatCurrency(bs.totalLiabilitiesAndEquity)}
        </span>
      </div>

      <div id="balance-sheet-print" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assets */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">ASSETS</h3>
            </div>
            <div className="p-5 space-y-5 text-sm">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Current Assets
                </h4>
                <div className="space-y-2">
                  {bs.currentAssets.map((acc) => (
                    <div key={acc.id} className="flex justify-between">
                      <span className="text-slate-700">
                        <span className="font-mono-num text-xs text-slate-400 mr-2">{acc.code}</span>
                        {acc.name}
                      </span>
                      <span className="font-mono-num font-medium">{formatCurrency(acc.netBalance)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-100 flex justify-between font-semibold">
                    <span>Total Current Assets</span>
                    <span className="font-mono-num">{formatCurrency(bs.totalCurrentAssets)}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Fixed Assets
                </h4>
                <div className="space-y-2">
                  {bs.fixedAssets.map((acc) => (
                    <div key={acc.id} className="flex justify-between">
                      <span className="text-slate-700">
                        <span className="font-mono-num text-xs text-slate-400 mr-2">{acc.code}</span>
                        {acc.name}
                      </span>
                      <span className="font-mono-num font-medium">{formatCurrency(acc.netBalance)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-100 flex justify-between font-semibold">
                    <span>Total Fixed Assets</span>
                    <span className="font-mono-num">{formatCurrency(bs.totalFixedAssets)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 py-4 bg-blue-50 border-t border-blue-200 flex justify-between text-base font-bold text-blue-950">
            <span>TOTAL ASSETS</span>
            <span className="font-mono-num">{formatCurrency(bs.totalAssets)}</span>
          </div>
        </div>

        {/* Liabilities & Equity */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">LIABILITIES & EQUITY</h3>
            </div>
            <div className="p-5 space-y-5 text-sm">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Current Liabilities
                </h4>
                <div className="space-y-2">
                  {bs.currentLiabilities.map((acc) => (
                    <div key={acc.id} className="flex justify-between">
                      <span className="text-slate-700">
                        <span className="font-mono-num text-xs text-slate-400 mr-2">{acc.code}</span>
                        {acc.name}
                      </span>
                      <span className="font-mono-num font-medium">{formatCurrency(acc.netBalance)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-100 flex justify-between font-semibold">
                    <span>Total Current Liabilities</span>
                    <span className="font-mono-num">{formatCurrency(bs.totalCurrentLiabilities)}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Long-Term Liabilities
                </h4>
                <div className="space-y-2">
                  {bs.longTermLiabilities.map((acc) => (
                    <div key={acc.id} className="flex justify-between">
                      <span className="text-slate-700">
                        <span className="font-mono-num text-xs text-slate-400 mr-2">{acc.code}</span>
                        {acc.name}
                      </span>
                      <span className="font-mono-num font-medium">{formatCurrency(acc.netBalance)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Capital & Retained Earnings
                </h4>
                <div className="space-y-2">
                  {bs.equityAccounts.map((acc) => (
                    <div key={acc.id} className="flex justify-between">
                      <span className="text-slate-700">
                        <span className="font-mono-num text-xs text-slate-400 mr-2">{acc.code}</span>
                        {acc.name}
                      </span>
                      <span className="font-mono-num font-medium">{formatCurrency(acc.netBalance)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Current Year Net Profit (P&L)</span>
                    <span className="font-mono-num">{formatCurrency(bs.currentYearProfit)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 py-4 bg-blue-50 border-t border-blue-200 flex justify-between text-base font-bold text-blue-950">
            <span>TOTAL LIABILITIES & EQUITY</span>
            <span className="font-mono-num">{formatCurrency(bs.totalLiabilitiesAndEquity)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
