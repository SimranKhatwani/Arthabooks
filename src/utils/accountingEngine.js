import { round2 } from './formatters';

export const SYSTEM_ACCOUNTS = {
  CASH: 'acc_cash',
  AR: 'acc_ar',
  AP: 'acc_ap',
  SALES: 'acc_sales',
  PURCHASES: 'acc_purchases',
  SALES_RETURNS: 'acc_sales_returns',
  PURCHASE_RETURNS: 'acc_purchase_returns',
  OUTPUT_CGST: 'acc_out_cgst',
  OUTPUT_SGST: 'acc_out_sgst',
  OUTPUT_IGST: 'acc_out_igst',
  INPUT_CGST: 'acc_in_cgst',
  INPUT_SGST: 'acc_in_sgst',
  INPUT_IGST: 'acc_in_igst',
  CAPITAL: 'acc_capital',
  BANK_DEFAULT: 'acc_bank_hdfc',
  OTHER_CHARGES: 'acc_other_income',
};

export function createEntryForSalesInvoice(inv) {
  if (!inv || inv.invoiceStatus === 'Draft' || inv.invoiceStatus === 'Cancelled') return null;
  const total = round2(inv.grandTotal);
  const taxable = round2(inv.taxableAmount);
  const extra = round2(Number(inv.additionalCharges || 0) + Number(inv.roundOff || 0));
  const cgst = round2(inv.cgst);
  const sgst = round2(inv.sgst);
  const igst = round2(inv.igst);

  const lines = [
    {
      accountId: SYSTEM_ACCOUNTS.AR,
      partyId: inv.customerId,
      partyType: 'customer',
      debit: total,
      credit: 0,
    },
    {
      accountId: SYSTEM_ACCOUNTS.SALES,
      debit: 0,
      credit: round2(taxable + extra),
    },
  ];

  if (cgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_CGST, debit: 0, credit: cgst });
  if (sgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_SGST, debit: 0, credit: sgst });
  if (igst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_IGST, debit: 0, credit: igst });

  return {
    id: `je_inv_${inv.id}`,
    journalNumber: `AUTO-INV-${inv.invoiceNumber}`,
    date: inv.invoiceDate,
    sourceType: 'SalesInvoice',
    sourceId: inv.id,
    sourceRef: `SalesInvoice:${inv.id}`,
    narration: `Sales Invoice ${inv.invoiceNumber} to ${inv.customerName}`,
    lines,
  };
}

export function createEntryForCreditNote(cn) {
  if (!cn || cn.status === 'Cancelled') return null;
  const total = round2(cn.grandTotal);
  const taxable = round2(cn.taxableAmount);
  const cgst = round2(cn.cgst);
  const sgst = round2(cn.sgst);
  const igst = round2(cn.igst);

  const lines = [
    {
      accountId: SYSTEM_ACCOUNTS.SALES_RETURNS,
      debit: taxable,
      credit: 0,
    },
    {
      accountId: SYSTEM_ACCOUNTS.AR,
      partyId: cn.customerId,
      partyType: 'customer',
      debit: 0,
      credit: total,
    },
  ];
  if (cgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_CGST, debit: cgst, credit: 0 });
  if (sgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_SGST, debit: sgst, credit: 0 });
  if (igst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_IGST, debit: igst, credit: 0 });

  return {
    id: `je_cn_${cn.id}`,
    journalNumber: `AUTO-CN-${cn.noteNumber}`,
    date: cn.date,
    sourceType: 'CreditNote',
    sourceId: cn.id,
    sourceRef: `CreditNote:${cn.id}`,
    narration: `Credit Note ${cn.noteNumber} for ${cn.customerName}`,
    lines,
  };
}

export function createEntryForDebitNote(dn) {
  if (!dn || dn.status === 'Cancelled') return null;
  const total = round2(dn.grandTotal);
  const taxable = round2(dn.taxableAmount);
  const cgst = round2(dn.cgst);
  const sgst = round2(dn.sgst);
  const igst = round2(dn.igst);

  const lines = [
    {
      accountId: SYSTEM_ACCOUNTS.AR,
      partyId: dn.customerId,
      partyType: 'customer',
      debit: total,
      credit: 0,
    },
    {
      accountId: SYSTEM_ACCOUNTS.OTHER_CHARGES,
      debit: 0,
      credit: taxable,
    },
  ];
  if (cgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_CGST, debit: 0, credit: cgst });
  if (sgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_SGST, debit: 0, credit: sgst });
  if (igst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.OUTPUT_IGST, debit: 0, credit: igst });

  return {
    id: `je_dn_${dn.id}`,
    journalNumber: `AUTO-DN-${dn.noteNumber}`,
    date: dn.date,
    sourceType: 'DebitNote',
    sourceId: dn.id,
    sourceRef: `DebitNote:${dn.id}`,
    narration: `Debit Note ${dn.noteNumber} to ${dn.customerName}`,
    lines,
  };
}

export function createEntryForCustomerPayment(pmt) {
  if (!pmt || pmt.status === 'Cancelled') return null;
  const amount = round2(pmt.amount);
  const targetAccountId =
    pmt.paymentMode === 'Cash'
      ? SYSTEM_ACCOUNTS.CASH
      : pmt.bankAccountId || SYSTEM_ACCOUNTS.BANK_DEFAULT;

  return {
    id: `je_pmt_${pmt.id}`,
    journalNumber: `AUTO-RCP-${pmt.receiptNumber}`,
    date: pmt.date,
    sourceType: 'CustomerPayment',
    sourceId: pmt.id,
    sourceRef: `CustomerPayment:${pmt.id}`,
    narration: `Payment ${pmt.receiptNumber} received from ${pmt.customerName} (${pmt.paymentMode})`,
    lines: [
      { accountId: targetAccountId, debit: amount, credit: 0 },
      {
        accountId: SYSTEM_ACCOUNTS.AR,
        partyId: pmt.customerId,
        partyType: 'customer',
        debit: 0,
        credit: amount,
      },
    ],
  };
}

export function createEntryForPurchaseBill(bill) {
  if (!bill || bill.status === 'Cancelled' || bill.status === 'Draft') return null;
  const total = round2(bill.grandTotal);
  const taxable = round2(bill.taxableAmount);
  const cgst = round2(bill.cgst);
  const sgst = round2(bill.sgst);
  const igst = round2(bill.igst);

  const lines = [
    { accountId: SYSTEM_ACCOUNTS.PURCHASES, debit: taxable, credit: 0 },
    {
      accountId: SYSTEM_ACCOUNTS.AP,
      partyId: bill.supplierId,
      partyType: 'supplier',
      debit: 0,
      credit: total,
    },
  ];
  if (cgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_CGST, debit: cgst, credit: 0 });
  if (sgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_SGST, debit: sgst, credit: 0 });
  if (igst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_IGST, debit: igst, credit: 0 });

  return {
    id: `je_pb_${bill.id}`,
    journalNumber: `AUTO-PB-${bill.billNumber}`,
    date: bill.billDate,
    sourceType: 'PurchaseBill',
    sourceId: bill.id,
    sourceRef: `PurchaseBill:${bill.id}`,
    narration: `Purchase Bill ${bill.billNumber} from ${bill.supplierName}`,
    lines,
  };
}

export function createEntryForPurchaseReturn(pr) {
  if (!pr || pr.status === 'Cancelled') return null;
  const total = round2(pr.grandTotal);
  const taxable = round2(pr.taxableAmount);
  const cgst = round2(pr.cgst);
  const sgst = round2(pr.sgst);
  const igst = round2(pr.igst);

  const lines = [
    {
      accountId: SYSTEM_ACCOUNTS.AP,
      partyId: pr.supplierId,
      partyType: 'supplier',
      debit: total,
      credit: 0,
    },
    { accountId: SYSTEM_ACCOUNTS.PURCHASE_RETURNS, debit: 0, credit: taxable },
  ];
  if (cgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_CGST, debit: 0, credit: cgst });
  if (sgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_SGST, debit: 0, credit: sgst });
  if (igst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_IGST, debit: 0, credit: igst });

  return {
    id: `je_pr_${pr.id}`,
    journalNumber: `AUTO-PR-${pr.returnNumber}`,
    date: pr.date,
    sourceType: 'PurchaseReturn',
    sourceId: pr.id,
    sourceRef: `PurchaseReturn:${pr.id}`,
    narration: `Purchase Return ${pr.returnNumber} to ${pr.supplierName}`,
    lines,
  };
}

export function createEntryForSupplierPayment(pmt) {
  if (!pmt || pmt.status === 'Cancelled') return null;
  const amount = round2(pmt.amount);
  const sourceAccountId =
    pmt.paymentMode === 'Cash'
      ? SYSTEM_ACCOUNTS.CASH
      : pmt.bankAccountId || SYSTEM_ACCOUNTS.BANK_DEFAULT;

  return {
    id: `je_spmt_${pmt.id}`,
    journalNumber: `AUTO-PAY-${pmt.paymentNumber}`,
    date: pmt.date,
    sourceType: 'SupplierPayment',
    sourceId: pmt.id,
    sourceRef: `SupplierPayment:${pmt.id}`,
    narration: `Supplier Payment ${pmt.paymentNumber} to ${pmt.supplierName}`,
    lines: [
      {
        accountId: SYSTEM_ACCOUNTS.AP,
        partyId: pmt.supplierId,
        partyType: 'supplier',
        debit: amount,
        credit: 0,
      },
      { accountId: sourceAccountId, debit: 0, credit: amount },
    ],
  };
}

export function createEntryForExpense(exp, expenseCategories = []) {
  if (!exp || exp.status === 'Cancelled') return null;
  const cat = expenseCategories.find((c) => c.id === exp.categoryId || c.name === exp.category);
  const expenseAccountId = cat?.ledgerAccountId || 'acc_exp_office';
  const taxable = round2(exp.taxableValue);
  const cgst = round2(exp.cgst);
  const sgst = round2(exp.sgst);
  const igst = round2(exp.igst);
  const total = round2(exp.amount);

  const creditAccountId =
    exp.paymentStatus === 'Unpaid'
      ? SYSTEM_ACCOUNTS.AP
      : exp.paymentMode === 'Cash'
      ? SYSTEM_ACCOUNTS.CASH
      : exp.bankAccountId || SYSTEM_ACCOUNTS.BANK_DEFAULT;

  const lines = [
    { accountId: expenseAccountId, debit: taxable, credit: 0 },
    { accountId: creditAccountId, debit: 0, credit: total },
  ];
  if (cgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_CGST, debit: cgst, credit: 0 });
  if (sgst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_SGST, debit: sgst, credit: 0 });
  if (igst > 0) lines.push({ accountId: SYSTEM_ACCOUNTS.INPUT_IGST, debit: igst, credit: 0 });

  return {
    id: `je_exp_${exp.id}`,
    journalNumber: `AUTO-EXP-${exp.expenseNumber}`,
    date: exp.date,
    sourceType: 'Expense',
    sourceId: exp.id,
    sourceRef: `Expense:${exp.id}`,
    narration: `Expense ${exp.expenseNumber}: ${exp.category} - ${exp.vendor}`,
    lines,
  };
}

export function createEntryForBankTransfer(tr) {
  if (!tr || tr.status === 'Cancelled') return null;
  const amount = round2(tr.amount);
  return {
    id: `je_bt_${tr.id}`,
    journalNumber: `AUTO-TRF-${tr.reference || tr.id}`,
    date: tr.date,
    sourceType: 'BankTransfer',
    sourceId: tr.id,
    sourceRef: `BankTransfer:${tr.id}`,
    narration: tr.description || `Fund transfer ${tr.fromAccountName} to ${tr.toAccountName}`,
    lines: [
      { accountId: tr.toAccountId, debit: amount, credit: 0 },
      { accountId: tr.fromAccountId, debit: 0, credit: amount },
    ],
  };
}

export function rebuildAllAccountingEntries({
  invoices = [],
  creditNotes = [],
  debitNotes = [],
  payments = [],
  purchaseBills = [],
  purchaseReturns = [],
  supplierPayments = [],
  expenses = [],
  expenseCategories = [],
  bankTransfers = [],
  manualJournalEntries = [],
}) {
  const autoEntries = [];
  const seenRefs = new Set();

  const pushUnique = (entry) => {
    if (!entry) return;
    if (entry.sourceRef && seenRefs.has(entry.sourceRef)) return;
    if (entry.sourceRef) seenRefs.add(entry.sourceRef);
    autoEntries.push(entry);
  };

  invoices.forEach((inv) => pushUnique(createEntryForSalesInvoice(inv)));
  creditNotes.forEach((cn) => pushUnique(createEntryForCreditNote(cn)));
  debitNotes.forEach((dn) => pushUnique(createEntryForDebitNote(dn)));
  payments.forEach((pmt) => pushUnique(createEntryForCustomerPayment(pmt)));
  purchaseBills.forEach((bill) => pushUnique(createEntryForPurchaseBill(bill)));
  purchaseReturns.forEach((pr) => pushUnique(createEntryForPurchaseReturn(pr)));
  supplierPayments.forEach((sp) => pushUnique(createEntryForSupplierPayment(sp)));
  expenses.forEach((exp) => pushUnique(createEntryForExpense(exp, expenseCategories)));
  bankTransfers.forEach((tr) => pushUnique(createEntryForBankTransfer(tr)));

  manualJournalEntries.forEach((mje) => {
    if (mje.status !== 'Cancelled') {
      pushUnique({ ...mje, sourceType: 'ManualJournal', sourceRef: `Manual:${mje.id}` });
    }
  });

  return autoEntries.sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function computeLedgerBalances(accounts = [], entries = [], dateFilter = null) {
  const ledgerMap = new Map();

  accounts.forEach((acc) => {
    const opening = round2(acc.openingBalance || 0);
    const isDebitNormal = acc.category === 'Assets' || acc.category === 'Expenses';
    const openingDebit =
      acc.openingType === 'Credit' ? 0 : acc.openingType === 'Debit' ? opening : isDebitNormal ? Math.max(0, opening) : 0;
    const openingCredit =
      acc.openingType === 'Debit' ? 0 : acc.openingType === 'Credit' ? opening : !isDebitNormal ? Math.max(0, opening) : 0;

    ledgerMap.set(acc.id, {
      ...acc,
      openingDebit,
      openingCredit,
      periodDebit: 0,
      periodCredit: 0,
      closingDebit: 0,
      closingCredit: 0,
      netBalance: 0,
      transactions: [],
    });
  });

  const filteredEntries = entries.filter((e) => {
    if (!dateFilter) return true;
    if (dateFilter.startDate && e.date < dateFilter.startDate) return false;
    if (dateFilter.endDate && e.date > dateFilter.endDate) return false;
    return true;
  });

  // Sort chronologically for running balance
  const chrono = [...filteredEntries].sort((a, b) => new Date(a.date) - new Date(b.date));

  chrono.forEach((entry) => {
    (entry.lines || []).forEach((line) => {
      const target = ledgerMap.get(line.accountId);
      if (!target) return;
      const dr = round2(line.debit || 0);
      const cr = round2(line.credit || 0);
      target.periodDebit = round2(target.periodDebit + dr);
      target.periodCredit = round2(target.periodCredit + cr);
      target.transactions.push({
        id: `${entry.id}_${line.accountId}_${target.transactions.length}`,
        date: entry.date,
        journalNumber: entry.journalNumber,
        narration: entry.narration,
        sourceType: entry.sourceType,
        sourceId: entry.sourceId,
        debit: dr,
        credit: cr,
      });
    });
  });

  ledgerMap.forEach((acc) => {
    const totalDr = round2(acc.openingDebit + acc.periodDebit);
    const totalCr = round2(acc.openingCredit + acc.periodCredit);
    if (totalDr >= totalCr) {
      acc.closingDebit = round2(totalDr - totalCr);
      acc.closingCredit = 0;
    } else {
      acc.closingDebit = 0;
      acc.closingCredit = round2(totalCr - totalDr);
    }
    const isDebitNormal = acc.category === 'Assets' || acc.category === 'Expenses';
    acc.netBalance = isDebitNormal
      ? round2(totalDr - totalCr)
      : round2(totalCr - totalDr);
  });

  return Array.from(ledgerMap.values());
}

export function computeFinancialStatements(accounts = [], entries = [], dateFilter = null) {
  const ledgers = computeLedgerBalances(accounts, entries, dateFilter);

  const trialBalance = {
    rows: ledgers.filter(
      (l) =>
        l.openingDebit > 0 ||
        l.openingCredit > 0 ||
        l.periodDebit > 0 ||
        l.periodCredit > 0
    ),
    totalOpeningDebit: round2(ledgers.reduce((s, l) => s + l.openingDebit, 0)),
    totalOpeningCredit: round2(ledgers.reduce((s, l) => s + l.openingCredit, 0)),
    totalPeriodDebit: round2(ledgers.reduce((s, l) => s + l.periodDebit, 0)),
    totalPeriodCredit: round2(ledgers.reduce((s, l) => s + l.periodCredit, 0)),
    totalClosingDebit: round2(ledgers.reduce((s, l) => s + l.closingDebit, 0)),
    totalClosingCredit: round2(ledgers.reduce((s, l) => s + l.closingCredit, 0)),
  };

  // Profit & Loss
  const incomeAccounts = ledgers.filter((l) => l.category === 'Income');
  const expenseAccounts = ledgers.filter((l) => l.category === 'Expenses');

  const totalRevenue = round2(incomeAccounts.reduce((s, l) => s + l.netBalance, 0));
  const directExpenses = expenseAccounts.filter((l) => l.subType === 'Direct Expense' || l.id === SYSTEM_ACCOUNTS.PURCHASES);
  const indirectExpenses = expenseAccounts.filter((l) => l.subType !== 'Direct Expense' && l.id !== SYSTEM_ACCOUNTS.PURCHASES);

  const totalDirectExpense = round2(directExpenses.reduce((s, l) => s + l.netBalance, 0));
  const totalIndirectExpense = round2(indirectExpenses.reduce((s, l) => s + l.netBalance, 0));
  const grossProfit = round2(totalRevenue - totalDirectExpense);
  const netProfit = round2(grossProfit - totalIndirectExpense);

  // Balance Sheet
  const assetAccounts = ledgers.filter((l) => l.category === 'Assets');
  const liabilityAccounts = ledgers.filter((l) => l.category === 'Liabilities');
  const equityAccounts = ledgers.filter((l) => l.category === 'Equity');

  const currentAssets = assetAccounts.filter((l) => l.subType !== 'Fixed Asset');
  const fixedAssets = assetAccounts.filter((l) => l.subType === 'Fixed Asset');
  const currentLiabilities = liabilityAccounts.filter((l) => l.subType !== 'Long Term Liability');
  const longTermLiabilities = liabilityAccounts.filter((l) => l.subType === 'Long Term Liability');

  const totalAssets = round2(assetAccounts.reduce((s, l) => s + l.netBalance, 0));
  const totalLiabilities = round2(liabilityAccounts.reduce((s, l) => s + l.netBalance, 0));
  const totalCapital = round2(equityAccounts.reduce((s, l) => s + l.netBalance, 0));
  const totalLiabilitiesAndEquity = round2(totalLiabilities + totalCapital + netProfit);

  return {
    ledgers,
    trialBalance,
    profitAndLoss: {
      incomeAccounts,
      directExpenses,
      indirectExpenses,
      totalRevenue,
      totalDirectExpense,
      grossProfit,
      totalIndirectExpense,
      netProfit,
    },
    balanceSheet: {
      currentAssets,
      fixedAssets,
      currentLiabilities,
      longTermLiabilities,
      equityAccounts,
      totalCurrentAssets: round2(currentAssets.reduce((s, l) => s + l.netBalance, 0)),
      totalFixedAssets: round2(fixedAssets.reduce((s, l) => s + l.netBalance, 0)),
      totalAssets,
      totalCurrentLiabilities: round2(currentLiabilities.reduce((s, l) => s + l.netBalance, 0)),
      totalLongTermLiabilities: round2(longTermLiabilities.reduce((s, l) => s + l.netBalance, 0)),
      totalLiabilities,
      totalCapital,
      currentYearProfit: netProfit,
      totalLiabilitiesAndEquity,
    },
  };
}

export function computeCustomerSummary(customer, invoices = [], payments = [], creditNotes = [], debitNotes = []) {
  const custInvoices = invoices.filter(
    (i) => i.customerId === customer.id && i.invoiceStatus !== 'Draft' && i.invoiceStatus !== 'Cancelled'
  );
  const custPayments = payments.filter((p) => p.customerId === customer.id && p.status !== 'Cancelled');
  const custCN = creditNotes.filter((c) => c.customerId === customer.id && c.status !== 'Cancelled');
  const custDN = debitNotes.filter((d) => d.customerId === customer.id && d.status !== 'Cancelled');

  const opening = round2(customer.openingBalance || 0);
  const totalSales = round2(custInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0));
  const totalDebitNotes = round2(custDN.reduce((s, d) => s + Number(d.grandTotal || 0), 0));
  const totalReceived = round2(custPayments.reduce((s, p) => s + Number(p.amount || 0), 0));
  const totalCreditNotes = round2(custCN.reduce((s, c) => s + Number(c.grandTotal || 0), 0));
  const outstanding = round2(opening + totalSales + totalDebitNotes - totalReceived - totalCreditNotes);

  const today = new Date().toISOString().slice(0, 10);
  const overdueAmount = round2(
    custInvoices
      .filter((i) => i.balanceDue > 0 && i.dueDate && i.dueDate < today)
      .reduce((s, i) => s + Number(i.balanceDue || 0), 0)
  );

  return {
    totalSales,
    totalReceived,
    totalCreditNotes,
    totalDebitNotes,
    outstanding,
    overdueAmount,
    invoiceCount: custInvoices.length,
  };
}

export function computeSupplierSummary(supplier, purchaseBills = [], supplierPayments = [], purchaseReturns = []) {
  const bills = purchaseBills.filter(
    (b) => b.supplierId === supplier.id && b.status !== 'Draft' && b.status !== 'Cancelled'
  );
  const pmts = supplierPayments.filter((p) => p.supplierId === supplier.id && p.status !== 'Cancelled');
  const rets = purchaseReturns.filter((r) => r.supplierId === supplier.id && r.status !== 'Cancelled');

  const opening = round2(supplier.openingBalance || 0);
  const totalPurchases = round2(bills.reduce((s, b) => s + Number(b.grandTotal || 0), 0));
  const totalPayments = round2(pmts.reduce((s, p) => s + Number(p.amount || 0), 0));
  const totalReturns = round2(rets.reduce((s, r) => s + Number(r.grandTotal || 0), 0));
  const outstanding = round2(opening + totalPurchases - totalPayments - totalReturns);

  return {
    totalPurchases,
    totalPayments,
    totalReturns,
    outstanding,
    billCount: bills.length,
  };
}
