import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Banknote,
  Building2,
  Calendar,
  CreditCard,
  FilePlus2,
  FileSpreadsheet,
  Landmark,
  PackagePlus,
  Plus,
  Receipt,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import RecordPaymentModal from '../../components/common/RecordPaymentModal';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  getFinancialYearMonths,
  round2,
} from '../../utils/formatters';
import { buildGSTR3BSummary } from '../../utils/gstEngine';
import { SYSTEM_ACCOUNTS } from '../../utils/accountingEngine';

const CHART_COLORS = ['#2563EB', '#0EA5E9', '#16A34A', '#D97706', '#6366F1', '#64748B'];

export default function DashboardPage() {
  const { state, financials } = useApp();
  const navigate = useNavigate();

  const [periodFilter, setPeriodFilter] = useState('FY');
  const [customStart, setCustomStart] = useState('2026-04-01');
  const [customEnd, setCustomEnd] = useState('2027-03-31');
  const [recentTab, setRecentTab] = useState('invoices');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const dateBounds = useMemo(() => {
    const refToday = '2026-12-01';
    if (periodFilter === 'TODAY') return { start: refToday, end: refToday, label: 'Today (01 Dec 2026)' };
    if (periodFilter === 'WEEK') return { start: '2026-11-25', end: '2026-12-01', label: 'This Week' };
    if (periodFilter === 'MONTH') return { start: '2026-11-01', end: '2026-12-31', label: 'Current Period (Nov–Dec)' };
    if (periodFilter === 'QUARTER') return { start: '2026-10-01', end: '2026-12-31', label: 'Q3 FY 2026–27' };
    if (periodFilter === 'CUSTOM') return { start: customStart, end: customEnd, label: 'Custom Range' };
    return { start: '2026-04-01', end: '2027-03-31', label: `FY ${state.businessProfile.financialYear}` };
  }, [periodFilter, customStart, customEnd, state.businessProfile.financialYear]);

  const inRange = (d) => {
    if (!d) return false;
    return d >= dateBounds.start && d <= dateBounds.end;
  };

  const filteredInvoices = useMemo(
    () =>
      state.invoices.filter(
        (i) => i.invoiceStatus === 'Finalized' && inRange(i.invoiceDate)
      ),
    [state.invoices, dateBounds]
  );

  const filteredPurchases = useMemo(
    () =>
      state.purchaseBills.filter(
        (b) => b.status === 'Finalized' && inRange(b.billDate)
      ),
    [state.purchaseBills, dateBounds]
  );

  const filteredPayments = useMemo(
    () => state.payments.filter((p) => p.status !== 'Cancelled' && inRange(p.date)),
    [state.payments, dateBounds]
  );

  const filteredExpenses = useMemo(
    () => state.expenses.filter((e) => e.status !== 'Cancelled' && inRange(e.date)),
    [state.expenses, dateBounds]
  );

  // KPI Metrics derived directly from underlying records & ledger balances
  const metrics = useMemo(() => {
    const totalSales = round2(filteredInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0));
    const totalPurchases = round2(filteredPurchases.reduce((s, b) => s + Number(b.grandTotal || 0), 0));

    // Receivables & Payables from live ledger or open documents
    const totalReceivables = round2(
      state.invoices
        .filter((i) => i.invoiceStatus === 'Finalized' && inRange(i.invoiceDate))
        .reduce((s, i) => s + Number(i.balanceDue || 0), 0)
    );
    const totalPayables = round2(
      state.purchaseBills
        .filter((b) => b.status === 'Finalized' && inRange(b.billDate))
        .reduce((s, b) => s + Number(b.balanceDue || 0), 0)
    );

    const outstandingInvoicesCount = state.invoices.filter(
      (i) => i.invoiceStatus === 'Finalized' && Number(i.balanceDue || 0) > 0 && inRange(i.invoiceDate)
    ).length;

    const cashLedger = financials.ledgers.find((l) => l.id === SYSTEM_ACCOUNTS.CASH);
    const cashInHand = round2(cashLedger?.netBalance || 0);

    const bankBalance = round2(
      state.bankAccounts.reduce((s, b) => {
        const l = financials.ledgers.find((acc) => acc.id === b.id);
        return s + Number(l?.netBalance ?? b.openingBalance ?? 0);
      }, 0)
    );

    const gstr3b = buildGSTR3BSummary({
      invoices: filteredInvoices,
      creditNotes: state.creditNotes.filter((c) => inRange(c.date)),
      debitNotes: state.debitNotes.filter((d) => inRange(d.date)),
      purchaseBills: filteredPurchases,
      purchaseReturns: state.purchaseReturns.filter((r) => inRange(r.date)),
      expenses: filteredExpenses,
      customers: state.customers,
      period: 'ALL',
    });

    return {
      totalSales,
      totalPurchases,
      totalReceivables,
      totalPayables,
      cashInHand,
      bankBalance,
      gstPayable: gstr3b.netTaxPayable.total,
      outputGst: gstr3b.outwardTaxable.totalTax,
      inputGst: gstr3b.eligibleITC.total,
      outstandingInvoicesCount,
    };
  }, [
    filteredInvoices,
    filteredPurchases,
    filteredExpenses,
    state,
    financials.ledgers,
    dateBounds,
  ]);

  // Monthly Sales vs Purchase + Revenue Trend + Payment Collection
  const monthlyData = useMemo(() => {
    const months = getFinancialYearMonths(state.businessProfile.financialYear);
    return months.map((m) => {
      const sales = round2(
        filteredInvoices
          .filter((i) => i.invoiceDate.startsWith(m.key))
          .reduce((s, i) => s + Number(i.grandTotal || 0), 0)
      );
      const purchases = round2(
        filteredPurchases
          .filter((b) => b.billDate.startsWith(m.key))
          .reduce((s, b) => s + Number(b.grandTotal || 0), 0)
      );
      const collections = round2(
        filteredPayments
          .filter((p) => p.date.startsWith(m.key))
          .reduce((s, p) => s + Number(p.amount || 0), 0)
      );
      return {
        month: m.label,
        sales,
        purchases,
        collections,
      };
    });
  }, [filteredInvoices, filteredPurchases, filteredPayments, state.businessProfile.financialYear]);

  // Sales by Customer Pie Chart
  const salesByCustomer = useMemo(() => {
    const map = new Map();
    filteredInvoices.forEach((inv) => {
      map.set(inv.customerName, round2((map.get(inv.customerName) || 0) + Number(inv.grandTotal || 0)));
    });
    const sorted = Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    if (sorted.length <= 5) return sorted;
    const top = sorted.slice(0, 5);
    const others = round2(sorted.slice(5).reduce((s, x) => s + x.value, 0));
    return [...top, { name: 'Other Customers', value: others }];
  }, [filteredInvoices]);

  // Expense Distribution Doughnut Chart
  const expenseByCategory = useMemo(() => {
    const map = new Map();
    filteredExpenses.forEach((exp) => {
      map.set(exp.category, round2((map.get(exp.category) || 0) + Number(exp.amount || 0)));
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredExpenses]);

  const currentFilingPeriod = '2026-11';
  const filingMeta = state.gstFilingStatus[currentFilingPeriod] || {
    gstr1: 'Pending',
    gstr3b: 'Pending',
  };

  return (
    <div className="space-y-6">
      {/* Header & Period Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Business Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {state.businessProfile.name} · GSTIN {state.businessProfile.gstin} (Demo) ·{' '}
            {dateBounds.label}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            {[
              { id: 'TODAY', label: 'Today' },
              { id: 'WEEK', label: 'Week' },
              { id: 'MONTH', label: 'Month' },
              { id: 'QUARTER', label: 'Quarter' },
              { id: 'FY', label: 'FY 26–27' },
              { id: 'CUSTOM', label: 'Custom' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPeriodFilter(f.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  periodFilter === f.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {periodFilter === 'CUSTOM' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('/sales/invoices/new')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Tax Invoice</span>
          </button>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: 'Create Sales Invoice', icon: FilePlus2, onClick: () => navigate('/sales/invoices/new') },
          { label: 'Add Customer', icon: UserPlus, onClick: () => navigate('/customers?action=new') },
          { label: 'Add Product', icon: PackagePlus, onClick: () => navigate('/products?action=new') },
          { label: 'Record Payment', icon: CreditCard, onClick: () => setPaymentModalOpen(true) },
          { label: 'Add Expense', icon: Wallet, onClick: () => navigate('/expenses?action=new') },
          { label: 'Create Quotation', icon: Receipt, onClick: () => navigate('/sales/quotations?action=new') },
        ].map((qa) => {
          const Icon = qa.icon;
          return (
            <button
              key={qa.label}
              type="button"
              onClick={qa.onClick}
              className="flex items-center gap-2 px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50/40 transition-colors"
            >
              <Icon className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">{qa.label}</span>
            </button>
          );
        })}
      </div>

      {/* 8 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales"
          value={formatCurrency(metrics.totalSales)}
          subtitle={`${filteredInvoices.length} finalized invoices`}
          trend="14.2%"
          trendDirection="up"
          icon={TrendingUp}
          accentColor="blue"
          onClick={() => navigate('/sales/invoices')}
        />
        <StatCard
          title="Total Purchases"
          value={formatCurrency(metrics.totalPurchases)}
          subtitle={`${filteredPurchases.length} purchase bills`}
          trend="6.8%"
          trendDirection="up"
          icon={ShoppingBag}
          accentColor="slate"
          onClick={() => navigate('/purchase/bills')}
        />
        <StatCard
          title="Total Receivables"
          value={formatCurrency(metrics.totalReceivables)}
          subtitle="Pending customer dues"
          trend={`${metrics.outstandingInvoicesCount} open`}
          trendDirection="down"
          icon={Receipt}
          accentColor="amber"
          onClick={() => navigate('/customers')}
        />
        <StatCard
          title="Total Payables"
          value={formatCurrency(metrics.totalPayables)}
          subtitle="Due to suppliers"
          trend="Active bills"
          trendDirection="up"
          icon={Building2}
          accentColor="red"
          onClick={() => navigate('/suppliers')}
        />
        <StatCard
          title="Cash in Hand"
          value={formatCurrency(metrics.cashInHand)}
          subtitle="Jaipur Cash Ledger"
          icon={Banknote}
          accentColor="green"
          onClick={() => navigate('/accounting/ledger')}
        />
        <StatCard
          title="Bank Balance"
          value={formatCurrency(metrics.bankBalance)}
          subtitle={`${state.bankAccounts.length} linked accounts`}
          icon={Landmark}
          accentColor="blue"
          onClick={() => navigate('/banking')}
        />
        <StatCard
          title="Net GST Payable"
          value={formatCurrency(metrics.gstPayable)}
          subtitle={`Out ${formatCompactCurrency(metrics.outputGst)} · ITC ${formatCompactCurrency(metrics.inputGst)}`}
          icon={FileSpreadsheet}
          accentColor="amber"
          onClick={() => navigate('/gst')}
        />
        <StatCard
          title="Outstanding Invoices"
          value={String(metrics.outstandingInvoicesCount)}
          subtitle="Unpaid / Partially Paid / Overdue"
          icon={AlertCircle}
          accentColor="red"
          onClick={() => navigate('/sales/invoices')}
        />
      </div>

      {/* Charts Row 1: Monthly Sales vs Purchase + Revenue Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Monthly Sales vs Purchase</h2>
              <p className="text-xs text-slate-500">Tax-inclusive billing comparison (INR)</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                />
                <Tooltip
                  formatter={(v) => formatCurrency(v)}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="sales" name="Sales" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="purchases" name="Purchases" fill="#94A3B8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Revenue Trend</h2>
              <p className="text-xs text-slate-500">Monthly invoiced revenue trajectory</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                />
                <Tooltip
                  formatter={(v) => formatCurrency(v)}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="sales"
                  name="Revenue"
                  stroke="#2563EB"
                  strokeWidth={2.25}
                  dot={{ r: 3, fill: '#2563EB' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Payment Collection Area + Sales by Customer Pie + Expense Distribution Doughnut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900">Payment Collection</h2>
          <p className="text-xs text-slate-500 mb-4">Receipts collected by month</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                />
                <Tooltip
                  formatter={(v) => formatCurrency(v)}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="collections"
                  name="Collected"
                  stroke="#16A34A"
                  fill="#DCFCE7"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900">Sales by Customer</h2>
          <p className="text-xs text-slate-500 mb-4">Top customer revenue share</p>
          <div className="h-56">
            {salesByCustomer.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No sales in selected period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={salesByCustomer}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={72}
                  >
                    {salesByCustomer.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900">Expense Distribution</h2>
          <p className="text-xs text-slate-500 mb-4">Operating expenses by category</p>
          <div className="h-56">
            {expenseByCategory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No expenses in selected period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseByCategory}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={72}
                  >
                    {expenseByCategory.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* GST Overview & Recent Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* GST Compliance Summary */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">GST Summary &amp; Compliance</h2>
                <p className="text-xs text-slate-500">
                  Simulated local summary · Not filed on GSTN portal
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/gst')}
                className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-0.5"
              >
                <span>Open GST Hub</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Output GST Liability</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {formatCurrency(metrics.outputGst)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Eligible Input Tax Credit (ITC)</span>
                <span className="font-mono-num font-semibold text-emerald-700">
                  -{formatCurrency(metrics.inputGst)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="font-medium text-slate-900">Net GST Payable</span>
                <span className="font-mono-num font-bold text-blue-700">
                  {formatCurrency(metrics.gstPayable)}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-medium">GSTR-1 (Nov 2026)</span>
                <StatusBadge status={filingMeta.gstr1} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-medium">GSTR-3B (Nov 2026)</span>
                <StatusBadge status={filingMeta.gstr3b} />
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Upcoming: GSTR-1 (11 Dec) · GSTR-3B (20 Dec)</span>
            </span>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Recent Transactions</h2>
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
              {[
                { id: 'invoices', label: 'Sales Invoices' },
                { id: 'payments', label: 'Payments' },
                { id: 'purchases', label: 'Purchases' },
                { id: 'expenses', label: 'Expenses' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRecentTab(t.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    recentTab === t.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            {recentTab === 'invoices' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Invoice #</th>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Customer</th>
                    <th className="py-2 pr-3 font-medium text-right">Amount</th>
                    <th className="py-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.slice(0, 6).map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-mono-num font-medium text-blue-700">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500">{formatDate(inv.invoiceDate)}</td>
                      <td className="py-2.5 pr-3 text-slate-800 truncate max-w-[180px]">
                        {inv.customerName}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono-num font-medium">
                        {formatCurrency(inv.grandTotal)}
                      </td>
                      <td className="py-2.5 text-right">
                        <StatusBadge status={inv.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {recentTab === 'payments' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Receipt #</th>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Customer</th>
                    <th className="py-2 pr-3 font-medium">Mode</th>
                    <th className="py-2 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.slice(0, 6).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-mono-num font-medium text-emerald-700">
                        {p.receiptNumber}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500">{formatDate(p.date)}</td>
                      <td className="py-2.5 pr-3 text-slate-800 truncate max-w-[180px]">
                        {p.customerName}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">{p.paymentMode}</td>
                      <td className="py-2.5 text-right font-mono-num font-semibold text-emerald-700">
                        {formatCurrency(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {recentTab === 'purchases' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Bill #</th>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Supplier</th>
                    <th className="py-2 pr-3 font-medium text-right">Amount</th>
                    <th className="py-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPurchases.slice(0, 6).map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-mono-num font-medium text-slate-900">
                        {b.billNumber}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500">{formatDate(b.billDate)}</td>
                      <td className="py-2.5 pr-3 text-slate-800 truncate max-w-[180px]">
                        {b.supplierName}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono-num font-medium">
                        {formatCurrency(b.grandTotal)}
                      </td>
                      <td className="py-2.5 text-right">
                        <StatusBadge status={b.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {recentTab === 'expenses' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Expense #</th>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Category</th>
                    <th className="py-2 pr-3 font-medium">Vendor</th>
                    <th className="py-2 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.slice(0, 6).map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-mono-num font-medium text-slate-900">
                        {e.expenseNumber}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500">{formatDate(e.date)}</td>
                      <td className="py-2.5 pr-3 text-slate-700">{e.category}</td>
                      <td className="py-2.5 pr-3 text-slate-600 truncate max-w-[140px]">
                        {e.vendor}
                      </td>
                      <td className="py-2.5 text-right font-mono-num font-semibold">
                        {formatCurrency(e.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <RecordPaymentModal open={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} />
    </div>
  );
}
