import React, { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { computeSupplierSummary } from '../../utils/accountingEngine';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function SupplierDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useApp();

  const supplier = state.suppliers.find((s) => s.id === id);

  const summary = useMemo(() => {
    if (!supplier) return null;
    return computeSupplierSummary(
      supplier,
      state.purchaseBills,
      state.supplierPayments,
      state.purchaseReturns
    );
  }, [supplier, state]);

  if (!supplier) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm font-semibold">Supplier not found</p>
        <button
          type="button"
          onClick={() => navigate('/suppliers')}
          className="mt-3 px-4 py-2 text-xs text-white bg-blue-600 rounded-lg"
        >
          Back to Suppliers
        </button>
      </div>
    );
  }

  const bills = state.purchaseBills.filter((b) => b.supplierId === id);
  const pmts = state.supplierPayments.filter((p) => p.supplierId === id);

  return (
    <div className="space-y-5">
      <PageHeader
        title={supplier.name}
        description={`${supplier.code} · GSTIN: ${supplier.gstin || '—'} · ${supplier.city}, ${supplier.state}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Suppliers', to: '/suppliers' },
          { label: supplier.name },
        ]}
        actions={
          <button
            type="button"
            onClick={() => navigate('/suppliers')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Suppliers</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard
          title="Opening Balance"
          value={formatCurrency(supplier.openingBalance)}
          accentColor="slate"
        />
        <StatCard
          title="Total Purchases"
          value={formatCurrency(summary.totalPurchases)}
          subtitle={`${summary.billCount} bills`}
          accentColor="blue"
        />
        <StatCard
          title="Payments Made"
          value={formatCurrency(summary.totalPayments)}
          accentColor="green"
        />
        <StatCard
          title="Outstanding Payable"
          value={formatCurrency(summary.outstanding)}
          accentColor={summary.outstanding > 0 ? 'red' : 'green'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Purchase Bills</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Bill #</th>
                <th className="py-2">Date</th>
                <th className="py-2 text-right">Amount</th>
                <th className="py-2 text-right">Due</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bills.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 font-mono-num font-semibold">{b.billNumber}</td>
                  <td className="py-2.5">{formatDate(b.billDate)}</td>
                  <td className="py-2.5 text-right font-mono-num">{formatCurrency(b.grandTotal)}</td>
                  <td className="py-2.5 text-right font-mono-num text-red-600">
                    {formatCurrency(b.balanceDue)}
                  </td>
                  <td className="py-2.5 text-right">
                    <StatusBadge status={b.paymentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Supplier Payments</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Payment #</th>
                <th className="py-2">Date</th>
                <th className="py-2">Bill #</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pmts.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 font-mono-num font-semibold text-emerald-700">
                    {p.paymentNumber}
                  </td>
                  <td className="py-2.5">{formatDate(p.date)}</td>
                  <td className="py-2.5 font-mono-num">{p.billNumber}</td>
                  <td className="py-2.5 text-right font-mono-num font-semibold">
                    {formatCurrency(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
