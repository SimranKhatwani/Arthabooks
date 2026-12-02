import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  HelpCircle,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import { formatCurrency } from '../../utils/formatters';

export default function Topbar({ collapsed, onToggleSidebar, onOpenMobile }) {
  const { state, auth, logout, updateBusinessProfile, markNotificationRead } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const unreadNotifications = (state.notifications || []).filter((n) => !n.read);

  const breadcrumbText = useMemo(() => {
    const segs = location.pathname.split('/').filter(Boolean);
    if (segs.length === 0) return 'Dashboard';
    return segs
      .map((s) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))
      .join(' / ');
  }, [location.pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    state.invoices.forEach((inv) => {
      if (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Invoice',
          label: `${inv.invoiceNumber} — ${inv.customerName}`,
          meta: formatCurrency(inv.grandTotal),
          to: `/sales/invoices`,
        });
      }
    });

    state.customers.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || (c.gstin || '').toLowerCase().includes(q)) {
        results.push({
          type: 'Customer',
          label: c.name,
          meta: c.gstin || c.city,
          to: `/customers/${c.id}`,
        });
      }
    });

    state.products.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) {
        results.push({
          type: p.productType === 'Services' ? 'Service' : 'Product',
          label: p.name,
          meta: `${p.sku} · ${formatCurrency(p.sellingPrice)}`,
          to: `/products`,
        });
      }
    });

    state.suppliers.forEach((s) => {
      if (s.name.toLowerCase().includes(q)) {
        results.push({
          type: 'Supplier',
          label: s.name,
          meta: s.gstin || s.city,
          to: `/suppliers`,
        });
      }
    });

    return results.slice(0, 8);
  }, [searchQuery, state]);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
      {/* Left: Toggle + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={onToggleSidebar}
          className="hidden lg:inline-flex p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
        <span className="text-xs sm:text-sm font-medium text-slate-600 truncate">
          {breadcrumbText}
        </span>
      </div>

      {/* Center: Global Search */}
      <div className="relative hidden md:block flex-1 max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search invoices, customers, GSTIN, products..."
          className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
        />
        {searchFocused && searchQuery.trim() && (
          <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50">
            {searchResults.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500">No matching records found.</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {searchResults.map((res, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onMouseDown={() => {
                      navigate(res.to);
                      setSearchQuery('');
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-blue-600 uppercase">
                        {res.type}
                      </span>
                      <p className="text-sm text-slate-900 truncate">{res.label}</p>
                    </div>
                    <span className="text-xs text-slate-500 font-mono-num shrink-0">{res.meta}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Selectors + Actions */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <select
          value={state.businessProfile.financialYear}
          onChange={(e) => updateBusinessProfile({ financialYear: e.target.value })}
          className="hidden sm:block px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
          aria-label="Financial Year"
        >
          <option value="2026-27">FY 2026–27</option>
          <option value="2025-26">FY 2025–26</option>
        </select>

        <select
          value={state.businessProfile.activeBranchId}
          onChange={(e) => updateBusinessProfile({ activeBranchId: e.target.value })}
          className="hidden xl:block px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 max-w-[175px] truncate focus:outline-none focus:border-blue-500"
          aria-label="Business Branch"
        >
          {(state.businessProfile.branches || []).map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-blue-600 text-white text-[10px] font-mono-num font-semibold rounded-full flex items-center justify-center">
                {unreadNotifications.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50">
              <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">Notifications</span>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/notifications');
                  }}
                  className="text-xs text-blue-600 hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {(state.notifications || []).slice(0, 5).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      setNotifOpen(false);
                      if (n.link) navigate(n.link);
                    }}
                    className={`w-full px-4 py-2.5 text-left hover:bg-slate-50 ${
                      !n.read ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                  </button>
                ))}
                {(state.notifications || []).length === 0 && (
                  <p className="px-4 py-6 text-xs text-center text-slate-500">No notifications</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Help */}
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Help and Prototype Info"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
          >
            <div className="w-6 h-6 rounded-md bg-blue-600 text-white text-xs font-semibold flex items-center justify-center">
              {(auth.user?.name || 'RS').slice(0, 2).toUpperCase()}
            </div>
            <span className="hidden sm:inline text-xs font-medium text-slate-700 whitespace-nowrap">
              {auth.user?.name || 'Rahul Sharma'}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-200">
                <p className="text-xs font-semibold text-slate-900">
                  {auth.user?.name || 'Rahul Sharma'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{auth.user?.email}</p>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 rounded-lg hover:bg-slate-100"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Business &amp; Profile Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 rounded-lg hover:bg-red-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Help Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="ArthaBooks Interactive Prototype Guide"
        subtitle="Demo business: Sharma Traders (Jaipur, Rajasthan)"
        size="md"
      >
        <div className="space-y-3 text-sm text-slate-600">
          <p>
            <strong>ArthaBooks</strong> is a frontend-only accounting, GST billing, and business
            management prototype. All records persist locally in your browser using LocalStorage.
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs">
            <li>
              <strong>Tax Invoices &amp; GST Engine:</strong> Creating or cancelling a sales invoice
              automatically computes intra-state (CGST+SGST) or inter-state (IGST) taxes, updates
              inventory, and posts double-entry accounting lines.
            </li>
            <li>
              <strong>Payment Allocation:</strong> Recording a payment against an invoice updates
              balance due, invoice status, customer ledger, and bank/cash balances.
            </li>
            <li>
              <strong>Simulated Compliance:</strong> GSTR-1, GSTR-3B, GSTR-2A/2B reconciliation,
              E-Invoice, and E-Way Bill modules compute values from live prototype transactions and
              are strictly for demonstration (not connected to GSTN).
            </li>
            <li>
              <strong>Reset Demo Data:</strong> Visit <em>Settings &rarr; General</em> anytime to
              restore the initial seeded dataset.
            </li>
          </ul>
        </div>
      </Modal>
    </header>
  );
}
