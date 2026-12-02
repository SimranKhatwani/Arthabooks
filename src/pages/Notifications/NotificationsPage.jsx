import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { useApp } from '../../context/AppContext';

export default function NotificationsPage() {
  const {
    state,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  } = useApp();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('All');

  const items = useMemo(() => {
    const list = state.notifications || [];
    if (filter === 'Unread') return list.filter((n) => !n.read);
    return list;
  }, [state.notifications, filter]);

  const unreadCount = (state.notifications || []).filter((n) => !n.read).length;

  return (
    <div>
      <PageHeader
        title="Notifications & Compliance Alerts"
        description="Track overdue invoices, low inventory warnings, GST deadlines, and system activity"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Notifications' }]}
        actions={
          <>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
            <button
              type="button"
              onClick={clearNotifications}
              disabled={(state.notifications || []).length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All</span>
            </button>
          </>
        }
      />

      <div className="flex items-center gap-2 mb-4">
        {['All', 'Unread'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {f} {f === 'Unread' ? `(${unreadCount})` : `(${(state.notifications || []).length})`}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Bell className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No notifications to show</p>
            <p className="text-xs text-slate-500 mt-1">
              New invoice, payment, and GST alerts will appear here.
            </p>
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                n.read ? 'bg-white' : 'bg-blue-50/40'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wide">
                    {n.type}
                  </span>
                  <span className="text-xs text-slate-400 font-mono-num">{n.date}</span>
                  {!n.read && (
                    <span className="text-[11px] font-semibold text-amber-700">· Unread</span>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{n.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    Mark Read
                  </button>
                )}
                {n.link && (
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      navigate(n.link);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
