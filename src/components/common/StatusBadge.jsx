import React from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  FileEdit,
  Send,
  ShieldAlert,
} from 'lucide-react';

const STATUS_MAP = {
  Paid: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Active: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  'Active (Demo)': { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Accepted: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Approved: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Delivered: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Matched: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Completed: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Posted: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Recorded: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  'Demo Filed': { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  'Generated (Demo)': { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },

  Finalized: { cls: 'bg-blue-50 text-blue-700 border-blue-200', Icon: CheckCircle2 },
  Issued: { cls: 'bg-blue-50 text-blue-700 border-blue-200', Icon: CheckCircle2 },
  Confirmed: { cls: 'bg-blue-50 text-blue-700 border-blue-200', Icon: CheckCircle2 },
  Invoiced: { cls: 'bg-blue-50 text-blue-700 border-blue-200', Icon: CheckCircle2 },
  Sent: { cls: 'bg-blue-50 text-blue-700 border-blue-200', Icon: Send },
  Dispatched: { cls: 'bg-blue-50 text-blue-700 border-blue-200', Icon: Send },
  'In Transit': { cls: 'bg-blue-50 text-blue-700 border-blue-200', Icon: Clock },
  'Demo Prepared': { cls: 'bg-blue-50 text-blue-700 border-blue-200', Icon: FileEdit },

  'Partially Paid': { cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: Clock },
  Unpaid: { cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: Clock },
  Pending: { cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: Clock },
  'Pending Dispatch': { cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: Clock },
  Mismatched: { cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: AlertCircle },
  'Missing in 2B': { cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: AlertCircle },
  'Missing in Books': { cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: AlertCircle },

  Overdue: { cls: 'bg-red-50 text-red-700 border-red-200', Icon: ShieldAlert },
  Failed: { cls: 'bg-red-50 text-red-700 border-red-200', Icon: ShieldAlert },
  Rejected: { cls: 'bg-red-50 text-red-700 border-red-200', Icon: Ban },
  Duplicate: { cls: 'bg-red-50 text-red-700 border-red-200', Icon: ShieldAlert },
  Expired: { cls: 'bg-slate-100 text-slate-600 border-slate-200', Icon: Clock },
  'Expired (Demo)': { cls: 'bg-slate-100 text-slate-600 border-slate-200', Icon: Clock },

  Draft: { cls: 'bg-slate-100 text-slate-700 border-slate-200', Icon: FileEdit },
  Cancelled: { cls: 'bg-slate-100 text-slate-500 border-slate-200', Icon: Ban },
  Inactive: { cls: 'bg-slate-100 text-slate-500 border-slate-200', Icon: Ban },
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || {
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Clock,
  };
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${cfg.cls}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{status || 'Unknown'}</span>
    </span>
  );
}
