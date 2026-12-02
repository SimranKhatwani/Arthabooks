import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { formatDate } from '../../utils/formatters';

export default function DeliveryChallansPage() {
  const { state, saveDeliveryChallan, addToast } = useApp();
  const [open, setOpen] = useState(false);

  const defaultNo = `${state.businessProfile.invoiceSettings.challanPrefix}${String(
    state.businessProfile.invoiceSettings.nextChallanNumber
  ).padStart(4, '0')}`;

  const [form, setForm] = useState({
    challanNumber: defaultNo,
    date: new Date().toISOString().slice(0, 10),
    customerId: state.customers[0]?.id || '',
    invoiceId: state.invoices[0]?.id || '',
    transporter: 'Sharma Fleet Logistics',
    vehicleNumber: '',
    dispatchFrom: 'Sitapura Industrial Warehouse, Jaipur',
    status: 'Dispatched',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const cust = state.customers.find((c) => c.id === form.customerId);
    const inv = state.invoices.find((i) => i.id === form.invoiceId);
    if (!cust) {
      addToast('Please select a customer', 'error');
      return;
    }
    saveDeliveryChallan({
      ...form,
      customerName: cust.name,
      invoiceNumber: inv?.invoiceNumber || 'Direct Dispatch',
      deliveryAddress: `${cust.billingAddress}, ${cust.city}`,
      items: inv?.items || [],
    });
    setOpen(false);
  };

  const columns = [
    {
      key: 'challanNumber',
      label: 'Challan #',
      sortable: true,
      render: (r) => <span className="font-mono-num font-semibold text-blue-700">{r.challanNumber}</span>,
    },
    { key: 'date', label: 'Dispatch Date', render: (r) => formatDate(r.date) },
    { key: 'customerName', label: 'Customer', sortable: true },
    {
      key: 'invoiceNumber',
      label: 'Linked Invoice',
      render: (r) => <span className="font-mono-num text-xs">{r.invoiceNumber}</span>,
    },
    { key: 'transporter', label: 'Transporter' },
    {
      key: 'vehicleNumber',
      label: 'Vehicle #',
      render: (r) => <span className="font-mono-num text-xs">{r.vehicleNumber || '—'}</span>,
    },
    { key: 'status', label: 'Delivery Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Delivery Challans"
        description="Track goods dispatch notes, transporter details, and delivery status."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Sales', to: '/sales' },
          { label: 'Delivery Challans' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Create Challan</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={state.deliveryChallans}
        searchPlaceholder="Search challan #, customer, or vehicle..."
        searchKeys={['challanNumber', 'customerName', 'vehicleNumber']}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Delivery Challan"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="dc-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save Challan
            </button>
          </>
        }
      >
        <form id="dc-form" onSubmit={handleSubmit} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Challan #</label>
              <input
                type="text"
                value={form.challanNumber}
                onChange={(e) => setForm((f) => ({ ...f, challanNumber: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dispatch Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Customer</label>
            <select
              value={form.customerId}
              onChange={(e) => setForm((f) => ({ ...f, customerId: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Linked Sales Invoice (Optional)
            </label>
            <select
              value={form.invoiceId}
              onChange={(e) => setForm((f) => ({ ...f, invoiceId: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="">-- Direct Dispatch --</option>
              {state.invoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.invoiceNumber} — {i.customerName}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Transporter</label>
              <input
                type="text"
                value={form.transporter}
                onChange={(e) => setForm((f) => ({ ...f, transporter: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Vehicle Number</label>
              <input
                type="text"
                value={form.vehicleNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, vehicleNumber: e.target.value.toUpperCase() }))
                }
                placeholder="RJ14GC4421"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="Dispatched">Dispatched</option>
              <option value="In Transit">In Transit</option>
              <option value="Delivered">Delivered</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
}
