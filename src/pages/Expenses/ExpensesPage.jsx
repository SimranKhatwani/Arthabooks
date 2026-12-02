import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Ban, Edit3, FolderPlus, Plus, Receipt, Wallet } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { useApp } from '../../context/AppContext';
import { SYSTEM_ACCOUNTS } from '../../utils/accountingEngine';
import { exportToCSV, formatCurrency, formatDate, round2 } from '../../utils/formatters';

export default function ExpensesPage() {
  const {
    state,
    saveExpense,
    deleteExpense,
    saveExpenseCategory,
    addToast,
  } = useApp();

  const [tab, setTab] = useState('listing');
  const [formOpen, setFormOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);

  // Expense form state
  const [expId, setExpId] = useState(null);
  const [categoryId, setCategoryId] = useState('');
  const [vendor, setVendor] = useState('');
  const [vendorGstin, setVendorGstin] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [taxableValue, setTaxableValue] = useState('');
  const [gstRate, setGstRate] = useState(18);
  const [isInterState, setIsInterState] = useState(false);
  const [itcEligible, setItcEligible] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paymentMode, setPaymentMode] = useState('Bank Transfer (NEFT/RTGS)');
  const [bankAccountId, setBankAccountId] = useState(SYSTEM_ACCOUNTS.BANK_DEFAULT);
  const [attachmentName, setAttachmentName] = useState('');

  // Category form state
  const [catId, setCatId] = useState(null);
  const [catName, setCatName] = useState('');
  const [catLedgerId, setCatLedgerId] = useState('acc_exp_office');
  const [catGst, setCatGst] = useState(18);

  const validExpenses = useMemo(
    () => state.expenses.filter((e) => e.status !== 'Cancelled'),
    [state.expenses]
  );

  const summary = useMemo(() => {
    const totalSpend = round2(validExpenses.reduce((s, e) => s + Number(e.amount || 0), 0));
    const totalTaxable = round2(validExpenses.reduce((s, e) => s + Number(e.taxableValue || 0), 0));
    const eligibleItc = round2(
      validExpenses
        .filter((e) => e.itcEligible !== false)
        .reduce((s, e) => s + Number(e.gstAmount || 0), 0)
    );
    const unpaid = round2(
      validExpenses
        .filter((e) => e.paymentStatus === 'Unpaid')
        .reduce((s, e) => s + Number(e.amount || 0), 0)
    );

    const byCatMap = new Map();
    validExpenses.forEach((e) => {
      byCatMap.set(e.category, round2((byCatMap.get(e.category) || 0) + Number(e.amount || 0)));
    });
    const chartData = Array.from(byCatMap.entries()).map(([name, amount]) => ({
      name: name.length > 16 ? `${name.slice(0, 15)}…` : name,
      fullName: name,
      amount,
    }));

    return { totalSpend, totalTaxable, eligibleItc, unpaid, chartData };
  }, [validExpenses]);

  const taxCalc = useMemo(() => {
    const tv = round2(Number(taxableValue || 0));
    const rate = Number(gstRate || 0);
    const gst = round2((tv * rate) / 100);
    const cgst = isInterState ? 0 : round2(gst / 2);
    const sgst = isInterState ? 0 : round2(gst - cgst);
    const igst = isInterState ? gst : 0;
    const total = round2(tv + gst);
    return { tv, gst, cgst, sgst, igst, total };
  }, [taxableValue, gstRate, isInterState]);

  const openNewExpense = () => {
    const firstCat = state.expenseCategories[0];
    setExpId(null);
    setCategoryId(firstCat?.id || '');
    setVendor('');
    setVendorGstin('');
    setDate(new Date().toISOString().slice(0, 10));
    setDescription('');
    setTaxableValue('');
    setGstRate(firstCat?.defaultGst ?? 18);
    setIsInterState(false);
    setItcEligible((firstCat?.defaultGst ?? 18) > 0);
    setPaymentStatus('Paid');
    setPaymentMode('Bank Transfer (NEFT/RTGS)');
    setBankAccountId(SYSTEM_ACCOUNTS.BANK_DEFAULT);
    setAttachmentName('');
    setFormOpen(true);
  };

  const openEditExpense = (exp) => {
    setExpId(exp.id);
    setCategoryId(exp.categoryId || '');
    setVendor(exp.vendor || '');
    setVendorGstin(exp.vendorGstin || '');
    setDate(exp.date || new Date().toISOString().slice(0, 10));
    setDescription(exp.description || '');
    setTaxableValue(String(exp.taxableValue || 0));
    setGstRate(exp.gstRate ?? 0);
    setIsInterState(Number(exp.igst || 0) > 0);
    setItcEligible(exp.itcEligible !== false);
    setPaymentStatus(exp.paymentStatus || 'Paid');
    setPaymentMode(exp.paymentMode || 'Bank Transfer (NEFT/RTGS)');
    setBankAccountId(exp.bankAccountId || SYSTEM_ACCOUNTS.BANK_DEFAULT);
    setAttachmentName(exp.attachmentName || '');
    setFormOpen(true);
  };

  const handleCategoryPick = (id) => {
    setCategoryId(id);
    const c = state.expenseCategories.find((x) => x.id === id);
    if (c) {
      setGstRate(c.defaultGst ?? 0);
      setItcEligible((c.defaultGst ?? 0) > 0);
    }
  };

  const handleSaveExpense = (e) => {
    e.preventDefault();
    const cat = state.expenseCategories.find((c) => c.id === categoryId);
    if (!vendor.trim() || taxCalc.tv <= 0) {
      addToast('Vendor name and positive taxable value are required', 'error');
      return;
    }
    saveExpense({
      id: expId,
      categoryId: cat?.id || '',
      category: cat?.name || 'Office Supplies & Misc',
      vendor: vendor.trim(),
      vendorGstin: vendorGstin.trim().toUpperCase(),
      date,
      description: description.trim(),
      taxableValue: taxCalc.tv,
      gstRate: Number(gstRate || 0),
      cgst: taxCalc.cgst,
      sgst: taxCalc.sgst,
      igst: taxCalc.igst,
      gstAmount: taxCalc.gst,
      amount: taxCalc.total,
      paymentMode,
      bankAccountId: paymentMode === 'Cash' ? SYSTEM_ACCOUNTS.CASH : bankAccountId,
      paymentStatus,
      itcEligible,
      attachmentName: attachmentName.trim(),
    });
    setFormOpen(false);
  };

  const handleSaveCategory = (e) => {
    e.preventDefault();
    if (!catName.trim()) {
      addToast('Category name is required', 'error');
      return;
    }
    saveExpenseCategory({
      id: catId,
      name: catName.trim(),
      ledgerAccountId: catLedgerId,
      defaultGst: Number(catGst || 0),
    });
    setCatOpen(false);
  };

  const expenseLedgers = state.chartOfAccounts.filter((a) => a.category === 'Expenses');

  const columns = [
    {
      key: 'expenseNumber',
      label: 'Voucher #',
      sortable: true,
      nowrap: true,
      render: (r) => <span className="font-semibold text-slate-900">{r.expenseNumber}</span>,
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      nowrap: true,
      render: (r) => formatDate(r.date),
    },
    {
      key: 'category',
      label: 'Category',
      sortable: true,
    },
    {
      key: 'vendor',
      label: 'Vendor & Description',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.vendor}</p>
          <p className="text-xs text-slate-500 truncate max-w-xs">{r.description}</p>
        </div>
      ),
    },
    {
      key: 'taxableValue',
      label: 'Taxable',
      align: 'right',
      render: (r) => formatCurrency(r.taxableValue),
    },
    {
      key: 'gstAmount',
      label: 'GST (ITC)',
      align: 'right',
      render: (r) => (
        <div>
          <span>{formatCurrency(r.gstAmount)}</span>
          <span className="block text-[11px] text-slate-500">
            {r.itcEligible ? 'ITC Eligible' : 'Non-ITC'}
          </span>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Total Amount',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold">{formatCurrency(r.amount)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <StatusBadge status={r.status === 'Cancelled' ? 'Cancelled' : r.paymentStatus} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      nowrap: true,
      render: (r) =>
        r.status !== 'Cancelled' && (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => openEditExpense(r)}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
              title="Edit Expense"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCancelTarget(r)}
              className="p-1.5 rounded hover:bg-red-50 text-red-600"
              title="Cancel Expense"
            >
              <Ban className="w-4 h-4" />
            </button>
          </div>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Expenses & Overhead"
        description="Track operating expenses, GST Input Tax Credit eligibility, and expense categories"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Expenses' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setCatId(null);
                setCatName('');
                setCatLedgerId('acc_exp_office');
                setCatGst(18);
                setCatOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
            <button
              type="button"
              onClick={openNewExpense}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              <span>Record Expense</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Operating Expenses"
          value={formatCurrency(summary.totalSpend)}
          subtitle={`${validExpenses.length} active vouchers`}
          icon={Wallet}
          accentColor="blue"
        />
        <StatCard
          title="Net Expense (Excl. GST)"
          value={formatCurrency(summary.totalTaxable)}
          subtitle="Posted to P&L expense ledgers"
          icon={Receipt}
          accentColor="slate"
        />
        <StatCard
          title="Eligible Input GST (ITC)"
          value={formatCurrency(summary.eligibleItc)}
          subtitle="Available in GSTR-3B"
          icon={Receipt}
          accentColor="green"
        />
        <StatCard
          title="Unpaid Expenses"
          value={formatCurrency(summary.unpaid)}
          subtitle="Credited to Accounts Payable"
          icon={Wallet}
          accentColor={summary.unpaid > 0 ? 'amber' : 'green'}
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 mb-5">
        {[
          { id: 'listing', label: 'Expense Listing' },
          { id: 'dashboard', label: 'Category Analytics' },
          { id: 'categories', label: 'Expense Categories' },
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

      {tab === 'listing' && (
        <DataTable
          columns={columns}
          data={state.expenses}
          searchPlaceholder="Search voucher #, category, vendor or description..."
          searchKeys={['expenseNumber', 'category', 'vendor', 'description']}
          onExportCSV={(rows) =>
            exportToCSV(
              'expenses',
              ['Voucher #', 'Date', 'Category', 'Vendor', 'GSTIN', 'Taxable', 'GST', 'Total', 'Mode', 'ITC Eligible', 'Status'],
              rows.map((r) => [
                r.expenseNumber,
                r.date,
                r.category,
                r.vendor,
                r.vendorGstin,
                r.taxableValue,
                r.gstAmount,
                r.amount,
                r.paymentMode,
                r.itcEligible ? 'Yes' : 'No',
                r.status,
              ])
            )
          }
        />
      )}

      {tab === 'dashboard' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Expense Breakdown by Category
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Bar dataKey="amount" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'categories' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Category Name</th>
                <th className="px-4 py-3">Mapped Ledger Account</th>
                <th className="px-4 py-3 text-right">Default GST %</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.expenseCategories.map((cat) => {
                const acc = state.chartOfAccounts.find((a) => a.id === cat.ledgerAccountId);
                return (
                  <tr key={cat.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{cat.name}</td>
                    <td className="px-4 py-3 text-slate-600">{acc ? `${acc.code} · ${acc.name}` : cat.ledgerAccountId}</td>
                    <td className="px-4 py-3 text-right font-mono-num">{cat.defaultGst}%</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setCatId(cat.id);
                          setCatName(cat.name);
                          setCatLedgerId(cat.ledgerAccountId);
                          setCatGst(cat.defaultGst);
                          setCatOpen(true);
                        }}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Expense Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={expId ? 'Edit Expense Voucher' : 'Record New Expense'}
        subtitle="Automatically debits mapped Expense ledger and Input GST (if eligible)"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="expense-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Expense
            </button>
          </>
        }
      >
        <form id="expense-form" onSubmit={handleSaveExpense} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => handleCategoryPick(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                required
              >
                {state.expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Vendor / Payee *</label>
              <input
                type="text"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="e.g. Airtel Business Fiber"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Taxable Value (₹) *</label>
              <input
                type="number"
                step="0.01"
                value={taxableValue}
                onChange={(e) => setTaxableValue(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GST Rate</label>
              <select
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {[0, 5, 12, 18, 28].map((r) => (
                  <option key={r} value={r}>
                    {r}% GST
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Vendor GSTIN</label>
              <input
                type="text"
                value={vendorGstin}
                onChange={(e) => setVendorGstin(e.target.value.toUpperCase())}
                placeholder="Optional 15-char GSTIN"
                maxLength={15}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Status</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid (Credit AP)</option>
              </select>
            </div>
            {paymentStatus === 'Paid' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {state.businessProfile.paymentModes.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                {paymentMode !== 'Cash' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Paid From Bank</label>
                    <select
                      value={bankAccountId}
                      onChange={(e) => setBankAccountId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {state.bankAccounts.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bankName} ({b.branch})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={itcEligible}
                onChange={(e) => setItcEligible(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Claim GST Input Tax Credit (ITC Eligible)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isInterState}
                onChange={(e) => setIsInterState(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Inter-State Supply (IGST)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Bill details or remarks"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Receipt Attachment Ref</label>
              <input
                type="text"
                value={attachmentName}
                onChange={(e) => setAttachmentName(e.target.value)}
                placeholder="e.g. bill_dec_2026.pdf"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap justify-between items-center text-xs">
            <span className="text-slate-600">
              Taxable: <strong className="font-mono-num">{formatCurrency(taxCalc.tv)}</strong> ·{' '}
              {isInterState
                ? `IGST: ${formatCurrency(taxCalc.igst)}`
                : `CGST: ${formatCurrency(taxCalc.cgst)} + SGST: ${formatCurrency(taxCalc.sgst)}`}
            </span>
            <span className="text-sm font-bold text-slate-900 font-mono-num">
              Total Expense: {formatCurrency(taxCalc.total)}
            </span>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Category Modal */}
      <Modal
        open={catOpen}
        onClose={() => setCatOpen(false)}
        title={catId ? 'Edit Expense Category' : 'New Expense Category'}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCatOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="exp-cat-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Category
            </button>
          </>
        }
      >
        <form id="exp-cat-form" onSubmit={handleSaveCategory} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category Name *</label>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Mapped Ledger Account</label>
            <select
              value={catLedgerId}
              onChange={(e) => setCatLedgerId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {expenseLedgers.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} · {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Default GST Rate (%)</label>
            <select
              value={catGst}
              onChange={(e) => setCatGst(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {[0, 5, 12, 18, 28].map((r) => (
                <option key={r} value={r}>
                  {r}%
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmationModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => deleteExpense(cancelTarget.id)}
        title="Cancel Expense Voucher"
        message={`Cancel expense ${cancelTarget?.expenseNumber} (${formatCurrency(cancelTarget?.amount)})? Its ledger entry and ITC impact will be reversed.`}
        confirmLabel="Yes, Cancel Expense"
      />
    </div>
  );
}
