import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Eye,
  FileCheck2,
  RefreshCw,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function EInvoicePage() {
  const { state, generateDemoEInvoice, cancelDemoEInvoice } = useApp();
  const [statusFilter, setStatusFilter] = useState('All');
  const [detailRow, setDetailRow] = useState(null);

  // Combine finalized invoices with state.eInvoices so users can generate Demo IRN for any finalized invoice
  const combinedRows = useMemo(() => {
    const byInvId = new Map();
    state.eInvoices.forEach((e) => byInvId.set(e.invoiceId, e));

    const finalizedInvoices = state.invoices.filter(
      (i) => i.invoiceStatus === 'Finalized'
    );

    const rows = finalizedInvoices.map((inv) => {
      const existing = byInvId.get(inv.id);
      if (existing) {
        return { ...existing, invoiceRef: inv };
      }
      return {
        id: `pending_${inv.id}`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        customerName: inv.customerName,
        customerGstin: inv.customerGstin || '',
        invoiceDate: inv.invoiceDate,
        grandTotal: inv.grandTotal,
        irnStatus: 'Pending',
        demoRefId: '',
        ackNumber: '',
        generatedAt: '',
        remarks: inv.customerGstin
          ? 'Eligible for simulated demo B2B E-Invoice generation'
          : 'Unregistered recipient (demo check will flag missing GSTIN)',
        invoiceRef: inv,
      };
    });

    if (statusFilter === 'All') return rows;
    return rows.filter((r) => r.irnStatus === statusFilter);
  }, [state.eInvoices, state.invoices, statusFilter]);

  const counts = useMemo(() => {
    const allFinalized = state.invoices.filter((i) => i.invoiceStatus === 'Finalized');
    const byInvId = new Map(state.eInvoices.map((e) => [e.invoiceId, e]));
    let generated = 0;
    let pending = 0;
    let failed = 0;
    let cancelled = 0;
    allFinalized.forEach((inv) => {
      const e = byInvId.get(inv.id);
      if (!e || e.irnStatus === 'Pending') pending += 1;
      else if (e.irnStatus === 'Generated (Demo)') generated += 1;
      else if (e.irnStatus === 'Failed') failed += 1;
      else if (e.irnStatus === 'Cancelled') cancelled += 1;
    });
    return { generated, pending, failed, cancelled };
  }, [state.eInvoices, state.invoices]);

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      sortable: true,
      nowrap: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setDetailRow(r)}
          className="font-semibold text-blue-600 hover:underline"
        >
          {r.invoiceNumber}
        </button>
      ),
    },
    {
      key: 'invoiceDate',
      label: 'Date',
      sortable: true,
      nowrap: true,
      render: (r) => formatDate(r.invoiceDate),
    },
    {
      key: 'customerName',
      label: 'Recipient & GSTIN',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.customerName}</p>
          <p className="text-xs text-slate-500 font-mono-num">
            {r.customerGstin || 'No GSTIN (Unregistered)'}
          </p>
        </div>
      ),
    },
    {
      key: 'grandTotal',
      label: 'Invoice Value',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span>,
    },
    {
      key: 'demoRefId',
      label: 'Simulated Demo Ref ID',
      render: (r) =>
        r.demoRefId ? (
          <span className="font-mono-num text-xs text-slate-800">{r.demoRefId}</span>
        ) : (
          <span className="text-xs text-slate-400">Not generated</span>
        ),
    },
    {
      key: 'irnStatus',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.irnStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      nowrap: true,
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDetailRow(r)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
            title="View Demo Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          {(r.irnStatus === 'Pending' || r.irnStatus === 'Failed') && r.invoiceRef && (
            <button
              type="button"
              onClick={() => generateDemoEInvoice(r.invoiceRef)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Generate Demo IRN</span>
            </button>
          )}
          {r.irnStatus === 'Generated (Demo)' && (
            <button
              type="button"
              onClick={() => cancelDemoEInvoice(r.id)}
              className="p-1.5 rounded hover:bg-red-50 text-red-600"
              title="Cancel Demo E-Invoice"
            >
              <Ban className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="E-Invoice Compliance (Demo Simulation)"
        description="Simulated B2B E-Invoice readiness, schema validation, and demo IRN reference workflow"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'E-Invoice' }]}
      />

      <div className="mb-5 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong>Simulated Prototype Environment:</strong> This module validates B2B invoice fields
          and generates illustrative demo reference IDs (<code className="font-mono-num">DEMO-IRN-*</code>).
          It is not connected to the official NIC IRP / GSTN portal and does not issue legal IRNs or QR codes.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Generated (Demo)"
          value={String(counts.generated)}
          icon={CheckCircle2}
          accentColor="green"
        />
        <StatCard
          title="Pending Generation"
          value={String(counts.pending)}
          icon={FileCheck2}
          accentColor="blue"
        />
        <StatCard
          title="Validation Warnings"
          value={String(counts.failed)}
          icon={AlertTriangle}
          accentColor={counts.failed > 0 ? 'red' : 'slate'}
        />
        <StatCard
          title="Cancelled (Demo)"
          value={String(counts.cancelled)}
          icon={Ban}
          accentColor="slate"
        />
      </div>

      <DataTable
        columns={columns}
        data={combinedRows}
        searchPlaceholder="Search invoice #, customer, GSTIN, or demo ref..."
        searchKeys={['invoiceNumber', 'customerName', 'customerGstin', 'demoRefId']}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            {['All', 'Generated (Demo)', 'Pending', 'Failed', 'Cancelled'].map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>
        }
        onExportCSV={(rows) =>
          exportToCSV(
            'demo_e_invoices',
            ['Invoice #', 'Date', 'Customer', 'GSTIN', 'Total', 'Status', 'Demo Ref ID', 'Demo Ack #'],
            rows.map((r) => [
              r.invoiceNumber,
              r.invoiceDate,
              r.customerName,
              r.customerGstin,
              r.grandTotal,
              r.irnStatus,
              r.demoRefId,
              r.ackNumber,
            ])
          )
        }
      />

      <Modal
        open={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title={`Demo E-Invoice · ${detailRow?.invoiceNumber || ''}`}
        subtitle="Simulated prototype payload & status summary"
        size="md"
      >
        {detailRow && (
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={detailRow.irnStatus} />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer</span>
                <span className="font-semibold text-slate-900">{detailRow.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer GSTIN</span>
                <span className="font-mono-num font-semibold">
                  {detailRow.customerGstin || 'Unregistered'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Demo Reference ID</span>
                <span className="font-mono-num">{detailRow.demoRefId || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Demo Ack Number</span>
                <span className="font-mono-num">{detailRow.ackNumber || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Grand Total</span>
                <span className="font-mono-num font-bold text-slate-900">
                  {formatCurrency(detailRow.grandTotal)}
                </span>
              </div>
            </div>
            <p className="text-slate-600 bg-blue-50/60 border border-blue-100 rounded-lg p-3">
              {detailRow.remarks}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
