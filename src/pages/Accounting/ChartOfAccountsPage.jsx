import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Edit3, Plus, Power } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { exportToCSV, formatCurrency } from '../../utils/formatters';

const CATEGORIES = ['All', 'Assets', 'Liabilities', 'Equity', 'Income', 'Expenses'];
const SUBTYPES_BY_CAT = {
  Assets: ['Current Asset', 'Fixed Asset'],
  Liabilities: ['Current Liability', 'Long Term Liability'],
  Equity: ['Owner Equity'],
  Income: ['Operating Income', 'Direct Income', 'Other Income'],
  Expenses: ['Direct Expense', 'Indirect Expense'],
};

export default function ChartOfAccountsPage() {
  const { financials, saveAccount, toggleAccountActive, addToast } = useApp();
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [accId, setAccId] = useState(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Expenses');
  const [subType, setSubType] = useState('Indirect Expense');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [openingType, setOpeningType] = useState('Debit');

  const filteredLedgers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return financials.ledgers.filter((l) => {
      if (categoryFilter !== 'All' && l.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        String(l.code).toLowerCase().includes(q) ||
        String(l.subType).toLowerCase().includes(q)
      );
    });
  }, [financials.ledgers, categoryFilter, search]);

  const openModal = (acc = null) => {
    if (acc) {
      setAccId(acc.id);
      setCode(acc.code);
      setName(acc.name);
      setCategory(acc.category);
      setSubType(acc.subType);
      setOpeningBalance(String(acc.openingBalance || 0));
      setOpeningType(acc.openingType || 'Debit');
    } else {
      setAccId(null);
      setCode(String(5300 + financials.ledgers.length));
      setName('');
      setCategory('Expenses');
      setSubType('Indirect Expense');
      setOpeningBalance('0');
      setOpeningType('Debit');
    }
    setModalOpen(true);
  };

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    const subs = SUBTYPES_BY_CAT[cat] || ['Current Asset'];
    setSubType(subs[0]);
    setOpeningType(cat === 'Assets' || cat === 'Expenses' ? 'Debit' : 'Credit');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      addToast('Account code and name are required', 'error');
      return;
    }
    saveAccount({
      id: accId,
      code: code.trim(),
      name: name.trim(),
      category,
      subType,
      openingBalance: Number(openingBalance || 0),
      openingType,
    });
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Chart of Accounts"
        description="Structured double-entry ledger hierarchy with live closing balances"
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Accounting' },
          { label: 'Chart of Accounts' },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                exportToCSV(
                  'chart_of_accounts',
                  ['Code', 'Account Name', 'Category', 'Sub-Type', 'Closing Dr', 'Closing Cr', 'Status'],
                  filteredLedgers.map((l) => [
                    l.code,
                    l.name,
                    l.category,
                    l.subType,
                    l.closingDebit,
                    l.closingCredit,
                    l.active ? 'Active' : 'Inactive',
                  ])
                )
              }
              className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => openModal(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              <span>New Ledger Account</span>
            </button>
          </>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search account code or name..."
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg w-full md:w-64"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Account Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Sub-Type</th>
                <th className="px-4 py-3 text-right">Closing Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLedgers.map((acc) => {
                const drOrCr =
                  acc.closingDebit > 0
                    ? `${formatCurrency(acc.closingDebit)} Dr`
                    : acc.closingCredit > 0
                    ? `${formatCurrency(acc.closingCredit)} Cr`
                    : '₹0.00';
                return (
                  <tr key={acc.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono-num font-semibold text-slate-700">
                      {acc.code}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/accounting/ledger?accountId=${acc.id}`}
                        className="font-medium text-blue-600 hover:underline inline-flex items-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                        <span>{acc.name}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{acc.category}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{acc.subType}</td>
                    <td className="px-4 py-3 text-right font-mono-num font-semibold text-slate-900">
                      {drOrCr}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={acc.active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openModal(acc)}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                        title="Edit Account"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {!acc.system && (
                        <button
                          type="button"
                          onClick={() => toggleAccountActive(acc.id)}
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                          title={acc.active ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={accId ? 'Edit Ledger Account' : 'Create Ledger Account'}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="coa-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Ledger
            </button>
          </>
        }
      >
        <form id="coa-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Code *</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Account Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sub-Type</label>
              <select
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {(SUBTYPES_BY_CAT[category] || []).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Opening Type</label>
              <select
                value={openingType}
                onChange={(e) => setOpeningType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Debit">Debit (Dr)</option>
                <option value="Credit">Credit (Cr)</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
