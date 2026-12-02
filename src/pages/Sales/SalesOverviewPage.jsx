import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileMinus2,
  FileText,
  Plus,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { formatCurrency, formatDate, getFinancialYearMonths, round2 } from '../../utils/formatters';

export default function SalesOverviewPage() {
  const { state } = useApp();
  const navigate = useNavigate();

  const finalized = useMemo(
    () => state.invoices.filter((i) => i.invoiceStatus === 'Finalized'),
    [state.invoices]
  );

  const stats = useMemo(() => {
    const totalSales = round2(finalized.reduce((s, i) => s + Number(i.grandTotal || 0), 0));
    const paid = finalized.filter((i) => i.paymentStatus === 'Paid').length;
    const unpaid = finalized.filter((i) => i.paymentStatus === 'Unpaid').length;
    const partial = finalized.filter((i) => i.paymentStatus === 'Partially Paid').length;
    const overdue = finalized.filter((i) => i.paymentStatus === 'Overdue').length;
    const returnsVal = round2(
      state.salesReturns.reduce((s, r) => s + Number(r.grandTotal || 0), 0)
    );
    const cnVal = round2(state.creditNotes.reduce((s, c) => s + Number(c.grandTotal || 0), 0));
    return {
      totalSales,
      totalInvoices: finalized.length,
      paid,
      unpaid,
      partial,
      overdue,
      returnsCount: state.salesReturns.length,
      returnsVal,
      cnCount: state.creditNotes.length,
      cnVal,
    };
  }, [finalized, state.salesReturns, state.creditNotes]);

  const monthlyChart = useMemo(() => {
    return getFinancialYearMonths(state.businessProfile.financialYear).map((m) => ({
      month: m.label,
      taxable: round2(
        finalized
          .filter((i) => i.invoiceDate.startsWith(m.key))
          .reduce((s, i) => s + Number(i.taxableAmount || 0), 0)
      ),
      tax: round2(
        finalized
          .filter((i) => i.invoiceDate.startsWith(m.key))
          .reduce((s, i) => s + Number(i.totalTax || 0), 0)
      ),
    }));
  }, [finalized, state.businessProfile.financialYear]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Overview"
        description="Monitor GST tax invoices, collections, quotations, orders, and credit notes."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Sales' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/sales/invoices')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              View All Invoices
            </button>
            <button
              type="button"
              onClick={() => navigate('/sales/invoices/new')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              <span>Create Tax Invoice</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales Value"
          value={formatCurrency(stats.totalSales)}
          subtitle={`${stats.totalInvoices} finalized invoices`}
          icon={Receipt}
          accentColor="blue"
          onClick={() => navigate('/sales/invoices')}
        />
        <StatCard
          title="Paid Invoices"
          value={String(stats.paid)}
          subtitle="Settled in full"
          icon={CheckCircle2}
          accentColor="green"
          onClick={() => navigate('/sales/invoices')}
        />
        <StatCard
          title="Unpaid & Partially Paid"
          value={`${stats.unpaid + stats.partial}`}
          subtitle={`${stats.unpaid} unpaid · ${stats.partial} partial`}
          icon={Clock}
          accentColor="amber"
          onClick={() => navigate('/sales/invoices')}
        />
        <StatCard
          title="Overdue Invoices"
          value={String(stats.overdue)}
          subtitle="Requires payment follow-up"
          icon={AlertCircle}
          accentColor="red"
          onClick={() => navigate('/sales/invoices')}
        />
        <StatCard
          title="Sales Returns"
          value={formatCurrency(stats.returnsVal)}
          subtitle={`${stats.returnsCount} return documents`}
          icon={RotateCcw}
          accentColor="slate"
          onClick={() => navigate('/sales/returns')}
        />
        <StatCard
          title="Credit Notes Issued"
          value={formatCurrency(stats.cnVal)}
          subtitle={`${stats.cnCount} credit notes`}
          icon={FileMinus2}
          accentColor="amber"
          onClick={() => navigate('/sales/credit-notes')}
        />
        <StatCard
          title="Active Quotations"
          value={String(state.quotations.length)}
          subtitle="Convertible to Tax Invoices"
          icon={FileText}
          accentColor="blue"
          onClick={() => navigate('/sales/quotations')}
        />
        <StatCard
          title="Sales Orders"
          value={String(state.salesOrders.length)}
          subtitle="Confirmed & pending dispatch"
          icon={FileText}
          accentColor="slate"
          onClick={() => navigate('/sales/orders')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900">Monthly Taxable Sales &amp; GST</h2>
          <p className="text-xs text-slate-500 mb-4">Breakdown of outward taxable value vs GST collected</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Bar dataKey="taxable" name="Taxable Sales" stackId="a" fill="#2563EB" />
                <Bar dataKey="tax" name="Output GST" stackId="a" fill="#60A5FA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent Sales Invoices</h2>
            <Link to="/sales/invoices" className="text-xs text-blue-600 hover:underline">
              See all
            </Link>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {state.invoices.slice(0, 6).map((inv) => (
              <div key={inv.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono-num font-semibold text-slate-900">{inv.invoiceNumber}</p>
                  <p className="text-slate-500 truncate">
                    {inv.customerName} · {formatDate(inv.invoiceDate)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono-num font-semibold text-slate-900">
                    {formatCurrency(inv.grandTotal)}
                  </p>
                  <div className="mt-0.5">
                    <StatusBadge status={inv.paymentStatus} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
