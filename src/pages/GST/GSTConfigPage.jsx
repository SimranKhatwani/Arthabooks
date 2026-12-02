import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import { getStateCode, INDIAN_STATES } from '../../utils/formatters';
import { validateGSTIN } from '../../utils/validators';

export default function GSTConfigPage() {
  const { state, updateBusinessProfile, addToast } = useApp();
  const bp = state.businessProfile;

  const [form, setForm] = useState({
    gstin: bp.gstin,
    legalName: bp.legalName,
    name: bp.name,
    gstRegistrationType: bp.gstRegistrationType,
    state: bp.state,
    gstRegistrationDate: bp.gstRegistrationDate,
    returnFrequency: bp.returnFrequency,
    defaultRate: bp.gstSettings?.defaultRate ?? 18,
    enableReverseCharge: Boolean(bp.gstSettings?.enableReverseCharge),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const check = validateGSTIN(form.gstin);
    if (!check.valid) {
      addToast(check.message, 'error');
      return;
    }
    updateBusinessProfile({
      gstin: form.gstin.toUpperCase(),
      legalName: form.legalName,
      name: form.name,
      gstRegistrationType: form.gstRegistrationType,
      state: form.state,
      stateCode: getStateCode(form.state),
      gstRegistrationDate: form.gstRegistrationDate,
      returnFrequency: form.returnFrequency,
      gstSettings: {
        ...bp.gstSettings,
        defaultRate: Number(form.defaultRate),
        enableReverseCharge: form.enableReverseCharge,
        filingFrequency: form.returnFrequency,
      },
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="GST Configuration"
        description="Configure GSTIN, legal trade identity, default tax slab, and return filing cadence."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'GST & Taxation', to: '/gst' },
          { label: 'Configuration' },
        ]}
      />

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl space-y-4 text-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              GSTIN (Demo Format) *
            </label>
            <input
              type="text"
              maxLength={15}
              value={form.gstin}
              onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              GST Registration Type
            </label>
            <select
              value={form.gstRegistrationType}
              onChange={(e) => setForm((f) => ({ ...f, gstRegistrationType: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="Regular">Regular</option>
              <option value="Composition">Composition</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Legal Business Name</label>
            <input
              type="text"
              value={form.legalName}
              onChange={(e) => setForm((f) => ({ ...f, legalName: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Trade Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Principal State of Supply
            </label>
            <select
              value={form.state}
              onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Registration Date</label>
            <input
              type="date"
              value={form.gstRegistrationDate}
              onChange={(e) => setForm((f) => ({ ...f, gstRegistrationDate: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Return Filing Frequency
            </label>
            <select
              value={form.returnFrequency}
              onChange={(e) => setForm((f) => ({ ...f, returnFrequency: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="Monthly">Monthly</option>
              <option value="Quarterly (QRMP)">Quarterly (QRMP)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Default GST Rate</label>
            <select
              value={form.defaultRate}
              onChange={(e) => setForm((f) => ({ ...f, defaultRate: Number(e.target.value) }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-num"
            >
              {state.gstRates.map((g) => (
                <option key={g.id} value={g.rate}>
                  {g.rate}%
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-2">
          <input
            type="checkbox"
            checked={form.enableReverseCharge}
            onChange={(e) => setForm((f) => ({ ...f, enableReverseCharge: e.target.checked }))}
            className="rounded border-slate-300 text-blue-600"
          />
          <span>Enable Reverse Charge Mechanism (RCM) option on Tax Invoices</span>
        </label>

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
          >
            <Save className="w-4 h-4" />
            <span>Save GST Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
}
