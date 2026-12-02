import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  Landmark,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShoppingBag,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const NAV_GROUPS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    to: '/',
  },
  {
    id: 'sales',
    label: 'Sales',
    icon: Receipt,
    basePath: '/sales',
    children: [
      { label: 'Sales Overview', to: '/sales' },
      { label: 'Sales Invoices', to: '/sales/invoices' },
      { label: 'Create Tax Invoice', to: '/sales/invoices/new' },
      { label: 'Quotations', to: '/sales/quotations' },
      { label: 'Sales Orders', to: '/sales/orders' },
      { label: 'Proforma Invoices', to: '/sales/proforma' },
      { label: 'Delivery Challans', to: '/sales/challans' },
      { label: 'Sales Returns', to: '/sales/returns' },
      { label: 'Credit Notes', to: '/sales/credit-notes' },
      { label: 'Debit Notes', to: '/sales/debit-notes' },
      { label: 'Payments Received', to: '/sales/payments' },
    ],
  },
  {
    id: 'purchase',
    label: 'Purchase',
    icon: ShoppingBag,
    basePath: '/purchase',
    children: [
      { label: 'Purchase Overview', to: '/purchase' },
      { label: 'Purchase Bills', to: '/purchase/bills' },
      { label: 'Purchase Orders', to: '/purchase/orders' },
      { label: 'Purchase Returns', to: '/purchase/returns' },
      { label: 'Supplier Payments', to: '/purchase/payments' },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: Users,
    to: '/customers',
  },
  {
    id: 'suppliers',
    label: 'Suppliers',
    icon: Building2,
    to: '/suppliers',
  },
  {
    id: 'products',
    label: 'Products & Services',
    icon: Package,
    to: '/products',
  },
  {
    id: 'gst',
    label: 'GST & Taxation',
    icon: FileSpreadsheet,
    basePath: '/gst',
    children: [
      { label: 'GST Dashboard', to: '/gst' },
      { label: 'GSTR-1', to: '/gst/gstr-1' },
      { label: 'GSTR-3B', to: '/gst/gstr-3b' },
      { label: 'GSTR-2A/2B Recon', to: '/gst/reconciliation' },
      { label: 'GST Reports', to: '/gst/reports' },
      { label: 'GST Configuration', to: '/gst/config' },
    ],
  },
  {
    id: 'einvoice',
    label: 'E-Invoice',
    icon: FileCheck2,
    to: '/e-invoice',
  },
  {
    id: 'ewaybill',
    label: 'E-Way Bill',
    icon: Truck,
    to: '/e-way-bill',
  },
  {
    id: 'accounting',
    label: 'Accounting',
    icon: BookOpen,
    basePath: '/accounting',
    children: [
      { label: 'Chart of Accounts', to: '/accounting/coa' },
      { label: 'Journal Entries', to: '/accounting/journals' },
      { label: 'General Ledger', to: '/accounting/ledger' },
      { label: 'Trial Balance', to: '/accounting/trial-balance' },
      { label: 'Profit & Loss', to: '/accounting/profit-loss' },
      { label: 'Balance Sheet', to: '/accounting/balance-sheet' },
    ],
  },
  {
    id: 'banking',
    label: 'Banking',
    icon: Landmark,
    to: '/banking',
  },
  {
    id: 'expenses',
    label: 'Expenses',
    icon: Wallet,
    to: '/expenses',
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    to: '/reports',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    to: '/notifications',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    to: '/settings',
  },
];

export default function Sidebar({ collapsed, mobileOpen, onCloseMobile }) {
  const location = useLocation();
  const { state } = useApp();
  const unreadCount = (state.notifications || []).filter((n) => !n.read).length;

  const [openGroups, setOpenGroups] = useState({
    sales: true,
    gst: false,
    purchase: false,
    accounting: false,
  });

  useEffect(() => {
    NAV_GROUPS.forEach((grp) => {
      if (grp.basePath && location.pathname.startsWith(grp.basePath)) {
        setOpenGroups((prev) => ({ ...prev, [grp.id]: true }));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (id) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
            AB
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <span className="font-display font-bold text-base text-slate-900 tracking-tight block truncate">
                ArthaBooks
              </span>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {NAV_GROUPS.map((item) => {
          const Icon = item.icon;
          const isGroupActive =
            item.basePath && location.pathname.startsWith(item.basePath);

          if (item.children) {
            const isOpen = Boolean(openGroups[item.id]);
            return (
              <div key={item.id} className="space-y-0.5">
                <button
                  type="button"
                  title={collapsed && !isMobile ? item.label : undefined}
                  onClick={() => {
                    if (collapsed && !isMobile) {
                      toggleGroup(item.id);
                    } else {
                      toggleGroup(item.id);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isGroupActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {(!collapsed || isMobile) && (
                      <span className="truncate whitespace-nowrap">{item.label}</span>
                    )}
                  </span>
                  {(!collapsed || isMobile) &&
                    (isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    ))}
                </button>

                {isOpen && (!collapsed || isMobile) && (
                  <div className="pl-7 pr-1 py-0.5 space-y-0.5">
                    {item.children.map((sub) => (
                      <NavLink
                        key={sub.to}
                        to={sub.to}
                        end={sub.to === item.basePath}
                        onClick={() => isMobile && onCloseMobile?.()}
                        className={({ isActive }) =>
                          `block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap truncate ${
                            isActive
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`
                        }
                      >
                        {sub.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.to === '/'}
              title={collapsed && !isMobile ? item.label : undefined}
              onClick={() => isMobile && onCloseMobile?.()}
              className={({ isActive }) =>
                `flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {(!collapsed || isMobile) && (
                      <span className="truncate whitespace-nowrap">{item.label}</span>
                    )}
                  </span>
                  {item.id === 'notifications' && unreadCount > 0 && (!collapsed || isMobile) && (
                    <span
                      className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                        isActive ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Subtle Demo Workspace Notice */}
      {(!collapsed || isMobile) && (
        <div className="p-3 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500">
          <p className="font-semibold text-slate-700 truncate">{state.businessProfile.name}</p>
          <p className="truncate mt-0.5">Demo Prototype · FY {state.businessProfile.financialYear}</p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 no-print ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={onCloseMobile} />
          <div className="relative w-64 max-w-[85vw] h-full z-10">{renderContent(true)}</div>
        </div>
      )}
    </>
  );
}
