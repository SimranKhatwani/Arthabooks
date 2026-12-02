import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  IndianRupee,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate, round2 } from '../../utils/formatters';
import { computeSupplierSummary } from '../../utils/accountingEngine';

export default function PurchaseOverviewPage() {
  const { state } = useApp();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const validBills = state.purchaseBills.filter((b) => b.status !== 'Cancelled' && b.status !== 'Draft');
    const totalPurchases = round2(validBills.reduce((s, b) => s + Number(b.grandTotal || 0), 0));
    const totalTaxable = round2(validBills.reduce((s, b) => s + Number(b.taxableAmount || 0), 0));
    const totalItc = round2(validBills.reduce((s, b) => s + Number(b.totalTax || 0), 0));
    const totalPayables = round2(validBills.reduce((s, b) => s + Number(b.balanceDue || 0), 0));
    const pendingPOs = state.purchaseOrders.filter((p) => p.status !== 'Billed' && p.status !== 'Cancelled').length;

    const topSuppliers = state.suppliers
      .map((sup) => ({
        ...sup,
        ...computeSupplierSummary(sup, state.purchaseBills, state.supplierPayments, state.purchaseReturns),
      }))
      .sort((a, b) => b.totalPurchases - a.totalPurchases)
      .slice(0, 5);

    const recentBills = [...state.purchaseBills]
      .sort((a, b) => new Date(b.billDate) - new Date(a.billDate))
      .slice(0, 6);

    return { totalPurchases, totalTaxable, totalItc, totalPayables, pendingPOs, topSuppliers, recentBills };
  }, [state.purchaseBills, state.purchaseOrders, state.suppliers, state.supplierPayments, state.purchaseReturns]);

  const quickModules = [
    {
      label: 'Purchase Bills',
      desc: 'Record vendor tax bills & input GST',
      to: '/purchase/bills',
      icon: FileSpreadsheet,
      count: `${state.purchaseBills.length} bills`,
    },
    {
      label: 'Purchase Orders',
      desc: 'Issue POs and convert to vendor bills',
      to: '/purchase/orders',
      icon: ClipboardList,
      count: `${state.purchaseOrders.length} orders`,
    },
    {
      label: 'Purchase Returns',
      desc: 'Debit supplier accounts & reverse ITC',
      to: '/purchase/returns',
      icon: RotateCcw,
      count: `${state.purchaseReturns.length} returns`,
    },
    {
      label: 'Supplier Payments',
      desc: 'Settle vendor payables via NEFT/UPI/Cheque',
      to: '/purchase/payments',
      icon: CreditCard,
      count: `${state.supplierPayments.length} payments`,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Purchase & Procurement"
        description="Manage vendor bills, purchase orders, input tax credit (ITC), and supplier settlements"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Purchase' }]}
        actions={
          <Link
            to="/purchase/bills"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Manage Purchase Bills</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Purchases (Incl. GST)"
          value={formatCurrency(stats.totalPurchases)}
          subtitle={`Taxable: ${formatCurrency(stats.totalTaxable)}`}
          icon={ShoppingBag}
          accentColor="blue"
          onClick={() => navigate('/purchase/bills')}
        />
        <StatCard
          title="Eligible Input GST (ITC)"
          value={formatCurrency(stats.totalItc)}
          subtitle="From finalized vendor bills"
          icon={FileSpreadsheet}
          accentColor="green"
          onClick={() => navigate('/gst/reconciliation')}
        />
        <StatCard
          title="Accounts Payable"
          value={formatCurrency(stats.totalPayables)}
          subtitle="Pending vendor dues"
          icon={IndianRupee}
          accentColor={stats.totalPayables > 0 ? 'amber' : 'green'}
          onClick={() => navigate('/purchase/payments')}
        />
        <StatCard
          title="Open Purchase Orders"
          value={String(stats.pendingPOs)}
          subtitle="Awaiting vendor billing"
          icon={ClipboardList}
          accentColor="slate"
          onClick={() => navigate('/purchase/orders')}
        />
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {quickModules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.to}
              to={mod.to}
              className="bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-300 hover:bg-blue-50/20 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-slate-500 font-mono-num">{mod.count}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{mod.label}</h3>
                <p className="text-xs text-slate-500 mt-1">{mod.desc}</p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center text-xs font-medium text-blue-600">
                <span>Open</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Purchase Bills */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Purchase Bills</h2>
            <Link to="/purchase/bills" className="text-xs font-medium text-blue-600 hover:underline">
              View All
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {stats.recentBills.map((bill) => (
              <div
                key={bill.id}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{bill.billNumber}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {bill.supplierName} · {formatDate(bill.billDate)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-slate-900 font-mono-num">
                    {formatCurrency(bill.grandTotal)}
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={bill.paymentStatus} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Suppliers */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Top Suppliers by Volume</h2>
            <Link to="/suppliers" className="text-xs font-medium text-blue-600 hover:underline">
              All Suppliers
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {stats.topSuppliers.map((sup) => (
              <div
                key={sup.id}
                onClick={() => navigate(`/suppliers/${sup.id}`)}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{sup.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {sup.city}, {sup.state} · {sup.billCount} bills
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-slate-900 font-mono-num">
                    {formatCurrency(sup.totalPurchases)}
                  </p>
                  <p className="text-xs text-slate-500 font-mono-num">
                    Due: {formatCurrency(sup.outstanding)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
