import React, { useMemo, useState } from 'react';
import { AlertTriangle, Ban, CheckCircle2, Eye, Plus, Truck } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useApp } from '../../context/AppContext';
import { exportToCSV, formatCurrency, formatDate } from '../../utils/formatters';

export default function EWayBillPage() {
  const { state, saveDemoEWayBill, updateEWayBillStatus, addToast } = useApp();
  const [statusFilter, setStatusFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailBill, setDetailBill] = useState(null);

  const finalizedInvoices = state.invoices.filter((i) => i.invoiceStatus === 'Finalized');

  const [invoiceId, setInvoiceId] = useState('');
  const [transporterName, setTransporterName] = useState('');
  const [transporterId, setTransporterId] = useState('');
  const [transportMode, setTransportMode] = useState('Road');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [distanceKm, setDistanceKm] = useState('250');
  const [validUntil, setValidUntil] = useState(
    new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  );

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return state.eWayBills;
    return state.eWayBills.filter((w) => w.status === statusFilter);
  }, [state.eWayBills, statusFilter]);

  const counts = useMemo(
    () => ({
      active: state.eWayBills.filter((w) => w.status === 'Active (Demo)').length,
      expired: state.eWayBills.filter((w) => w.status === 'Expired (Demo)').length,
      cancelled: state.eWayBills.filter((w) => w.status === 'Cancelled').length,
      eligibleInvoices: finalizedInvoices.filter((i) => Number(i.grandTotal) >= 50000).length,
    }),
    [state.eWayBills, finalizedInvoices]
  );

  const openCreate = () => {
    const inv =
      finalizedInvoices.find((i) => Number(i.grandTotal) >= 50000) || finalizedInvoices[0];
    setInvoiceId(inv?.id || '');
    setTransporterName(inv?.transportDetails || 'BlueDart Surface Cargo');
    setTransporterId('');
    setTransportMode('Road');
    setVehicleNumber(inv?.vehicleNumber || '');
    setDistanceKm('250');
    setValidUntil(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
    setCreateOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const inv = finalizedInvoices.find((i) => i.id === invoiceId);
    if (!inv) {
      addToast('Select a finalized invoice', 'error');
      return;
    }
    if (!vehicleNumber.trim() && transportMode === 'Road') {
      addToast('Vehicle number is required for Road transport', 'error');
      return;
    }
    saveDemoEWayBill({
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      documentDate: inv.invoiceDate,
      validUntil,
      supplierName: `${state.businessProfile.name} (${state.businessProfile.city})`,
      recipientName: inv.customerName,
      recipientGstin: inv.customerGstin || 'Unregistered',
      transporterId: transporterId.trim().toUpperCase(),
      transporterName: transporterName.trim() || 'Self / Direct',
      transportMode,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      distanceKm: Number(distanceKm || 0),
      grandTotal: inv.grandTotal,
      status: 'Active (Demo)',
    });
    setCreateOpen(false);
  };

  const columns = [
    {
      key: 'ewayBillNumber',
      label: 'Demo EWB #',
      sortable: true,
      nowrap: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setDetailBill(r)}
          className="font-semibold text-blue-600 hover:underline font-mono-num"
        >
          {r.ewayBillNumber}
        </button>
      ),
    },
    { key: 'invoiceNumber', label: 'Invoice #', sortable: true, nowrap: true },
    {
      key: 'documentDate',
      label: 'Doc Date',
      sortable: true,
      render: (r) => formatDate(r.documentDate),
    },
    {
      key: 'validUntil',
      label: 'Valid Until',
      sortable: true,
      render: (r) => formatDate(r.validUntil),
    },
    { key: 'recipientName', label: 'Recipient', sortable: true },
    {
      key: 'vehicleNumber',
      label: 'Transport / Vehicle',
      render: (r) => (
        <div>
          <p className="font-mono-num font-medium text-slate-900">
            {r.vehicleNumber || '—'} ({r.transportMode})
          </p>
          <p className="text-xs text-slate-500">
            {r.transporterName} · {r.distanceKm} km
          </p>
        </div>
      ),
    },
    {
      key: 'grandTotal',
      label: 'Value',
      align: 'right',
      render: (r) => <span className="font-semibold">{formatCurrency(r.grandTotal)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      nowrap: true,
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDetailBill(r)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          {r.status === 'Active (Demo)' && (
            <button
              type="button"
              onClick={() => updateEWayBillStatus(r.id, 'Cancelled')}
              className="p-1.5 rounded hover:bg-red-50 text-red-600"
              title="Cancel Demo E-Way Bill"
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
        title="E-Way Bill (Demo Simulation)"
        description="Manage consignment transport details, vehicle numbers, and simulated E-Way Bill tracking"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'E-Way Bill' }]}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            <span>Create Demo E-Way Bill</span>
          </button>
        }
      />

      <div className="mb-5 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong>Simulated Prototype Environment:</strong> Generated E-Way Bill numbers (
          <code className="font-mono-num">DEMO-EWB-*</code>) are illustrative local records for
          workflow demonstration and are not transmitted to the NIC E-Way Bill portal.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Active (Demo)" value={String(counts.active)} icon={CheckCircle2} accentColor="green" />
        <StatCard title="Expired (Demo)" value={String(counts.expired)} icon={Truck} accentColor="slate" />
        <StatCard title="Cancelled" value={String(counts.cancelled)} icon={Ban} accentColor="red" />
        <StatCard
          title="Invoices >= ₹50,000"
          value={String(counts.eligibleInvoices)}
          subtitle="Threshold reference"
          icon={Truck}
          accentColor="blue"
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        searchPlaceholder="Search EWB #, invoice #, recipient, vehicle..."
        searchKeys={['ewayBillNumber', 'invoiceNumber', 'recipientName', 'vehicleNumber', 'transporterName']}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            {['All', 'Active (Demo)', 'Expired (Demo)', 'Cancelled'].map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>
        }
        onExportCSV={(rows) =>
          exportToCSV(
            'demo_eway_bills',
            ['Demo EWB #', 'Invoice #', 'Date', 'Valid Until', 'Recipient', 'Mode', 'Vehicle #', 'Distance km', 'Value', 'Status'],
            rows.map((r) => [
              r.ewayBillNumber,
              r.invoiceNumber,
              r.documentDate,
              r.validUntil,
              r.recipientName,
              r.transportMode,
              r.vehicleNumber,
              r.distanceKm,
              r.grandTotal,
              r.status,
            ])
          )
        }
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Demo E-Way Bill"
        subtitle="Simulate Part-A & Part-B consignment movement details"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="ewb-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Generate Demo E-Way Bill
            </button>
          </>
        }
      >
        <form id="ewb-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Select Finalized Sales Invoice *
            </label>
            <select
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              required
            >
              {finalizedInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoiceNumber} · {inv.customerName} ({formatCurrency(inv.grandTotal)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Transporter Name</label>
              <input
                type="text"
                value={transporterName}
                onChange={(e) => setTransporterName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Transporter ID (GSTIN)</label>
              <input
                type="text"
                value={transporterId}
                onChange={(e) => setTransporterId(e.target.value.toUpperCase())}
                placeholder="Optional 15-char ID"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Transport Mode</label>
              <select
                value={transportMode}
                onChange={(e) => setTransportMode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {['Road', 'Rail', 'Air', 'Ship'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Vehicle Number *</label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                placeholder="RJ14GC4421"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
                required={transportMode === 'Road'}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Distance (km)</label>
              <input
                type="number"
                min="1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Valid Until Date</label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailBill)}
        onClose={() => setDetailBill(null)}
        title={`Demo E-Way Bill · ${detailBill?.ewayBillNumber || ''}`}
        subtitle={detailBill ? `Linked Invoice ${detailBill.invoiceNumber}` : ''}
        size="md"
      >
        {detailBill && (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={detailBill.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Consignor</span>
                <span className="font-semibold">{detailBill.supplierName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Consignee</span>
                <span className="font-semibold">{detailBill.recipientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transporter</span>
                <span>{detailBill.transporterName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vehicle / Mode</span>
                <span className="font-mono-num">
                  {detailBill.vehicleNumber} ({detailBill.transportMode} · {detailBill.distanceKm} km)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Valid Until</span>
                <span className="font-semibold">{formatDate(detailBill.validUntil)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-700 font-semibold">Consignment Value</span>
                <span className="font-mono-num font-bold text-slate-900">
                  {formatCurrency(detailBill.grandTotal)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
