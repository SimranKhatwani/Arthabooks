import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  GitCompare,
  Settings,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { formatCurrency, getFinancialYearMonths, round2 } from '../../utils/formatters';
import { buildGSTR3BSummary } from '../../utils/gstEngine';

export default function GSTDashboardPage() {
  const { state } = useApp();
  const navigate = useNavigate();

  const summary = useMemo(
    () =>
      buildGSTR3BSummary({
        invoices: state.invoices,
        creditNotes: state.creditNotes,
        debitNotes: state.debitNotes,
        purchaseBills: state.purchaseBills,
        purchaseReturns: state.purchaseReturns,
        expenses: state.expenses,
        customers: state.customers,
        period: 'ALL',
      }),
    [state]
  );

  const monthlyTaxChart = useMemo(() => {
    return getFinancialYearMonths(state.businessProfile.financialYear).map((m) => {
      const output = round2(
        state.invoices
          .filter((i) => i.invoiceStatus === 'Finalized' && i.invoiceDate.startsWith(m.key))
          .reduce((s, i) => s + Number(i.totalTax || 0), 0)
      );
      const itc = round2(
        state.purchaseBills
          .filter((b) => b.status === 'Finalized' && b.billDate.startsWith(m.key))
          .reduce((s, b) => s + Number(b.totalTax || 0), 0) +
          state.expenses
            .filter((e) => e.status !== 'Cancelled' && e.itcEligible && e.date.startsWith(m.key))
            .reduce((s, e) => s + Number(e.gstAmount || 0), 0)
      );
      return { month: m.label, output, itc };
    });
  }, [state]);

  const filingPeriods = [
    { period: '2026-10', label: 'October 2026', gstr1Due: '11 Nov 2026', gstr3bDue: '20 Nov 2026' },
    { period: '2026-11', label: 'November 2026', gstr1Due: '11 Dec 2026', gstr3bDue: '20 Dec 2026' },
    { period: '2026-12', label: 'December 2026', gstr1Due: '11 Jan 2027', gstr3bDue: '20 Jan 2027' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="GST &amp; Taxation Dashboard"
        description={`Simulated GST compliance summary for ${state.businessProfile.name} (${state.businessProfile.gstin}) · Prototype calculations only.`}
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'GST & Taxation' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/gst/gstr-1')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Prepare GSTR-1
            </button>
            <button
              type="button"
              onClick={() => navigate('/gst/gstr-3b')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              View GSTR-3B
            </button>
          </>
        }
      />

      {/* Demo Notice */}
      <div className="px-4 py-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-center justify-between gap-3">
        <span>
          <strong>Prototype Compliance Mode:</strong> All GST summaries, ITC figures, and filing
          statuses are computed from your local demo transactions and are not submitted to GSTN.
        </span>
        <button
          type="button"
          onClick={() => navigate('/gst/config')}
          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>GST Config</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Outward Taxable Value"
          value={formatCurrency(summary.outwardTaxable.taxableAmount)}
          subtitle={`${summary.outwardTaxable.invoiceCount} taxable invoices`}
          icon={FileSpreadsheet}
          accentColor="blue"
          onClick={() => navigate('/gst/gstr-1')}
        />
        <StatCard
          title="Output CGST"
          value={formatCurrency(summary.outwardTaxable.cgst)}
          subtitle="Intra-state Central Tax"
          icon={FileSpreadsheet}
          accentColor="slate"
        />
        <StatCard
          title="Output SGST"
          value={formatCurrency(summary.outwardTaxable.sgst)}
          subtitle="Intra-state State Tax"
          icon={FileSpreadsheet}
          accentColor="slate"
        />
        <StatCard
          title="Output IGST"
          value={formatCurrency(summary.outwardTaxable.igst)}
          subtitle="Inter-state Integrated Tax"
          icon={FileSpreadsheet}
          accentColor="slate"
        />
        <StatCard
          title="Eligible Input Tax Credit"
          value={formatCurrency(summary.eligibleITC.total)}
          subtitle="From Purchases & Expenses"
          icon={CheckCircle2}
          accentColor="green"
          onClick={() => navigate('/gst/reconciliation')}
        />
        <StatCard
          title="Net GST Liability"
          value={formatCurrency(summary.netTaxPayable.total)}
          subtitle="Output Tax minus ITC"
          icon={FileSpreadsheet}
          accentColor="amber"
          onClick={() => navigate('/gst/gstr-3b')}
        />
      </div>

      {/* Chart + Filing Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900">Output GST vs Input Tax Credit</h2>
          <p className="text-xs text-slate-500 mb-4">Month-wise tax liability vs eligible ITC</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTaxChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="output" name="Output GST" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="itc" name="Input Tax Credit" fill="#16A34A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Simulated Return Filing Calendar</h2>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {filingPeriods.map((fp) => {
              const st = state.gstFilingStatus[fp.period] || {
                gstr1: 'Pending',
                gstr3b: 'Pending',
              };
              return (
                <div key={fp.period} className="py-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{fp.label}</span>
                    <span className="text-slate-500">Monthly Return</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">GSTR-1 (Target: {fp.gstr1Due})</span>
                    <StatusBadge status={st.gstr1} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">GSTR-3B (Target: {fp.gstr3bDue})</span>
                    <StatusBadge status={st.gstr3b} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => navigate('/gst/reconciliation')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100"
            >
              <GitCompare className="w-3.5 h-3.5 text-blue-600" />
              <span>2A/2B Recon</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/gst/reports')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100"
            >
              <span>GST Registers</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-blue-600" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
