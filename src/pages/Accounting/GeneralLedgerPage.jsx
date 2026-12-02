import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Printer } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { useApp } from '../../context/AppContext';
import { SYSTEM_ACCOUNTS } from '../../utils/accountingEngine';
import {
  exportToCSV,
  formatCurrency,
  formatDate,
  printElementById,
  round2,
} from '../../utils/formatters';

export default function GeneralLedgerPage() {
  const { financials } = useApp();
  const [searchParams] = useSearchParams();
  const queryAcc = searchParams.get('accountId');
  const [selectedAccountId, setSelectedAccountId] = useState(
    queryAcc || SYSTEM_ACCOUNTS.BANK_DEFAULT
  );

  useEffect(() => {
    if (queryAcc) setSelectedAccountId(queryAcc);
  }, [queryAcc]);

  const ledger = useMemo(
    () =>
      financials.ledgers.find((l) => l.id === selectedAccountId) || financials.ledgers[0],
    [financials.ledgers, selectedAccountId]
  );

  const rowsWithRunning = useMemo(() => {
    if (!ledger) return [];
    const isDebitNormal = ledger.category === 'Assets' || ledger.category === 'Expenses';
    let running = round2(ledger.openingDebit - ledger.openingCredit);
    return ledger.transactions.map((tx) => {
      running = round2(running + Number(tx.debit || 0) - Number(tx.credit || 0));
      const displayBal = isDebitNormal ? running : -running;
      const side = running >= 0 ? 'Dr' : 'Cr';
      return {
        ...tx,
        runningAbs: Math.abs(running),
        displayBal,
        side,
      };
    });
  }, [ledger]);

  if (!ledger) return null;

  return (
    <div>
      <PageHeader
        title="General Ledger"
        description="Inspect chronological debit/credit postings and running balances per account"
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Accounting' },
          { label: 'General Ledger' },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                exportToCSV(
                  `ledger_${ledger.code}`,
                  ['Date', 'Voucher #', 'Particulars', 'Debit', 'Credit', 'Balance', 'Dr/Cr'],
                  rowsWithRunning.map((r) => [
                    r.date,
                    r.journalNumber,
                    r.narration,
                    r.debit,
                    r.credit,
                    r.runningAbs,
                    r.side,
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
              onClick={() => printElementById('general-ledger-print', `Ledger - ${ledger.name}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Printer className="w-4 h-4" />
              <span>Print Ledger</span>
            </button>
          </>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Select Ledger Account
          </label>
          <select
            value={ledger.id}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {financials.ledgers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} · {l.name} ({l.category})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-6 text-xs">
          <div>
            <span className="text-slate-500 block">Opening Balance</span>
            <span className="text-sm font-bold font-mono-num text-slate-900">
              {ledger.openingDebit > 0
                ? `${formatCurrency(ledger.openingDebit)} Dr`
                : ledger.openingCredit > 0
                ? `${formatCurrency(ledger.openingCredit)} Cr`
                : '₹0.00'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Period Activity</span>
            <span className="text-sm font-bold font-mono-num text-slate-900">
              {formatCurrency(ledger.periodDebit)} / {formatCurrency(ledger.periodCredit)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Closing Balance</span>
            <span className="text-sm font-bold font-mono-num text-blue-700">
              {ledger.closingDebit > 0
                ? `${formatCurrency(ledger.closingDebit)} Dr`
                : ledger.closingCredit > 0
                ? `${formatCurrency(ledger.closingCredit)} Cr`
                : '₹0.00'}
            </span>
          </div>
        </div>
      </div>

      <div id="general-ledger-print" className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {ledger.code} — {ledger.name}
            </h3>
            <p className="text-xs text-slate-500">
              {ledger.category} · {ledger.subType}
            </p>
          </div>
          <span className="text-xs font-mono-num text-slate-600">
            {rowsWithRunning.length} transactions
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Voucher #</th>
                <th className="px-4 py-2.5">Particulars</th>
                <th className="px-4 py-2.5 text-right">Debit (₹)</th>
                <th className="px-4 py-2.5 text-right">Credit (₹)</th>
                <th className="px-4 py-2.5 text-right">Running Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-slate-50/40 text-xs font-medium text-slate-600">
                <td className="px-4 py-2.5">—</td>
                <td className="px-4 py-2.5">OPENING</td>
                <td className="px-4 py-2.5">Opening Balance b/f</td>
                <td className="px-4 py-2.5 text-right font-mono-num">
                  {ledger.openingDebit > 0 ? formatCurrency(ledger.openingDebit) : '—'}
                </td>
                <td className="px-4 py-2.5 text-right font-mono-num">
                  {ledger.openingCredit > 0 ? formatCurrency(ledger.openingCredit) : '—'}
                </td>
                <td className="px-4 py-2.5 text-right font-mono-num font-semibold">
                  {ledger.openingDebit > 0
                    ? `${formatCurrency(ledger.openingDebit)} Dr`
                    : ledger.openingCredit > 0
                    ? `${formatCurrency(ledger.openingCredit)} Cr`
                    : '₹0.00'}
                </td>
              </tr>
              {rowsWithRunning.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                    No transactions posted to this ledger in the current financial year.
                  </td>
                </tr>
              ) : (
                rowsWithRunning.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(r.date)}</td>
                    <td className="px-4 py-2.5 font-mono-num text-xs font-medium text-slate-700">
                      {r.journalNumber}
                    </td>
                    <td className="px-4 py-2.5 text-slate-800">{r.narration}</td>
                    <td className="px-4 py-2.5 text-right font-mono-num">
                      {r.debit > 0 ? formatCurrency(r.debit) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono-num">
                      {r.credit > 0 ? formatCurrency(r.credit) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono-num font-semibold text-slate-900">
                      {formatCurrency(r.runningAbs)} {r.side}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
