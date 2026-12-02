import React, { useMemo, useState } from 'react';
import { RefreshCw, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { exportToCSV, formatCurrency, formatDate, round2 } from '../../utils/formatters';
import { reconcileGSTR2B } from '../../utils/gstEngine';

export default function GSTR2ReconciliationPage() {
  const { state, importGstr2bSample, addToast } = useApp();
  const [statusFilter, setStatusFilter] = useState('ALL');

  const reconRows = useMemo(
    () => reconcileGSTR2B(state.purchaseBills, state.gstr2bPortalRecords),
    [state.purchaseBills, state.gstr2bPortalRecords]
  );

  const filtered =
    statusFilter === 'ALL' ? reconRows : reconRows.filter((r) => r.status === statusFilter);

  const counts = useMemo(() => {
    const matched = reconRows.filter((r) => r.status === 'Matched').length;
    const mismatched = reconRows.filter((r) => r.status === 'Mismatched').length;
    const missing2b = reconRows.filter((r) => r.status === 'Missing in 2B').length;
    const missingBooks = reconRows.filter((r) => r.status === 'Missing in Books').length;
    const totalDiff = round2(reconRows.reduce((s, r) => s + Math.abs(r.difference || 0), 0));
    return { matched, mismatched, missing2b, missingBooks, totalDiff };
  }, [reconRows]);

  const handleLoadFreshSample = () => {
    const sample = state.purchaseBills
      .filter((b) => b.status !== 'Cancelled')
      .map((b, idx) => {
        if (idx === 1) {
          return {
            billNumber: b.billNumber,
            billDate: b.billDate,
            supplierName: b.supplierName,
            supplierGstin: b.supplierGstin,
            taxableAmount: round2(b.taxableAmount - 1500),
            cgst: round2(b.cgst ? b.cgst - 135 : 0),
            sgst: round2(b.sgst ? b.sgst - 135 : 0),
            igst: round2(b.igst ? b.igst - 270 : 0),
          };
        }
        return {
          billNumber: b.billNumber,
          billDate: b.billDate,
          supplierName: b.supplierName,
          supplierGstin: b.supplierGstin,
          taxableAmount: b.taxableAmount,
          cgst: b.cgst,
          sgst: b.sgst,
          igst: b.igst,
        };
      });
    importGstr2bSample(sample);
  };

  const columns = [
    {
      key: 'billNumber',
      label: 'Bill / Invoice #',
      sortable: true,
      render: (r) => <span className="font-mono-num font-semibold text-slate-900">{r.billNumber}</span>,
    },
    { key: 'billDate', label: 'Date', render: (r) => formatDate(r.billDate) },
    {
      key: 'supplierName',
      label: 'Supplier',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.supplierName}</p>
          <p className="text-[11px] font-mono-num text-slate-500">{r.supplierGstin}</p>
        </div>
      ),
    },
    {
      key: 'booksTaxable',
      label: 'Books Taxable',
      align: 'right',
      render: (r) => formatCurrency(r.booksTaxable),
    },
    {
      key: 'booksGst',
      label: 'Books GST',
      align: 'right',
      render: (r) => formatCurrency(r.booksGst),
    },
    {
      key: 'portalGst',
      label: '2B Portal GST',
      align: 'right',
      render: (r) => formatCurrency(r.portalGst),
    },
    {
      key: 'difference',
      label: 'GST Diff',
      align: 'right',
      render: (r) => (
        <span
          className={`font-semibold ${
            Math.abs(r.difference) > 1 ? 'text-red-600' : 'text-emerald-700'
          }`}
        >
          {formatCurrency(r.difference)}
        </span>
      ),
    },
    { key: 'status', label: 'Match Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="GSTR-2A / GSTR-2B Reconciliation (Demo)"
        description="Compare purchase register bills against simulated GSTR-2B portal records to identify ITC gaps."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'GST & Taxation', to: '/gst' },
          { label: '2A/2B Reconciliation' },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={handleLoadFreshSample}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Sample 2B Data</span>
            </button>
            <button
              type="button"
              onClick={() => addToast('Reconciliation refreshed against current Purchase Bills', 'success')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Run Matching</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Matched Invoices" value={String(counts.matched)} accentColor="green" />
        <StatCard title="Mismatched GST" value={String(counts.mismatched)} accentColor="amber" />
        <StatCard title="Missing in 2B" value={String(counts.missing2b)} accentColor="red" />
        <StatCard title="Missing in Books" value={String(counts.missingBooks)} accentColor="amber" />
        <StatCard
          title="Total GST Variance"
          value={formatCurrency(counts.totalDiff)}
          accentColor="red"
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        searchPlaceholder="Search bill #, supplier, or GSTIN..."
        searchKeys={['billNumber', 'supplierName', 'supplierGstin']}
        onExportCSV={(rows) =>
          exportToCSV(
            'gstr2b_reconciliation_demo',
            ['Bill #', 'Date', 'Supplier', 'GSTIN', 'Books GST', '2B GST', 'Difference', 'Status'],
            rows.map((r) => [
              r.billNumber,
              r.billDate,
              r.supplierName,
              r.supplierGstin,
              r.booksGst,
              r.portalGst,
              r.difference,
              r.status,
            ])
          )
        }
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="ALL">All Match Statuses</option>
            <option value="Matched">Matched</option>
            <option value="Mismatched">Mismatched</option>
            <option value="Missing in 2B">Missing in 2B</option>
            <option value="Missing in Books">Missing in Books</option>
            <option value="Duplicate">Duplicate</option>
          </select>
        }
      />
    </div>
  );
}
