import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { INDIAN_STATES } from '../../utils/formatters';
import { validateEmail, validateGSTIN, validateIndianMobile, validatePAN } from '../../utils/validators';

export default function QuickCustomerModal({ open, onClose, initialData = null, onSaved }) {
  const { saveCustomer, addToast } = useApp();
  const [form, setForm] = useState({
    name: '',
    customerType: 'Business',
    contactPerson: '',
    mobile: '',
    email: '',
    pan: '',
    gstin: '',
    gstRegistrationType: 'Regular',
    billingAddress: '',
    shippingAddress: '',
    city: 'Jaipur',
    state: 'Rajasthan',
    pinCode: '302001',
    openingBalance: 0,
    creditLimit: 250000,
    creditPeriod: 15,
    paymentTerms: 'Net 15',
  });
  const [gstHint, setGstHint] = useState(null);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({ ...initialData });
    } else {
      setForm({
        name: '',
        customerType: 'Business',
        contactPerson: '',
        mobile: '',
        email: '',
        pan: '',
        gstin: '',
        gstRegistrationType: 'Regular',
        billingAddress: '',
        shippingAddress: '',
        city: 'Jaipur',
        state: 'Rajasthan',
        pinCode: '302001',
        openingBalance: 0,
        creditLimit: 250000,
        creditPeriod: 15,
        paymentTerms: 'Net 15',
      });
    }
    setGstHint(null);
  }, [open, initialData]);

  const handleGstinChange = (val) => {
    const upper = val.toUpperCase();
    setForm((f) => ({
      ...f,
      gstin: upper,
      pan: upper.length >= 12 && !f.pan ? upper.slice(2, 12) : f.pan,
    }));
    if (upper.length > 0) {
      setGstHint(validateGSTIN(upper));
    } else {
      setGstHint(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Customer name is required', 'error');
      return;
    }
    if (form.email && !validateEmail(form.email)) {
      addToast('Enter a valid email address', 'error');
      return;
    }
    if (form.mobile && !validateIndianMobile(form.mobile)) {
      addToast('Enter a valid 10-digit Indian mobile number', 'error');
      return;
    }
    if (form.gstRegistrationType === 'Regular' && form.gstin) {
      const check = validateGSTIN(form.gstin);
      if (!check.valid) {
        addToast(check.message, 'error');
        return;
      }
    }
    if (form.pan && !validatePAN(form.pan)) {
      addToast('Enter a valid 10-character PAN (e.g., ABCDE1234F)', 'error');
      return;
    }

    const id = saveCustomer({
      ...form,
      openingBalance: Number(form.openingBalance || 0),
      creditLimit: Number(form.creditLimit || 0),
      creditPeriod: Number(form.creditPeriod || 15),
      shippingAddress: form.shippingAddress || form.billingAddress,
    });
    onSaved?.(id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? `Edit Customer — ${initialData.name}` : 'Add New Customer'}
      subtitle="Master customer profile for GST billing and ledger tracking"
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="customer-form"
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            {initialData ? 'Update Customer' : 'Save Customer'}
          </button>
        </>
      }
    >
      <form id="customer-form" onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Customer / Business Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Customer Type</label>
            <select
              value={form.customerType}
              onChange={(e) => setForm((f) => ({ ...f, customerType: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="Business">Business (B2B)</option>
              <option value="Individual">Individual (B2C)</option>
              <option value="Institution">Institution / Trust</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Contact Person</label>
            <input
              type="text"
              value={form.contactPerson}
              onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number *</label>
            <input
              type="text"
              value={form.mobile}
              onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
              placeholder="10-digit Indian mobile"
              required
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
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
              <option value="Unregistered">Unregistered</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              GSTIN (Demo Format)
            </label>
            <input
              type="text"
              maxLength={15}
              value={form.gstin}
              onChange={(e) => handleGstinChange(e.target.value)}
              disabled={form.gstRegistrationType === 'Unregistered'}
              placeholder="08ABCDE1234F1Z5"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num uppercase disabled:bg-slate-50"
            />
            {gstHint && (
              <p className={`text-[11px] mt-1 ${gstHint.valid ? 'text-emerald-700' : 'text-red-600'}`}>
                {gstHint.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">PAN Number</label>
            <input
              type="text"
              maxLength={10}
              value={form.pan}
              onChange={(e) => setForm((f) => ({ ...f, pan: e.target.value.toUpperCase() }))}
              placeholder="ABCDE1234F"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num uppercase"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Billing Address</label>
            <input
              type="text"
              value={form.billingAddress}
              onChange={(e) => setForm((f) => ({ ...f, billingAddress: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">State *</label>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PIN Code</label>
              <input
                type="text"
                maxLength={6}
                value={form.pinCode}
                onChange={(e) => setForm((f) => ({ ...f, pinCode: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Opening Balance (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.openingBalance}
              onChange={(e) => setForm((f) => ({ ...f, openingBalance: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Credit Limit (₹)</label>
            <input
              type="number"
              step="0.01"
              value={form.creditLimit}
              onChange={(e) => setForm((f) => ({ ...f, creditLimit: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payment Terms</label>
            <select
              value={form.paymentTerms}
              onChange={(e) => setForm((f) => ({ ...f, paymentTerms: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="Due on Receipt">Due on Receipt</option>
              <option value="Net 7">Net 7</option>
              <option value="Net 15">Net 15</option>
              <option value="Net 30">Net 30</option>
              <option value="Net 45">Net 45</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
