import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedData } from '../data/seedData';
import {
  computeFinancialStatements,
  rebuildAllAccountingEntries,
} from '../utils/accountingEngine';
import { round2 } from '../utils/formatters';

const STORAGE_KEY = 'arthabooks_demo_state_v1';
const AUTH_KEY = 'arthabooks_demo_auth_v1';

const AppContext = createContext(null);

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.businessProfile && Array.isArray(parsed.invoices)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }
  return createSeedData();
}

function loadInitialAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore
  }
  return {
    isAuthenticated: false,
    user: null,
    rememberMe: true,
  };
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [auth, setAuth] = useState(loadInitialAuth);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
    } catch {
      // ignore
    }
  }, [auth]);

  const addToast = useCallback((message, type = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushNotification = useCallback((notif) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif_${Date.now()}`,
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          read: false,
          ...notif,
        },
        ...(prev.notifications || []),
      ],
    }));
  }, []);

  // Auth actions
  const login = useCallback(
    (email, password, rememberMe = true) => {
      const normalized = String(email || '').trim().toLowerCase();
      if (normalized === 'admin@sharmatraders.demo' && password === 'Demo@123') {
        const matchedUser =
          state.users.find((u) => u.email.toLowerCase() === normalized) || state.users[0];
        setAuth({ isAuthenticated: true, user: matchedUser, rememberMe });
        addToast(`Welcome back, ${matchedUser.name}`, 'success');
        return { success: true };
      }
      return {
        success: false,
        message: 'Invalid demo credentials. Use admin@sharmatraders.demo / Demo@123',
      };
    },
    [state.users, addToast]
  );

  const logout = useCallback(() => {
    setAuth({ isAuthenticated: false, user: null, rememberMe: false });
    addToast('Signed out of ArthaBooks', 'info');
  }, [addToast]);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedData();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    addToast('Demo data reset to initial Sharma Traders records', 'success');
  }, [addToast]);

  // Derived accounting entries & financial statements (single source of truth)
  const journalEntries = useMemo(
    () =>
      rebuildAllAccountingEntries({
        invoices: state.invoices,
        creditNotes: state.creditNotes,
        debitNotes: state.debitNotes,
        payments: state.payments,
        purchaseBills: state.purchaseBills,
        purchaseReturns: state.purchaseReturns,
        supplierPayments: state.supplierPayments,
        expenses: state.expenses,
        expenseCategories: state.expenseCategories,
        bankTransfers: state.bankTransfers,
        manualJournalEntries: state.manualJournalEntries,
      }),
    [
      state.invoices,
      state.creditNotes,
      state.debitNotes,
      state.payments,
      state.purchaseBills,
      state.purchaseReturns,
      state.supplierPayments,
      state.expenses,
      state.expenseCategories,
      state.bankTransfers,
      state.manualJournalEntries,
    ]
  );

  const financials = useMemo(
    () => computeFinancialStatements(state.chartOfAccounts, journalEntries),
    [state.chartOfAccounts, journalEntries]
  );

  // Business / Settings CRUD
  const updateBusinessProfile = useCallback(
    (updates) => {
      setState((prev) => ({
        ...prev,
        businessProfile: { ...prev.businessProfile, ...updates },
      }));
      addToast('Business settings saved', 'success');
    },
    [addToast]
  );

  const saveUser = useCallback(
    (userData) => {
      setState((prev) => {
        const exists = prev.users.some((u) => u.id === userData.id);
        const users = exists
          ? prev.users.map((u) => (u.id === userData.id ? { ...u, ...userData } : u))
          : [...prev.users, { ...userData, id: `usr_${Date.now()}` }];
        return { ...prev, users };
      });
      addToast('User record updated', 'success');
    },
    [addToast]
  );

  // Customers CRUD
  const saveCustomer = useCallback(
    (customer) => {
      const id = customer.id || `cust_${Date.now()}`;
      setState((prev) => {
        const exists = prev.customers.some((c) => c.id === id);
        const code =
          customer.code ||
          `CUST-${String(prev.customers.length + 1).padStart(3, '0')}`;
        const record = { ...customer, id, code, status: customer.status || 'Active' };
        const customers = exists
          ? prev.customers.map((c) => (c.id === id ? record : c))
          : [record, ...prev.customers];
        return { ...prev, customers };
      });
      addToast(`Customer ${customer.name} saved`, 'success');
      return id;
    },
    [addToast]
  );

  const deleteCustomer = useCallback(
    (id) => {
      const hasTx =
        state.invoices.some((i) => i.customerId === id) ||
        state.quotations.some((q) => q.customerId === id) ||
        state.payments.some((p) => p.customerId === id);
      if (hasTx) {
        addToast('Cannot delete customer linked to existing transactions', 'error');
        return false;
      }
      setState((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
      addToast('Customer removed', 'success');
      return true;
    },
    [state.invoices, state.quotations, state.payments, addToast]
  );

  // Suppliers CRUD
  const saveSupplier = useCallback(
    (supplier) => {
      const id = supplier.id || `sup_${Date.now()}`;
      setState((prev) => {
        const exists = prev.suppliers.some((s) => s.id === id);
        const code =
          supplier.code ||
          `SUP-${String(prev.suppliers.length + 1).padStart(3, '0')}`;
        const record = { ...supplier, id, code, status: supplier.status || 'Active' };
        const suppliers = exists
          ? prev.suppliers.map((s) => (s.id === id ? record : s))
          : [record, ...prev.suppliers];
        return { ...prev, suppliers };
      });
      addToast(`Supplier ${supplier.name} saved`, 'success');
      return id;
    },
    [addToast]
  );

  const deleteSupplier = useCallback(
    (id) => {
      const hasTx =
        state.purchaseBills.some((b) => b.supplierId === id) ||
        state.supplierPayments.some((p) => p.supplierId === id);
      if (hasTx) {
        addToast('Cannot delete supplier linked to purchase bills or payments', 'error');
        return false;
      }
      setState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.filter((s) => s.id !== id),
      }));
      addToast('Supplier removed', 'success');
      return true;
    },
    [state.purchaseBills, state.supplierPayments, addToast]
  );

  // Products & Services CRUD + Master Lists
  const saveProduct = useCallback(
    (product) => {
      const id = product.id || `prod_${Date.now()}`;
      setState((prev) => {
        const exists = prev.products.some((p) => p.id === id);
        const record = {
          ...product,
          id,
          status: product.status || 'Active',
          availableStock:
            product.productType === 'Services'
              ? 0
              : Number(product.availableStock ?? product.openingStock ?? 0),
        };
        const products = exists
          ? prev.products.map((p) => (p.id === id ? record : p))
          : [record, ...prev.products];
        return { ...prev, products };
      });
      addToast(`${product.productType === 'Services' ? 'Service' : 'Product'} "${product.name}" saved`, 'success');
      return id;
    },
    [addToast]
  );

  const deleteProduct = useCallback(
    (id) => {
      const referenced =
        state.invoices.some((inv) => (inv.items || []).some((it) => it.productId === id)) ||
        state.purchaseBills.some((b) => (b.items || []).some((it) => it.productId === id));
      if (referenced) {
        addToast('Cannot delete item referenced in invoices or purchase bills', 'error');
        return false;
      }
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
      addToast('Item deleted', 'success');
      return true;
    },
    [state.invoices, state.purchaseBills, addToast]
  );

  const saveCategory = useCallback(
    (cat) => {
      const id = cat.id || `cat_${Date.now()}`;
      setState((prev) => {
        const exists = prev.categories.some((c) => c.id === id);
        const categories = exists
          ? prev.categories.map((c) => (c.id === id ? { ...cat, id } : c))
          : [...prev.categories, { ...cat, id }];
        return { ...prev, categories };
      });
      addToast(`Category "${cat.name}" saved`, 'success');
    },
    [addToast]
  );

  const deleteCategory = useCallback(
    (id) => {
      const cat = state.categories.find((c) => c.id === id);
      if (cat && state.products.some((p) => p.category === cat.name)) {
        addToast('Category is used by existing products', 'error');
        return false;
      }
      setState((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== id) }));
      addToast('Category removed', 'success');
      return true;
    },
    [state.categories, state.products, addToast]
  );

  const saveUnit = useCallback(
    (unit) => {
      const id = unit.id || `unit_${Date.now()}`;
      setState((prev) => {
        const exists = prev.units.some((u) => u.id === id);
        const units = exists
          ? prev.units.map((u) => (u.id === id ? { ...unit, id } : u))
          : [...prev.units, { ...unit, id }];
        return { ...prev, units };
      });
      addToast(`Unit "${unit.code}" saved`, 'success');
    },
    [addToast]
  );

  const deleteUnit = useCallback(
    (id) => {
      const unit = state.units.find((u) => u.id === id);
      if (unit && state.products.some((p) => p.unit === unit.code)) {
        addToast('Unit is assigned to existing products', 'error');
        return false;
      }
      setState((prev) => ({ ...prev, units: prev.units.filter((u) => u.id !== id) }));
      addToast('Unit deleted', 'success');
      return true;
    },
    [state.units, state.products, addToast]
  );

  const saveHSN = useCallback(
    (hsn) => {
      const id = hsn.id || `hsn_${Date.now()}`;
      setState((prev) => {
        const exists = prev.hsnMaster.some((h) => h.id === id);
        const hsnMaster = exists
          ? prev.hsnMaster.map((h) => (h.id === id ? { ...hsn, id } : h))
          : [...prev.hsnMaster, { ...hsn, id }];
        return { ...prev, hsnMaster };
      });
      addToast(`HSN/SAC ${hsn.code} saved`, 'success');
    },
    [addToast]
  );

  const saveGSTRate = useCallback(
    (rateObj) => {
      const id = rateObj.id || `gst_${Date.now()}`;
      setState((prev) => {
        const exists = prev.gstRates.some((g) => g.id === id);
        const gstRates = exists
          ? prev.gstRates.map((g) => (g.id === id ? { ...rateObj, id } : g))
          : [...prev.gstRates, { ...rateObj, id }];
        return { ...prev, gstRates };
      });
      addToast('GST Rate saved', 'success');
    },
    [addToast]
  );

  // Sales Invoice CRUD + Inventory + Payment Status Recalc
  const saveInvoice = useCallback(
    (invoiceData) => {
      const isNew = !invoiceData.id;
      const id = invoiceData.id || `inv_${Date.now()}`;

      setState((prev) => {
        const existing = prev.invoices.find((i) => i.id === id);
        const paid = existing ? round2(existing.amountPaid || 0) : round2(invoiceData.amountPaid || 0);
        const status = invoiceData.invoiceStatus || 'Finalized';
        const balanceDue =
          status === 'Draft' || status === 'Cancelled'
            ? 0
            : round2(Math.max(0, Number(invoiceData.grandTotal || 0) - paid));

        let paymentStatus = 'Unpaid';
        if (status === 'Draft') paymentStatus = 'Draft';
        else if (status === 'Cancelled') paymentStatus = 'Cancelled';
        else if (balanceDue <= 0) paymentStatus = 'Paid';
        else if (paid > 0) paymentStatus = 'Partially Paid';
        else if (invoiceData.dueDate && invoiceData.dueDate < new Date().toISOString().slice(0, 10)) {
          paymentStatus = 'Overdue';
        }

        const finalRecord = {
          ...invoiceData,
          id,
          amountPaid: paid,
          balanceDue,
          paymentStatus,
          invoiceStatus: status,
        };

        // Adjust inventory if newly finalized or transitioning from Draft -> Finalized
        let updatedProducts = prev.products;
        const wasFinalized = existing && existing.invoiceStatus !== 'Draft' && existing.invoiceStatus !== 'Cancelled';
        const nowFinalized = status !== 'Draft' && status !== 'Cancelled';

        if (!wasFinalized && nowFinalized) {
          updatedProducts = prev.products.map((prod) => {
            if (prod.productType === 'Services') return prod;
            const soldQty = (finalRecord.items || [])
              .filter((it) => it.productId === prod.id)
              .reduce((s, it) => s + Number(it.quantity || 0), 0);
            if (soldQty <= 0) return prod;
            return { ...prod, availableStock: Math.max(0, prod.availableStock - soldQty) };
          });
        }

        const nextSeries = isNew
          ? Math.max(prev.businessProfile.invoiceSettings.nextNumber, Number(prev.businessProfile.invoiceSettings.nextNumber) + 1)
          : prev.businessProfile.invoiceSettings.nextNumber;

        const invoices = existing
          ? prev.invoices.map((i) => (i.id === id ? finalRecord : i))
          : [finalRecord, ...prev.invoices];

        return {
          ...prev,
          invoices,
          products: updatedProducts,
          businessProfile: {
            ...prev.businessProfile,
            invoiceSettings: {
              ...prev.businessProfile.invoiceSettings,
              nextNumber: nextSeries,
            },
          },
        };
      });

      if (isNew && invoiceData.invoiceStatus !== 'Draft') {
        pushNotification({
          type: 'New Invoice Created',
          title: `Invoice ${invoiceData.invoiceNumber} Finalized`,
          message: `Created for ${invoiceData.customerName} (${invoiceData.grandTotal ? '₹' + Number(invoiceData.grandTotal).toLocaleString('en-IN') : ''}).`,
          link: '/sales/invoices',
        });
      }
      addToast(
        invoiceData.invoiceStatus === 'Draft'
          ? `Draft invoice ${invoiceData.invoiceNumber} saved`
          : `Sales invoice ${invoiceData.invoiceNumber} saved`,
        'success'
      );
      return id;
    },
    [addToast, pushNotification]
  );

  const cancelInvoice = useCallback(
    (invoiceId) => {
      setState((prev) => {
        const target = prev.invoices.find((i) => i.id === invoiceId);
        if (!target || target.invoiceStatus === 'Cancelled') return prev;
        // Restore stock if finalized
        const wasFinalized = target.invoiceStatus !== 'Draft';
        const products = wasFinalized
          ? prev.products.map((prod) => {
              if (prod.productType === 'Services') return prod;
              const qty = (target.items || [])
                .filter((it) => it.productId === prod.id)
                .reduce((s, it) => s + Number(it.quantity || 0), 0);
              return qty > 0 ? { ...prod, availableStock: prod.availableStock + qty } : prod;
            })
          : prev.products;

        const invoices = prev.invoices.map((i) =>
          i.id === invoiceId
            ? { ...i, invoiceStatus: 'Cancelled', paymentStatus: 'Cancelled', balanceDue: 0 }
            : i
        );
        return { ...prev, invoices, products };
      });
      addToast('Invoice cancelled and accounting impact reversed', 'info');
    },
    [addToast]
  );

  // Payment Received (allocates to invoice, updates status & ledger)
  const recordCustomerPayment = useCallback(
    (paymentData) => {
      const id = paymentData.id || `pmt_${Date.now()}`;
      const amount = round2(paymentData.amount);

      setState((prev) => {
        const receiptNumber =
          paymentData.receiptNumber ||
          `RCP-26-${String(prev.payments.length + 1).padStart(3, '0')}`;
        const newPayment = {
          ...paymentData,
          id,
          receiptNumber,
          amount,
          status: 'Recorded',
        };

        const invoices = prev.invoices.map((inv) => {
          if (inv.id !== paymentData.invoiceId) return inv;
          const newPaid = round2(Number(inv.amountPaid || 0) + amount);
          const newBalance = round2(Math.max(0, Number(inv.grandTotal || 0) - newPaid));
          let paymentStatus = 'Unpaid';
          if (newBalance <= 0) paymentStatus = 'Paid';
          else if (newPaid > 0) paymentStatus = 'Partially Paid';
          return {
            ...inv,
            amountPaid: newPaid,
            balanceDue: newBalance,
            paymentStatus,
          };
        });

        return {
          ...prev,
          payments: [newPayment, ...prev.payments],
          invoices,
        };
      });

      pushNotification({
        type: 'Payment Received',
        title: `Payment Recorded for ${paymentData.invoiceNumber || paymentData.customerName}`,
        message: `₹${amount.toLocaleString('en-IN')} received via ${paymentData.paymentMode}.`,
        link: '/sales/payments',
      });
      addToast(`Payment of ₹${amount.toLocaleString('en-IN')} recorded`, 'success');
      return id;
    },
    [addToast, pushNotification]
  );

  // Quotations, Sales Orders, Proforma, Delivery Challans
  const saveQuotation = useCallback(
    (qt) => {
      const isNew = !qt.id;
      const id = qt.id || `qt_${Date.now()}`;
      setState((prev) => {
        const exists = prev.quotations.some((q) => q.id === id);
        const quotations = exists
          ? prev.quotations.map((q) => (q.id === id ? { ...qt, id } : q))
          : [{ ...qt, id }, ...prev.quotations];
        return {
          ...prev,
          quotations,
          businessProfile: {
            ...prev.businessProfile,
            invoiceSettings: {
              ...prev.businessProfile.invoiceSettings,
              nextQuotationNumber: isNew
                ? prev.businessProfile.invoiceSettings.nextQuotationNumber + 1
                : prev.businessProfile.invoiceSettings.nextQuotationNumber,
            },
          },
        };
      });
      addToast(`Quotation ${qt.quotationNumber} saved`, 'success');
      return id;
    },
    [addToast]
  );

  const deleteQuotation = useCallback(
    (id) => {
      setState((prev) => ({ ...prev, quotations: prev.quotations.filter((q) => q.id !== id) }));
      addToast('Quotation deleted', 'info');
    },
    [addToast]
  );

  const saveSalesOrder = useCallback(
    (so) => {
      const isNew = !so.id;
      const id = so.id || `so_${Date.now()}`;
      setState((prev) => {
        const exists = prev.salesOrders.some((s) => s.id === id);
        const salesOrders = exists
          ? prev.salesOrders.map((s) => (s.id === id ? { ...so, id } : s))
          : [{ ...so, id }, ...prev.salesOrders];
        return {
          ...prev,
          salesOrders,
          businessProfile: {
            ...prev.businessProfile,
            invoiceSettings: {
              ...prev.businessProfile.invoiceSettings,
              nextSalesOrderNumber: isNew
                ? prev.businessProfile.invoiceSettings.nextSalesOrderNumber + 1
                : prev.businessProfile.invoiceSettings.nextSalesOrderNumber,
            },
          },
        };
      });
      addToast(`Sales Order ${so.orderNumber} saved`, 'success');
      return id;
    },
    [addToast]
  );

  const saveProformaInvoice = useCallback(
    (pi) => {
      const isNew = !pi.id;
      const id = pi.id || `pi_${Date.now()}`;
      setState((prev) => {
        const exists = prev.proformaInvoices.some((p) => p.id === id);
        const proformaInvoices = exists
          ? prev.proformaInvoices.map((p) => (p.id === id ? { ...pi, id } : p))
          : [{ ...pi, id }, ...prev.proformaInvoices];
        return {
          ...prev,
          proformaInvoices,
          businessProfile: {
            ...prev.businessProfile,
            invoiceSettings: {
              ...prev.businessProfile.invoiceSettings,
              nextProformaNumber: isNew
                ? prev.businessProfile.invoiceSettings.nextProformaNumber + 1
                : prev.businessProfile.invoiceSettings.nextProformaNumber,
            },
          },
        };
      });
      addToast(`Proforma Invoice ${pi.proformaNumber} saved`, 'success');
      return id;
    },
    [addToast]
  );

  const saveDeliveryChallan = useCallback(
    (dc) => {
      const isNew = !dc.id;
      const id = dc.id || `dc_${Date.now()}`;
      setState((prev) => {
        const exists = prev.deliveryChallans.some((d) => d.id === id);
        const deliveryChallans = exists
          ? prev.deliveryChallans.map((d) => (d.id === id ? { ...dc, id } : d))
          : [{ ...dc, id }, ...prev.deliveryChallans];
        return {
          ...prev,
          deliveryChallans,
          businessProfile: {
            ...prev.businessProfile,
            invoiceSettings: {
              ...prev.businessProfile.invoiceSettings,
              nextChallanNumber: isNew
                ? prev.businessProfile.invoiceSettings.nextChallanNumber + 1
                : prev.businessProfile.invoiceSettings.nextChallanNumber,
            },
          },
        };
      });
      addToast(`Delivery Challan ${dc.challanNumber} saved`, 'success');
      return id;
    },
    [addToast]
  );

  // Sales Returns & Credit Notes & Debit Notes
  const saveCreditNote = useCallback(
    (cn) => {
      const isNew = !cn.id;
      const id = cn.id || `cn_${Date.now()}`;
      setState((prev) => {
        const exists = prev.creditNotes.some((c) => c.id === id);
        const record = { ...cn, id, status: cn.status || 'Issued' };
        const creditNotes = exists
          ? prev.creditNotes.map((c) => (c.id === id ? record : c))
          : [record, ...prev.creditNotes];

        // Adjust linked invoice balanceDue if new credit note
        let invoices = prev.invoices;
        if (isNew && cn.invoiceId && record.status !== 'Cancelled') {
          invoices = prev.invoices.map((inv) => {
            if (inv.id !== cn.invoiceId) return inv;
            const newBalance = round2(Math.max(0, Number(inv.balanceDue || 0) - Number(cn.grandTotal || 0)));
            const paymentStatus = newBalance <= 0 ? 'Paid' : inv.amountPaid > 0 ? 'Partially Paid' : inv.paymentStatus;
            return { ...inv, balanceDue: newBalance, paymentStatus };
          });
        }

        return {
          ...prev,
          creditNotes,
          invoices,
          businessProfile: {
            ...prev.businessProfile,
            invoiceSettings: {
              ...prev.businessProfile.invoiceSettings,
              nextCreditNoteNumber: isNew
                ? prev.businessProfile.invoiceSettings.nextCreditNoteNumber + 1
                : prev.businessProfile.invoiceSettings.nextCreditNoteNumber,
            },
          },
        };
      });
      addToast(`Credit Note ${cn.noteNumber} saved and ledger adjusted`, 'success');
      return id;
    },
    [addToast]
  );

  const saveSalesReturn = useCallback(
    (sr) => {
      const id = sr.id || `sr_${Date.now()}`;
      setState((prev) => {
        const exists = prev.salesReturns.some((r) => r.id === id);
        const record = { ...sr, id, status: sr.status || 'Approved' };
        const salesReturns = exists
          ? prev.salesReturns.map((r) => (r.id === id ? record : r))
          : [record, ...prev.salesReturns];

        let products = prev.products;
        if (!exists && sr.restockInventory) {
          products = prev.products.map((prod) => {
            if (prod.productType === 'Services') return prod;
            const qty = (sr.items || [])
              .filter((it) => it.productId === prod.id)
              .reduce((s, it) => s + Number(it.quantity || 0), 0);
            return qty > 0 ? { ...prod, availableStock: prod.availableStock + qty } : prod;
          });
        }
        return { ...prev, salesReturns, products };
      });
      addToast(`Sales Return ${sr.returnNumber} recorded`, 'success');
      return id;
    },
    [addToast]
  );

  const saveDebitNote = useCallback(
    (dn) => {
      const isNew = !dn.id;
      const id = dn.id || `dn_${Date.now()}`;
      setState((prev) => {
        const exists = prev.debitNotes.some((d) => d.id === id);
        const record = { ...dn, id, status: dn.status || 'Issued' };
        const debitNotes = exists
          ? prev.debitNotes.map((d) => (d.id === id ? record : d))
          : [record, ...prev.debitNotes];
        return {
          ...prev,
          debitNotes,
          businessProfile: {
            ...prev.businessProfile,
            invoiceSettings: {
              ...prev.businessProfile.invoiceSettings,
              nextDebitNoteNumber: isNew
                ? prev.businessProfile.invoiceSettings.nextDebitNoteNumber + 1
                : prev.businessProfile.invoiceSettings.nextDebitNoteNumber,
            },
          },
        };
      });
      addToast(`Debit Note ${dn.noteNumber} saved`, 'success');
      return id;
    },
    [addToast]
  );

  // Purchase Management
  const savePurchaseBill = useCallback(
    (bill) => {
      const isNew = !bill.id;
      const id = bill.id || `pb_${Date.now()}`;
      setState((prev) => {
        const existing = prev.purchaseBills.find((b) => b.id === id);
        const paid = existing ? round2(existing.amountPaid || 0) : round2(bill.amountPaid || 0);
        const status = bill.status || 'Finalized';
        const balanceDue =
          status === 'Cancelled' || status === 'Draft'
            ? 0
            : round2(Math.max(0, Number(bill.grandTotal || 0) - paid));
        const paymentStatus =
          status === 'Cancelled'
            ? 'Cancelled'
            : balanceDue <= 0
            ? 'Paid'
            : paid > 0
            ? 'Partially Paid'
            : 'Unpaid';

        const record = { ...bill, id, amountPaid: paid, balanceDue, paymentStatus, status };

        let products = prev.products;
        if (isNew && status === 'Finalized') {
          products = prev.products.map((prod) => {
            if (prod.productType === 'Services') return prod;
            const qty = (bill.items || [])
              .filter((it) => it.productId === prod.id)
              .reduce((s, it) => s + Number(it.quantity || 0), 0);
            return qty > 0 ? { ...prod, availableStock: prod.availableStock + qty } : prod;
          });
        }

        const purchaseBills = existing
          ? prev.purchaseBills.map((b) => (b.id === id ? record : b))
          : [record, ...prev.purchaseBills];

        return { ...prev, purchaseBills, products };
      });
      addToast(`Purchase Bill ${bill.billNumber} saved`, 'success');
      return id;
    },
    [addToast]
  );

  const cancelPurchaseBill = useCallback(
    (billId) => {
      setState((prev) => ({
        ...prev,
        purchaseBills: prev.purchaseBills.map((b) =>
          b.id === billId
            ? { ...b, status: 'Cancelled', paymentStatus: 'Cancelled', balanceDue: 0 }
            : b
        ),
      }));
      addToast('Purchase Bill cancelled', 'info');
    },
    [addToast]
  );

  const savePurchaseOrder = useCallback(
    (po) => {
      const id = po.id || `po_${Date.now()}`;
      setState((prev) => {
        const exists = prev.purchaseOrders.some((p) => p.id === id);
        const purchaseOrders = exists
          ? prev.purchaseOrders.map((p) => (p.id === id ? { ...po, id } : p))
          : [{ ...po, id }, ...prev.purchaseOrders];
        return { ...prev, purchaseOrders };
      });
      addToast(`Purchase Order ${po.orderNumber} saved`, 'success');
    },
    [addToast]
  );

  const savePurchaseReturn = useCallback(
    (pr) => {
      const id = pr.id || `pr_${Date.now()}`;
      setState((prev) => ({
        ...prev,
        purchaseReturns: [{ ...pr, id, status: 'Approved' }, ...prev.purchaseReturns],
      }));
      addToast(`Purchase Return ${pr.returnNumber} recorded`, 'success');
    },
    [addToast]
  );

  const recordSupplierPayment = useCallback(
    (pmt) => {
      const id = pmt.id || `spmt_${Date.now()}`;
      const amount = round2(pmt.amount);
      setState((prev) => {
        const paymentNumber =
          pmt.paymentNumber || `PAY-26-${String(prev.supplierPayments.length + 1).padStart(3, '0')}`;
        const record = { ...pmt, id, paymentNumber, amount, status: 'Paid' };
        const purchaseBills = prev.purchaseBills.map((b) => {
          if (b.id !== pmt.billId) return b;
          const newPaid = round2(Number(b.amountPaid || 0) + amount);
          const newBal = round2(Math.max(0, Number(b.grandTotal || 0) - newPaid));
          return {
            ...b,
            amountPaid: newPaid,
            balanceDue: newBal,
            paymentStatus: newBal <= 0 ? 'Paid' : 'Partially Paid',
          };
        });
        return {
          ...prev,
          supplierPayments: [record, ...prev.supplierPayments],
          purchaseBills,
        };
      });
      addToast(`Supplier payment of ₹${amount.toLocaleString('en-IN')} recorded`, 'success');
    },
    [addToast]
  );

  // Expenses CRUD
  const saveExpense = useCallback(
    (exp) => {
      const id = exp.id || `exp_${Date.now()}`;
      setState((prev) => {
        const exists = prev.expenses.some((e) => e.id === id);
        const expenseNumber =
          exp.expenseNumber || `EXP-26-${String(prev.expenses.length + 1).padStart(3, '0')}`;
        const record = { ...exp, id, expenseNumber, status: exp.status || 'Recorded' };
        const expenses = exists
          ? prev.expenses.map((e) => (e.id === id ? record : e))
          : [record, ...prev.expenses];
        return { ...prev, expenses };
      });
      addToast(`Expense ${exp.expenseNumber || ''} saved`, 'success');
    },
    [addToast]
  );

  const deleteExpense = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === id ? { ...e, status: 'Cancelled' } : e)),
      }));
      addToast('Expense cancelled and accounting entry reversed', 'info');
    },
    [addToast]
  );

  const saveExpenseCategory = useCallback(
    (cat) => {
      const id = cat.id || `ec_${Date.now()}`;
      setState((prev) => {
        const exists = prev.expenseCategories.some((c) => c.id === id);
        const expenseCategories = exists
          ? prev.expenseCategories.map((c) => (c.id === id ? { ...cat, id } : c))
          : [...prev.expenseCategories, { ...cat, id }];
        return { ...prev, expenseCategories };
      });
      addToast(`Expense category "${cat.name}" saved`, 'success');
    },
    [addToast]
  );

  // Accounting CRUD
  const saveAccount = useCallback(
    (acc) => {
      const id = acc.id || `acc_${Date.now()}`;
      setState((prev) => {
        const exists = prev.chartOfAccounts.some((a) => a.id === id);
        const chartOfAccounts = exists
          ? prev.chartOfAccounts.map((a) => (a.id === id ? { ...acc, id } : a))
          : [...prev.chartOfAccounts, { ...acc, id, active: true, system: false }];
        return { ...prev, chartOfAccounts };
      });
      addToast(`Ledger account "${acc.name}" saved`, 'success');
    },
    [addToast]
  );

  const toggleAccountActive = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        chartOfAccounts: prev.chartOfAccounts.map((a) =>
          a.id === id ? { ...a, active: !a.active } : a
        ),
      }));
      addToast('Account status updated', 'info');
    },
    [addToast]
  );

  const saveManualJournal = useCallback(
    (je) => {
      const id = je.id || `mje_${Date.now()}`;
      setState((prev) => {
        const journalNumber =
          je.journalNumber || `JV/26-27/${String(prev.manualJournalEntries.length + 1).padStart(4, '0')}`;
        const exists = prev.manualJournalEntries.some((m) => m.id === id);
        const record = { ...je, id, journalNumber, status: 'Posted' };
        const manualJournalEntries = exists
          ? prev.manualJournalEntries.map((m) => (m.id === id ? record : m))
          : [record, ...prev.manualJournalEntries];
        return { ...prev, manualJournalEntries };
      });
      addToast('Journal entry posted', 'success');
    },
    [addToast]
  );

  // Banking CRUD & Transfers & Reconciliation
  const saveBankAccount = useCallback(
    (bank) => {
      const id = bank.id || `acc_bank_${Date.now()}`;
      setState((prev) => {
        const exists = prev.bankAccounts.some((b) => b.id === id);
        const bankAccounts = exists
          ? prev.bankAccounts.map((b) => (b.id === id ? { ...bank, id } : b))
          : [...prev.bankAccounts, { ...bank, id }];
        // Ensure corresponding Chart of Accounts asset ledger exists
        const accExists = prev.chartOfAccounts.some((a) => a.id === id);
        const chartOfAccounts = accExists
          ? prev.chartOfAccounts.map((a) =>
              a.id === id
                ? { ...a, name: `${bank.bankName} (${bank.branch})`, openingBalance: Number(bank.openingBalance || 0) }
                : a
            )
          : [
              ...prev.chartOfAccounts,
              {
                id,
                code: `10${prev.bankAccounts.length + 4}`,
                name: `${bank.bankName} (${bank.branch})`,
                category: 'Assets',
                subType: 'Current Asset',
                openingBalance: Number(bank.openingBalance || 0),
                openingType: 'Debit',
                active: true,
                system: true,
              },
            ];
        return { ...prev, bankAccounts, chartOfAccounts };
      });
      addToast(`Bank account "${bank.bankName}" saved`, 'success');
    },
    [addToast]
  );

  const addBankTransfer = useCallback(
    (transfer) => {
      const id = `bt_${Date.now()}`;
      setState((prev) => ({
        ...prev,
        bankTransfers: [{ ...transfer, id, status: 'Completed' }, ...prev.bankTransfers],
      }));
      addToast('Bank transfer recorded', 'success');
    },
    [addToast]
  );

  const toggleBankReconcile = useCallback((entryId) => {
    setState((prev) => {
      const exists = prev.bankReconciledIds.includes(entryId);
      const bankReconciledIds = exists
        ? prev.bankReconciledIds.filter((id) => id !== entryId)
        : [...prev.bankReconciledIds, entryId];
      return { ...prev, bankReconciledIds };
    });
  }, []);

  // GST, E-Invoice, E-Way Bill
  const updateGSTFilingStatus = useCallback(
    (period, returnType, status) => {
      setState((prev) => ({
        ...prev,
        gstFilingStatus: {
          ...prev.gstFilingStatus,
          [period]: {
            ...(prev.gstFilingStatus[period] || { gstr1: 'Pending', gstr3b: 'Pending' }),
            [returnType]: status,
            filedAt: status === 'Demo Filed' ? new Date().toISOString().slice(0, 10) : '',
          },
        },
      }));
      addToast(`${returnType.toUpperCase()} marked as ${status} (Simulated Demo)`, 'success');
    },
    [addToast]
  );

  const importGstr2bSample = useCallback(
    (records) => {
      setState((prev) => ({ ...prev, gstr2bPortalRecords: records }));
      addToast('Sample GSTR-2B portal dataset loaded for reconciliation', 'success');
    },
    [addToast]
  );

  const generateDemoEInvoice = useCallback(
    (invoice) => {
      setState((prev) => {
        const existing = prev.eInvoices.find((e) => e.invoiceId === invoice.id);
        const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
        const suffix = String(Math.floor(1000 + Math.random() * 9000));
        const record = {
          id: existing?.id || `einv_${Date.now()}`,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          customerName: invoice.customerName,
          customerGstin: invoice.customerGstin,
          invoiceDate: invoice.invoiceDate,
          grandTotal: invoice.grandTotal,
          irnStatus: invoice.customerGstin ? 'Generated (Demo)' : 'Failed',
          demoRefId: invoice.customerGstin ? `DEMO-IRN-${invoice.invoiceDate.replace(/-/g, '').slice(2)}-${suffix}` : '',
          ackNumber: invoice.customerGstin ? `DEMO-ACK-${Date.now().toString().slice(-8)}` : '',
          generatedAt: nowStr,
          remarks: invoice.customerGstin
            ? 'Simulated demo E-Invoice generated (not an official NIC IRN)'
            : 'Demo validation failed: Customer GSTIN is required for B2B E-Invoice',
        };
        const eInvoices = existing
          ? prev.eInvoices.map((e) => (e.id === existing.id ? record : e))
          : [record, ...prev.eInvoices];
        return { ...prev, eInvoices };
      });
      addToast(
        invoice.customerGstin
          ? `Simulated E-Invoice generated for ${invoice.invoiceNumber}`
          : `Demo validation failed for ${invoice.invoiceNumber}: missing GSTIN`,
        invoice.customerGstin ? 'success' : 'error'
      );
    },
    [addToast]
  );

  const cancelDemoEInvoice = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        eInvoices: prev.eInvoices.map((e) =>
          e.id === id ? { ...e, irnStatus: 'Cancelled', remarks: 'Cancelled in demo prototype' } : e
        ),
      }));
      addToast('Demo E-Invoice marked Cancelled', 'info');
    },
    [addToast]
  );

  const saveDemoEWayBill = useCallback(
    (ewb) => {
      const id = ewb.id || `ewb_${Date.now()}`;
      setState((prev) => {
        const exists = prev.eWayBills.some((w) => w.id === id);
        const ewayBillNumber =
          ewb.ewayBillNumber || `DEMO-EWB-${Date.now().toString().slice(-8)}`;
        const record = {
          ...ewb,
          id,
          ewayBillNumber,
          status: ewb.status || 'Active (Demo)',
        };
        const eWayBills = exists
          ? prev.eWayBills.map((w) => (w.id === id ? record : w))
          : [record, ...prev.eWayBills];
        return { ...prev, eWayBills };
      });
      addToast('Simulated Demo E-Way Bill saved', 'success');
    },
    [addToast]
  );

  const updateEWayBillStatus = useCallback(
    (id, status) => {
      setState((prev) => ({
        ...prev,
        eWayBills: prev.eWayBills.map((w) => (w.id === id ? { ...w, status } : w)),
      }));
      addToast(`Demo E-Way Bill status updated to ${status}`, 'info');
    },
    [addToast]
  );

  // Notifications
  const markNotificationRead = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    addToast('All notifications marked as read', 'info');
  }, [addToast]);

  const clearNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
    addToast('Notifications cleared', 'info');
  }, [addToast]);

  const value = {
    state,
    auth,
    toasts,
    journalEntries,
    financials,
    addToast,
    dismissToast,
    login,
    logout,
    resetDemoData,
    updateBusinessProfile,
    saveUser,
    saveCustomer,
    deleteCustomer,
    saveSupplier,
    deleteSupplier,
    saveProduct,
    deleteProduct,
    saveCategory,
    deleteCategory,
    saveUnit,
    deleteUnit,
    saveHSN,
    saveGSTRate,
    saveInvoice,
    cancelInvoice,
    recordCustomerPayment,
    saveQuotation,
    deleteQuotation,
    saveSalesOrder,
    saveProformaInvoice,
    saveDeliveryChallan,
    saveCreditNote,
    saveSalesReturn,
    saveDebitNote,
    savePurchaseBill,
    cancelPurchaseBill,
    savePurchaseOrder,
    savePurchaseReturn,
    recordSupplierPayment,
    saveExpense,
    deleteExpense,
    saveExpenseCategory,
    saveAccount,
    toggleAccountActive,
    saveManualJournal,
    saveBankAccount,
    addBankTransfer,
    toggleBankReconcile,
    updateGSTFilingStatus,
    importGstr2bSample,
    generateDemoEInvoice,
    cancelDemoEInvoice,
    saveDemoEWayBill,
    updateEWayBillStatus,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
