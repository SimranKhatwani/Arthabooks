import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Landmark,
  Plus,
  Wallet,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { SYSTEM_ACCOUNTS } from '../../utils/accountingEngine';
import {
  exportToCSV,
  formatCurrency,
  formatDate,
  maskAccountNumber,
  round2,
} from '../../utils/formatters';

export default function BankingPage() {
  const {
    state,
    journalEntries,
    financials,
    saveBankAccount,
    addBankTransfer,
    toggleBankReconcile,
    addToast,
  } = useApp();

  const [tab, setTab] = useState('accounts');
  const [selectedBankFilter, setSelectedBankFilter] = useState('ALL');
  const [reconBankId, setReconBankId] = useState(SYSTEM_ACCOUNTS.BANK_DEFAULT);

  // Bank Account Modal
  const [bankOpen, setBankOpen] = useState(false);
  const [bankId, setBankId] = useState(null);
  const [bankName, setBankName] = useState('');
  const [accountHolder, setAccountHolder] = useState(state.businessProfile.name);
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [branch, setBranch] = useState('');
  const [accountType, setAccountType] = useState('Current Account');
  const [openingBalance, setOpeningBalance] = useState('0');

  // Transfer Modal
  const [trOpen, setTrOpen] = useState(false);
  const [fromAcc, setFromAcc] = useState(SYSTEM_ACCOUNTS.BANK_DEFAULT);
  const [toAcc, setToAcc] = useState('acc_bank_sbi');
  const [trAmount, setTrAmount] = useState('');
  const [trDate, setTrDate] = useState(new Date().toISOString().slice(0, 10));
  const [trRef, setTrRef] = useState('');
  const [trDesc, setTrDesc] = useState('');

  const cashAndBankAccounts = useMemo(() => {
    const bankIds = new Set([SYSTEM_ACCOUNTS.CASH, ...state.bankAccounts.map((b) => b.id)]);
    return financials.ledgers.filter((l) => bankIds.has(l.id));
  }, [financials.ledgers, state.bankAccounts]);

  const totalBankBalance = useMemo(
    () =>
      round2(
        cashAndBankAccounts
          .filter((a) => a.id !== SYSTEM_ACCOUNTS.CASH)
          .reduce((s, a) => s + Number(a.netBalance || 0), 0)
      ),
    [cashAndBankAccounts]
  );

  const cashBalance = useMemo(() => {
    const c = cashAndBankAccounts.find((a) => a.id === SYSTEM_ACCOUNTS.CASH);
    return round2(c?.netBalance || 0);
  }, [cashAndBankAccounts]);

  const bankTransactions = useMemo(() => {
    const targetIds =
      selectedBankFilter === 'ALL'
        ? new Set(cashAndBankAccounts.map((a) => a.id))
        : new Set([selectedBankFilter]);

    const rows = [];
    journalEntries.forEach((je) => {
      (je.lines || []).forEach((line, idx) => {
        if (!targetIds.has(line.accountId)) return;
        const acc = cashAndBankAccounts.find((a) => a.id === line.accountId);
        rows.push({
          id: `${je.id}_${line.accountId}_${idx}`,
          jeId: je.id,
          date: je.date,
          journalNumber: je.journalNumber,
          accountId: line.accountId,
          accountName: acc?.name || line.accountId,
          narration: je.narration,
          sourceType: je.sourceType,
          deposit: round2(line.debit || 0),
          withdrawal: round2(line.credit || 0),
          reconciled: state.bankReconciledIds.includes(je.id),
        });
      });
    });
    return rows.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [journalEntries, cashAndBankAccounts, selectedBankFilter, state.bankReconciledIds]);

  const reconTransactions = useMemo(() => {
    const rows = [];
    journalEntries.forEach((je) => {
      (je.lines || []).forEach((line, idx) => {
        if (line.accountId !== reconBankId) return;
        rows.push({
          id: `${je.id}_${idx}`,
          jeId: je.id,
          date: je.date,
          journalNumber: je.journalNumber,
          narration: je.narration,
          deposit: round2(line.debit || 0),
          withdrawal: round2(line.credit || 0),
          reconciled: state.bankReconciledIds.includes(je.id),
        });
      });
    });
    return rows.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [journalEntries, reconBankId, state.bankReconciledIds]);

  const reconSummary = useMemo(() => {
    const ledger = financials.ledgers.find((l) => l.id === reconBankId);
    const bookBalance = round2(ledger?.netBalance || 0);
    const opening = round2(ledger?.openingDebit || 0);
    const reconciledNet = reconTransactions
      .filter((t) => t.reconciled)
      .reduce((s, t) => round2(s + t.deposit - t.withdrawal), opening);
    const unreconciledCount = reconTransactions.filter((t) => !t.reconciled).length;
    return { bookBalance, reconciledNet, unreconciledCount };
  }, [financials.ledgers, reconBankId, reconTransactions]);

  const openBankModal = (bank = null) => {
    if (bank) {
      setBankId(bank.id);
      setBankName(bank.bankName);
      setAccountHolder(bank.accountHolder);
      setAccountNumber(bank.accountNumber);
      setIfsc(bank.ifsc);
      setBranch(bank.branch);
      setAccountType(bank.accountType || 'Current Account');
      setOpeningBalance(String(bank.openingBalance || 0));
    } else {
      setBankId(null);
      setBankName('');
      setAccountHolder(state.businessProfile.name);
      setAccountNumber('');
      setIfsc('');
      setBranch('');
      setAccountType('Current Account');
      setOpeningBalance('0');
    }
    setBankOpen(true);
  };

  const handleSaveBank = (e) => {
    e.preventDefault();
    if (!bankName.trim() || !accountNumber.trim() || !ifsc.trim()) {
      addToast('Bank name, account number, and IFSC are required', 'error');
      return;
    }
    saveBankAccount({
      id: bankId,
      bankName: bankName.trim(),
      accountHolder: accountHolder.trim(),
      accountNumber: accountNumber.trim(),
      ifsc: ifsc.trim().toUpperCase(),
      branch: branch.trim() || 'Jaipur',
      accountType,
      openingBalance: Number(openingBalance || 0),
    });
    setBankOpen(false);
  };

  const handleSaveTransfer = (e) => {
    e.preventDefault();
    if (fromAcc === toAcc) {
      addToast('Source and destination accounts must be different', 'error');
      return;
    }
    const amt = Number(trAmount);
    if (!amt || amt <= 0) {
      addToast('Transfer amount must be positive', 'error');
      return;
    }
    const fromObj = cashAndBankAccounts.find((a) => a.id === fromAcc);
    const toObj = cashAndBankAccounts.find((a) => a.id === toAcc);
    addBankTransfer({
      date: trDate,
      fromAccountId: fromAcc,
      fromAccountName: fromObj?.name || fromAcc,
      toAccountId: toAcc,
      toAccountName: toObj?.name || toAcc,
      amount: amt,
      reference: trRef.trim() || `TRF-${Date.now().toString().slice(-4)}`,
      description: trDesc.trim() || 'Internal fund transfer',
    });
    setTrOpen(false);
    setTrAmount('');
    setTrRef('');
    setTrDesc('');
  };

  const txColumns = [
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      nowrap: true,
      render: (r) => formatDate(r.date),
    },
    { key: 'journalNumber', label: 'Voucher #', sortable: true, nowrap: true },
    { key: 'accountName', label: 'Account', sortable: true },
    { key: 'narration', label: 'Particulars' },
    {
      key: 'deposit',
      label: 'Deposit (Dr)',
      align: 'right',
      render: (r) =>
        r.deposit > 0 ? (
          <span className="text-emerald-700 font-semibold">{formatCurrency(r.deposit)}</span>
        ) : (
          '—'
        ),
    },
    {
      key: 'withdrawal',
      label: 'Withdrawal (Cr)',
      align: 'right',
      render: (r) =>
        r.withdrawal > 0 ? (
          <span className="text-slate-900 font-semibold">{formatCurrency(r.withdrawal)}</span>
        ) : (
          '—'
        ),
    },
    {
      key: 'reconciled',
      label: 'Recon',
      render: (r) => (
        <StatusBadge status={r.reconciled ? 'Matched' : 'Pending'} />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Banking & Cash Management"
        description="Manage bank accounts, cash-in-hand, contra transfers, and statement reconciliation"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Banking' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => setTrOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Fund Transfer</span>
            </button>
            <button
              type="button"
              onClick={() => openBankModal(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              <span>Add Bank Account</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          title="Total Bank Balances"
          value={formatCurrency(totalBankBalance)}
          subtitle={`${state.bankAccounts.length} linked bank accounts`}
          icon={Landmark}
          accentColor="blue"
        />
        <StatCard
          title="Cash in Hand"
          value={formatCurrency(cashBalance)}
          subtitle="Showroom & petty cash"
          icon={Wallet}
          accentColor="green"
        />
        <StatCard
          title="Combined Liquid Funds"
          value={formatCurrency(totalBankBalance + cashBalance)}
          subtitle="Real-time ledger balance"
          icon={CheckCircle2}
          accentColor="slate"
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 mb-5 overflow-x-auto">
        {[
          { id: 'accounts', label: 'Bank Accounts' },
          { id: 'transactions', label: 'Bank Transactions' },
          { id: 'transfers', label: 'Fund Transfers' },
          { id: 'reconciliation', label: 'Bank Reconciliation' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'accounts' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.bankAccounts.map((bank) => {
            const ledger = financials.ledgers.find((l) => l.id === bank.id);
            const bal = round2(ledger?.netBalance ?? bank.openingBalance);
            return (
              <div
                key={bank.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
                      <Landmark className="w-5 h-5" />
                    </div>
                    <button
                      type="button"
                      onClick={() => openBankModal(bank)}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{bank.bankName}</h3>
                  <p className="text-xs text-slate-500">
                    {bank.accountType} · {bank.branch}
                  </p>
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">A/c Number</span>
                      <span className="font-mono-num font-medium text-slate-800">
                        {maskAccountNumber(bank.accountNumber)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">IFSC Code</span>
                      <span className="font-mono-num font-medium text-slate-800">{bank.ifsc}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 flex items-baseline justify-between">
                  <span className="text-xs text-slate-500">Book Balance</span>
                  <span className="text-lg font-bold font-mono-num text-slate-900">
                    {formatCurrency(bal)}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Cash in hand card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="p-2 w-fit rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Wallet className="w-5 h-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">Cash in Hand</h3>
              <p className="text-xs text-slate-500">Showroom & Petty Cash Ledger (1001)</p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-200 flex items-baseline justify-between">
              <span className="text-xs text-slate-500">Book Balance</span>
              <span className="text-lg font-bold font-mono-num text-slate-900">
                {formatCurrency(cashBalance)}
              </span>
            </div>
          </div>
        </div>
      )}

      {tab === 'transactions' && (
        <DataTable
          columns={txColumns}
          data={bankTransactions}
          searchPlaceholder="Search voucher #, narration, or account..."
          searchKeys={['journalNumber', 'narration', 'accountName']}
          filters={
            <select
              value={selectedBankFilter}
              onChange={(e) => setSelectedBankFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">All Bank & Cash Accounts</option>
              {cashAndBankAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          }
          onExportCSV={(rows) =>
            exportToCSV(
              'bank_transactions',
              ['Date', 'Voucher #', 'Account', 'Narration', 'Deposit', 'Withdrawal', 'Reconciled'],
              rows.map((r) => [
                r.date,
                r.journalNumber,
                r.accountName,
                r.narration,
                r.deposit,
                r.withdrawal,
                r.reconciled ? 'Yes' : 'Pending',
              ])
            )
          }
        />
      )}

      {tab === 'transfers' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">From Account</th>
                <th className="px-4 py-3">To Account</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.bankTransfers.map((tr) => (
                <tr key={tr.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(tr.date)}</td>
                  <td className="px-4 py-3 font-mono-num font-medium">{tr.reference}</td>
                  <td className="px-4 py-3">{tr.fromAccountName}</td>
                  <td className="px-4 py-3">{tr.toAccountName}</td>
                  <td className="px-4 py-3 text-slate-600">{tr.description}</td>
                  <td className="px-4 py-3 text-right font-semibold font-mono-num">
                    {formatCurrency(tr.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={tr.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reconciliation' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-700">Reconcile Account:</label>
              <select
                value={reconBankId}
                onChange={(e) => setReconBankId(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {state.bankAccounts.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} ({b.branch})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs">
              <div>
                <span className="text-slate-500 block">Ledger Book Balance</span>
                <span className="font-bold text-sm font-mono-num text-slate-900">
                  {formatCurrency(reconSummary.bookBalance)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Reconciled Balance</span>
                <span className="font-bold text-sm font-mono-num text-emerald-700">
                  {formatCurrency(reconSummary.reconciledNet)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Unreconciled Entries</span>
                <span className="font-bold text-sm font-mono-num text-amber-700">
                  {reconSummary.unreconciledCount}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3 w-16 text-center">Cleared</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Voucher #</th>
                  <th className="px-4 py-3">Narration</th>
                  <th className="px-4 py-3 text-right">Deposit</th>
                  <th className="px-4 py-3 text-right">Withdrawal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reconTransactions.map((tx) => (
                  <tr key={tx.id} className={tx.reconciled ? 'bg-emerald-50/20' : 'hover:bg-slate-50'}>
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={tx.reconciled}
                        onChange={() => toggleBankReconcile(tx.jeId)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(tx.date)}</td>
                    <td className="px-4 py-3 font-mono-num text-xs font-medium">{tx.journalNumber}</td>
                    <td className="px-4 py-3 text-slate-700">{tx.narration}</td>
                    <td className="px-4 py-3 text-right font-mono-num text-emerald-700">
                      {tx.deposit > 0 ? formatCurrency(tx.deposit) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-slate-900">
                      {tx.withdrawal > 0 ? formatCurrency(tx.withdrawal) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Bank Modal */}
      <Modal
        open={bankOpen}
        onClose={() => setBankOpen(false)}
        title={bankId ? 'Edit Bank Account' : 'Add Bank Account'}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setBankOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="bank-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Bank Account
            </button>
          </>
        }
      >
        <form id="bank-form" onSubmit={handleSaveBank} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bank Name *</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. ICICI Bank"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Account Holder</label>
              <input
                type="text"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Account Number *</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">IFSC Code *</label>
              <input
                type="text"
                value={ifsc}
                onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                placeholder="ICIC0000012"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Branch</label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Account Type</label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Current Account">Current Account</option>
                <option value="Business Advantage">Business Advantage</option>
                <option value="OD / Cash Credit">OD / Cash Credit</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Opening Balance (₹)</label>
              <input
                type="number"
                step="0.01"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Fund Transfer Modal */}
      <Modal
        open={trOpen}
        onClose={() => setTrOpen(false)}
        title="Record Contra / Bank Fund Transfer"
        subtitle="Creates a balanced double-entry transfer between bank/cash accounts"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTrOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="tr-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Post Transfer
            </button>
          </>
        }
      >
        <form id="tr-form" onSubmit={handleSaveTransfer} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">From Account *</label>
              <select
                value={fromAcc}
                onChange={(e) => setFromAcc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {cashAndBankAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">To Account *</label>
              <select
                value={toAcc}
                onChange={(e) => setToAcc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {cashAndBankAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                value={trAmount}
                onChange={(e) => setTrAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                value={trDate}
                onChange={(e) => setTrDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reference</label>
              <input
                type="text"
                value={trRef}
                onChange={(e) => setTrRef(e.target.value)}
                placeholder="TRF-003"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <input
              type="text"
              value={trDesc}
              onChange={(e) => setTrDesc(e.target.value)}
              placeholder="Contra entry description"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
