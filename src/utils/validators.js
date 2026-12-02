const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function validateEmail(email) {
  if (!email) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

export function validateIndianMobile(mobile) {
  if (!mobile) return false;
  const cleaned = String(mobile).replace(/[\s\-+]/g, '').replace(/^91/, '');
  return /^[6-9]\d{9}$/.test(cleaned);
}

export function validatePAN(pan) {
  if (!pan) return false;
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(String(pan).trim().toUpperCase());
}

export function computeGSTINChecksum(gstin14) {
  let factor = 2;
  let sum = 0;
  const codePoint = (ch) => GSTIN_CHARS.indexOf(ch);
  const mod = 36;
  for (let i = gstin14.length - 1; i >= 0; i--) {
    const cp = codePoint(gstin14[i]);
    if (cp === -1) return null;
    let addend = factor * cp;
    factor = factor === 2 ? 1 : 2;
    addend = Math.floor(addend / mod) + (addend % mod);
    sum += addend;
  }
  const remainder = sum % mod;
  const checkCode = (mod - remainder) % mod;
  return GSTIN_CHARS[checkCode];
}

export function validateGSTIN(gstin, { enforceChecksum = false } = {}) {
  if (!gstin) return { valid: false, message: 'GSTIN is required' };
  const normalized = String(gstin).trim().toUpperCase();
  const pattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!pattern.test(normalized)) {
    return {
      valid: false,
      message: 'Format must match 15-character GSTIN pattern (e.g., 08ABCDE1234F1Z5)',
    };
  }
  const stateCode = parseInt(normalized.slice(0, 2), 10);
  if (stateCode < 1 || stateCode > 38) {
    return { valid: false, message: 'Invalid state code prefix in GSTIN' };
  }
  const expectedChecksum = computeGSTINChecksum(normalized.slice(0, 14));
  const checksumMatches = expectedChecksum === normalized[14];
  if (enforceChecksum && !checksumMatches) {
    return {
      valid: false,
      message: `Format valid, but checksum digit mismatch (expected ${expectedChecksum})`,
    };
  }
  return {
    valid: true,
    checksumMatches,
    message: checksumMatches
      ? 'Valid 15-character GSTIN format & checksum (offline format check only)'
      : 'Valid 15-character GSTIN pattern (demo/illustrative checksum; offline check only)',
  };
}

export function validateHSNSAC(code) {
  if (!code) return false;
  return /^[0-9]{4,8}$/.test(String(code).trim());
}

export function validateDateOrder(startDate, endDate) {
  if (!startDate || !endDate) return true;
  return new Date(endDate) >= new Date(startDate);
}

export function isUniqueDocumentNumber(list, field, value, excludeId = null) {
  const target = String(value || '').trim().toLowerCase();
  return !list.some(
    (item) => item.id !== excludeId && String(item[field] || '').trim().toLowerCase() === target
  );
}

export function validateJournalBalance(lines = []) {
  const totalDebit = lines.reduce((sum, l) => sum + Number(l.debit || 0), 0);
  const totalCredit = lines.reduce((sum, l) => sum + Number(l.credit || 0), 0);
  const diff = Math.abs(totalDebit - totalCredit);
  return {
    totalDebit: Math.round(totalDebit * 100) / 100,
    totalCredit: Math.round(totalCredit * 100) / 100,
    balanced: totalDebit > 0 && diff < 0.01,
    diff: Math.round(diff * 100) / 100,
  };
}
