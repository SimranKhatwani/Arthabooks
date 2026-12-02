import { amountInWords, getStateCode, round2 } from './formatters';

export function isInterStateSupply(supplierState, placeOfSupply) {
  if (!supplierState || !placeOfSupply) return false;
  return supplierState.trim().toLowerCase() !== placeOfSupply.trim().toLowerCase();
}

export function calculateLineItem(item, isInterState = false) {
  const quantity = Math.max(0, Number(item.quantity || 0));
  const rate = Math.max(0, Number(item.rate || 0));
  const discountPercent = Math.min(100, Math.max(0, Number(item.discountPercent || 0)));
  const gstRate = Math.max(0, Number(item.gstRate || 0));
  const cessRate = Math.max(0, Number(item.cessRate || 0));
  const taxInclusive = Boolean(item.taxInclusive);

  const grossAmount = round2(quantity * rate);
  let discountAmount = 0;

  if (item.discountType === 'flat') {
    discountAmount = round2(Math.min(grossAmount, Math.max(0, Number(item.discountAmount || 0))));
  } else {
    discountAmount = round2((grossAmount * discountPercent) / 100);
  }

  const netLineAmount = round2(grossAmount - discountAmount);

  let taxableValue = 0;
  let totalGst = 0;
  let cessAmount = 0;

  if (taxInclusive) {
    const combinedRate = gstRate + cessRate;
    taxableValue = round2(netLineAmount / (1 + combinedRate / 100));
    totalGst = round2((taxableValue * gstRate) / 100);
    cessAmount = round2((taxableValue * cessRate) / 100);
  } else {
    taxableValue = netLineAmount;
    totalGst = round2((taxableValue * gstRate) / 100);
    cessAmount = round2((taxableValue * cessRate) / 100);
  }

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (isInterState) {
    igst = totalGst;
  } else {
    cgst = round2(totalGst / 2);
    sgst = round2(totalGst - cgst);
  }

  const lineTotal = round2(taxableValue + cgst + sgst + igst + cessAmount);

  return {
    ...item,
    quantity,
    rate,
    discountPercent: item.discountType === 'flat' ? 0 : discountPercent,
    discountAmount,
    grossAmount,
    taxableValue,
    gstRate,
    cessRate,
    cgst,
    sgst,
    igst,
    cessAmount,
    total: lineTotal,
  };
}

export function calculateDocumentTotals({
  items = [],
  supplierState = 'Rajasthan',
  placeOfSupply = 'Rajasthan',
  additionalCharges = 0,
  autoRoundOff = true,
  manualRoundOff = 0,
}) {
  const interState = isInterStateSupply(supplierState, placeOfSupply);
  const computedItems = items.map((item) => calculateLineItem(item, interState));

  const subtotal = round2(computedItems.reduce((sum, i) => sum + i.grossAmount, 0));
  const totalDiscount = round2(computedItems.reduce((sum, i) => sum + i.discountAmount, 0));
  const taxableAmount = round2(computedItems.reduce((sum, i) => sum + i.taxableValue, 0));
  const cgst = round2(computedItems.reduce((sum, i) => sum + i.cgst, 0));
  const sgst = round2(computedItems.reduce((sum, i) => sum + i.sgst, 0));
  const igst = round2(computedItems.reduce((sum, i) => sum + i.igst, 0));
  const cess = round2(computedItems.reduce((sum, i) => sum + i.cessAmount, 0));
  const extraCharges = round2(Number(additionalCharges || 0));

  const preRoundTotal = round2(taxableAmount + cgst + sgst + igst + cess + extraCharges);
  const roundOff = autoRoundOff
    ? round2(Math.round(preRoundTotal) - preRoundTotal)
    : round2(Number(manualRoundOff || 0));
  const grandTotal = round2(preRoundTotal + roundOff);

  return {
    isInterState: interState,
    placeOfSupplyCode: getStateCode(placeOfSupply),
    items: computedItems,
    subtotal,
    totalDiscount,
    taxableAmount,
    cgst,
    sgst,
    igst,
    totalTax: round2(cgst + sgst + igst + cess),
    cess,
    additionalCharges: extraCharges,
    roundOff,
    grandTotal,
    amountInWords: amountInWords(grandTotal),
  };
}

export function buildGSTR1Summary({ invoices = [], creditNotes = [], debitNotes = [], customers = [], period = '' }) {
  const filterByPeriod = (docDate) => {
    if (!period || period === 'ALL') return true;
    return String(docDate || '').startsWith(period);
  };

  const validInvoices = invoices.filter(
    (inv) =>
      inv.invoiceStatus !== 'Draft' &&
      inv.invoiceStatus !== 'Cancelled' &&
      filterByPeriod(inv.invoiceDate)
  );

  const b2b = [];
  const b2cLarge = [];
  const b2cOthers = [];

  validInvoices.forEach((inv) => {
    const cust = customers.find((c) => c.id === inv.customerId);
    const hasGstin = Boolean(inv.customerGstin || cust?.gstin);
    if (inv.invoiceType === 'Export') return;
    if (hasGstin) {
      b2b.push(inv);
    } else if (inv.isInterState && Number(inv.grandTotal || 0) > 250000) {
      b2cLarge.push(inv);
    } else {
      b2cOthers.push(inv);
    }
  });

  const exportsList = validInvoices.filter((inv) => inv.invoiceType === 'Export');

  const cdnr = [
    ...creditNotes
      .filter((cn) => cn.status !== 'Cancelled' && filterByPeriod(cn.date))
      .map((cn) => ({ ...cn, noteType: 'Credit Note' })),
    ...debitNotes
      .filter((dn) => dn.status !== 'Cancelled' && filterByPeriod(dn.date))
      .map((dn) => ({ ...dn, noteType: 'Debit Note' })),
  ];

  // HSN summary
  const hsnMap = new Map();
  validInvoices.forEach((inv) => {
    (inv.items || []).forEach((item) => {
      const code = item.hsnSac || '9999';
      const existing = hsnMap.get(code) || {
        hsnSac: code,
        description: item.name || item.description || 'Goods / Services',
        uqc: item.unit || 'NOS',
        totalQty: 0,
        taxableValue: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalTax: 0,
        totalValue: 0,
      };
      existing.totalQty = round2(existing.totalQty + Number(item.quantity || 0));
      existing.taxableValue = round2(existing.taxableValue + Number(item.taxableValue || 0));
      existing.cgst = round2(existing.cgst + Number(item.cgst || 0));
      existing.sgst = round2(existing.sgst + Number(item.sgst || 0));
      existing.igst = round2(existing.igst + Number(item.igst || 0));
      existing.totalTax = round2(existing.cgst + existing.sgst + existing.igst);
      existing.totalValue = round2(existing.totalValue + Number(item.total || 0));
      hsnMap.set(code, existing);
    });
  });

  const aggregateSection = (list) => ({
    count: list.length,
    taxableAmount: round2(list.reduce((s, d) => s + Number(d.taxableAmount || 0), 0)),
    cgst: round2(list.reduce((s, d) => s + Number(d.cgst || 0), 0)),
    sgst: round2(list.reduce((s, d) => s + Number(d.sgst || 0), 0)),
    igst: round2(list.reduce((s, d) => s + Number(d.igst || 0), 0)),
    totalTax: round2(
      list.reduce((s, d) => s + Number(d.cgst || 0) + Number(d.sgst || 0) + Number(d.igst || 0), 0)
    ),
    grandTotal: round2(list.reduce((s, d) => s + Number(d.grandTotal || 0), 0)),
    records: list,
  });

  const validationIssues = [];
  validInvoices.forEach((inv) => {
    const cust = customers.find((c) => c.id === inv.customerId);
    if (cust?.gstRegistrationType === 'Regular' && !inv.customerGstin && !cust?.gstin) {
      validationIssues.push({
        docNumber: inv.invoiceNumber,
        severity: 'Warning',
        message: 'Registered customer missing GSTIN',
      });
    }
    if ((inv.items || []).some((it) => !it.hsnSac)) {
      validationIssues.push({
        docNumber: inv.invoiceNumber,
        severity: 'Error',
        message: 'One or more line items missing HSN/SAC code',
      });
    }
  });

  const cnImpact = creditNotes
    .filter((cn) => cn.status !== 'Cancelled' && filterByPeriod(cn.date))
    .reduce(
      (acc, cn) => ({
        taxable: round2(acc.taxable + Number(cn.taxableAmount || 0)),
        cgst: round2(acc.cgst + Number(cn.cgst || 0)),
        sgst: round2(acc.sgst + Number(cn.sgst || 0)),
        igst: round2(acc.igst + Number(cn.igst || 0)),
      }),
      { taxable: 0, cgst: 0, sgst: 0, igst: 0 }
    );

  const dnImpact = debitNotes
    .filter((dn) => dn.status !== 'Cancelled' && filterByPeriod(dn.date))
    .reduce(
      (acc, dn) => ({
        taxable: round2(acc.taxable + Number(dn.taxableAmount || 0)),
        cgst: round2(acc.cgst + Number(dn.cgst || 0)),
        sgst: round2(acc.sgst + Number(dn.sgst || 0)),
        igst: round2(acc.igst + Number(dn.igst || 0)),
      }),
      { taxable: 0, cgst: 0, sgst: 0, igst: 0 }
    );

  const b2bSum = aggregateSection(b2b);
  const b2clSum = aggregateSection(b2cLarge);
  const b2csSum = aggregateSection(b2cOthers);
  const expSum = aggregateSection(exportsList);

  const netOutwardTaxable = round2(
    b2bSum.taxableAmount + b2clSum.taxableAmount + b2csSum.taxableAmount + expSum.taxableAmount - cnImpact.taxable + dnImpact.taxable
  );
  const netCGST = round2(b2bSum.cgst + b2clSum.cgst + b2csSum.cgst + expSum.cgst - cnImpact.cgst + dnImpact.cgst);
  const netSGST = round2(b2bSum.sgst + b2clSum.sgst + b2csSum.sgst + expSum.sgst - cnImpact.sgst + dnImpact.sgst);
  const netIGST = round2(b2bSum.igst + b2clSum.igst + b2csSum.igst + expSum.igst - cnImpact.igst + dnImpact.igst);

  return {
    period,
    b2b: b2bSum,
    b2cLarge: b2clSum,
    b2cOthers: b2csSum,
    exports: expSum,
    cdnr: aggregateSection(cdnr),
    hsnSummary: Array.from(hsnMap.values()),
    documentSummary: {
      totalIssued: validInvoices.length,
      cancelled: invoices.filter((i) => i.invoiceStatus === 'Cancelled' && filterByPeriod(i.invoiceDate)).length,
      drafts: invoices.filter((i) => i.invoiceStatus === 'Draft' && filterByPeriod(i.invoiceDate)).length,
      creditNotesCount: creditNotes.filter((c) => c.status !== 'Cancelled' && filterByPeriod(c.date)).length,
      debitNotesCount: debitNotes.filter((d) => d.status !== 'Cancelled' && filterByPeriod(d.date)).length,
    },
    totals: {
      invoiceCount: validInvoices.length,
      taxableAmount: netOutwardTaxable,
      cgst: netCGST,
      sgst: netSGST,
      igst: netIGST,
      totalTax: round2(netCGST + netSGST + netIGST),
    },
    validationIssues,
  };
}

export function buildGSTR3BSummary({
  invoices = [],
  creditNotes = [],
  debitNotes = [],
  purchaseBills = [],
  purchaseReturns = [],
  expenses = [],
  customers = [],
  period = '',
  interest = 0,
  lateFee = 0,
}) {
  const gstr1 = buildGSTR1Summary({ invoices, creditNotes, debitNotes, customers, period });
  const filterByPeriod = (d) => (!period || period === 'ALL' ? true : String(d || '').startsWith(period));

  const validPurchases = purchaseBills.filter((b) => b.status !== 'Cancelled' && filterByPeriod(b.billDate));
  const validReturns = purchaseReturns.filter((r) => r.status !== 'Cancelled' && filterByPeriod(r.date));
  const validExpenses = expenses.filter((e) => e.status !== 'Cancelled' && e.itcEligible !== false && filterByPeriod(e.date));

  const itcCgst = round2(
    validPurchases.reduce((s, b) => s + Number(b.cgst || 0), 0) +
      validExpenses.reduce((s, e) => s + Number(e.cgst || 0), 0) -
      validReturns.reduce((s, r) => s + Number(r.cgst || 0), 0)
  );
  const itcSgst = round2(
    validPurchases.reduce((s, b) => s + Number(b.sgst || 0), 0) +
      validExpenses.reduce((s, e) => s + Number(e.sgst || 0), 0) -
      validReturns.reduce((s, r) => s + Number(r.sgst || 0), 0)
  );
  const itcIgst = round2(
    validPurchases.reduce((s, b) => s + Number(b.igst || 0), 0) +
      validExpenses.reduce((s, e) => s + Number(e.igst || 0), 0) -
      validReturns.reduce((s, r) => s + Number(r.igst || 0), 0)
  );

  const ineligibleItc = round2(
    expenses
      .filter((e) => e.status !== 'Cancelled' && e.itcEligible === false && filterByPeriod(e.date))
      .reduce((s, e) => s + Number(e.gstAmount || 0), 0)
  );

  const outputTotal = gstr1.totals.totalTax;
  const itcTotal = round2(itcCgst + itcSgst + itcIgst);
  const netCgst = round2(Math.max(0, gstr1.totals.cgst - itcCgst));
  const netSgst = round2(Math.max(0, gstr1.totals.sgst - itcSgst));
  const netIgst = round2(Math.max(0, gstr1.totals.igst - itcIgst));
  const netTaxLiability = round2(Math.max(0, outputTotal - itcTotal) + Number(interest || 0) + Number(lateFee || 0));

  const rcmTax = round2(
    invoices
      .filter((i) => i.reverseCharge && i.invoiceStatus !== 'Cancelled' && i.invoiceStatus !== 'Draft' && filterByPeriod(i.invoiceDate))
      .reduce((s, i) => s + Number(i.totalTax || 0), 0)
  );

  return {
    period,
    outwardTaxable: gstr1.totals,
    zeroRated: {
      taxableAmount: gstr1.exports.taxableAmount,
      igst: gstr1.exports.igst,
    },
    exemptSupplies: {
      taxableAmount: round2(
        invoices
          .filter((i) => i.invoiceStatus !== 'Cancelled' && i.invoiceStatus !== 'Draft' && filterByPeriod(i.invoiceDate))
          .reduce(
            (s, i) => s + (i.items || []).filter((it) => Number(it.gstRate) === 0).reduce((ls, it) => ls + Number(it.taxableValue || 0), 0),
            0
          )
      ),
    },
    reverseCharge: {
      taxAmount: rcmTax,
    },
    eligibleITC: {
      cgst: Math.max(0, itcCgst),
      sgst: Math.max(0, itcSgst),
      igst: Math.max(0, itcIgst),
      total: Math.max(0, itcTotal),
    },
    ineligibleITC: ineligibleItc,
    interest: round2(interest),
    lateFee: round2(lateFee),
    netTaxPayable: {
      cgst: netCgst,
      sgst: netSgst,
      igst: netIgst,
      total: netTaxLiability,
    },
  };
}

export function reconcileGSTR2B(purchaseBills = [], portalRecords = []) {
  const results = [];
  const seenPortalKeys = new Set();

  // Check duplicate bill numbers in portal records
  const portalCountMap = new Map();
  portalRecords.forEach((p) => {
    const key = `${(p.supplierGstin || '').toUpperCase()}_${(p.billNumber || '').toUpperCase()}`;
    portalCountMap.set(key, (portalCountMap.get(key) || 0) + 1);
  });

  purchaseBills
    .filter((b) => b.status !== 'Cancelled')
    .forEach((bill) => {
      const key = `${(bill.supplierGstin || '').toUpperCase()}_${(bill.billNumber || '').toUpperCase()}`;
      const match = portalRecords.find(
        (p) =>
          (p.supplierGstin || '').toUpperCase() === (bill.supplierGstin || '').toUpperCase() &&
          (p.billNumber || '').toUpperCase() === (bill.billNumber || '').toUpperCase()
      );

      if (!match) {
        results.push({
          id: `rec_${bill.id}`,
          billNumber: bill.billNumber,
          billDate: bill.billDate,
          supplierName: bill.supplierName,
          supplierGstin: bill.supplierGstin,
          booksTaxable: round2(bill.taxableAmount),
          booksGst: round2(Number(bill.cgst || 0) + Number(bill.sgst || 0) + Number(bill.igst || 0)),
          portalTaxable: 0,
          portalGst: 0,
          difference: round2(Number(bill.cgst || 0) + Number(bill.sgst || 0) + Number(bill.igst || 0)),
          status: 'Missing in 2B',
        });
      } else {
        seenPortalKeys.add(key);
        const booksGst = round2(Number(bill.cgst || 0) + Number(bill.sgst || 0) + Number(bill.igst || 0));
        const portalGst = round2(Number(match.cgst || 0) + Number(match.sgst || 0) + Number(match.igst || 0));
        const diff = round2(booksGst - portalGst);
        const isDuplicate = (portalCountMap.get(key) || 0) > 1;
        results.push({
          id: `rec_${bill.id}`,
          billNumber: bill.billNumber,
          billDate: bill.billDate,
          supplierName: bill.supplierName,
          supplierGstin: bill.supplierGstin,
          booksTaxable: round2(bill.taxableAmount),
          booksGst,
          portalTaxable: round2(match.taxableAmount),
          portalGst,
          difference: diff,
          status: isDuplicate ? 'Duplicate' : Math.abs(diff) <= 1 ? 'Matched' : 'Mismatched',
        });
      }
    });

  portalRecords.forEach((p, idx) => {
    const key = `${(p.supplierGstin || '').toUpperCase()}_${(p.billNumber || '').toUpperCase()}`;
    if (!seenPortalKeys.has(key)) {
      const portalGst = round2(Number(p.cgst || 0) + Number(p.sgst || 0) + Number(p.igst || 0));
      results.push({
        id: `rec_portal_${idx}`,
        billNumber: p.billNumber,
        billDate: p.billDate,
        supplierName: p.supplierName,
        supplierGstin: p.supplierGstin,
        booksTaxable: 0,
        booksGst: 0,
        portalTaxable: round2(p.taxableAmount),
        portalGst,
        difference: round2(-portalGst),
        status: 'Missing in Books',
      });
    }
  });

  return results;
}
