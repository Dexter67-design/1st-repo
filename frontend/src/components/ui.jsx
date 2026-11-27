import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, Route, Routes, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { Activity, AlertCircle, ArrowDownUp, ArrowLeft, ArrowUpRight, Bell, Building2, Check, CheckCheck, ChevronLeft, ChevronRight, ClipboardList, Download, FileText, LayoutDashboard, LogOut, Menu, Moon, Plus, Search, Sun, Users, Wrench, X, BarChart3, Clock3, ImagePlus, Trash2, Pencil, Eye, CircleHelp, ShieldCheck } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, dataOf, errorMessage, photoUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ProtectedRoute } from '../context/ProtectedRoute';
import { PRIORITIES, REPORT_STATUSES, REPORT_STATUS_COUNT_KEYS, REPORT_STATUS_VALUES, buildMonthlySeries, filterAndPaginate, getDisplayName, makeNiceTicks } from '../lib/constants';

const cls = (...x) => x.filter(Boolean).join(' ');
const reveal = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };
const fmt = (v) => (v ? new Date(v).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' }) : '—');

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label && <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>}
      <div className="space-y-1.5">
        {payload.filter((entry) => entry.value !== undefined && entry.value !== null).map((entry, index) => (
          <div className="flex items-center justify-between gap-6" key={`${entry.dataKey}-${index}`}>
            <span className="flex items-center gap-2 text-xs text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill || '#6558e8' }} />
              {entry.name || entry.dataKey}
            </span>
            <span className="text-sm font-semibold tabular-nums text-slate-800">{Number(entry.value).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
function useLoad(url, enabled = true) {
  const [result, setResult] = useState({ url: null, attempt: -1, value: null, error: '' });
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(() => setAttempt((current) => current + 1), []);
  useEffect(() => {
    if (!enabled) { setBusy(false); return undefined; }
    const controller = new AbortController();
    setBusy(true);
    api.get(url, { signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setResult({ url, attempt, value: dataOf(response), error: '' }); })
      .catch((requestError) => { if (!controller.signal.aborted) setResult({ url, attempt, value: null, error: errorMessage(requestError) }); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [url, attempt, enabled]);
  const current = enabled && result.url === url && result.attempt === attempt;
  return { value: current ? result.value : null, busy: enabled && (busy || !current), error: current ? result.error : '', refresh };
}

function PageTitle({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-indigo-600">{eyebrow}</p>
        <h1 className="break-words text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {description && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.97 }}
      className={cls(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary'
          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 dark:shadow-none'
          : variant === 'quiet'
            ? 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200',
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function StatusBadge({ status: statusValue }) {
  const status = REPORT_STATUSES.find((item) => item.value === statusValue);
  return <span className={cls('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', status?.badgeClass || 'bg-slate-100 text-slate-600 ring-slate-200')}>{status?.label || statusValue || 'Unknown'}</span>;
}

export function PriorityBadge({ priority }) {
  return (
    <span
      className={cls(
        'text-xs font-semibold',
        priority === 'High' ? 'text-rose-600' : priority === 'Medium' ? 'text-amber-600' : 'text-slate-500'
      )}
    >
      {priority || 'Medium'}
    </span>
  );
}

function Skeleton({ className = '' }) {
  return <div className={cls('skeleton rounded-xl', className)} />;
}

function EmptyState({ title = 'Nothing here yet', text = 'Items will appear here when available', icon: Icon = ClipboardList }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-500 dark:bg-slate-800">
        <Icon size={24} />
      </div>
      <h3 className="font-semibold text-slate-800 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>
    </div>
  );
}

function ErrorState({ title = 'Could not load this section', error, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-rose-100 bg-rose-50/70 p-5 dark:border-rose-900/60 dark:bg-rose-950/30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-semibold text-rose-800 dark:text-rose-200">{title}</p><p className="mt-1 break-words text-sm text-rose-700/80 dark:text-rose-300/80">{error || 'Please try again.'}</p></div>
        {onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
      </div>
    </div>
  );
}

function Modal({ open, onClose, title, children, wide = false }) {
  const reduce = useReducedMotion();
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const focusable = () => Array.from(dialogRef.current?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || []);
    focusable()[0]?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); return; }
      if (event.key !== 'Tab') return;
      const nodes = focusable(); if (!nodes.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previous?.focus?.(); };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="dialog-heading" ref={dialogRef}
            initial={{ opacity: 0, y: reduce ? 0 : 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            className={cls(
              'glass w-full rounded-2xl border border-white/60 p-6 shadow-2xl dark:border-slate-700',
              wide ? 'max-w-2xl' : 'max-w-lg'
            )}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="dialog-heading" className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
              <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ConfirmDialog({ open, onClose, onConfirm, title = 'Delete this item?', text = 'This action cannot be undone.' }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-slate-500">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button className="bg-rose-600 shadow-rose-100 hover:bg-rose-700" onClick={onConfirm}>
          <Trash2 size={15} /> Delete
        </Button>
      </div>
    </Modal>
  );
}

function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm dark:border-slate-800">
      <span className="text-slate-500">
        Page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" className="px-2.5 py-2" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={16} />
        </Button>
        <Button variant="outline" className="px-2.5 py-2" aria-label="Next page" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, trend, color = 'indigo' }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let start = performance.now();
    const tick = (t) => {
      let p = Math.min((t - start) / 650, 1);
      setN(Math.round((Number(value) || 0) * p));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value]);
  return (
    <motion.div variants={reveal} whileHover={{ y: -3 }} className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{n.toLocaleString()}</p>
          {trend && <p className="mt-2 text-xs text-emerald-600">{trend}</p>}
        </div>
        <span
          className={cls(
            'rounded-xl p-3',
            color === 'amber'
              ? 'bg-amber-50 text-amber-600'
              : color === 'blue'
                ? 'bg-blue-50 text-blue-600'
                : color === 'green'
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-indigo-50 text-indigo-600'
          )}
        >
          <Icon size={19} />
        </span>
      </div>
    </motion.div>
  );
}

function Timeline({ items = [] }) {
  return (
    <div className="space-y-0">
      {items.length ? (
        items.map((item, i) => (
          <motion.div
            key={item.id || i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            className="relative flex gap-3 pb-6 last:pb-0"
          >
            <div className="relative flex w-5 justify-center">
              <span className="z-10 mt-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-indigo-50 dark:ring-indigo-950" />
              {i < items.length - 1 && <span className="absolute top-4 h-full w-px bg-slate-200 dark:bg-slate-700" />}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {item.new_status || 'Update'}
                {item.updated_by_name && <span className="font-normal text-slate-500"> · {item.updated_by_name}</span>}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {fmt(item.created_at)}
                {item.remarks ? ` · ${item.remarks}` : ''}
              </p>
            </div>
          </motion.div>
        ))
      ) : (
        <p className="text-sm text-slate-500">No updates yet.</p>
      )}
    </div>
  );
}

function useNotifications() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const refresh = async () => {
    setLoading(true);
    try { const response = await api.get('/notifications'); setItems(response.data.data || []); setUnread(Number(response.data.unread_count) || 0); setError(''); }
    catch (requestError) { setError(errorMessage(requestError)); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); const id = setInterval(refresh, 60000); return () => clearInterval(id); }, []);
  return { items, unread, error, loading, refresh, setItems, setUnread };
}

function Shell() {
  const { user, logout } = useAuth(),
    loc = useLocation(),
    nav = useNavigate(),
    [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [dark, setDark] = useState(localStorage.getItem('cpr_theme') === 'dark'),
    [notifOpen, setNotifOpen] = useState(false);
  const mobileMenuRef = useRef(null);
  const { items, unread, error: notificationError, loading: notificationsLoading, refresh, setItems, setUnread } = useNotifications();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('cpr_theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    const dialog = mobileMenuRef.current;
    if (!dialog) return;
    if (mobile && !dialog.open) dialog.showModal();
    else if (!mobile && dialog.open) dialog.close();
  }, [mobile]);

  const admin = user?.role === 'admin',
    manager = ['admin', 'staff'].includes(user?.role);

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    ...(!manager ? [{ to: '/my-reports', label: 'My reports', icon: ClipboardList }] : []),
    { to: '/reports', label: manager ? 'All reports' : 'Reports', icon: FileText },
    { to: '/new-report', label: 'New report', icon: Plus },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ...(admin
      ? [
          { to: '/users', label: 'Users', icon: Users },
          { to: '/rooms', label: 'Rooms', icon: Building2 },
          { to: '/issue-types', label: 'Issue types', icon: Wrench }
        ]
      : []),
    { to: '/notifications', label: 'Notifications', icon: Bell }
  ];

  const title = navItems.find((x) => x.to === loc.pathname)?.label || 'Report details';

  const read = async (n) => {
    try {
      await api.patch(`/notifications/${n.id}/read`);
      setItems(items.map((x) => (x.id === n.id ? { ...x, is_read: 1 } : x)));
      setUnread(Math.max(unread - 1, 0));
      nav(`/reports/${n.report_id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7fb] dark:bg-slate-950">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <aside
        className={cls(
          'app-sidebar fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-slate-200/80 bg-white/90 transition-all duration-300 dark:border-slate-800 dark:bg-slate-900 lg:flex',
          collapsed ? 'w-[84px]' : 'w-[258px]'
        )}
      >
        <div className="flex h-[78px] items-center px-5">
          <NavLink
            to="/dashboard"
            aria-label="Classroom Care dashboard"
            title={collapsed ? 'Classroom Care' : undefined}
            className={cls('brand-lockup flex items-center', collapsed ? 'w-full justify-center' : 'gap-3')}
          >
            <span className="brand-mark relative grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-white">
              <span className="brand-mark-shine absolute inset-[1px] rounded-[13px]" aria-hidden="true" />
              <Building2 className="relative" size={21} strokeWidth={2.2} aria-hidden="true" />
              <span className="brand-status absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-[2.5px] ring-white dark:ring-slate-900" aria-hidden="true" />
            </span>
            {!collapsed && (
              <span className="min-w-0 text-left">
                <span className="block text-[15px] font-extrabold leading-5 tracking-tight text-slate-900 dark:text-white">
                  Classroom <span className="text-indigo-600 dark:text-indigo-400">Care</span>
                </span>
                <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Campus operations</span>
              </span>
            )}
          </NavLink>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-5">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              className={({ isActive }) =>
                cls(
                  'nav-item relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'nav-active bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white',
                  collapsed && 'justify-center'
                )
              }
            >
              <Icon size={18} />
              {!collapsed && label}
              {!collapsed && to === '/notifications' && unread > 0 && (
                <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">{unread}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : undefined}
          className="mx-3 mb-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ArrowDownUp size={17} />
          {!collapsed && 'Collapse sidebar'}
        </button>
        <div className="border-t border-slate-100 p-3 dark:border-slate-800">
          <div className={cls('flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800', collapsed && 'justify-center p-2')}>
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
              {user?.full_name?.[0] || 'U'}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">{user?.full_name}</p>
                <p className="truncate text-xs capitalize text-slate-500">{user?.role}</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      <dialog
        id="mobile-navigation-dialog"
        ref={mobileMenuRef}
        aria-labelledby="mobile-navigation-title"
        className="mobile-navigation-dialog fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none border-0 bg-transparent p-0 lg:hidden"
        onCancel={() => setMobile(false)}
        onClick={(event) => { if (event.target === event.currentTarget) setMobile(false); }}
      >
          <aside className="h-full w-[min(320px,85vw)] bg-white p-4 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="brand-mark relative grid h-10 w-10 shrink-0 place-items-center rounded-[13px] text-white">
                  <span className="brand-mark-shine absolute inset-[1px] rounded-[12px]" aria-hidden="true" />
                  <Building2 className="relative" size={19} strokeWidth={2.2} aria-hidden="true" />
                  <span className="brand-status absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-[2.5px] ring-white dark:ring-slate-900" aria-hidden="true" />
                </span>
                <h2 id="mobile-navigation-title" className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Classroom <span className="text-indigo-600 dark:text-indigo-400">Care</span>
                </h2>
              </div>
              <button type="button" autoFocus aria-label="Close navigation menu" onClick={() => setMobile(false)} className="rounded-lg p-2 text-slate-500">
                <X size={18} />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="space-y-1">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  onClick={() => setMobile(false)}
                  key={to}
                  to={to}
                  className={({ isActive }) => cls(
                    'flex items-center gap-3 rounded-xl px-3 py-3 text-sm',
                    isActive ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-300'
                  )}
                >
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </aside>
      </dialog>

      <div
        className={cls('min-h-screen transition-[padding] duration-300', collapsed ? 'lg:pl-[84px]' : 'lg:pl-[258px]')}
      >
        <header className="app-navbar glass sticky top-0 z-30 flex h-[78px] items-center justify-between border-b border-white/70 px-4 sm:px-8 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-slate-500 lg:hidden" aria-label="Open navigation menu" aria-controls="mobile-navigation-dialog" aria-expanded={mobile} onClick={() => setMobile(true)}>
              <Menu size={20} />
            </button>
            <div>
              <p className="text-xs text-slate-400">Workspace / {title}</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-white">{title}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  if (!notifOpen) refresh();
                }}
                className="relative rounded-xl p-2.5 text-slate-500 hover:bg-white dark:hover:bg-slate-800"
                aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
                aria-expanded={notifOpen}
              >
                <Bell size={19} aria-hidden="true" />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="glass absolute right-0 top-12 z-50 w-[min(360px,90vw)] overflow-hidden rounded-2xl border border-white/70 shadow-xl dark:border-slate-700" role="region" aria-label="Recent notifications"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-700">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">Notifications</p>
                        <p className="text-xs text-slate-500">{unread} unread</p>
                      </div>
                      <Link onClick={() => setNotifOpen(false)} to="/notifications" className="text-xs font-semibold text-indigo-600">
                        View all
                      </Link>
                    </div>
                    <div className="max-h-80 overflow-auto">
                      {notificationError ? <div className="p-4"><ErrorState title="Notifications unavailable" error={notificationError} onRetry={refresh} /></div> : notificationsLoading ? <div className="space-y-2 p-4"><Skeleton className="h-12"/><Skeleton className="h-12"/></div> : items.slice(0, 5).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => read(n)}
                          className="flex w-full gap-3 border-b border-slate-100 p-4 text-left hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                        >
                          <span className={cls('mt-1 h-2 w-2 shrink-0 rounded-full', n.is_read ? 'bg-slate-200' : 'bg-indigo-500')} />
                          <span className="text-xs text-slate-600 dark:text-slate-300">
                            {n.message}
                            <span className="mt-1 block text-[10px] text-slate-400">{fmt(n.created_at)}</span>
                          </span>
                        </button>
                      ))}
                      {!notificationError && !notificationsLoading && !items.length && <p className="p-6 text-center text-sm text-slate-500">You're all caught up</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} className="rounded-xl p-2.5 text-slate-500 hover:bg-white dark:hover:bg-slate-800">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="mx-1 hidden h-8 w-px bg-slate-200 sm:block dark:bg-slate-700" />
            <button
              onClick={() => {
                logout();
                nav('/login');
              }}
              className="flex items-center gap-2 rounded-xl px-2 py-2 text-slate-500 hover:bg-white dark:hover:bg-slate-800"
              title="Sign out"
            >
              <LogOut size={18} />
              <span className="hidden text-sm sm:inline">Sign out</span>
            </button>
          </div>
        </header>
        <motion.main
          key={loc.pathname}
          id="main-content"
          tabIndex={-1}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="mx-auto max-w-[1500px] p-4 sm:p-7 lg:p-9"
        >
          <Outlet />
        </motion.main>
        <footer className="px-8 pb-6 text-center text-xs text-slate-400">
          Classroom Care · Making every classroom a better place
        </footer>
      </div>
    </div>
  );
}

function ReportsTable({ rows = [], loading = false, showReporter = true }) {
  return (
    <div role="region" aria-label="Reports table, scroll horizontally to view all columns" tabIndex={0} className="overflow-x-auto">
      <table className="w-full min-w-[780px] text-left">
        <caption className="sr-only">Classroom problem reports</caption>
        <thead>
          <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400 dark:border-slate-800">
            <th scope="col" className="px-5 py-3">Report</th>
            <th scope="col" className="px-4 py-3">Room</th>
            <th scope="col" className="px-4 py-3">Issue</th>
            {showReporter && <th scope="col" className="px-4 py-3">Reporter</th>}
            <th scope="col" className="px-4 py-3">Priority</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3">Date</th>
            <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {loading
            ? [1, 2, 3, 4, 5].map((i) => (
                <tr key={i}>
                  <td colSpan={showReporter ? 8 : 7} className="px-5 py-3">
                    <Skeleton className="h-9 w-full" />
                  </td>
                </tr>
              ))
            : rows.map((r, i) => (
                <motion.tr
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.035 }}
                  key={r.id}
                  className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70 dark:border-slate-800/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-4">
                    <Link to={`/reports/${r.id}`} title={r.title} className="block max-w-[260px] truncate font-semibold text-slate-800 hover:text-indigo-600 dark:text-white">
                      {r.title}
                    </Link>
                    <p className="mt-1 text-[11px] text-slate-400">{r.reference_no}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{r.room_code}</p>
                    <p className="text-xs text-slate-400">{r.building}</p>
                  </td>
                  <td className="max-w-[180px] px-4 py-4 text-sm text-slate-600 dark:text-slate-300"><span title={r.issue_type_name} className="block truncate">{r.issue_type_name}</span></td>
                  {showReporter && <td className="max-w-[180px] px-4 py-4 text-sm text-slate-600 dark:text-slate-300"><span title={r.reporter_name} className="block truncate">{r.reporter_name}</span></td>}
                  <td className="px-4 py-4">
                    <PriorityBadge priority={r.priority} />
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-500">{fmt(r.created_at)}</td>
                  <td className="px-4 py-4">
                    <Link to={`/reports/${r.id}`} aria-label={`View report ${r.reference_no}`} className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-indigo-600">
                      <Eye size={16} aria-hidden="true" />
                    </Link>
                  </td>
                </motion.tr>
              ))}
          {!loading && !rows.length && (
            <tr>
              <td colSpan={showReporter ? 8 : 7}>
                <EmptyState title="No reports found" text="Try changing your filters, or submit a new report." />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function ReportList({ mine = false }) {
  const { canManage } = useAuth();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [room, setRoom] = useState('');
  const [issue, setIssue] = useState('');
  const [sort, setSort] = useState('created_at');
  const [order, setOrder] = useState('DESC');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const { value: rooms, error: roomsError } = useLoad('/rooms');
  const { value: types, error: typesError } = useLoad('/issue-types');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const params = { search: q || undefined, status: status || undefined, priority: priority || undefined, room_id: room || undefined, issue_type_id: issue || undefined, sort_by: sort, sort_order: order, page, limit: 10 };
    setLoading(true);
    setError('');
    const timer = setTimeout(() => {
      api.get('/reports', { params, signal: controller.signal })
        .then((response) => { if (active) { setRows(response.data.data || []); setPagination(response.data.pagination || { total: 0, totalPages: 1 }); } })
        .catch((requestError) => { if (active && requestError.code !== 'ERR_CANCELED') setError(errorMessage(requestError)); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [q, status, priority, room, issue, sort, order, page, reload]);

  const exportCsv = async () => {
    try {
      const response = await api.get('/reports/export/csv', { params: { search: q || undefined, status: status || undefined, priority: priority || undefined, room_id: room || undefined, issue_type_id: issue || undefined, sort_by: sort, sort_order: order }, responseType: 'blob' });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'classroom-reports.csv'; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) { toast.error(errorMessage(requestError)); }
  };
  const setFilter = (setter) => (event) => { setter(event.target.value); setPage(1); };
  const shownStart = pagination.total ? (page - 1) * 10 + 1 : 0;
  const shownEnd = Math.min(page * 10, Number(pagination.total) || 0);
  if (mine && canManage) return <Navigate to="/reports" replace />;

  return (
    <>
      <PageTitle eyebrow={mine ? 'Personal workspace' : 'Operations'} title={mine ? 'My reports' : canManage ? 'All reports' : 'Reports'} description={mine ? 'Track the progress of the issues you have reported.' : 'Search, review, and manage classroom reports.'} action={<Link to="/new-report"><Button><Plus size={16} /> New report</Button></Link>} />
      <div className="card mb-5 p-4">
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[220px] flex-1"><Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input id="report-search" aria-label="Search reports" className="field pl-9" placeholder="Search reports…" value={q} onChange={setFilter(setQ)} /></div>
          <select aria-label="Filter by status" className="field w-auto min-w-[130px]" value={status} onChange={setFilter(setStatus)}><option value="">All statuses</option>{REPORT_STATUS_VALUES.map((value) => <option key={value}>{value}</option>)}</select>
          <select aria-label="Filter by priority" className="field w-auto min-w-[130px]" value={priority} onChange={setFilter(setPriority)}><option value="">All priorities</option>{PRIORITIES.map((value) => <option key={value}>{value}</option>)}</select>
          <select aria-label="Filter by room" className="field w-auto min-w-[140px]" value={room} onChange={setFilter(setRoom)}><option value="">All rooms</option>{(rooms || []).map((item) => <option value={item.id} key={item.id}>{item.room_code}</option>)}</select>
          <select aria-label="Filter by issue type" className="field w-auto min-w-[145px]" value={issue} onChange={setFilter(setIssue)}><option value="">All issue types</option>{(types || []).map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
          <select aria-label="Sort reports by" className="field w-auto min-w-[150px]" value={sort} onChange={setFilter(setSort)}><option value="created_at">Created date</option><option value="updated_at">Updated date</option><option value="priority">Priority</option><option value="status">Status</option><option value="reference_no">Reference</option></select>
          <Button variant="outline" aria-label={order === 'DESC' ? 'Sort descending' : 'Sort ascending'} onClick={() => { setOrder(order === 'DESC' ? 'ASC' : 'DESC'); setPage(1); }}><ArrowDownUp size={15} />{order === 'DESC' ? 'Descending' : 'Ascending'}</Button>
          {canManage && <Button variant="outline" onClick={exportCsv}><Download size={15} /> Export CSV</Button>}
        </div>
        {(roomsError || typesError) && <p role="status" className="mt-3 text-xs text-amber-700">Some filters could not load: {[roomsError && 'rooms', typesError && 'issue types'].filter(Boolean).join(', ')}.</p>}
      </div>
      <div className="card overflow-hidden">
        {error ? <div className="p-5"><ErrorState title="Could not load reports" error={error} onRetry={() => setReload((value) => value + 1)} /></div> : <><div className="px-5 pt-4 text-xs text-slate-500" aria-live={loading ? 'off' : 'polite'}>{loading ? 'Loading reports…' : `Showing ${shownStart}–${shownEnd} of ${Number(pagination.total) || 0} reports`}</div><ReportsTable rows={rows} loading={loading} showReporter={canManage && !mine}/><Pagination page={pagination.page || 1} totalPages={pagination.totalPages || 1} onPage={setPage}/></>}
      </div>
    </>
  );
}

function Dashboard() {
  const { user, canManage } = useAuth();
  const { value: stats, busy: statsBusy, error: statsError, refresh: refreshStats } = useLoad('/stats/summary');
  const { value: monthly, busy: monthlyBusy, error: monthlyError, refresh: refreshMonthly } = useLoad('/stats/monthly');
  const { value: recent, busy: recentBusy, error: recentError, refresh: refreshRecent } = useLoad('/reports?limit=5');
  const chart = buildMonthlySeries(monthly || [], new Date(), 12);
  const hasMonthlyData = chart.some((entry) => entry.total_submitted > 0 || entry.resolved > 0);
  const ticks = makeNiceTicks(Math.max(0, ...chart.flatMap((entry) => [entry.total_submitted, entry.resolved])));
  const displayName = getDisplayName(user?.full_name);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const statusData = REPORT_STATUSES.map((item) => ({ name: item.label, value: Number(stats?.[REPORT_STATUS_COUNT_KEYS[item.value]]) || 0, color: item.color }));
  const totalReports = Number(stats?.total_reports) || 0;

  return (
    <>
      <PageTitle eyebrow="Your workspace" title={displayName ? greeting + ', ' + displayName : greeting} description="Here's what's happening across your classrooms today." action={<Link to="/new-report"><Button><Plus size={16} /> New report</Button></Link>} />
      {statsBusy ? <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map((i) => <Skeleton key={i} className="h-28" />)}</div> : statsError ? <div className="mb-6"><ErrorState title="Dashboard stats are unavailable" error={statsError} onRetry={refreshStats} /></div> : (
        <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }} className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total reports" value={stats?.total_reports || 0} icon={ClipboardList} />
          <StatCard label={REPORT_STATUSES[0].label} value={stats?.reported_count || 0} icon={AlertCircle} color="amber" />
          <StatCard label={REPORT_STATUSES[1].label} value={stats?.ongoing_count || 0} icon={Clock3} color="blue" />
          <StatCard label={REPORT_STATUSES[2].label} value={stats?.resolved_count || 0} icon={Check} color="green" />
        </motion.div>
      )}
      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between"><div><h2 className="font-bold text-slate-900 dark:text-white">Report activity</h2><p className="mt-1 text-xs text-slate-500">Monthly submissions and resolution trend</p></div><span className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Activity size={17} aria-hidden="true" /></span></div>
          <div className="h-[250px]">{monthlyBusy ? <Skeleton className="h-full w-full" /> : monthlyError ? <ErrorState title="Activity could not load" error={monthlyError} onRetry={refreshMonthly} /> : !hasMonthlyData ? <EmptyState title="No activity yet" text="Monthly activity will show here as reports come in." /> : (
            <ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
              <defs><linearGradient id="trend" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6558e8" stopOpacity={0.22} /><stop offset="100%" stopColor="#6558e8" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" /><XAxis dataKey="month" tickLine={false} axisLine={false} minTickGap={8} /><YAxis ticks={ticks} domain={[0, ticks.at(-1)]} allowDecimals={false} tickLine={false} axisLine={false} width={38} /><Tooltip content={<ChartTooltip />} cursor={{ stroke: '#c7c4fa', strokeDasharray: '4 4', strokeWidth: 1 }} />
              <Area type="monotone" dataKey="total_submitted" name="Submitted" stroke="#6558e8" strokeWidth={2.5} fill="url(#trend)" animationDuration={900} /><Area type="monotone" dataKey="resolved" name="Resolved" stroke="#22a06b" strokeWidth={2} fillOpacity={0} animationDuration={900} />
            </AreaChart></ResponsiveContainer>
          )}</div>
        </section>
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-slate-900 dark:text-white">Status overview</h2><p className="mt-1 text-xs text-slate-500">Current report distribution</p></div><Link to="/analytics" className="text-xs font-semibold text-indigo-600">Analytics <ArrowUpRight size={13} aria-hidden="true" className="inline" /></Link></div>
          <div className="h-[190px]">{statsBusy ? <Skeleton className="h-full w-full" /> : statsError ? <ErrorState title="Status overview unavailable" error={statsError} onRetry={refreshStats} /> : totalReports === 0 ? <EmptyState title="No reports yet" text="Your summary will appear when reports are submitted." /> : (
            <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={4} animationDuration={800}>{statusData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip content={<ChartTooltip />} cursor={false} /></PieChart></ResponsiveContainer>
          )}</div>
          <div className="flex flex-wrap justify-center gap-4 text-xs text-slate-500">{REPORT_STATUSES.map((item) => <span key={item.value}><i className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: item.color }} />{item.label}</span>)}</div>
        </section>
      </div>
      <section className="card mt-5 overflow-hidden">
        <div className="flex items-center justify-between p-5"><div><h2 className="font-bold text-slate-900 dark:text-white">Recent reports</h2><p className="mt-1 text-xs text-slate-500">Latest updates from your campus</p></div><Link to={canManage ? '/reports' : '/my-reports'} className="text-sm font-semibold text-indigo-600">View all <ArrowUpRight size={14} aria-hidden="true" className="inline" /></Link></div>
        {recentError ? <div className="p-5"><ErrorState title="Recent reports are unavailable" error={recentError} onRetry={refreshRecent} /></div> : <ReportsTable rows={recent || []} loading={recentBusy} showReporter={canManage} />}
      </section>
    </>
  );
}

function AuthPage({ register = false }) {
  const { login, register: signup } = useAuth(),
    nav = useNavigate(),
    loc = useLocation(),
    [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    let f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      if (register)
        await signup({
          full_name: f.get('full_name'),
          email: f.get('email'),
          password: f.get('password'),
          role: f.get('role')
        });
      else await login({ email: f.get('email'), password: f.get('password') });
      toast.success(register ? 'Account created' : 'Welcome back');
      nav(loc.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_.95fr] dark:bg-slate-950">
      <div className="hidden flex-col justify-between bg-[#f2f1ff] p-12 lg:flex dark:bg-indigo-950">
        <Link to="/login" className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-600 text-white">
            <Activity />
          </span>
          <span className="text-lg font-bold text-slate-900 dark:text-white">Classroom Care</span>
        </Link>
        <div className="max-w-lg">
          <div className="mb-6 inline-flex rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-white/10 dark:text-indigo-200">
            Campus operations, made clearer
          </div>
          <h1 className="text-5xl font-bold leading-[1.12] tracking-tight text-slate-900 dark:text-white">
            A better space to learn starts here.
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-600 dark:text-indigo-100/70">
            Report classroom issues, follow every update, and help your campus run smoothly.
          </p>
          <div className="mt-10 flex items-center gap-4">
            <div className="flex -space-x-2">
              {['A', 'M', 'J', 'S'].map((x) => (
                <span
                  key={x}
                  className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#f2f1ff] bg-indigo-100 text-xs font-bold text-indigo-700 dark:border-indigo-950"
                >
                  {x}
                </span>
              ))}
            </div>
            <p className="text-sm text-slate-500 dark:text-indigo-100/70">Working together for better classrooms</p>
          </div>
        </div>
        <p className="text-xs text-slate-400">© {new Date().getFullYear()} Classroom Care</p>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-10 lg:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-600 text-white">
              <Activity />
            </span>
            <p className="mt-3 font-bold text-slate-900 dark:text-white">Classroom Care</p>
          </div>
          <p className="mb-3 text-sm font-semibold text-indigo-600">{register ? 'GET STARTED' : 'WELCOME BACK'}</p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {register ? 'Create your account' : 'Sign in to your account'}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {register ? 'Join your campus reporting workspace.' : 'Enter your details to continue to your workspace.'}
          </p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            {register && (
              <Field label="Full name">
                <input name="full_name" required className="field" placeholder="Your name" />
              </Field>
            )}
            <Field label="Email address">
              <input name="email" required type="email" className="field" placeholder="you@school.edu" />
            </Field>
            <Field label="Password">
              <input name="password" required type="password" minLength="6" className="field" placeholder="At least 6 characters" />
            </Field>
            {register && (
              <Field label="I am a">
                <select name="role" className="field">
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </Field>
            )}
            <Button className="mt-2 w-full py-3" disabled={busy}>
              {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowUpRight size={16} />
            </Button>
          </form>
          <p className="mt-7 text-center text-sm text-slate-500">
            {register ? 'Already have an account?' : 'New to Classroom Care?'}{' '}
            <Link className="font-semibold text-indigo-600 hover:text-indigo-700" to={register ? '/login' : '/register'}>
              {register ? 'Sign in' : 'Create account'}
            </Link>
          </p>
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={15} /> Your campus workspace is secure
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
      {children}
    </label>
  );
}

function NewReport() {
  const { value: rooms, busy: roomsBusy, error: roomsError, refresh: refreshRooms } = useLoad('/rooms');
  const { value: types, busy: typesBusy, error: typesError, refresh: refreshTypes } = useLoad('/issue-types');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState('');
  const [photoError, setPhotoError] = useState('');
  const nav = useNavigate();

  useEffect(() => {
    if (!preview) return undefined;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      await api.post('/reports', f, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Report submitted');
      nav('/my-reports');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="Report a problem"
        title="New report"
        description="Tell us what's happening so the right team can help."
      />
      {(roomsError || typesError) && <div className="mb-5"><ErrorState title="Report options are unavailable" error={[roomsError, typesError].filter(Boolean).join(' · ')} onRetry={() => { refreshRooms(); refreshTypes(); }} /></div>}
      <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[1fr_330px]">
        <div className="space-y-5">
          <section className="card space-y-5 p-5 sm:p-7">
            <h2 className="font-bold text-slate-900 dark:text-white">Issue details</h2>
            <Field label="Report title">
              <input required name="title" maxLength="150" className="field" placeholder="e.g. Projector not turning on" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Classroom">
                <select required name="room_id" disabled={roomsBusy || !!roomsError} className="field">
                  <option value="">Select a room</option>
                  {(rooms || []).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.room_code} · {x.building}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Issue type">
                <select required name="issue_type_id" disabled={typesBusy || !!typesError} className="field">
                  <option value="">Select issue type</option>
                  {(types || []).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Description">
              <textarea
                required
                name="description"
                rows="6"
                className="field resize-y"
                placeholder="Describe the issue and any steps already tried…"
              />
            </Field>
          </section>
          <section className="card p-5 sm:p-7">
            <h2 className="font-bold text-slate-900 dark:text-white">Photo (optional)</h2>
            <p className="mt-1 text-sm text-slate-500">A clear photo can help us diagnose the issue faster.</p>
            <label className="mt-4 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-200 p-7 text-center hover:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-2 dark:border-slate-700 dark:focus-within:ring-offset-slate-900">
              <input
                type="file"
                name="photo"
                accept="image/jpeg,image/png"
                className="sr-only"
                aria-invalid={photoError ? 'true' : undefined}
                aria-describedby={photoError ? 'photo-error' : undefined}
                onChange={(e) => { const file = e.target.files?.[0]; setPhotoError(''); if (file && !['image/jpeg','image/png'].includes(file.type)) { setPhotoError('Choose a JPG or PNG image.'); e.target.value = ''; setPreview(''); return; } if (file && file.size > 5 * 1024 * 1024) { setPhotoError('Image must be 5 MB or smaller.'); e.target.value = ''; setPreview(''); return; } setPreview(file ? URL.createObjectURL(file) : ''); }}
              />
              {preview ? (
                <img src={preview} alt="Preview" className="mb-3 max-h-48 rounded-lg object-contain" />
              ) : (
                <ImagePlus className="mb-2 text-indigo-500" />
              )}
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Click to upload a photo</span>
              <span className="mt-1 text-xs text-slate-400">PNG or JPG (max 5MB)</span>
              {photoError && <span id="photo-error" role="alert" className="mt-2 text-xs font-medium text-rose-600">{photoError}</span>}
            </label>
          </section>
        </div>
        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <h2 className="font-bold text-slate-900 dark:text-white">Report settings</h2>
            <div className="mt-5">
              <Field label="Priority">
                <select name="priority" className="field">{PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}</select>
              </Field>
            </div>
            <div className="mt-5 rounded-xl bg-indigo-50/80 p-4 text-sm text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
              <div className="mb-2 flex items-center gap-2 font-semibold">
                <CircleHelp size={16} /> What happens next?
              </div>
              <p className="text-xs leading-5 opacity-80">
                Your report will be reviewed by campus staff. You'll receive updates as the issue is assigned and resolved.
              </p>
            </div>
            <Button disabled={busy} className="mt-5 w-full">
              {busy ? 'Submitting…' : 'Submit report'} <ArrowUpRight size={16} />
            </Button>
            <Link to="/my-reports" className="mt-3 block text-center text-sm text-slate-500 hover:text-indigo-600">
              Cancel
            </Link>
          </section>
        </div>
      </form>
    </>
  );
}

function ReportDetail() {
  const { id } = useParams(),
    { canManage } = useAuth(),
    { value: r, busy, error, refresh } = useLoad(`/reports/${id}`),
    { value: history, busy: historyBusy, error: historyError, refresh: refreshHistory } = useLoad(`/reports/${id}/history`),
    { value: users, error: usersError, refresh: refreshUsers } = useLoad('/users?role=staff', canManage),
    [status, setStatus] = useState(''),
    [remarks, setRemarks] = useState(''),
    [assignee, setAssignee] = useState('');

  useEffect(() => {
    if (r) {
      setStatus(r.status);
      setAssignee(r.assigned_to || '');
    }
  }, [r]);

  const update = async () => {
    try {
      await api.patch(`/reports/${id}/status`, { status, remarks });
      toast.success('Status updated');
      setRemarks('');
      refresh();
      refreshHistory();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const assign = async () => {
    try {
      await api.patch(`/reports/${id}/assign`, { assigned_to: Number(assignee), remarks });
      toast.success('Report assigned');
      setRemarks('');
      refresh();
      refreshHistory();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (busy)
    return (
      <>
        <Skeleton className="mb-5 h-8 w-1/3" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-96 lg:col-span-2" />
          <Skeleton className="h-96" />
        </div>
      </>
    );
  if (error) return <ErrorState title="Couldn't load report" error={error} onRetry={refresh} />;
  if (!r) return <EmptyState title="Report not found" text="This report may have been removed or you may not have access." />;

  return (
    <>
      <Link to="/reports" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600">
        <ArrowLeft size={16} /> Back to reports
      </Link>
      <PageTitle
        eyebrow={r.reference_no}
        title={r.title}
        description={`${r.room_code} · ${r.building} · ${r.floor}`}
        action={<StatusBadge status={r.status} />}
      />
      <div className="grid gap-5 xl:grid-cols-[1.35fr_.75fr]">
        <div className="space-y-5">
          <section className="card p-5 sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                  <Wrench size={18} />
                </span>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{r.issue_type_name}</p>
                  <p className="text-xs text-slate-500">
                    Reported {fmt(r.created_at)} by {r.reporter_name}
                  </p>
                </div>
              </div>
              <PriorityBadge priority={r.priority} />
            </div>
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600 dark:text-slate-300">{r.description}</p>
            {r.photo_path && (
              <img
                className="mt-5 max-h-[420px] w-full rounded-xl border border-slate-100 object-contain dark:border-slate-700"
                src={photoUrl(r.photo_path)}
                alt="Issue reported"
              />
            )}
          </section>
          <section className="card p-5 sm:p-7">
            <h2 className="mb-5 font-bold text-slate-900 dark:text-white">Status timeline</h2>
            {historyError ? <ErrorState title="Timeline could not load" error={historyError} onRetry={refreshHistory} /> : historyBusy ? <Skeleton className="h-24" /> : <Timeline items={history || []} />}
          </section>
        </div>
        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <h2 className="font-bold text-slate-900 dark:text-white">Report information</h2>
            <dl className="mt-4 space-y-4 text-sm">
              {[
                ['Status', <StatusBadge status={r.status} />],
                ['Priority', <PriorityBadge priority={r.priority} />],
                ['Assigned to', r.assigned_to_name || 'Unassigned'],
                ['Room', `${r.room_code} · ${r.building}`],
                ['Last updated', fmt(r.updated_at)]
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium text-slate-800 dark:text-slate-200">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          {canManage && (
            <section className="card space-y-4 p-5 sm:p-6">
              <h2 className="font-bold text-slate-900 dark:text-white">Manage report</h2>
              <Field label="Status">
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="field">
                  {REPORT_STATUS_VALUES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Update note">
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows="2"
                  className="field"
                  placeholder="Add a note (optional)"
                />
              </Field>
              <Button onClick={update} className="w-full">
                Update status
              </Button>
              {canManage && (
                <>
                  <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
                  <Field label="Assign to staff">
                    {usersError ? <div><ErrorState title="Staff list unavailable" error={usersError} onRetry={refreshUsers} /></div> : <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="field">
                      <option value="">Select staff</option>
                      {(users || []).map((u) => (
                        <option value={u.id} key={u.id}>
                          {u.full_name}
                        </option>
                      ))}
                    </select>}
                  </Field>
                  <Button onClick={assign} disabled={!assignee} variant="outline" className="w-full">
                    Assign report
                  </Button>
                </>
              )}
            </section>
          )}
          {!canManage && (
            <section className="rounded-2xl bg-indigo-600 p-5 text-white shadow-lg shadow-indigo-200 dark:shadow-none">
              <p className="font-bold">Need more help?</p>
              <p className="mt-1 text-sm text-indigo-100">You can add a note or photo by submitting an updated report.</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function NotificationsPage() {
  const { value: items, busy, error, refresh } = useLoad('/notifications');
  const nav = useNavigate();

  async function read(n) {
    try {
      await api.patch(`/notifications/${n.id}/read`);
      nav(`/reports/${n.report_id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function readAll() {
    try {
      await api.patch('/notifications/read-all');
      toast.success('All marked as read');
      refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="Updates"
        title="Notifications"
        description="Stay up to date with your classroom reports."
        action={
          <Button variant="outline" onClick={readAll}>
            <CheckCheck size={16} aria-hidden="true" /> Mark all read
          </Button>
        }
      />
      {error ? <ErrorState title="Notifications could not load" error={error} onRetry={refresh} /> : <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-slate-800">
        {busy
          ? [1, 2, 3].map((i) => (
              <div className="p-5" key={i}>
                <Skeleton className="h-12" />
              </div>
            ))
          : (items || []).map((n, i) => (
              <motion.button
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                key={n.id}
                onClick={() => read(n)}
                className="flex w-full items-start gap-4 p-5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span className={cls('mt-1 rounded-xl p-2.5', n.is_read ? 'bg-slate-100 text-slate-500' : 'bg-indigo-50 text-indigo-600')}>
                  <Bell size={17} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm text-slate-700 dark:text-slate-200">{n.message}</span>
                  <span className="mt-1.5 block text-xs text-slate-400">
                    {fmt(n.created_at)} · {n.reference_no}
                  </span>
                </span>
                {!n.is_read && <span className="mt-2 h-2 w-2 rounded-full bg-indigo-500" />}
              </motion.button>
            ))}
        {!busy && !items?.length && (
          <EmptyState title="You're all caught up" text="New report updates will show up here." icon={Bell} />
        )}
      </div>}
    </>
  );
}

function Analytics() {
  const summaryState = useLoad('/stats/summary');
  const roomsState = useLoad('/stats/by-room');
  const issuesState = useLoad('/stats/by-issue');
  const monthlyState = useLoad('/stats/monthly');
  const { value: summary, busy: summaryBusy, error: summaryError, refresh: refreshSummary } = summaryState;
  const { value: rooms, busy: roomsBusy, error: roomsError, refresh: refreshRooms } = roomsState;
  const { value: issues, busy: issuesBusy, error: issuesError, refresh: refreshIssues } = issuesState;
  const { value: monthly, busy: monthlyBusy, error: monthlyError, refresh: refreshMonthly } = monthlyState;
  const month = buildMonthlySeries(monthly || [], new Date(), 12);
  const status = REPORT_STATUSES.map((item) => ({ name: item.label, value: Number(summary?.[REPORT_STATUS_COUNT_KEYS[item.value]]) || 0, color: item.color }));
  const hasMonthlyData = month.some((item) => item.total_submitted > 0 || item.resolved > 0);
  const roomRows = (rooms || []).slice(0, 8);
  const issueRows = (issues || []).slice(0, 8);
  const roomMax = Math.max(0, ...roomRows.map((item) => Number(item.total_reports) || 0));
  const issueMax = Math.max(0, ...issueRows.map((item) => Number(item.total_reports) || 0));
  const monthlyMax = Math.max(0, ...month.flatMap((item) => [item.total_submitted, item.resolved]));
  const roomTicks = makeNiceTicks(roomMax);
  const issueTicks = makeNiceTicks(issueMax);
  const monthTicks = makeNiceTicks(monthlyMax);
  const totalReports = Number(summary?.total_reports) || 0;

  return (
    <>
      <PageTitle eyebrow="Insights" title="Analytics" description="Understand how classroom issues move through your campus." />
      {summaryBusy ? <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map((i) => <Skeleton key={i} className="h-28" />)}</div> : summaryError ? <div className="mb-5"><ErrorState title="Analytics summary is unavailable" error={summaryError} onRetry={refreshSummary} /></div> : <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total reports" value={summary?.total_reports || 0} icon={ClipboardList}/><StatCard label="Open high priority" value={summary?.open_high_priority || 0} icon={AlertCircle} color="amber"/><StatCard label="Resolution time (hrs)" value={Math.round(summary?.avg_resolution_hours || 0)} icon={Clock3} color="blue"/><StatCard label={REPORT_STATUSES[2].label} value={summary?.resolved_count || 0} icon={Check} color="green"/></div>}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card p-5"><h2 className="font-bold text-slate-900 dark:text-white">Status breakdown</h2><p className="mb-4 mt-1 text-xs text-slate-500">Reports by current status</p><div className="h-[270px]">{summaryBusy ? <Skeleton className="h-full w-full"/> : summaryError ? <ErrorState title="Status data is unavailable" error={summaryError} onRetry={refreshSummary}/> : totalReports === 0 ? <EmptyState title="No reports to chart" text="Status distribution will appear after a report is submitted."/> : <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={status} dataKey="value" nameKey="name" innerRadius={65} outerRadius={100} paddingAngle={4} animationDuration={900}>{status.map((item)=><Cell key={item.name} fill={item.color}/>)}</Pie><Tooltip content={<ChartTooltip/>} cursor={false}/></PieChart></ResponsiveContainer>}</div></section>
        <section className="card p-5"><h2 className="font-bold text-slate-900 dark:text-white">Monthly trend</h2><p className="mb-4 mt-1 text-xs text-slate-500">Submitted and resolved reports over the last 12 months</p><div className="h-[270px]">{monthlyBusy ? <Skeleton className="h-full w-full"/> : monthlyError ? <ErrorState title="Monthly trend is unavailable" error={monthlyError} onRetry={refreshMonthly}/> : !hasMonthlyData ? <EmptyState title="No monthly activity" text="Trend data will appear after reports are submitted."/> : <ResponsiveContainer width="100%" height="100%"><AreaChart data={month} margin={{top:8,right:10,left:0,bottom:0}}><defs><linearGradient id="analytics-trend" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6558e8" stopOpacity={0.22}/><stop offset="100%" stopColor="#6558e8" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/><XAxis dataKey="month" tickLine={false} axisLine={false} minTickGap={8}/><YAxis ticks={monthTicks} domain={[0,monthTicks.at(-1)]} allowDecimals={false} tickLine={false} axisLine={false}/><Tooltip content={<ChartTooltip/>} cursor={{stroke:'#c7c4fa',strokeDasharray:'4 4',strokeWidth:1}}/><Area dataKey="total_submitted" name="Submitted" type="monotone" stroke="#6558e8" fill="url(#analytics-trend)" animationDuration={900}/><Area dataKey="resolved" name="Resolved" type="monotone" stroke="#37ad79" fillOpacity={0} animationDuration={900}/></AreaChart></ResponsiveContainer>}</div></section>
        <section className="card p-5"><h2 className="font-bold text-slate-900 dark:text-white">Reports per room</h2><p className="mb-4 mt-1 text-xs text-slate-500">Classrooms with the most reports</p><div className="h-[300px]">{roomsBusy ? <Skeleton className="h-full w-full"/> : roomsError ? <ErrorState title="Room data is unavailable" error={roomsError} onRetry={refreshRooms}/> : roomMax === 0 ? <EmptyState title="No room activity" text="Room comparisons will appear after reports are submitted."/> : <ResponsiveContainer width="100%" height="100%"><BarChart data={roomRows} layout="vertical" margin={{left:4,right:18}}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf0f5"/><XAxis type="number" ticks={roomTicks} domain={[0,roomTicks.at(-1)]} allowDecimals={false} tickLine={false} axisLine={false}/><YAxis type="category" dataKey="room_code" width={65} tickLine={false} axisLine={false}/><Tooltip content={<ChartTooltip/>} cursor={{fill:'rgba(101,88,232,.055)',stroke:'none'}}/><Bar dataKey="total_reports" name="Reports" fill="#6558e8" radius={[0,6,6,0]} animationDuration={800}/></BarChart></ResponsiveContainer>}</div></section>
        <section className="card p-5"><h2 className="font-bold text-slate-900 dark:text-white">Reports per issue type</h2><p className="mb-4 mt-1 text-xs text-slate-500">Issue categories across the campus</p><div className="h-[300px]">{issuesBusy ? <Skeleton className="h-full w-full"/> : issuesError ? <ErrorState title="Issue type data is unavailable" error={issuesError} onRetry={refreshIssues}/> : issueMax === 0 ? <EmptyState title="No issue categories to chart" text="Issue type comparisons will appear after reports are submitted."/> : <ResponsiveContainer width="100%" height="100%"><BarChart data={issueRows} margin={{bottom:28}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/><XAxis dataKey="issue_type" tickLine={false} axisLine={false} angle={-18} textAnchor="end" interval={0} fontSize={10} tickFormatter={(label)=>String(label).length>18?String(label).slice(0,17)+'…':label}/><YAxis ticks={issueTicks} domain={[0,issueTicks.at(-1)]} allowDecimals={false} tickLine={false} axisLine={false}/><Tooltip content={<ChartTooltip/>} cursor={{fill:'rgba(101,88,232,.055)',stroke:'none'}}/><Bar dataKey="total_reports" name="Reports" fill="#8d83ef" radius={[6,6,0,0]} animationDuration={800}/></BarChart></ResponsiveContainer>}</div></section>
      </div>
    </>
  );
}

const adminConfig = {
  users: {
    title: 'Users',
    endpoint: '/users',
    icon: Users,
    fields: [
      ['full_name', 'Full name', 'text', true],
      ['email', 'Email address', 'email', true],
      ['password', 'Password', 'password', false],
      ['role', 'Role', 'select', true, ['admin', 'staff', 'student', 'teacher']]
    ],
    columns: ['full_name', 'email', 'role', 'created_at']
  },
  rooms: {
    title: 'Rooms',
    endpoint: '/rooms',
    icon: Building2,
    fields: [
      ['room_code', 'Room code', 'text', true],
      ['building', 'Building', 'text', true],
      ['floor', 'Floor', 'text', true],
      ['description', 'Description', 'text', false]
    ],
    columns: ['room_code', 'building', 'floor', 'description']
  },
  'issue-types': {
    title: 'Issue types',
    endpoint: '/issue-types',
    icon: Wrench,
    fields: [['name', 'Issue type name', 'text', true]],
    columns: ['name']
  }
};

function AdminCrud({ kind }) {
  const cfg = adminConfig[kind];
  const Icon = cfg.icon;
  const { value: rows, busy, error, refresh } = useLoad(cfg.endpoint);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [remove, setRemove] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const singular = kind === 'issue-types' ? 'Issue type' : kind === 'users' ? 'User' : 'Room';
  const pageData = filterAndPaginate(rows || [], search, cfg.columns, page, 10);

  function start(row) { setEdit(row || null); setOpen(true); }
  async function save(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (!body.password) delete body.password;
    setSaving(true);
    try {
      if (edit) await api.put(cfg.endpoint + '/' + edit.id, body);
      else await api.post(cfg.endpoint, body);
      toast.success(singular + (edit ? ' updated' : ' created'));
      setOpen(false); refresh();
    } catch (requestError) { toast.error(errorMessage(requestError)); }
    finally { setSaving(false); }
  }
  async function del() {
    try {
      await api.delete(cfg.endpoint + '/' + remove.id);
      toast.success(singular + ' deleted'); setRemove(null); refresh();
    } catch (requestError) { toast.error(errorMessage(requestError)); }
  }

  return (
    <>
      <PageTitle eyebrow="Administration" title={cfg.title} description={'Manage campus ' + cfg.title.toLowerCase() + ' and keep directory information current.'} action={<Button onClick={() => start(null)}><Plus size={16} /> Add {singular.toLowerCase()}</Button>} />
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><Icon size={18} aria-hidden="true" /></span><div><p className="font-semibold text-slate-800 dark:text-white">{pageData.filteredCount.toLocaleString()} records</p><p className="text-xs text-slate-500">Available in the system</p></div></div>
          <label className="relative block w-full sm:w-72"><span className="sr-only">Search {cfg.title.toLowerCase()}</span><Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="field pl-9" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={'Search ' + cfg.title.toLowerCase() + '…'} /></label>
        </div>
        {error ? <div className="p-5"><ErrorState title={cfg.title + ' could not load'} error={error} onRetry={refresh}/></div> : <>
          <div role="region" aria-label={cfg.title + ' table, scroll horizontally to view all columns'} tabIndex={0} className="overflow-x-auto"><table className="w-full min-w-[600px] text-left"><caption className="sr-only">{cfg.title} directory</caption><thead><tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400 dark:border-slate-800">{cfg.columns.map((col)=><th scope="col" className="px-5 py-3" key={col}>{col.replaceAll('_',' ')}</th>)}<th scope="col" className="px-5 py-3">Actions</th></tr></thead>
            <tbody>{busy ? [1,2,3].map((i)=><tr key={i}><td colSpan={cfg.columns.length+1} className="p-4"><Skeleton className="h-9"/></td></tr>) : pageData.rows.map((row,index)=><motion.tr key={row.id} initial={{opacity:0}} animate={{opacity:1}} transition={{delay:index*.025}} className="border-b border-slate-50 last:border-0 dark:border-slate-800">{cfg.columns.map((column)=><td key={column} className="max-w-[280px] px-5 py-4"><span title={String(row[column] ?? '')} className="block truncate text-sm text-slate-600 dark:text-slate-300">{column==='created_at'?fmt(row[column]):row[column]||'—'}</span></td>)}<td className="px-5 py-4"><div className="flex gap-1"><button type="button" onClick={()=>start(row)} aria-label={'Edit ' + (row[cfg.columns[0]] || singular)} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"><Pencil size={15} aria-hidden="true"/></button><button type="button" onClick={()=>setRemove(row)} aria-label={'Delete ' + (row[cfg.columns[0]] || singular)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} aria-hidden="true"/></button></div></td></motion.tr>)}
              {!busy&&!pageData.rows.length&&<tr><td colSpan={cfg.columns.length+1}><EmptyState title={search?'No matching '+cfg.title.toLowerCase():'No '+cfg.title.toLowerCase()+' yet'} text={search?'Try another search term.':'Add your first '+singular.toLowerCase()+' to get started.'} icon={Icon}/></td></tr>}
            </tbody></table></div>
          {!busy&&pageData.filteredCount>0&&<><div className="px-5 pt-3 text-xs text-slate-500" aria-live="polite">Showing {(pageData.page-1)*pageData.pageSize+1}–{Math.min(pageData.page*pageData.pageSize,pageData.filteredCount)} of {pageData.filteredCount.toLocaleString()}</div><Pagination page={pageData.page} totalPages={pageData.totalPages} onPage={setPage}/></>}
        </>}
      </section>
      <Modal open={open} onClose={()=>setOpen(false)} title={(edit?'Edit ':'Add ')+singular}><form onSubmit={save} className="space-y-4">{cfg.fields.map(([key,label,type,required,options])=><Field key={key} label={label}>{type==='select'?<select required className="field" name={key} defaultValue={edit?.[key]||'student'}>{options.map((option)=><option key={option}>{option}</option>)}</select>:<input className="field" name={key} type={type} required={key==='password'?!edit:required} defaultValue={edit?.[key]||''} placeholder={key==='password'&&edit?'Leave blank to keep current password':''}/>}</Field>)}<div className="flex justify-end gap-2 pt-2"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button disabled={saving}>{saving?'Saving…':'Save changes'}</Button></div></form></Modal>
      <ConfirmDialog open={!!remove} onClose={()=>setRemove(null)} onConfirm={del} title={'Delete ' + (remove?.[cfg.columns[0]]||singular) + '?'} text="Any related records may prevent deletion." />
    </>
  );
}

export function AppRoutes() {
  return (
    <>
      <Toaster position="top-right" toastOptions={{ duration: 3500, style: { borderRadius: 14, background: '#20232f', color: '#fff', fontSize: 13 } }} />
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage register />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Shell />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="new-report" element={<NewReport />} />
            <Route path="my-reports" element={<ReportList mine />} />
            <Route path="reports" element={<ReportList />} />
            <Route path="reports/:id" element={<ReportDetail />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="analytics" element={<Analytics />} />
            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="users" element={<AdminCrud kind="users" />} />
              <Route path="rooms" element={<AdminCrud kind="rooms" />} />
              <Route path="issue-types" element={<AdminCrud kind="issue-types" />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}
