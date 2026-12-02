import React, { useMemo, useState } from 'react';
import { FileCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import { formatCurrency } from '../../utils/formatters';
import { buildGSTR3BSummary } from '../../utils/gstEngine';

export default function GSTR3BPage() {
  const { state, updateGSTFilingStatus } = useApp();
  const [period, setPeriod] = useState('ALL');
  const [interest, setInterest] = useState(0);
  const [lateFee, setLateFee] = useState(0);

  const gstr3b = useMemo(
    () =>
      buildGSTR3BSummary({
        invoices: state.invoices,
        creditNotes: state.creditNotes,
        debitNotes: state.debitNotes,
        purchaseBills: state.purchaseBills,
        purchaseReturns: state.purchaseReturns,
        expenses: state.expenses,
        customers: state.customers,
        period,
        interest,
        lateFee,
      }),
    [state, period, interest, lateFee]
  );

  const periodKey = period === 'ALL' ? '2026-11' : period;
  const currentStatus = (state.gstFilingStatus[periodKey] || {}).gstr3b || 'Pending';

  return (
    <div className="space-y-5">
      <PageHeader
        title="GSTR-3B Summary (Demo)"
        description="Monthly self-assessment GST summary combining outward liabilities, eligible ITC, and net tax payable."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'GST & Taxation', to: '/gst' },
          { label: 'GSTR-3B' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">Full FY 2026–27</option>
              <option value="2026-11">November 2026</option>
              <option value="2026-10">October 2026</option>
              <option value="2026-09">September 2026</option>
            </select>
            <StatusBadge status={currentStatus} />
            <button
              type="button"
              onClick={() => updateGSTFilingStatus(periodKey, 'gstr3b', 'Demo Prepared')}
              className="px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
            >
              Mark Demo Prepared
            </button>
            <button
              type="button"
              onClick={() => updateGSTFilingStatus(periodKey, 'gstr3b', 'Demo Filed')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Mark Demo Filed</span>
            </button>
          </div>
        }
      />

      {/* 3.1 Outward & Reverse Charge Supplies */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Table 3.1 — Outward Supplies &amp; Inward Supplies Liable to Reverse Charge
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-3.5 font-semibold">Nature of Supplies</th>
                <th className="p-3.5 font-semibold text-right">Total Taxable Value</th>
                <th className="p-3.5 font-semibold text-right">IGST</th>
                <th className="p-3.5 font-semibold text-right">CGST</th>
                <th className="p-3.5 font-semibold text-right">SGST</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-3.5 font-medium text-slate-900">
                  (a) Outward taxable supplies (other than zero rated, nil rated &amp; exempted)
                </td>
                <td className="p-3.5 text-right font-mono-num">
                  {formatCurrency(gstr3b.outwardTaxable.taxableAmount)}
                </td>
                <td className="p-3.5 text-right font-mono-num">
                  {formatCurrency(gstr3b.outwardTaxable.igst)}
                </td>
                <td className="p-3.5 text-right font-mono-num">
                  {formatCurrency(gstr3b.outwardTaxable.cgst)}
                </td>
                <td className="p-3.5 text-right font-mono-num">
                  {formatCurrency(gstr3b.outwardTaxable.sgst)}
                </td>
              </tr>
              <tr>
                <td className="p-3.5 text-slate-700">
                  (b) Outward taxable supplies (zero rated / exports)
                </td>
                <td className="p-3.5 text-right font-mono-num">
                  {formatCurrency(gstr3b.zeroRated.taxableAmount)}
                </td>
                <td className="p-3.5 text-right font-mono-num">
                  {formatCurrency(gstr3b.zeroRated.igst)}
                </td>
                <td className="p-3.5 text-right font-mono-num">₹0.00</td>
                <td className="p-3.5 text-right font-mono-num">₹0.00</td>
              </tr>
              <tr>
                <td className="p-3.5 text-slate-700">
                  (c) Other outward supplies (Nil rated, exempted)
                </td>
                <td className="p-3.5 text-right font-mono-num">
                  {formatCurrency(gstr3b.exemptSupplies.taxableAmount)}
                </td>
                <td className="p-3.5 text-right font-mono-num">₹0.00</td>
                <td className="p-3.5 text-right font-mono-num">₹0.00</td>
                <td className="p-3.5 text-right font-mono-num">₹0.00</td>
              </tr>
              <tr>
                <td className="p-3.5 text-slate-700">
                  (d) Inward / supplies liable to Reverse Charge (RCM)
                </td>
                <td className="p-3.5 text-right font-mono-num">—</td>
                <td colSpan={3} className="p-3.5 text-right font-mono-num">
                  {formatCurrency(gstr3b.reverseCharge.taxAmount)} (Total RCM)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Table 4: Eligible ITC */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
            Table 4 — Eligible Input Tax Credit (ITC)
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Eligible IGST Credit</span>
              <span className="font-mono-num font-medium">
                {formatCurrency(gstr3b.eligibleITC.igst)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Eligible CGST Credit</span>
              <span className="font-mono-num font-medium">
                {formatCurrency(gstr3b.eligibleITC.cgst)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Eligible SGST Credit</span>
              <span className="font-mono-num font-medium">
                {formatCurrency(gstr3b.eligibleITC.sgst)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between font-semibold text-emerald-700">
              <span>Total Net ITC Available</span>
              <span className="font-mono-num">{formatCurrency(gstr3b.eligibleITC.total)}</span>
            </div>
            <div className="py-2.5 flex justify-between text-slate-500">
              <span>Ineligible ITC (Non-creditable expenses)</span>
              <span className="font-mono-num">{formatCurrency(gstr3b.ineligibleITC)}</span>
            </div>
          </div>
        </div>

        {/* Table 5.1 & 6.1: Interest, Late Fee & Net Tax Liability */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
            Table 5.1 &amp; 6.1 — Interest, Late Fee &amp; Net Tax Liability
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-600 mb-1">Interest Payable (₹)</label>
              <input
                type="number"
                min="0"
                value={interest}
                onChange={(e) => setInterest(Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Late Fee (₹)</label>
              <input
                type="number"
                min="0"
                value={lateFee}
                onChange={(e) => setLateFee(Number(e.target.value))}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
          <div className="divide-y divide-slate-100 text-xs pt-2">
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Net IGST Payable</span>
              <span className="font-mono-num">{formatCurrency(gstr3b.netTaxPayable.igst)}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Net CGST Payable</span>
              <span className="font-mono-num">{formatCurrency(gstr3b.netTaxPayable.cgst)}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-600">Net SGST Payable</span>
              <span className="font-mono-num">{formatCurrency(gstr3b.netTaxPayable.sgst)}</span>
            </div>
            <div className="py-2.5 flex justify-between text-sm font-bold text-blue-700">
              <span>Net Cash Tax Liability (incl. Interest/Fee)</span>
              <span className="font-mono-num">{formatCurrency(gstr3b.netTaxPayable.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
