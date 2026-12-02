export const INDIAN_STATES = [
  { code: '01', name: 'Jammu and Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
];

export function getStateCode(stateName) {
  if (!stateName) return '';
  const match = INDIAN_STATES.find(
    (s) => s.name.toLowerCase() === stateName.trim().toLowerCase()
  );
  return match ? match.code : '';
}

export function round2(val) {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount, showSymbol = true) {
  const num = Number(amount || 0);
  const safe = Number.isFinite(num) ? num : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));
  const prefix = safe < 0 ? '-' : '';
  return showSymbol ? `${prefix}₹${formatted}` : `${prefix}${formatted}`;
}

export function formatCompactCurrency(amount) {
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const prefix = num < 0 ? '-' : '';
  if (abs >= 10000000) return `${prefix}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${prefix}₹${(abs / 100000).toFixed(2)} L`;
  if (abs >= 1000) return `${prefix}₹${(abs / 1000).toFixed(1)} K`;
  return formatCurrency(num);
}

export function formatDate(dateStr, format = 'DD MMM YYYY') {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, '0');
  const monthIdx = d.getMonth();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const year = d.getFullYear();
  if (format === 'DD/MM/YYYY') {
    return `${day}/${String(monthIdx + 1).padStart(2, '0')}/${year}`;
  }
  if (format === 'YYYY-MM-DD') {
    return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${day}`;
  }
  return `${day} ${months[monthIdx]} ${year}`;
}

export function maskAccountNumber(accNo) {
  if (!accNo) return '—';
  const str = String(accNo).replace(/\s+/g, '');
  if (str.length <= 4) return str;
  return `•••• •••• ${str.slice(-4)}`;
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n) {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`.trim();
}

function integerToIndianWords(num) {
  if (num === 0) return 'Zero';
  let result = '';
  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  num %= 1000;
  const hundred = Math.floor(num / 100);
  const rest = num % 100;

  if (crore) result += `${integerToIndianWords(crore)} Crore `;
  if (lakh) result += `${twoDigitsToWords(lakh)} Lakh `;
  if (thousand) result += `${twoDigitsToWords(thousand)} Thousand `;
  if (hundred) result += `${ONES[hundred]} Hundred `;
  if (rest) result += `${result ? 'and ' : ''}${twoDigitsToWords(rest)}`;
  return result.trim();
}

export function amountInWords(amount) {
  const num = round2(Math.abs(Number(amount || 0)));
  const rupees = Math.floor(num);
  const paise = Math.round((num - rupees) * 100);
  const rupeeText = `${integerToIndianWords(rupees)} Rupees`;
  const paiseText = paise > 0 ? ` and ${twoDigitsToWords(paise)} Paise` : '';
  return `INR ${rupeeText}${paiseText} Only`;
}

export function exportToCSV(filename, headers, rows) {
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.json') ? filename : `${filename}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printElementById(elementId, title = 'Document') {
  const el = document.getElementById(elementId);
  if (!el) {
    window.print();
    return;
  }
  const existingFrame = document.getElementById('artha-print-frame');
  if (existingFrame) {
    existingFrame.remove();
  }
  const iframe = document.createElement('iframe');
  iframe.id = 'artha-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((node) => node.outerHTML)
    .join('\n');

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    window.print();
    return;
  }

  doc.open();
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  ${styles}
  <style>
    @page { size: A4; margin: 12mm; }
    body { background: #fff !important; color: #0f172a !important; padding: 0; margin: 0; }
    .no-print { display: none !important; }
  </style>
</head>
<body>
  ${el.innerHTML}
</body>
</html>`);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
}

export function getFinancialYearMonths(fy = '2026-27') {
  const startYear = parseInt(fy.split('-')[0], 10) || 2026;
  return [
    { key: `${startYear}-04`, label: 'Apr' },
    { key: `${startYear}-05`, label: 'May' },
    { key: `${startYear}-06`, label: 'Jun' },
    { key: `${startYear}-07`, label: 'Jul' },
    { key: `${startYear}-08`, label: 'Aug' },
    { key: `${startYear}-09`, label: 'Sep' },
    { key: `${startYear}-10`, label: 'Oct' },
    { key: `${startYear}-11`, label: 'Nov' },
    { key: `${startYear}-12`, label: 'Dec' },
    { key: `${startYear + 1}-01`, label: 'Jan' },
    { key: `${startYear + 1}-02`, label: 'Feb' },
    { key: `${startYear + 1}-03`, label: 'Mar' },
  ];
}
