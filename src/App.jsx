import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import AppLayout from './components/layout/AppLayout';
import ToastContainer from './components/common/ToastContainer';

import LoginPage from './pages/Auth/LoginPage';
import DashboardPage from './pages/Dashboard/DashboardPage';

// Sales Module
import SalesOverviewPage from './pages/Sales/SalesOverviewPage';
import InvoicesPage from './pages/Sales/InvoicesPage';
import CreateEditInvoicePage from './pages/Sales/CreateEditInvoicePage';
import QuotationsPage from './pages/Sales/QuotationsPage';
import SalesOrdersPage from './pages/Sales/SalesOrdersPage';
import ProformaInvoicesPage from './pages/Sales/ProformaInvoicesPage';
import DeliveryChallansPage from './pages/Sales/DeliveryChallansPage';
import SalesReturnsPage from './pages/Sales/SalesReturnsPage';
import CreditNotesPage from './pages/Sales/CreditNotesPage';
import DebitNotesPage from './pages/Sales/DebitNotesPage';
import PaymentsReceivedPage from './pages/Sales/PaymentsReceivedPage';

// Purchase Module
import PurchaseOverviewPage from './pages/Purchase/PurchaseOverviewPage';
import PurchaseBillsPage from './pages/Purchase/PurchaseBillsPage';
import PurchaseOrdersPage from './pages/Purchase/PurchaseOrdersPage';
import PurchaseReturnsPage from './pages/Purchase/PurchaseReturnsPage';
import SupplierPaymentsPage from './pages/Purchase/SupplierPaymentsPage';

// Parties & Inventory
import CustomersPage from './pages/Customers/CustomersPage';
import CustomerDetailPage from './pages/Customers/CustomerDetailPage';
import SuppliersPage from './pages/Suppliers/SuppliersPage';
import SupplierDetailPage from './pages/Suppliers/SupplierDetailPage';
import ProductsPage from './pages/Products/ProductsPage';

// GST & E-Compliance
import GSTDashboardPage from './pages/GST/GSTDashboardPage';
import GSTR1Page from './pages/GST/GSTR1Page';
import GSTR3BPage from './pages/GST/GSTR3BPage';
import GSTR2ReconciliationPage from './pages/GST/GSTR2ReconciliationPage';
import GSTReportsPage from './pages/GST/GSTReportsPage';
import GSTConfigPage from './pages/GST/GSTConfigPage';
import EInvoicePage from './pages/EInvoice/EInvoicePage';
import EWayBillPage from './pages/EWayBill/EWayBillPage';

// Accounting, Banking, Expenses
import ChartOfAccountsPage from './pages/Accounting/ChartOfAccountsPage';
import JournalEntriesPage from './pages/Accounting/JournalEntriesPage';
import GeneralLedgerPage from './pages/Accounting/GeneralLedgerPage';
import TrialBalancePage from './pages/Accounting/TrialBalancePage';
import ProfitLossPage from './pages/Accounting/ProfitLossPage';
import BalanceSheetPage from './pages/Accounting/BalanceSheetPage';
import BankingPage from './pages/Banking/BankingPage';
import ExpensesPage from './pages/Expenses/ExpensesPage';

// Reports, Notifications, Settings
import ReportsPage from './pages/Reports/ReportsPage';
import NotificationsPage from './pages/Notifications/NotificationsPage';
import SettingsPage from './pages/Settings/SettingsPage';

function RequireAuth({ children }) {
  const { auth } = useApp();
  if (!auth?.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicLoginRoute() {
  const { auth } = useApp();
  if (auth?.isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <LoginPage />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicLoginRoute />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />

            {/* Sales */}
            <Route path="sales" element={<SalesOverviewPage />} />
            <Route path="sales/invoices" element={<InvoicesPage />} />
            <Route path="sales/invoices/new" element={<CreateEditInvoicePage />} />
            <Route path="sales/invoices/edit/:id" element={<CreateEditInvoicePage />} />
            <Route path="sales/quotations" element={<QuotationsPage />} />
            <Route path="sales/orders" element={<SalesOrdersPage />} />
            <Route path="sales/proforma" element={<ProformaInvoicesPage />} />
            <Route path="sales/challans" element={<DeliveryChallansPage />} />
            <Route path="sales/returns" element={<SalesReturnsPage />} />
            <Route path="sales/credit-notes" element={<CreditNotesPage />} />
            <Route path="sales/debit-notes" element={<DebitNotesPage />} />
            <Route path="sales/payments" element={<PaymentsReceivedPage />} />

            {/* Purchase */}
            <Route path="purchase" element={<PurchaseOverviewPage />} />
            <Route path="purchase/bills" element={<PurchaseBillsPage />} />
            <Route path="purchase/orders" element={<PurchaseOrdersPage />} />
            <Route path="purchase/returns" element={<PurchaseReturnsPage />} />
            <Route path="purchase/payments" element={<SupplierPaymentsPage />} />

            {/* Parties & Products */}
            <Route path="customers" element={<CustomersPage />} />
            <Route path="customers/:id" element={<CustomerDetailPage />} />
            <Route path="suppliers" element={<SuppliersPage />} />
            <Route path="suppliers/:id" element={<SupplierDetailPage />} />
            <Route path="products" element={<ProductsPage />} />

            {/* GST & E-Compliance */}
            <Route path="gst" element={<GSTDashboardPage />} />
            <Route path="gst/gstr-1" element={<GSTR1Page />} />
            <Route path="gst/gstr-3b" element={<GSTR3BPage />} />
            <Route path="gst/reconciliation" element={<GSTR2ReconciliationPage />} />
            <Route path="gst/reports" element={<GSTReportsPage />} />
            <Route path="gst/config" element={<GSTConfigPage />} />
            <Route path="e-invoice" element={<EInvoicePage />} />
            <Route path="e-way-bill" element={<EWayBillPage />} />

            {/* Accounting */}
            <Route path="accounting/coa" element={<ChartOfAccountsPage />} />
            <Route path="accounting/journals" element={<JournalEntriesPage />} />
            <Route path="accounting/ledger" element={<GeneralLedgerPage />} />
            <Route path="accounting/trial-balance" element={<TrialBalancePage />} />
            <Route path="accounting/profit-loss" element={<ProfitLossPage />} />
            <Route path="accounting/balance-sheet" element={<BalanceSheetPage />} />

            {/* Banking & Expenses */}
            <Route path="banking" element={<BankingPage />} />
            <Route path="expenses" element={<ExpensesPage />} />

            {/* Reports, Notifications, Settings */}
            <Route path="reports" element={<ReportsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <ToastContainer />
    </AppProvider>
  );
}
