import React, { useState } from 'react';
import { Plus, RotateCcw, Save, Shield, UserCheck } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { useApp } from '../../context/AppContext';
import { INDIAN_STATES } from '../../utils/formatters';

export default function SettingsPage() {
  const {
    state,
    updateBusinessProfile,
    saveUser,
    resetDemoData,
    addToast,
  } = useApp();

  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState(state.businessProfile);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // User modal
  const [userOpen, setUserOpen] = useState(false);
  const [uId, setUId] = useState(null);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState('Billing Executive');
  const [uPhone, setUPhone] = useState('');

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateBusinessProfile(profile);
  };

  const openUserModal = (u = null) => {
    if (u) {
      setUId(u.id);
      setUName(u.name);
      setUEmail(u.email);
      setURole(u.role);
      setUPhone(u.phone || '');
    } else {
      setUId(null);
      setUName('');
      setUEmail('');
      setURole('Billing Executive');
      setUPhone('');
    }
    setUserOpen(true);
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    if (!uName.trim() || !uEmail.trim()) {
      addToast('Name and email are required', 'error');
      return;
    }
    saveUser({
      id: uId,
      name: uName.trim(),
      email: uEmail.trim(),
      role: uRole,
      phone: uPhone.trim(),
      active: true,
      permissions:
        uRole === 'Owner / Super Admin'
          ? ['All Modules', 'GST Filing (Demo)', 'Accounting', 'Settings']
          : uRole === 'Senior Accountant'
          ? ['Sales', 'Purchase', 'GST & Taxation', 'Accounting', 'Reports']
          : ['Sales Invoices', 'Customers', 'Products'],
    });
    setUserOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Settings & Administration"
        description="Configure business profile, GST preferences, invoice numbering, users, and demo environment"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Settings' }]}
        actions={
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo Data</span>
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 mb-6 overflow-x-auto">
        {[
          { id: 'profile', label: 'Business Profile' },
          { id: 'invoice', label: 'Invoice & Numbering' },
          { id: 'gst', label: 'GST & Financial Year' },
          { id: 'users', label: 'Users & Roles' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-4xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Trade / Business Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Legal Entity Name</label>
              <input
                type="text"
                value={profile.legalName}
                onChange={(e) => setProfile({ ...profile, legalName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Authorized Signatory</label>
              <input
                type="text"
                value={profile.ownerName}
                onChange={(e) => setProfile({ ...profile, ownerName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Business Type</label>
              <input
                type="text"
                value={profile.businessType}
                onChange={(e) => setProfile({ ...profile, businessType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Registered Address</label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <select
                value={profile.state}
                onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PIN Code</label>
              <input
                type="text"
                value={profile.pinCode}
                onChange={(e) => setProfile({ ...profile, pinCode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PAN</label>
              <input
                type="text"
                value={profile.pan}
                onChange={(e) => setProfile({ ...profile, pan: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Save className="w-4 h-4" />
              <span>Save Business Profile</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'invoice' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-4xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Invoice Prefix</label>
              <input
                type="text"
                value={profile.invoiceSettings?.prefix || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    invoiceSettings: { ...profile.invoiceSettings, prefix: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Next Invoice #</label>
              <input
                type="number"
                value={profile.invoiceSettings?.nextNumber || 1}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    invoiceSettings: {
                      ...profile.invoiceSettings,
                      nextNumber: Number(e.target.value),
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Default Payment Terms</label>
              <select
                value={profile.invoiceSettings?.defaultPaymentTerms || 'Net 15'}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    invoiceSettings: {
                      ...profile.invoiceSettings,
                      defaultPaymentTerms: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {['Due on Receipt', 'Net 7', 'Net 15', 'Net 30', 'Net 45'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default Invoice Terms & Conditions
            </label>
            <textarea
              rows={4}
              value={profile.invoiceSettings?.defaultTerms || ''}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  invoiceSettings: { ...profile.invoiceSettings, defaultTerms: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Save className="w-4 h-4" />
              <span>Save Invoice Settings</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'gst' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-4xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                GSTIN (Illustrative Demo)
              </label>
              <input
                type="text"
                value={profile.gstin}
                onChange={(e) => setProfile({ ...profile, gstin: e.target.value.toUpperCase() })}
                maxLength={15}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Registration Type</label>
              <select
                value={profile.gstRegistrationType}
                onChange={(e) => setProfile({ ...profile, gstRegistrationType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Regular">Regular</option>
                <option value="Composition">Composition</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Active Financial Year</label>
              <select
                value={profile.financialYear}
                onChange={(e) => setProfile({ ...profile, financialYear: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="2026-27">FY 2026–27 (Apr 2026 – Mar 2027)</option>
                <option value="2025-26">FY 2025–26 (Apr 2025 – Mar 2026)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Save className="w-4 h-4" />
              <span>Save GST & FY Settings</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-slate-600">
              Manage team members and role-based permissions in this workspace
            </p>
            <button
              type="button"
              onClick={() => openUserModal(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              <span>Add Team Member</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Permissions</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <Shield className="w-3.5 h-3.5 text-blue-600" />
                        <span>{u.role}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {(u.permissions || []).join(', ')}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openUserModal(u)}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      {u.email !== 'admin@sharmatraders.demo' && (
                        <button
                          type="button"
                          onClick={() => saveUser({ ...u, active: !u.active })}
                          className="text-xs font-medium text-slate-600 hover:underline"
                        >
                          {u.active ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={userOpen}
        onClose={() => setUserOpen(false)}
        title={uId ? 'Edit User' : 'Add Team Member'}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setUserOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="user-form"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Save User
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSaveUser} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={uName}
              onChange={(e) => setUName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
            <input
              type="email"
              value={uEmail}
              onChange={(e) => setUEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
            <select
              value={uRole}
              onChange={(e) => setURole(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Owner / Super Admin">Owner / Super Admin</option>
              <option value="Senior Accountant">Senior Accountant</option>
              <option value="Billing Executive">Billing Executive</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input
              type="text"
              value={uPhone}
              onChange={(e) => setUPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </form>
      </Modal>

      <ConfirmationModal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setTimeout(() => window.location.reload(), 300);
        }}
        title="Reset All Demo Data"
        message="This will restore all Sharma Traders invoices, purchases, customers, products, GST records, and ledgers back to their initial seed state."
        confirmLabel="Yes, Reset Demo Data"
      />
    </div>
  );
}
