import React, { useMemo, useState } from 'react';
import { Eye, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { validateJournalBalance } from '../../utils/validators';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function JournalEntriesPage() {
  const { state, journalEntries, saveManualJournal, addToast } = useApp();
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [viewEntry, setViewEntry] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [narration, setNarration] = useState('');
  const [lines, setLines] = useState([
    { accountId: 'acc_exp_salaries', debit: 0, credit: 0 },
    { accountId: 'acc_bank_hdfc', debit: 0, credit: 0 },
  ]);

  const accountMap = useMemo(() => {
    const map = new Map();
    state.chartOfAccounts.forEach((a) => map.set(a.id, a));
    return map;
  }, [state.chartOfAccounts]);

  const filteredEntries = useMemo(() => {
    if (sourceFilter === 'ALL') return journalEntries;
    if (sourceFilter === 'ManualJournal') {
      return journalEntries.filter((e) => e.sourceType === 'ManualJournal');
    }
    return journalEntries.filter((e) => e.sourceType !== 'ManualJournal');
  }, [journalEntries, sourceFilter]);

  const balanceCheck = useMemo(() => validateJournalBalance(lines), [lines]);

  const updateLine = (idx, field, value) => {
    setLines((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'debit') {
          return { ...row, debit: Number(value || 0), credit: Number(value) > 0 ? 0 : row.credit };
        }
        if (field === 'credit') {
          return { ...row, credit: Number(value || 0), debit: Number(value) > 0 ? 0 : row.debit };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!narration.trim()) {
      addToast('Journal narration is required', 'error');
      return;
    }
    if (!balanceCheck.balanced) {
      addToast(
        `Journal entry is out of balance by ${formatCurrency(balanceCheck.diff)}. Total Debit must equal Total Credit.`,
        'error'
      );
      return;
    }
    const cleanLines = lines.filter((l) => Number(l.debit) > 0 || Number(l.credit) > 0);
    if (cleanLines.length < 2) {
      addToast('A journal voucher requires at least 2 active Dr/Cr lines', 'error');
      return;
    }
    saveManualJournal({
      date,
      narration: narration.trim(),
      lines: cleanLines,
    });
    setCreateOpen(false);
    setNarration('');
    setLines([
      { accountId: 'acc_exp_salaries', debit: 0, credit: 0 },
      { accountId: 'acc_bank_hdfc', debit: 0, credit: 0 },
    ]);
  };

  const enrichedRows = useMemo(
    () =>
      filteredEntries.map((e) => ({
        ...e,
        totalAmount: (e.lines || []).reduce((s, l) => s + Number(l.debit || 0), 0),
        lineSummary: (e.lines || [])
          .map((l) => accountMap.get(l.accountId)?.name || l.accountId)
          .join(' / '),
      })),
    [filteredEntries, accountMap]
  );

  const columns = [
    {
      key: 'journalNumber',
      label: 'Voucher #',
      sortable: true,
      nowrap: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setViewEntry(r)}
          className="font-semibold text-blue-600 hover:underline font-mono-num"
        >
          {r.journalNumber}
        </button>
      ),
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      nowrap: true,
      render: (r) => formatDate(r.date),
    },
    {
      key: 'sourceType',
      label: 'Source',
      sortable: true,
      render: (r) => (
        <span className="text-xs font-medium text-slate-600">
          {r.sourceType === 'ManualJournal' ? 'Manual JV' : r.sourceType}
        </span>
      ),
    },
    { key: 'narration', label: 'Narration' },
    {
      key: 'totalAmount',
      label: 'Dr / Cr Amount',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold">{formatCurrency(r.totalAmount)}</span>,
    },
    {
      key: 'actions',
      label: 'View',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => setViewEntry(r)}
          className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Journal Entries"
        description="Unified double-entry register combining auto-posted vouchers and manual journal entries"
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Accounting' },
          { label: 'Journal Entries' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            <span>New Manual Journal</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={enrichedRows}
        searchPlaceholder="Search voucher #, narration, or ledger..."
        searchKeys={['journalNumber', 'narration', 'sourceType', 'lineSummary']}
        filters={
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">All Entries ({journalEntries.length})</option>
            <option value="AUTO">Auto-Posted System Entries</option>
            <option value="ManualJournal">Manual Journal Vouchers</option>
          </select>
        }
        onExportCSV={(rows) =>
          exportToCSV(
            'journal_entries',
            ['Voucher #', 'Date', 'Source', 'Narration', 'Total Dr/Cr'],
            rows.map((r) => [r.journalNumber, r.date, r.sourceType, r.narration, r.totalAmount])
          )
        }
      />

      {/* View Journal Voucher Modal */}
      <Modal
        open={Boolean(viewEntry)}
        onClose={() => setViewEntry(null)}
        title={`Journal Voucher ${viewEntry?.journalNumber || ''}`}
        subtitle={viewEntry ? `${formatDate(viewEntry.date)} · ${viewEntry.sourceType}` : ''}
        size="md"
      >
        {viewEntry && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
              {viewEntry.narration}
            </p>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Ledger Account</th>
                    <th className="px-3 py-2 text-right">Debit (₹)</th>
                    <th className="px-3 py-2 text-right">Credit (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(viewEntry.lines || []).map((l, idx) => {
                    const acc = accountMap.get(l.accountId);
                    return (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {acc ? `${acc.code} · ${acc.name}` : l.accountId}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num">
                          {l.debit > 0 ? formatCurrency(l.debit) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num">
                          {l.credit > 0 ? formatCurrency(l.credit) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50 border-t border-slate-200 font-bold">
                  <tr>
                    <td className="px-3 py-2">Total</td>
                    <td className="px-3 py-2 text-right font-mono-num">
                      {formatCurrency((viewEntry.lines || []).reduce((s, l) => s + Number(l.debit || 0), 0))}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-num">
                      {formatCurrency((viewEntry.lines || []).reduce((s, l) => s + Number(l.credit || 0), 0))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Manual Journal Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Post Manual Journal Entry"
        subtitle="Total Debit must strictly equal Total Credit before posting"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="manual-je-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Post Journal Voucher
            </button>
          </>
        }
      >
        <form id="manual-je-form" onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Voucher Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Narration *</label>
              <input
                type="text"
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                placeholder="e.g. Monthly staff salary provision / depreciation entry"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Debit & Credit Lines</span>
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    { accountId: state.chartOfAccounts[0]?.id || '', debit: 0, credit: 0 },
                  ])
                }
                className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left">Ledger Account</th>
                  <th className="px-3 py-2 text-right w-36">Debit (₹)</th>
                  <th className="px-3 py-2 text-right w-36">Credit (₹)</th>
                  <th className="px-2 py-2 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2">
                      <select
                        value={row.accountId}
                        onChange={(e) => updateLine(idx, 'accountId', e.target.value)}
                        className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white"
                      >
                        {state.chartOfAccounts
                          .filter((a) => a.active)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.code} · {a.name} ({a.category})
                            </option>
                          ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.debit}
                        onChange={(e) => updateLine(idx, 'debit', e.target.value)}
                        className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.credit}
                        onChange={(e) => updateLine(idx, 'credit', e.target.value)}
                        className="w-full px-2 py-1.5 border border-slate-200 rounded text-right font-mono-num"
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        disabled={lines.length <= 2}
                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 border-t border-slate-200 font-semibold">
                <tr>
                  <td className="px-3 py-2">
                    {balanceCheck.balanced ? (
                      <span className="text-emerald-700">Balanced Double-Entry</span>
                    ) : (
                      <span className="text-red-600">
                        Difference: {formatCurrency(balanceCheck.diff)}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-num">
                    {formatCurrency(balanceCheck.totalDebit)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-num">
                    {formatCurrency(balanceCheck.totalCredit)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </form>
      </Modal>
    </div>
  );
}
