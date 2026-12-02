import React from 'react';
import { Download, Printer, TrendingUp } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import { useApp } from '../../context/AppContext';
import { exportToCSV, formatCurrency, printElementById } from '../../utils/formatters';

export default function ProfitLossPage() {
  const { financials, state } = useApp();
  const pnl = financials.profitAndLoss;

  const exportRows = [
    ...pnl.incomeAccounts.map((a) => ['Income', a.code, a.name, a.netBalance]),
    ...pnl.directExpenses.map((a) => ['Direct Expense', a.code, a.name, a.netBalance]),
    ['Summary', '', 'Gross Profit', pnl.grossProfit],
    ...pnl.indirectExpenses.map((a) => ['Indirect Expense', a.code, a.name, a.netBalance]),
    ['Summary', '', 'Net Profit', pnl.netProfit],
  ];

  return (
    <div>
      <PageHeader
        title="Profit & Loss Statement"
        description={`Income statement derived live from double-entry ledgers · FY ${state.businessProfile.financialYear}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Accounting' },
          { label: 'Profit & Loss' },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                exportToCSV('profit_and_loss', ['Section', 'Code', 'Account', 'Amount'], exportRows)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => printElementById('pnl-print', 'Profit & Loss Statement')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Printer className="w-4 h-4" />
              <span>Print / PDF</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Operating Revenue"
          value={formatCurrency(pnl.totalRevenue)}
          icon={TrendingUp}
          accentColor="blue"
        />
        <StatCard
          title="Direct Cost of Goods"
          value={formatCurrency(pnl.totalDirectExpense)}
          accentColor="slate"
        />
        <StatCard
          title="Gross Profit"
          value={formatCurrency(pnl.grossProfit)}
          subtitle={
            pnl.totalRevenue > 0
              ? `${((pnl.grossProfit / pnl.totalRevenue) * 100).toFixed(1)}% gross margin`
              : ''
          }
          accentColor="green"
        />
        <StatCard
          title="Net Profit"
          value={formatCurrency(pnl.netProfit)}
          subtitle={
            pnl.totalRevenue > 0
              ? `${((pnl.netProfit / pnl.totalRevenue) * 100).toFixed(1)}% net margin`
              : ''
          }
          accentColor={pnl.netProfit >= 0 ? 'green' : 'red'}
        />
      </div>

      <div id="pnl-print" className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">{state.businessProfile.name}</h2>
            <p className="text-xs text-slate-500">
              Statement of Profit & Loss for FY {state.businessProfile.financialYear}
            </p>
          </div>
          <span className="text-xs font-mono-num text-slate-500">
            GSTIN: {state.businessProfile.gstin}
          </span>
        </div>

        <div className="divide-y divide-slate-200 text-sm">
          {/* Revenue */}
          <div className="p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              I. Revenue & Other Income
            </h3>
            <div className="space-y-2">
              {pnl.incomeAccounts.map((acc) => (
                <div key={acc.id} className="flex justify-between">
                  <span className="text-slate-700">
                    <span className="font-mono-num text-xs text-slate-400 mr-2">{acc.code}</span>
                    {acc.name}
                  </span>
                  <span className="font-mono-num font-medium text-slate-900">
                    {formatCurrency(acc.netBalance)}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-slate-900">
                <span>Total Revenue</span>
                <span className="font-mono-num">{formatCurrency(pnl.totalRevenue)}</span>
              </div>
            </div>
          </div>

          {/* Direct Expenses */}
          <div className="p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              II. Direct Costs & Purchases
            </h3>
            <div className="space-y-2">
              {pnl.directExpenses.map((acc) => (
                <div key={acc.id} className="flex justify-between">
                  <span className="text-slate-700">
                    <span className="font-mono-num text-xs text-slate-400 mr-2">{acc.code}</span>
                    {acc.name}
                  </span>
                  <span className="font-mono-num font-medium text-slate-900">
                    {formatCurrency(acc.netBalance)}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-slate-900">
                <span>Total Direct Expenses</span>
                <span className="font-mono-num">{formatCurrency(pnl.totalDirectExpense)}</span>
              </div>
            </div>
          </div>

          {/* Gross Profit Bar */}
          <div className="px-5 py-3.5 bg-slate-50 flex justify-between font-bold text-slate-900">
            <span>Gross Profit (I - II)</span>
            <span className="font-mono-num text-blue-700">{formatCurrency(pnl.grossProfit)}</span>
          </div>

          {/* Indirect Expenses */}
          <div className="p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              III. Indirect & Operating Expenses
            </h3>
            <div className="space-y-2">
              {pnl.indirectExpenses.map((acc) => (
                <div key={acc.id} className="flex justify-between">
                  <span className="text-slate-700">
                    <span className="font-mono-num text-xs text-slate-400 mr-2">{acc.code}</span>
                    {acc.name}
                  </span>
                  <span className="font-mono-num font-medium text-slate-900">
                    {formatCurrency(acc.netBalance)}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-slate-900">
                <span>Total Indirect Expenses</span>
                <span className="font-mono-num">{formatCurrency(pnl.totalIndirectExpense)}</span>
              </div>
            </div>
          </div>

          {/* Net Profit */}
          <div
            className={`px-6 py-4 flex justify-between text-base font-bold ${
              pnl.netProfit >= 0 ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'
            }`}
          >
            <span>Net Profit / (Loss)</span>
            <span className="font-mono-num">{formatCurrency(pnl.netProfit)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
