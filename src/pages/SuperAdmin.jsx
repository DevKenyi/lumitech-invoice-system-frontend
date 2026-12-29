// SuperAdmin.jsx — Platform Admin Dashboard (PLATFORM_ADMIN only)
import { useEffect, useState, useMemo, useRef } from "react";
import { Navigate } from "react-router-dom";
import api, { getUserFromToken } from "../services/api";
import {
  ShieldCheck, Building2, Users, FileText, CheckCircle, XCircle,
  ChevronDown, AlertTriangle, X, Trash2, UserCircle,
  CreditCard, Save, TrendingUp, Activity, Bell,
  PhoneCall, Mail, Search, RefreshCw, Download, Copy, Link2, MessageSquare, RotateCcw,
  BookOpen, ExternalLink, Lightbulb, Plus, Edit2, Handshake, Gift,
  Tag, DollarSign, CheckSquare, Clock,
  Monitor, Printer, ChevronRight, Eye, KeyRound, FlaskConical, Loader2, MoreVertical, Network, Webhook,
  Star,
} from "lucide-react";
import Toast from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import DateRangeFilter from "../components/DateRangeFilter";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar,
} from "recharts";

// ── Constants ─────────────────────────────────────────────────────────────────
const PLANS = ["FREE", "STARTER", "GROWTH", "PRO", "ACCOUNTANT_PRO"];
const PLAN_LABEL = { FREE: "Free", STARTER: "Essential", GROWTH: "Business", PRO: "Pro", ACCOUNTANT_PRO: "Accountant Pro" };
const PLAN_STYLE = {
  FREE:           "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300",
  STARTER:        "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300",
  GROWTH:         "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300",
  PRO:            "bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300",
  ACCOUNTANT_PRO: "bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300",
};
const PLAN_COLORS = { FREE: "#94a3b8", STARTER: "#3b82f6", GROWTH: "#10b981", PRO: "#6366f1", ACCOUNTANT_PRO: "#a855f7" };
const COUNTRY_FLAG = { NG: "🇳🇬", GH: "🇬🇭", ZA: "🇿🇦", US: "🇺🇸", GB: "🇬🇧" };
const COUNTRY_NAME = { NG: "Nigeria", GH: "Ghana", ZA: "South Africa", US: "United States", GB: "United Kingdom" };

const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
const fmtDateShort = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const trialStatus = (trialEndsAt, suspended) => {
  if (!trialEndsAt) return null;
  const now = new Date();
  const end = new Date(trialEndsAt);
  const daysLeft = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0 || suspended) return { label: "Expired", color: "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300" };
  if (daysLeft <= 3)  return { label: `${daysLeft}d left`, color: "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300" };
  if (daysLeft <= 7)  return { label: `${daysLeft}d left`, color: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300" };
  return { label: `${daysLeft}d left`, color: "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400" };
};

// ── Sub-components ─────────────────────────────────────────────────────────────
function Spinner({ size = 6 }) {
  return <div className={`animate-spin rounded-full h-${size} w-${size} border-4 border-slate-200 border-t-blue-600`} />;
}

function StatCard({ label, value, icon: Icon, color, sub, badge }) {
  return (
    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-xl ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        {badge && (
          <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-full">
            {badge}
          </span>
        )}
      </div>
      <p className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 dark:text-white break-words">{value ?? "—"}</p>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">{label}</p>
      {sub && <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5 font-medium">{sub}</p>}
    </div>
  );
}

function ChartCard({ title, children, loading, height = 200 }) {
  return (
    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">{title}</p>
      {loading ? (
        <div style={{ height }} className="flex items-center justify-center">
          <Spinner />
        </div>
      ) : children}
    </div>
  );
}

function PriorityBadge({ priority }) {
  const cfg = {
    HIGH:   "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300",
    MEDIUM: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
    LOW:    "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${cfg[priority] ?? cfg.LOW}`}>
      {priority}
    </span>
  );
}

// ── Suspend modal ─────────────────────────────────────────────────────────────
function SuspendModal({ org, onConfirm, onCancel, loading }) {
  const [reason, setReason] = useState("");
  if (!org) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-rose-100 dark:bg-rose-900/30 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Suspend Organisation</h3>
          </div>
          <button onClick={onCancel} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition">
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          Suspending <span className="font-semibold text-slate-900 dark:text-white">{org.name}</span> will immediately revoke access for all their users.
        </p>
        <div className="mb-5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Reason <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="e.g., Payment overdue, Terms violation…"
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm bg-white dark:bg-slate-700/50 dark:text-white dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400 resize-none transition"
          />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} disabled={loading} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition">Cancel</button>
          <button onClick={() => onConfirm(reason)} disabled={loading} className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition disabled:opacity-60">
            {loading ? "Suspending…" : "Suspend"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Billing exemption modal ─────────────────────────────────────────────────────
function BillingExemptModal({ org, onConfirm, onCancel, loading }) {
  const [note, setNote] = useState("");
  const [durationMonths, setDurationMonths] = useState("3");
  if (!org) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Gift className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Exempt from Billing</h3>
          </div>
          <button onClick={onCancel} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition">
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          <span className="font-semibold text-slate-900 dark:text-white">{org.name}</span> will never be charged, suspended for trial expiry, or sent billing reminders — until the duration below lapses (or indefinitely, if set).
        </p>
        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Duration
          </label>
          <select
            value={durationMonths}
            onChange={e => setDurationMonths(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm bg-white dark:bg-slate-700/50 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
          >
            <option value="1">1 month</option>
            <option value="2">2 months</option>
            <option value="3">3 months</option>
            <option value="6">6 months</option>
            <option value="12">12 months</option>
            <option value="">Indefinite</option>
          </select>
          <p className="text-xs text-slate-400 mt-1">
            After this lapses, the org falls back to normal trial/subscription enforcement — you'll need to renegotiate and re-apply it here.
          </p>
        </div>
        <div className="mb-5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Reason <span className="text-slate-400 font-normal">(e.g. special arrangement)</span>
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="e.g., Paid 3 months in advance — Nov 2026"
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm bg-white dark:bg-slate-700/50 dark:text-white dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 resize-none transition"
          />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} disabled={loading} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition">Cancel</button>
          <button onClick={() => onConfirm(note, durationMonths ? Number(durationMonths) : null)} disabled={loading} className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-xl hover:bg-purple-700 transition disabled:opacity-60">
            {loading ? "Saving…" : "Mark Exempt"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Who bears the Food POS convenience fee for one org, and how much — CUSTOMER+Percentage is the
// default (today's 5%, added to their total); RESTAURANT absorbs it (not charged to the
// customer, billed to the restaurant directly instead). Either type can be a percent or a flat
// amount.
function FeeSettingsModal({ org, onConfirm, onCancel, loading }) {
  // This component stays mounted across different orgs (the parent renders it unconditionally),
  // so initial state needs to be re-derived whenever a different org is targeted — done via a
  // `key` on the element at the call site forcing a remount, rather than syncing via an effect.
  const [payer, setPayer] = useState(org?.convenienceFeePayer || "CUSTOMER");
  const [feeType, setFeeType] = useState(org?.convenienceFeeFlatAmount != null ? "FIXED" : "PERCENT");
  const [value, setValue] = useState(() => {
    if (!org) return "";
    if (org.convenienceFeeFlatAmount != null) return String(org.convenienceFeeFlatAmount);
    return org.convenienceFeePercent != null ? String(org.convenienceFeePercent) : "5";
  });

  if (!org) return null;

  const submit = () => {
    const num = parseFloat(value);
    if (isNaN(num) || num < 0) return;
    onConfirm({
      payer,
      feeType,
      percent: feeType === "PERCENT" ? num : null,
      flatAmount: feeType === "FIXED" ? num : null,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <DollarSign className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Convenience Fee Settings</h3>
          </div>
          <button onClick={onCancel} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition">
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          <span className="font-semibold text-slate-900 dark:text-white">{org.name}</span> — who pays this fee, and how much.
        </p>

        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Who Pays</label>
          <div className="flex gap-2">
            {[["CUSTOMER", "Customer"], ["RESTAURANT", "Restaurant Absorbs"]].map(([val, label]) => (
              <button key={val} onClick={() => setPayer(val)}
                className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium border transition ${
                  payer === val
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600"
                }`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Fee Type</label>
          <div className="flex gap-2">
            {[["PERCENT", "Percentage"], ["FIXED", "Fixed Amount"]].map(([val, label]) => (
              <button key={val} onClick={() => { setFeeType(val); setValue(""); }}
                className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium border transition ${
                  feeType === val
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600"
                }`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            {feeType === "PERCENT" ? "Rate (%)" : "Amount (₦)"}
          </label>
          <input type="number" min="0" step="0.01" value={value} onChange={e => setValue(e.target.value)}
            placeholder={feeType === "PERCENT" ? "e.g. 5" : "e.g. 50"}
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm bg-white dark:bg-slate-700/50 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition" />
        </div>

        <div className="flex justify-end gap-3">
          <button onClick={onCancel} disabled={loading} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition">Cancel</button>
          <button onClick={submit} disabled={loading || value === ""} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition disabled:opacity-40 flex items-center gap-2">
            {loading ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Permanently wipes every food order (+ journal entries, convenience-fee settlements/
// notifications) for one org — for test/staging Food POS orgs polluting real platform revenue
// figures. Same preview-then-type-to-confirm shape as the Payroll Danger Zone tool.
function FoodOrderCleanupModal({ org, onDone, onCancel }) {
  const [date, setDate] = useState("");
  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [confirmText, setConfirmText] = useState("");
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState(null);

  const loadPreview = (d) => {
    if (!org) return;
    setLoadingPreview(true);
    setError(null);
    setConfirmText("");
    const url = d
      ? `/api/superadmin/organisations/${org.id}/food-order-cleanup/preview-date?date=${d}`
      : `/api/superadmin/organisations/${org.id}/food-order-cleanup/preview`;
    api.get(url)
      .then(res => setPreview(res.data))
      .catch(() => setError("Failed to load cleanup preview"))
      .finally(() => setLoadingPreview(false));
  };

  useEffect(() => { loadPreview(""); }, [org]);

  if (!org) return null;

  const execute = async () => {
    if (!preview || confirmText !== preview.organisationName) return;
    setExecuting(true);
    try {
      const url = date
        ? `/api/superadmin/organisations/${org.id}/food-order-cleanup/execute-date?date=${date}`
        : `/api/superadmin/organisations/${org.id}/food-order-cleanup/execute`;
      await api.post(url, { confirmOrganisationName: confirmText });
      onDone(`Deleted ${preview.orderCount} food order(s) for ${preview.organisationName}${date ? ` on ${date}` : ""}.`);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to delete food order data");
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-rose-200 dark:border-rose-900/50 max-w-md w-full p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-rose-100 dark:bg-rose-900/30 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Wipe Food Order Data</h3>
          </div>
          <button onClick={onCancel} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition">
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Permanently deletes food order(s), the journal entries they posted, and the matching
          convenience-fee settlement for <span className="font-semibold text-slate-700 dark:text-slate-200">{org.name}</span>.
          There is no undo. Ingredient stock movements are not touched.
        </p>

        <div className="mb-4">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1">
            Limit to one day (leave blank to wipe all history)
          </label>
          <input type="date" value={date}
            onChange={e => { setDate(e.target.value); loadPreview(e.target.value); }}
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 dark:text-white text-sm" />
        </div>

        {loadingPreview ? (
          <div className="flex items-center justify-center py-6"><Loader2 size={20} className="animate-spin text-rose-500" /></div>
        ) : error && !preview ? (
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        ) : preview && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                <p className="text-xs text-slate-400">Orders</p>
                <p className="font-semibold text-slate-800 dark:text-slate-100">{preview.orderCount}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                <p className="text-xs text-slate-400">Convenience Fees</p>
                <p className="font-semibold text-slate-800 dark:text-slate-100">₦{Number(preview.totalConvenienceFees ?? 0).toLocaleString()}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                <p className="text-xs text-slate-400">Settlement Records</p>
                <p className="font-semibold text-slate-800 dark:text-slate-100">{preview.settlementRecordCount}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                <p className="text-xs text-slate-400">Fee Notifications</p>
                <p className="font-semibold text-slate-800 dark:text-slate-100">{preview.pendingNotificationCount}</p>
              </div>
            </div>
            {preview.earliestOrderDate && (
              <p className="text-xs text-slate-400">
                {fmtDate(preview.earliestOrderDate)} – {fmtDate(preview.latestOrderDate)}
              </p>
            )}

            {preview.orderCount === 0 ? (
              <p className="text-sm text-slate-400 italic pt-1">Nothing to delete.</p>
            ) : (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Type <span className="font-mono font-semibold">{preview.organisationName}</span> to confirm:
                </label>
                <input value={confirmText} onChange={e => setConfirmText(e.target.value)}
                  placeholder={preview.organisationName}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 dark:text-white text-sm" />
                {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
                <div className="flex justify-end gap-3 pt-1">
                  <button onClick={onCancel} disabled={executing} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition">Cancel</button>
                  <button onClick={execute} disabled={executing || confirmText !== preview.organisationName}
                    className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition disabled:opacity-40 flex items-center gap-2">
                    {executing && <Loader2 size={14} className="animate-spin" />}
                    Permanently Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Org row (All Organisations table) ─────────────────────────────────────────
function OrgRow({ org, isOwnOrg, onSuspend, onUnsuspend, onDelete, onPlanChange, onBillingExempt, onRemoveBillingExempt, onToggleTestOrg, onToggleWhatsappDisabled, onToggleSubsidiariesEnabled, onWipeFoodOrders, onFeeSettings, onGenerateApiKey, onGenerateCarWashApiKey, onTestWebhook, testingWebhookOrgId }) {
  const [expanded, setExpanded] = useState(false);
  const [users, setUsers]       = useState(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  const toggleUsers = async () => {
    if (!expanded && users === null) {
      setLoadingUsers(true);
      try {
        const res = await api.get(`/api/superadmin/organisations/${org.id}/users`);
        setUsers(res.data);
      } finally { setLoadingUsers(false); }
    }
    setExpanded(e => !e);
  };

  const isSuspended = org.suspended === true;

  return (
    <>
      <tr className={`hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${isSuspended ? "opacity-60" : ""}`}>
        <td className="px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
              {org.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <p className="font-medium text-slate-900 dark:text-white">{org.name}</p>
                {org.billingExempt && (() => {
                  const until = org.billingExemptUntil ? new Date(org.billingExemptUntil) : null;
                  const expired = until && until < new Date();
                  const label = expired
                    ? `Exempt expired ${until.toLocaleDateString()}`
                    : until
                      ? `Exempt until ${until.toLocaleDateString()}`
                      : "Exempt (indefinite)";
                  return (
                    <span title={org.billingExemptNote ? `${org.billingExemptNote} — ${label}` : label}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${expired ? "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300" : "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300"}`}>
                      <Gift size={9} />{expired ? "Exempt (needs renewal)" : "Exempt"}
                    </span>
                  );
                })()}
                {org.testOrg && (
                  <span title="Excluded from revenue/fee figures and org-count stats" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                    <FlaskConical size={9} />Test
                  </span>
                )}
                {org.whatsappDisabled && (
                  <span title="WhatsApp sends are disabled for this org" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">
                    <MessageSquare size={9} />No WhatsApp
                  </span>
                )}
                {org.subsidiariesEnabled && (
                  <span title="Subsidiaries feature enabled for this org" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                    <Network size={9} />Subsidiaries
                  </span>
                )}
                {org.hasExternalInvoiceApiKey && (
                  <span title={`External API connected${org.externalAppName ? ` — ${org.externalAppName}` : ""}`} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                    <KeyRound size={9} />{org.externalAppName || "API"}
                  </span>
                )}
              </div>
              {org.email && <p className="text-xs text-slate-400">{org.email}</p>}
              {org.ownerPhone && <p className="text-xs text-slate-400">{org.ownerPhone}</p>}
            </div>
          </div>
        </td>
        <td className="px-4 py-4 text-xs text-slate-500 dark:text-slate-400 hidden sm:table-cell">
          {COUNTRY_FLAG[org.country] ?? "🌍"} {COUNTRY_NAME[org.country] ?? org.country ?? "—"}
        </td>
        <td className="px-4 py-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap hidden sm:table-cell">
          {fmtDate(org.createdAt)}
        </td>
        <td className="px-4 py-4">
          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${isSuspended ? "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300" : "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"}`}>
            {isSuspended ? <XCircle size={11} /> : <CheckCircle size={11} />}
            {isSuspended ? "Suspended" : "Active"}
          </span>
        </td>
        <td className="px-4 py-4">
          <div className="relative inline-block">
            <select
              value={org.plan ?? "FREE"}
              onChange={e => onPlanChange(org.id, e.target.value)}
              className={`appearance-none pl-2.5 pr-6 py-1 rounded-full text-xs font-semibold border-0 focus:outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer ${PLAN_STYLE[org.plan] ?? PLAN_STYLE.FREE}`}
            >
              {PLANS.map(p => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
            </select>
            <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-60" />
          </div>
        </td>
        <td className="px-4 py-4 text-center text-slate-600 dark:text-slate-300 hidden md:table-cell">{org.userCount ?? "—"}</td>
        <td className="px-4 py-4 text-center text-slate-600 dark:text-slate-300 hidden lg:table-cell">{org.clientCount ?? "—"}</td>
        <td className="px-4 py-4 text-center text-slate-600 dark:text-slate-300 hidden lg:table-cell">{org.invoiceCount ?? "—"}</td>
        <td className="px-4 py-4">
          <div className="flex items-center gap-1.5 justify-end">
            {isOwnOrg || org.platformAdminOrg ? (
              <span className="text-xs text-slate-400 italic px-2">{org.platformAdminOrg ? "Platform Admin" : "Your org"}</span>
            ) : isSuspended ? (
              <button onClick={() => onUnsuspend(org)} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 rounded-lg hover:bg-emerald-100 transition">
                <CheckCircle size={12} />Restore
              </button>
            ) : (
              <button onClick={() => onSuspend(org)} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg hover:bg-amber-100 transition">
                <XCircle size={12} />Suspend
              </button>
            )}

            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenuOpen(v => !v)} title="More actions"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition">
                <MoreVertical size={16} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-1 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-20 overflow-hidden py-1">
                  <button onClick={() => { toggleUsers(); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                    <Users size={13} />{expanded ? "Hide users" : "View users"}
                  </button>

                  {!isOwnOrg && !org.platformAdminOrg && (
                    org.billingExempt ? (
                      <button onClick={() => { onRemoveBillingExempt(org); setMenuOpen(false); }} title={org.billingExemptNote || ""}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-purple-700 dark:text-purple-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                        <Gift size={13} />Remove billing exemption
                      </button>
                    ) : (
                      <button onClick={() => { onBillingExempt(org); setMenuOpen(false); }}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                        <Gift size={13} />Exempt billing
                      </button>
                    )
                  )}

                  <button onClick={() => { onGenerateApiKey(org); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-indigo-700 dark:text-indigo-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                    <KeyRound size={13} />{org.hasExternalInvoiceApiKey ? "Rotate API key" : "Generate API key"}
                  </button>

                  {org.hasExternalInvoiceApiKey && (
                    <button onClick={() => { onTestWebhook(org); setMenuOpen(false); }}
                      disabled={testingWebhookOrgId === org.id}
                      title="Sends a safe test ping to this org's external-invoice webhook URL — no real invoice involved"
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-indigo-700 dark:text-indigo-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition disabled:opacity-50">
                      {testingWebhookOrgId === org.id ? <Loader2 size={13} className="animate-spin" /> : <Webhook size={13} />}Test webhook
                    </button>
                  )}

                  <button onClick={() => { onGenerateCarWashApiKey(org); setMenuOpen(false); }}
                    title="Key for /api/public/expenses and /api/public/notifications/whatsapp"
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-indigo-700 dark:text-indigo-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                    <KeyRound size={13} />{org.hasCarWashApiKey ? "Rotate expense/WhatsApp key" : "Generate expense/WhatsApp key"}
                  </button>

                  {!isOwnOrg && !org.platformAdminOrg && (
                    <button onClick={() => { onToggleTestOrg(org); setMenuOpen(false); }}
                      title="Exclude this org's revenue/fees from platform figures without deleting any data"
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-amber-700 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                      <FlaskConical size={13} />{org.testOrg ? "Unmark as test" : "Mark as test"}
                    </button>
                  )}

                  <button onClick={() => { onToggleWhatsappDisabled(org); setMenuOpen(false); }}
                    title="Completely stops WhatsApp sends for this org, regardless of plan quota"
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                    <MessageSquare size={13} />{org.whatsappDisabled ? "Re-enable WhatsApp" : "Disable WhatsApp"}
                  </button>

                  <button onClick={() => { onToggleSubsidiariesEnabled(org); setMenuOpen(false); }}
                    title="Subsidiaries has no self-serve upgrade path yet — this is the only way to turn it on"
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-blue-700 dark:text-blue-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                    <Network size={13} />{org.subsidiariesEnabled ? "Disable Subsidiaries" : "Enable Subsidiaries"}
                  </button>

                  {!isOwnOrg && !org.platformAdminOrg && (
                    <button onClick={() => { onFeeSettings(org); setMenuOpen(false); }}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-blue-700 dark:text-blue-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                      <DollarSign size={13} />Fee settings
                    </button>
                  )}

                  {!isOwnOrg && !org.platformAdminOrg && (
                    <button onClick={() => { onWipeFoodOrders(org); setMenuOpen(false); }}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                      <Trash2 size={13} />Wipe food orders
                    </button>
                  )}

                  {!isOwnOrg && !org.platformAdminOrg && (
                    <>
                      <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
                      <button onClick={() => { onDelete(org); setMenuOpen(false); }}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition">
                        <Trash2 size={13} />Delete organisation
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-slate-50/70 dark:bg-slate-700/30">
          <td colSpan={9} className="px-6 py-3">
            {loadingUsers ? (
              <div className="flex items-center gap-2 text-xs text-slate-400 py-2"><Spinner size={3.5} /> Loading users…</div>
            ) : users?.length === 0 ? (
              <p className="text-xs text-slate-400 py-1">No users in this organisation.</p>
            ) : (
              <div className="flex flex-wrap gap-2 py-1">
                {users?.map(u => (
                  <div key={u.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-xs">
                    <UserCircle size={13} className="text-slate-400" />
                    <span className="font-medium text-slate-700 dark:text-slate-200">{u.username}</span>
                    <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${u.role === "SUPER_ADMIN" || u.role === "ADMIN" ? "bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400"}`}>{u.role}</span>
                  </div>
                ))}
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

// ── Tab navigation ─────────────────────────────────────────────────────────────
const TABS = [
  { id: "overview",      label: "Overview",       icon: Activity },
  { id: "feedback",      label: "Feedback",       icon: Star },
  { id: "followup",      label: "Follow-up",      icon: Bell },
  { id: "engagement",    label: "Engagement",     icon: TrendingUp },
  { id: "crm",           label: "CRM",            icon: MessageSquare },
  { id: "organisations", label: "Organisations",  icon: Building2 },
  { id: "suspicious",    label: "Suspicious",     icon: AlertTriangle },
  { id: "bms",           label: "Managers",       icon: Handshake },
  { id: "referrals",     label: "Referrals",      icon: Gift },
  { id: "pricing",       label: "Pricing",        icon: CreditCard },
  { id: "custom-billing", label: "Custom Billing", icon: Tag },
  { id: "hardware",       label: "Hardware",       icon: Monitor },
  { id: "tips",          label: "Tips",           icon: Lightbulb },
  { id: "conv-fees",     label: "Conv. Fees",     icon: DollarSign },
  { id: "fee-intel",     label: "Fee Intelligence", icon: TrendingUp },
  { id: "inventory-resets", label: "Inventory Resets", icon: Trash2 },
];

const FOLLOWUP_STATUS_LABEL = {
  CALLED:           "Called",
  INTERESTED:       "Interested",
  NOT_INTERESTED:   "Not Interested",
  NO_ANSWER:        "No Answer",
  CONVERTED:        "Converted",
  FOLLOW_UP_LATER:  "Follow Up Later",
};
const FOLLOWUP_STATUS_COLOR = {
  CALLED:           "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
  INTERESTED:       "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300",
  NOT_INTERESTED:   "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400",
  NO_ANSWER:        "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
  CONVERTED:        "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300",
  FOLLOW_UP_LATER:  "bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300",
};

// ── Main ───────────────────────────────────────────────────────────────────────
function SuperAdmin() {
  const user = getUserFromToken();
  const isPlatformAdmin =
    user?.role === "PLATFORM_ADMIN" ||
    (Array.isArray(user?.roles) && user.roles.includes("PLATFORM_ADMIN"));

  const [tab, setTab]           = useState("overview");
  const [testingWebhookOrgId, setTestingWebhookOrgId] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [orgs, setOrgs]         = useState([]);
  const [pricingRows, setPricingRows] = useState([]);
  const [pricingEdits, setPricingEdits] = useState({});
  const [suspicious, setSuspicious] = useState([]);
  const [fraudScanModal, setFraudScanModal] = useState(null); // null | "confirm" | "loading" | {result}
  const [followupOrgs, setFollowupOrgs] = useState([]);
  const [boardToken, setBoardToken]     = useState(null);
  const [crmSearch, setCrmSearch]       = useState("");
  const [showExcluded, setShowExcluded] = useState(false);
  const [engagement, setEngagement]     = useState([]);
  const [engSearch, setEngSearch]       = useState("");
  const [feedbackRows, setFeedbackRows] = useState([]);
  const [feedbackLoaded, setFeedbackLoaded] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");

  const [tips, setTips] = useState([]);
  const [tipsLoaded, setTipsLoaded] = useState(false);
  const [newTipText, setNewTipText] = useState("");
  const [addingTip, setAddingTip] = useState(false);
  const [editingTipId, setEditingTipId] = useState(null);
  const [editingTipText, setEditingTipText] = useState("");

  // ── Referrals ──
  const [referrals, setReferrals] = useState([]);
  const [referralCommissions, setReferralCommissions] = useState([]);
  const [referralPayouts, setReferralPayouts] = useState([]);
  const [referralsLoaded, setReferralsLoaded] = useState(false);
  const [payoutActionId, setPayoutActionId] = useState(null);
  const [commissionRateInput, setCommissionRateInput] = useState("");
  const [savingRate, setSavingRate] = useState(false);

  // ── Business Managers ──
  const [bms, setBms] = useState([]);
  const [bmsLoaded, setBmsLoaded] = useState(false);
  const [bmModal, setBmModal] = useState(null); // null | { mode: "create"|"edit", bm?: {} }
  const [bmForm, setBmForm] = useState({
    name: "", email: "", phone: "", referralCode: "", commissionRate: "0.08",
    discountType: "NONE", discountValue: "", discountMaxAmount: "", discountEligiblePlans: "",
    discountActive: false, discountStartDate: "", discountEndDate: "",
  });
  const [bmSaving, setBmSaving] = useState(false);
  const [bmEarnings, setBmEarnings] = useState(null); // null | { bmId, data }
  const [bmDeleteTarget, setBmDeleteTarget] = useState(null);
  const [bmDeleting, setBmDeleting] = useState(false);

  // ── Custom Billing ──
  const [customBillingLoaded, setCustomBillingLoaded] = useState(false);
  const [customUnpaid, setCustomUnpaid] = useState([]);
  const [customEnableModal, setCustomEnableModal] = useState(null); // null | { orgId, orgName, existing? }
  const [customForm, setCustomForm] = useState({ monthlyPrice: "", planLabel: "", clientEmail: "", clientName: "", graceDays: "7", whatsappQuotaOverride: "" });
  const [customSaving, setCustomSaving] = useState(false);
  const [customMarkingPaid, setCustomMarkingPaid] = useState(null); // recordId being marked
  const [customSuspendTarget, setCustomSuspendTarget] = useState(null);
  const [customSuspending, setCustomSuspending] = useState(false);
  const [customOrgRecords, setCustomOrgRecords] = useState(null); // { orgId, orgName, records[] }
  const [customPayRef, setCustomPayRef] = useState(""); // payment reference input
  const [customDisableTarget, setCustomDisableTarget] = useState(null); // org to disable custom pricing for
  const [customDisabling, setCustomDisabling] = useState(false);

  // ── Hardware ──
  const [hardwareLoaded, setHardwareLoaded] = useState(false);
  const [hardwareDeployments, setHardwareDeployments] = useState([]);
  const [hwDeployModal, setHwDeployModal] = useState(null); // null | { orgId, orgName }
  const [hwDeployForm, setHwDeployForm] = useState({ assetType: "TABLET", deviceModel: "", serialNumber: "", agreedValue: "", initialDeposit: "", depositDate: "", deployedDate: new Date().toISOString().slice(0, 10), condition: "", notes: "" });
  const [hwDeploySaving, setHwDeploySaving] = useState(false);
  const [hwPaymentModal, setHwPaymentModal] = useState(null); // null | { deploymentId, orgName, assetType }
  const [hwPaymentForm, setHwPaymentForm] = useState({ amount: "", paymentDate: new Date().toISOString().slice(0, 10), note: "" });
  const [hwPaymentSaving, setHwPaymentSaving] = useState(false);
  const [hwDetailModal, setHwDetailModal] = useState(null); // null | deployment object
  const [hwPosTypeModal, setHwPosTypeModal] = useState(null); // null | { orgId, orgName, current }
  const [hwPosTypeSaving, setHwPosTypeSaving] = useState(false);
  const [hwOrgSearch, setHwOrgSearch] = useState("");

  const BUSINESS_TYPES = [
    { value: "Retail",        label: "🛍️ Retail / Shop" },
    { value: "Services",      label: "🔧 Services / Consulting" },
    { value: "Food",          label: "🍽️ Food & Dining" },
    { value: "Healthcare",    label: "💊 Healthcare / Clinic" },
    { value: "Technology",    label: "💻 Tech / Agency" },
    { value: "Construction",  label: "🏗️ Construction" },
    { value: "Education",     label: "📚 Education / Training" },
    { value: "Creative",      label: "🎨 Creative / Freelancer" },
    { value: "Import/Export", label: "🚢 Import & Export" },
    { value: "Other",         label: "📦 Other" },
  ];

  const saveBusinessType = async (orgId, businessType, source) => {
    try {
      await api.patch(`/api/superadmin/followup/organisations/${orgId}/business-type`, { businessType: businessType || null });
      if (source === "crm") {
        setFollowupOrgs(prev => prev.map(o => o.orgId === orgId ? { ...o, businessType } : o));
      } else {
        setEngagement(prev => prev.map(o => o.orgId === orgId ? { ...o, businessType } : o));
      }
    } catch { showToast("Failed to save business type.", "error"); }
  };
  const [sendingOutreach, setSendingOutreach] = useState(new Set());
  const [bulkOutreachLoading, setBulkOutreachLoading] = useState(false);
  const [loading, setLoading]   = useState(true);
  const [convFees, setConvFees]           = useState(null);
  const [convFeesLoaded, setConvFeesLoaded] = useState(false);
  const [convFeesLoading, setConvFeesLoading] = useState(false);

  const [inventoryResets, setInventoryResets] = useState([]);
  const [inventoryResetsLoaded, setInventoryResetsLoaded] = useState(false);
  const [inventoryResetsLoading, setInventoryResetsLoading] = useState(false);
  const [decidingResetId, setDecidingResetId] = useState(null);
  const [markingPaid, setMarkingPaid]     = useState(new Set());
  const [convFeeSearch, setConvFeeSearch] = useState("");
  const [convFeeDetail, setConvFeeDetail] = useState(null); // {orgId, orgName, date, orders, loading}

  // ── Fee Intelligence ──
  const [feeIntelRange, setFeeIntelRange] = useState({ range: "last30" });
  const [feeOverview, setFeeOverview] = useState(null);
  const [feeOrgs, setFeeOrgs] = useState(null);
  const [feeOrgsPage, setFeeOrgsPage] = useState(0);
  const [feeOrgsSort, setFeeOrgsSort] = useState("fees");
  const [feeTrends, setFeeTrends] = useState(null);
  const [feeExceptions, setFeeExceptions] = useState([]);
  const [feeRecommendations, setFeeRecommendations] = useState([]);
  const [feeIntelLoading, setFeeIntelLoading] = useState(false);
  const [feeOrgDetail, setFeeOrgDetail] = useState(null); // {orgId, orgName, data, loading}
  const [feeBackfillPreview, setFeeBackfillPreview] = useState(null); // {rows, loading}
  const [feeBackfillApplying, setFeeBackfillApplying] = useState(false);
  const [feeBackfillResult, setFeeBackfillResult] = useState(null);
  const [pendingNotifs, setPendingNotifs] = useState([]);
  const [confirmingNotif, setConfirmingNotif] = useState(null);
  const [savingPricing, setSavingPricing] = useState(false);
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [suspending, setSuspending]       = useState(false);
  const [billingExemptTarget, setBillingExemptTarget] = useState(null);
  const [settingBillingExempt, setSettingBillingExempt] = useState(false);
  const [foodOrderCleanupTarget, setFoodOrderCleanupTarget] = useState(null);
  const [feeSettingsTarget, setFeeSettingsTarget] = useState(null);
  const [savingFeeSettings, setSavingFeeSettings] = useState(false);
  const [deleteTarget, setDeleteTarget]   = useState(null);
  const [deleting, setDeleting]           = useState(false);
  const [currentOrgId, setCurrentOrgId]  = useState(null);
  const [orgSearch, setOrgSearch]        = useState("");
  const [orgStatusFilter, setOrgStatusFilter] = useState("ALL"); // ALL | ACTIVE | SUSPENDED
  const [toast, setToast] = useState({ visible: false, message: "", type: "info" });

  const showToast = (message, type = "success") => setToast({ visible: true, message, type });

  const fetchAll = () => {
    setLoading(true);
    api.get("/api/org").then(res => setCurrentOrgId(res.data.id ?? null)).catch(() => {});
    Promise.all([
      api.get("/api/superadmin/dashboard"),
      api.get("/api/superadmin/organisations"),
      api.get("/api/superadmin/billing/pricing").catch(() => ({ data: [] })),
      api.get("/api/superadmin/suspicious-registrations").catch(() => ({ data: [] })),
      api.get("/api/superadmin/followup/list").catch(() => ({ data: [] })),
      api.get("/api/superadmin/followup/board-token").catch(() => ({ data: {} })),
      api.get("/api/superadmin/engagement").catch(() => ({ data: [] })),
    ])
      .then(([dashRes, orgsRes, pricingRes, suspiciousRes, followupRes, boardRes, engRes]) => {
        setDashboard(dashRes.data);
        setOrgs(orgsRes.data.content ?? orgsRes.data ?? []);
        const rows = pricingRes.data ?? [];
        setPricingRows(rows);
        const edits = {};
        rows.forEach(r => { edits[`${r.country}-${r.plan}`] = String(r.amount); });
        setPricingEdits(edits);
        setSuspicious(suspiciousRes.data ?? []);
        setFollowupOrgs(followupRes.data ?? []);
        setBoardToken(boardRes.data?.boardToken ?? null);
        setEngagement(engRes.data ?? []);
      })
      .catch(() => showToast("Failed to load platform data", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  useEffect(() => {
    if (tab === "tips" && !tipsLoaded) {
      api.get("/api/superadmin/tips")
        .then(res => { setTips(res.data); setTipsLoaded(true); })
        .catch(() => {});
    }
    if (tab === "bms" && !bmsLoaded) {
      api.get("/api/superadmin/business-managers")
        .then(res => { setBms(res.data); setBmsLoaded(true); })
        .catch(() => {});
    }
    if (tab === "referrals" && !referralsLoaded) {
      Promise.all([
        api.get("/api/superadmin/referrals"),
        api.get("/api/superadmin/referrals/commissions"),
        api.get("/api/superadmin/referrals/payouts"),
        api.get("/api/superadmin/settings"),
      ]).then(([rRes, cRes, pRes, sRes]) => {
        setReferrals(rRes.data ?? []);
        setReferralCommissions(cRes.data ?? []);
        setReferralPayouts(pRes.data ?? []);
        const rate = sRes.data?.referral_commission_rate;
        if (rate) setCommissionRateInput(String(parseFloat(rate) * 100));
        setReferralsLoaded(true);
      }).catch(() => {});
    }
    if (tab === "custom-billing" && !customBillingLoaded) {
      api.get("/api/superadmin/custom-pricing/unpaid")
        .then(res => { setCustomUnpaid(res.data ?? []); setCustomBillingLoaded(true); })
        .catch(() => {});
    }
    if (tab === "hardware" && !hardwareLoaded) {
      api.get("/api/superadmin/hardware")
        .then(res => { setHardwareDeployments(res.data ?? []); setHardwareLoaded(true); })
        .catch(() => {});
    }
    if (tab === "conv-fees" && !convFeesLoaded) {
      setConvFeesLoading(true);
      Promise.all([
        api.get("/api/superadmin/convenience-fees"),
        api.get("/api/superadmin/fee-notifications"),
      ])
        .then(([feesRes, notifRes]) => {
          setConvFees(feesRes.data);
          setPendingNotifs(notifRes.data);
          setConvFeesLoaded(true);
        })
        .catch(() => showToast("Failed to load convenience fee data.", "error"))
        .finally(() => setConvFeesLoading(false));
    }
    if (tab === "inventory-resets" && !inventoryResetsLoaded) {
      setInventoryResetsLoading(true);
      api.get("/api/ingredients/reset-requests/pending")
        .then(res => { setInventoryResets(res.data ?? []); setInventoryResetsLoaded(true); })
        .catch(() => showToast("Failed to load inventory reset requests.", "error"))
        .finally(() => setInventoryResetsLoading(false));
    }
    if (tab === "feedback" && !feedbackLoaded) {
      setFeedbackLoading(true);
      setFeedbackError("");
      api.get("/api/user-experience/2027/feedback")
        .then(res => setFeedbackRows(Array.isArray(res.data) ? res.data : []))
        .catch(err => setFeedbackError(err.response?.data?.message || "Could not load user feedback."))
        .finally(() => {
          setFeedbackLoaded(true);
          setFeedbackLoading(false);
        });
    }
  }, [tab, tipsLoaded, bmsLoaded, referralsLoaded, customBillingLoaded, hardwareLoaded, feedbackLoaded]);

  const feeRangeQuery = (r) => r.range === "custom" ? `range=custom&from=${r.from}&to=${r.to}` : `range=${r.range}`;

  useEffect(() => {
    if (tab !== "fee-intel") return;
    setFeeIntelLoading(true);
    const rq = feeRangeQuery(feeIntelRange);
    Promise.all([
      api.get(`/api/superadmin/fee-intelligence/overview?${rq}`),
      api.get(`/api/superadmin/fee-intelligence/organisations?${rq}&sort=${feeOrgsSort}&page=${feeOrgsPage}&size=20`),
      api.get(`/api/superadmin/fee-intelligence/trends?${rq}`),
      api.get(`/api/superadmin/fee-intelligence/exceptions?${rq}`),
      api.get(`/api/superadmin/fee-intelligence/recommendations?${rq}`),
    ]).then(([ovRes, orgsRes, trendsRes, excRes, recRes]) => {
      setFeeOverview(ovRes.data);
      setFeeOrgs(orgsRes.data);
      setFeeTrends(trendsRes.data);
      setFeeExceptions(excRes.data ?? []);
      setFeeRecommendations(recRes.data ?? []);
    }).catch(() => showToast("Failed to load fee intelligence data.", "error"))
      .finally(() => setFeeIntelLoading(false));
  }, [tab, feeIntelRange, feeOrgsSort, feeOrgsPage]);

  const openFeeOrgDetail = (orgId, orgName) => {
    setFeeOrgDetail({ orgId, orgName, data: null, loading: true });
    api.get(`/api/superadmin/fee-intelligence/organisations/${orgId}?${feeRangeQuery(feeIntelRange)}`)
      .then(res => setFeeOrgDetail(prev => prev && ({ ...prev, data: res.data, loading: false })))
      .catch(() => setFeeOrgDetail(prev => prev && ({ ...prev, loading: false })));
  };

  const dismissFeeRecommendation = async (key) => {
    try {
      await api.post(`/api/superadmin/fee-intelligence/recommendations/${encodeURIComponent(key)}/dismiss`, { reason: "" });
      setFeeRecommendations(prev => prev.map(r => r.key === key ? { ...r, dismissed: true } : r));
    } catch { showToast("Failed to dismiss recommendation.", "error"); }
  };

  const previewFeeBackfill = async () => {
    setFeeBackfillPreview({ rows: null, loading: true });
    setFeeBackfillResult(null);
    try {
      const res = await api.get("/api/superadmin/fee-intelligence/backfill/preview?range=today");
      setFeeBackfillPreview({ rows: res.data, loading: false });
    } catch (err) {
      setFeeBackfillPreview(null);
      showToast(err.response?.data?.message || "Failed to load backfill preview.", "error");
    }
  };

  const applyFeeBackfill = async () => {
    setFeeBackfillApplying(true);
    try {
      const res = await api.post("/api/superadmin/fee-intelligence/backfill/apply?range=today");
      setFeeBackfillResult(res.data);
      setFeeBackfillPreview(null);
      showToast(`Backfilled ${res.data.ordersUpdated} orders, added ₦${Number(res.data.totalFeeAdded).toLocaleString("en", { minimumFractionDigits: 2 })} in fees.`);
      setFeeIntelRange(r => ({ ...r }));
    } catch (err) {
      showToast(err.response?.data?.message || "Backfill failed.", "error");
    } finally {
      setFeeBackfillApplying(false);
    }
  };

  if (!isPlatformAdmin) return <Navigate to="/dashboard" replace />;

  // ── Actions ─────────────────────────────────────────────────────────────────
  const changePlan = async (orgId, plan) => {
    try {
      await api.put(`/api/superadmin/organisations/${orgId}/plan`, { plan });
      setOrgs(prev => prev.map(o => o.id === orgId ? { ...o, plan } : o));
      showToast(`Plan updated to ${PLAN_LABEL[plan] ?? plan}`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update plan.", "error");
    }
  };

  const doSuspend = async (reason) => {
    setSuspending(true);
    try {
      await api.post(`/api/superadmin/organisations/${suspendTarget.id}/suspend`, { reason });
      setOrgs(prev => prev.map(o => o.id === suspendTarget.id ? { ...o, suspended: true } : o));
      showToast(`${suspendTarget.name} suspended`);
      setSuspendTarget(null);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to suspend.", "error");
    } finally { setSuspending(false); }
  };

  const doUnsuspend = async (org) => {
    try {
      await api.post(`/api/superadmin/organisations/${org.id}/unsuspend`);
      setOrgs(prev => prev.map(o => o.id === org.id ? { ...o, suspended: false } : o));
      showToast(`${org.name} restored`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to restore.", "error");
    }
  };

  const doSetBillingExempt = async (note, durationMonths) => {
    setSettingBillingExempt(true);
    try {
      const res = await api.post(`/api/superadmin/organisations/${billingExemptTarget.id}/billing-exempt`, { exempt: true, note, durationMonths });
      setOrgs(prev => prev.map(o => o.id === billingExemptTarget.id
        ? { ...o, billingExempt: true, billingExemptNote: note, billingExemptUntil: res.data.billingExemptUntil }
        : o));
      showToast(`${billingExemptTarget.name} exempted from billing`);
      setBillingExemptTarget(null);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to set billing exemption.", "error");
    } finally { setSettingBillingExempt(false); }
  };

  const doRemoveBillingExempt = async (org) => {
    try {
      await api.post(`/api/superadmin/organisations/${org.id}/billing-exempt`, { exempt: false });
      setOrgs(prev => prev.map(o => o.id === org.id ? { ...o, billingExempt: false, billingExemptNote: null, billingExemptUntil: null } : o));
      showToast(`${org.name} billing exemption removed`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to remove billing exemption.", "error");
    }
  };

  const doToggleTestOrg = async (org) => {
    const next = !org.testOrg;
    try {
      await api.post(`/api/superadmin/organisations/${org.id}/test-org`, { testOrg: next });
      setOrgs(prev => prev.map(o => o.id === org.id ? { ...o, testOrg: next } : o));
      showToast(`${org.name} ${next ? "marked" : "unmarked"} as test org`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update test org flag.", "error");
    }
  };

  const doToggleWhatsappDisabled = async (org) => {
    const next = !org.whatsappDisabled;
    try {
      await api.post(`/api/superadmin/organisations/${org.id}/whatsapp-disabled`, { whatsappDisabled: next });
      setOrgs(prev => prev.map(o => o.id === org.id ? { ...o, whatsappDisabled: next } : o));
      showToast(`WhatsApp ${next ? "disabled" : "re-enabled"} for ${org.name}`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update WhatsApp setting.", "error");
    }
  };

  const doToggleSubsidiariesEnabled = async (org) => {
    const next = !org.subsidiariesEnabled;
    try {
      await api.post(`/api/superadmin/organisations/${org.id}/subsidiaries-enabled`, { subsidiariesEnabled: next });
      setOrgs(prev => prev.map(o => o.id === org.id ? { ...o, subsidiariesEnabled: next } : o));
      showToast(`Subsidiaries ${next ? "enabled" : "disabled"} for ${org.name}`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update Subsidiaries setting.", "error");
    }
  };

  const doUpdateFeeSettings = async (payload) => {
    setSavingFeeSettings(true);
    try {
      const res = await api.put(`/api/superadmin/organisations/${feeSettingsTarget.id}/convenience-fee-settings`, payload);
      setOrgs(prev => prev.map(o => o.id === feeSettingsTarget.id ? res.data : o));
      showToast(`Fee settings updated for ${feeSettingsTarget.name}`);
      setFeeSettingsTarget(null);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update fee settings.", "error");
    } finally { setSavingFeeSettings(false); }
  };

  const doGenerateApiKey = async (org) => {
    const appName = window.prompt(
      org.hasExternalInvoiceApiKey
        ? `Rotating the key invalidates the old one. External app name (currently "${org.externalAppName || ""}"):`
        : "External app name (e.g. Unyimi):",
      org.externalAppName || ""
    );
    if (appName === null) return; // cancelled
    try {
      const res = await api.post(`/api/superadmin/organisations/${org.id}/external-invoice-api-key`, {
        appName: appName || null,
        rotate: org.hasExternalInvoiceApiKey,
      });
      setOrgs(prev => prev.map(o => o.id === org.id
        ? { ...o, hasExternalInvoiceApiKey: true, externalAppName: res.data.appName }
        : o));
      await navigator.clipboard.writeText(res.data.apiKey);
      showToast(`API key for ${org.name} copied to clipboard — save it now, it won't be shown again.`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to generate API key.", "error");
    }
  };

  const doTestExternalInvoiceWebhook = async (org) => {
    setTestingWebhookOrgId(org.id);
    try {
      const res = await api.post(`/api/superadmin/organisations/${org.id}/test-external-invoice-webhook`);
      showToast(res.data.message, res.data.success ? "success" : "error");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to test webhook.", "error");
    } finally {
      setTestingWebhookOrgId(null);
    }
  };

  const doGenerateCarWashApiKey = async (org) => {
    if (org.hasCarWashApiKey && !window.confirm(
      `Rotating invalidates the old expense/WhatsApp key for ${org.name}. Continue?`
    )) return;
    try {
      const res = await api.post(`/api/superadmin/organisations/${org.id}/car-wash-api-key`, {
        rotate: org.hasCarWashApiKey,
      });
      setOrgs(prev => prev.map(o => o.id === org.id ? { ...o, hasCarWashApiKey: true } : o));
      await navigator.clipboard.writeText(res.data.apiKey);
      showToast(`Expense/WhatsApp key for ${org.name} copied to clipboard — save it now, it won't be shown again.`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to generate expense/WhatsApp key.", "error");
    }
  };

  const doDecideInventoryReset = async (request, approve) => {
    if (approve && !window.confirm(
      `This permanently deletes ${request.movementCount} movements and ${request.receiptCount} receipts, ` +
      `and zeroes ${request.ingredientCount} ingredients' stock for ${request.orgName}. This cannot be undone. Continue?`
    )) return;
    const note = window.prompt(approve ? "Note for this approval (optional):" : "Reason for rejecting (optional):") ?? undefined;
    setDecidingResetId(request.id);
    try {
      await api.post(`/api/ingredients/reset-requests/${request.id}/${approve ? "approve" : "reject"}`, { note });
      setInventoryResets(prev => prev.filter(r => r.id !== request.id));
      showToast(approve
        ? `Fresh start executed for ${request.orgName}.`
        : `Fresh-start request for ${request.orgName} rejected.`);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to process the request.", "error");
    } finally {
      setDecidingResetId(null);
    }
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/api/superadmin/organisations/${deleteTarget.id}`);
      setOrgs(prev => prev.filter(o => o.id !== deleteTarget.id));
      showToast(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete.", "error");
    } finally { setDeleting(false); }
  };

  const savePricingRow = async (row) => {
    const key = `${row.country}-${row.plan}`;
    const newAmount = pricingEdits[key];
    if (!newAmount || isNaN(Number(newAmount))) return;
    setSavingPricing(true);
    try {
      await api.put("/api/superadmin/billing/pricing", {
        country: row.country, plan: row.plan,
        amount: Number(newAmount), currency: row.currency,
      });
      showToast(`${row.country} ${row.plan} pricing updated`);
    } catch {
      showToast("Failed to save pricing", "error");
    } finally { setSavingPricing(false); }
  };

  // ── Derived chart data ───────────────────────────────────────────────────────
  const planChartData = dashboard ? PLANS.map(p => ({
    name: PLAN_LABEL[p],
    value: { FREE: dashboard.freeOrgs, STARTER: dashboard.starterOrgs, GROWTH: dashboard.growthOrgs, PRO: dashboard.proOrgs, ACCOUNTANT_PRO: dashboard.accountantProOrgs }[p] ?? 0,
    fill: PLAN_COLORS[p],
  })) : [];

  const countryChartData = (dashboard?.countryDistribution ?? []).map(c => ({
    name: `${COUNTRY_FLAG[c.country] ?? "🌍"} ${COUNTRY_NAME[c.country] ?? c.country}`,
    value: c.count,
    fill: { NG: "#10b981", GH: "#3b82f6", ZA: "#f59e0b" }[c.country] ?? "#94a3b8",
  }));

  const feedbackSummary = (() => {
    const total = feedbackRows.length;
    const totalRating = feedbackRows.reduce((sum, row) => sum + Number(row.rating || 0), 0);
    const byRating = feedbackRows.reduce((counts, row) => {
      const rating = Number(row.rating);
      if (rating >= 1 && rating <= 5) counts[rating] += 1;
      return counts;
    }, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
    return {
      total,
      average: total ? totalRating / total : 0,
      fiveStar: byRating[5],
      byRating,
    };
  })();

  const donutData = dashboard ? [
    { name: "Active",    value: dashboard.activeOrganisations,    fill: "#10b981" },
    { name: "Suspended", value: dashboard.suspendedOrganisations, fill: "#f43f5e" },
  ] : [];

  const filteredOrgs = useMemo(() => {
    const q = orgSearch.toLowerCase();
    return orgs.filter(o => {
      if (orgStatusFilter === "ACTIVE" && o.suspended) return false;
      if (orgStatusFilter === "SUSPENDED" && !o.suspended) return false;
      if (!q) return true;
      return o.name?.toLowerCase().includes(q) ||
        o.email?.toLowerCase().includes(q) ||
        o.ownerPhone?.includes(q);
    });
  }, [orgs, orgSearch, orgStatusFilter]);

  const followUp = dashboard?.followUpList ?? [];
  const highCount = followUp.filter(f => f.priority === "HIGH").length;

  // ── Fraud Scan Modal ─────────────────────────────────────────────────────────
  const runFraudScan = async () => {
    setFraudScanModal("loading");
    try {
      const res = await api.post("/api/superadmin/fraud-scan");
      const fresh = await api.get("/api/superadmin/suspicious-registrations");
      setSuspicious(fresh.data ?? []);
      setFraudScanModal(res.data);
    } catch {
      setFraudScanModal(null);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Fraud Scan Modal */}
      {fraudScanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-slate-700 overflow-hidden">
            {fraudScanModal === "confirm" && (
              <>
                <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700 flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/40">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">Run Fraud Scan</h2>
                    <p className="text-xs text-slate-400 mt-0.5">This will scan all existing accounts</p>
                  </div>
                </div>
                <div className="px-6 py-5 space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-300">The scan will check every organisation for:</p>
                  <ul className="space-y-2">
                    {[
                      ["Duplicate phone numbers", "Same phone used across multiple accounts"],
                      ["Email local-part match", "e.g. name@gmail.com vs name@yahoo.com"],
                      ["Similar org names", "Names ≥75% identical (Levenshtein similarity)"],
                    ].map(([title, desc]) => (
                      <li key={title} className="flex items-start gap-2.5">
                        <span className="mt-0.5 w-4 h-4 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">!</span>
                        <div>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{title}</p>
                          <p className="text-xs text-slate-400">{desc}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-3 py-2 rounded-lg">
                    Newly matched accounts will be automatically suspended and an alert sent to support@lumitechsystems.com.
                  </p>
                </div>
                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-2">
                  <button onClick={() => setFraudScanModal(null)} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition">Cancel</button>
                  <button onClick={runFraudScan} className="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition">Run Scan</button>
                </div>
              </>
            )}

            {fraudScanModal === "loading" && (
              <div className="px-6 py-12 text-center">
                <div className="w-10 h-10 border-4 border-rose-200 border-t-rose-600 rounded-full animate-spin mx-auto mb-4" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Scanning all accounts…</p>
                <p className="text-xs text-slate-400 mt-1">This may take a few seconds</p>
              </div>
            )}

            {fraudScanModal && typeof fraudScanModal === "object" && (
              <>
                <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700 flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
                    <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">Scan Complete</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Results are shown below</p>
                  </div>
                </div>
                <div className="px-6 py-5 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Scanned", value: fraudScanModal.orgsScanned, color: "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300" },
                      { label: "Newly Flagged", value: fraudScanModal.orgsFlagged, color: fraudScanModal.orgsFlagged > 0 ? "bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300" : "bg-slate-50 dark:bg-slate-700/40 text-slate-500" },
                      { label: "Already Flagged", value: fraudScanModal.alreadyFlagged ?? 0, color: "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300" },
                    ].map(s => (
                      <div key={s.label} className={`rounded-xl p-3 text-center ${s.color}`}>
                        <p className="text-2xl font-bold">{s.value}</p>
                        <p className="text-[11px] font-medium mt-0.5">{s.label}</p>
                      </div>
                    ))}
                  </div>
                  {fraudScanModal.orgsFlagged > 0 ? (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Newly suspended</p>
                      <ul className="space-y-1">
                        {fraudScanModal.flaggedOrgNames?.map((name, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
                            {name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400 text-center">
                      {(fraudScanModal.alreadyFlagged ?? 0) > 0
                        ? `No new accounts flagged — ${fraudScanModal.alreadyFlagged} already flagged from a previous scan.`
                        : "No suspicious accounts detected."}
                    </p>
                  )}
                </div>
                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-700 flex justify-end">
                  <button onClick={() => setFraudScanModal(null)} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition">Done</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-blue-600" />
            Platform Admin
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">LumiLedger — {dashboard?.totalOrganisations ?? "…"} organisations</p>
        </div>
        <button
          onClick={fetchAll}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Tab navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Dropdown selector — visible on all sizes */}
        <div className="relative w-full sm:w-56">
          <select
            value={tab}
            onChange={e => setTab(e.target.value)}
            className="w-full appearance-none pl-4 pr-10 py-2.5 text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white shadow-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {TABS.map(t => (
              <option key={t.id} value={t.id}>
                {t.label}{t.id === "followup" && highCount > 0 ? ` (${highCount})` : ""}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>

        {/* Scrollable pill strip — hidden on small screens */}
        <div className="hidden lg:block flex-1 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl w-max">
            {TABS.map(t => {
              const Icon = t.icon;
              const isActive = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                >
                  <Icon size={13} />
                  {t.label}
                  {t.id === "followup" && highCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {highCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── OVERVIEW TAB ─────────────────────────────────────────────────────── */}
      {tab === "overview" && (
        <div className="space-y-6">
          {/* Stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-4">
            <StatCard label="Total Orgs"     value={dashboard?.totalOrganisations}  icon={Building2}   color="bg-gradient-to-br from-blue-600 to-indigo-600" />
            <StatCard label="Active"         value={dashboard?.activeOrganisations} icon={CheckCircle} color="bg-gradient-to-br from-emerald-500 to-teal-500" />
            <StatCard label="Suspended"      value={dashboard?.suspendedOrganisations} icon={XCircle} color="bg-gradient-to-br from-rose-500 to-pink-500" />
            <StatCard label="Total Users"    value={dashboard?.totalUsers}          icon={Users}       color="bg-gradient-to-br from-violet-500 to-purple-600" />
            <StatCard label="Total Invoices" value={dashboard?.totalInvoices}       icon={FileText}    color="bg-gradient-to-br from-amber-500 to-orange-500" sub={`+${dashboard?.invoicesThisMonth ?? 0} this month`} />
            <StatCard label="New This Week"  value={dashboard?.newOrgsThisWeek}     icon={TrendingUp}  color="bg-gradient-to-br from-sky-500 to-cyan-500" />
            <StatCard label="New This Month" value={dashboard?.newOrgsThisMonth}    icon={Bell}        color="bg-gradient-to-br from-pink-500 to-rose-500" />
            <StatCard label="Active Orgs (30d)" value={dashboard?.activeOrgsThisMonth} icon={Activity} color="bg-gradient-to-br from-teal-500 to-emerald-600" sub="created ≥1 invoice" />
          </div>

          {/* Documentation portal card */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white text-sm">Help & Documentation Portal</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {window.location.origin}/docs — share with users so they can self-serve
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:ml-auto shrink-0 flex-wrap">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.origin + "/docs");
                  showToast("Docs link copied to clipboard");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition"
              >
                <Copy size={12} /> Copy Link
              </button>
              <button
                onClick={() => window.open("/docs", "_blank", "noopener,noreferrer")}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition"
              >
                <ExternalLink size={12} /> Open Docs
              </button>
            </div>
          </div>

          {/* Activity charts — registration + invoice trends */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Daily Registrations — Last 30 Days" loading={loading}>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={dashboard?.dailyRegistrations ?? []} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Area type="monotone" dataKey="count" name="Sign-ups" stroke="#3b82f6" strokeWidth={2} fill="url(#regGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Invoice Activity — Last 30 Days" loading={loading}>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={dashboard?.dailyInvoices ?? []} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="invGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Area type="monotone" dataKey="count" name="Invoices created" stroke="#10b981" strokeWidth={2} fill="url(#invGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Plan + Country + Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ChartCard title="Plan Distribution" loading={loading}>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={planChartData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Bar dataKey="value" name="Orgs" radius={[6, 6, 0, 0]}>
                    {planChartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Country Breakdown" loading={loading}>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={countryChartData} cx="50%" cy="44%" innerRadius={44} outerRadius={68} paddingAngle={3} dataKey="value">
                    {countryChartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Org Status" loading={loading}>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={donutData} cx="50%" cy="44%" innerRadius={44} outerRadius={68} paddingAngle={3} dataKey="value">
                    {donutData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Monthly signup trend */}
          <ChartCard title="Monthly Sign-ups — Last 6 Months" loading={loading}>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={dashboard?.signupsByMonth ?? []} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="signupGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Area type="monotone" dataKey="count" name="Sign-ups" stroke="#6366f1" strokeWidth={2} fill="url(#signupGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Recent registrations */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Recent Registrations</h2>
              <span className="ml-auto text-xs text-slate-400 bg-slate-100 dark:bg-slate-700 px-2.5 py-0.5 rounded-full">Last 10</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/50">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Organisation</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Country</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Joined</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Plan</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell">Trial</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Users</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Invoices</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {loading ? (
                    <tr><td colSpan={7} className="px-6 py-10 text-center"><Spinner /></td></tr>
                  ) : (dashboard?.recentRegistrations ?? []).map(org => {
                    const trial = trialStatus(org.trialEndsAt, org.suspended);
                    return (
                    <tr key={org.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                            {org.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white text-xs">{org.name}</p>
                            {org.email && <p className="text-xs text-slate-400">{org.email}</p>}
                            {org.ownerPhone && <p className="text-xs text-slate-400">{org.ownerPhone}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 hidden sm:table-cell">
                        {COUNTRY_FLAG[org.country] ?? "🌍"} {COUNTRY_NAME[org.country] ?? org.country ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{fmtDate(org.createdAt)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${PLAN_STYLE[org.plan] ?? PLAN_STYLE.FREE}`}>
                          {PLAN_LABEL[org.plan] ?? "Free"}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        {trial ? (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${trial.color}`}>
                            {trial.label}
                          </span>
                        ) : <span className="text-xs text-slate-300 dark:text-slate-600">—</span>}
                      </td>
                      <td className="px-4 py-3 text-center text-xs text-slate-600 dark:text-slate-300">{org.userCount}</td>
                      <td className="px-4 py-3 text-center text-xs">
                        <span className={org.invoiceCount === 0 ? "text-rose-500 font-semibold" : "text-slate-600 dark:text-slate-300"}>
                          {org.invoiceCount}
                        </span>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── FEEDBACK TAB ────────────────────────────────────────────────────── */}
      {tab === "feedback" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">2027 experience feedback</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ratings and comments shared by LumiLedger users.</p>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackLoaded(false)}
              disabled={feedbackLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RefreshCw size={13} className={feedbackLoading ? "animate-spin" : ""} />
              Refresh ratings
            </button>
          </div>

          {feedbackError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              {feedbackError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Responses</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">{feedbackSummary.total}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Average rating</p>
              <div className="mt-2 flex items-center gap-2">
                <p className="text-2xl font-semibold text-slate-900 dark:text-white">{feedbackSummary.total ? feedbackSummary.average.toFixed(1) : "—"}</p>
                {feedbackSummary.total > 0 && <span className="text-sm text-slate-400">/ 5</span>}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">5-star ratings</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">{feedbackSummary.fiveStar}</p>
            </div>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800 sm:p-5">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Rating distribution</h3>
            <div className="mt-4 max-w-xl space-y-3">
              {[5, 4, 3, 2, 1].map(stars => {
                const count = feedbackSummary.byRating[stars];
                const percent = feedbackSummary.total ? (count / feedbackSummary.total) * 100 : 0;
                return (
                  <div key={stars} className="grid grid-cols-[52px_1fr_34px] items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                      {stars} <Star size={12} className="fill-amber-400 text-amber-400" />
                    </span>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                      <div className="h-full rounded-full bg-amber-400 transition-[width]" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">{count}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
            <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-700 sm:px-5">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Recent responses</h3>
            </div>
            {feedbackLoading ? (
              <div className="flex min-h-36 items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                <Spinner size={4} /> Loading feedback…
              </div>
            ) : feedbackRows.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <Star className="mx-auto h-6 w-6 text-slate-300 dark:text-slate-600" />
                <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">No ratings yet</p>
                <p className="mt-1 text-xs text-slate-400">User feedback will appear here after it is submitted.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {feedbackRows.map(row => (
                  <article key={row.id} className="px-4 py-4 sm:px-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{row.organisationName || "Personal account"}</p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{row.username}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5" aria-label={`${row.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star key={star} size={15} className={star <= Number(row.rating) ? "fill-amber-400 text-amber-400" : "text-slate-200 dark:text-slate-600"} />
                        ))}
                        <span className="ml-1.5 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">{row.rating}/5</span>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700 dark:text-slate-300">
                      {row.comment || <span className="italic text-slate-400">No written comment</span>}
                    </p>
                    <p className="mt-3 text-[11px] text-slate-400">
                      {row.createdAt ? new Date(row.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "Date unavailable"}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ── FOLLOW-UP TAB ────────────────────────────────────────────────────── */}
      {tab === "followup" && (
        <div className="space-y-4">
          <div className="flex items-start gap-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/50 rounded-2xl">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">Traction alert — {followUp.length} organisations need follow-up</p>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                These businesses signed up but aren't getting full value. A personal outreach significantly improves activation.
              </p>
            </div>
          </div>

          {/* Priority summary pills */}
          <div className="flex gap-3 flex-wrap">
            {[
              { label: "HIGH — Never used", count: followUp.filter(f => f.priority === "HIGH").length,   color: "bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-700" },
              { label: "MEDIUM — Low engagement", count: followUp.filter(f => f.priority === "MEDIUM").length, color: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700" },
              { label: "LOW — Gone cold",  count: followUp.filter(f => f.priority === "LOW").length,    color: "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600" },
            ].map(p => (
              <div key={p.label} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${p.color}`}>
                <span className="text-base font-bold">{p.count}</span> {p.label}
              </div>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Spinner size={8} /></div>
          ) : followUp.length === 0 ? (
            <div className="text-center py-20 text-slate-400 dark:text-slate-500 text-sm">
              <CheckCircle className="w-10 h-10 mx-auto mb-3 text-emerald-400" />
              All organisations are active — great traction!
            </div>
          ) : (
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                      <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Organisation</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Country</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Priority</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell">Reason</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Invoices</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Days old</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Plan</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {followUp.map(org => (
                      <tr key={org.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0 ${org.priority === "HIGH" ? "bg-gradient-to-br from-rose-500 to-pink-600" : org.priority === "MEDIUM" ? "bg-gradient-to-br from-amber-500 to-orange-500" : "bg-gradient-to-br from-slate-400 to-slate-500"}`}>
                              {org.name?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white">{org.name}</p>
                              {org.email && <p className="text-xs text-slate-400">{org.email}</p>}
                              {org.ownerPhone && <p className="text-xs text-slate-400">{org.ownerPhone}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-500 dark:text-slate-400 hidden sm:table-cell">
                          {COUNTRY_FLAG[org.country] ?? "🌍"} {COUNTRY_NAME[org.country] ?? org.country ?? "—"}
                        </td>
                        <td className="px-4 py-4"><PriorityBadge priority={org.priority} /></td>
                        <td className="px-4 py-4 text-xs text-slate-500 dark:text-slate-400 max-w-xs hidden md:table-cell">{org.reason}</td>
                        <td className="px-4 py-4 text-center">
                          <span className={`text-sm font-bold ${org.invoiceCount === 0 ? "text-rose-500" : "text-slate-700 dark:text-slate-200"}`}>
                            {org.invoiceCount}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400">{org.daysSinceRegistration}d</td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${PLAN_STYLE[org.plan] ?? PLAN_STYLE.FREE}`}>
                            {PLAN_LABEL[org.plan] ?? "Free"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-1.5 justify-end flex-wrap">
                            {org.email && (
                              <a
                                href={`mailto:${org.email}?subject=Your%20LumiLedger%20account&body=Hi%2C%0A%0AJust%20checking%20in%20on%20your%20LumiLedger%20account%20for%20${encodeURIComponent(org.name)}.%20Can%20we%20help%20you%20get%20started%3F%0A%0ABest%2C%0AThe%20LumiLedger%20Team`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg hover:bg-blue-100 transition"
                              >
                                <Mail size={12} /> Email
                              </a>
                            )}
                            {org.ownerPhone && (
                              <a
                                href={`https://wa.me/${org.ownerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi! Just checking in on your LumiLedger account for ${org.name}. Can we help you get set up?`)}`}
                                target="_blank" rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 rounded-lg hover:bg-emerald-100 transition"
                              >
                                <PhoneCall size={12} /> WhatsApp
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── ORGANISATIONS TAB ────────────────────────────────────────────────── */}
      {tab === "organisations" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email, phone…"
                value={orgSearch}
                onChange={e => setOrgSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
              />
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
              {[
                { key: "ALL", label: "All" },
                { key: "ACTIVE", label: "Active" },
                { key: "SUSPENDED", label: "Suspended" },
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setOrgStatusFilter(f.key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    orgStatusFilter === f.key
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              {filteredOrgs.length} / {orgs.length}
            </span>
          </div>

          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-20"><Spinner size={8} /></div>
            ) : filteredOrgs.length === 0 ? (
              <div className="text-center py-20 text-slate-400 dark:text-slate-500 text-sm">No organisations match your search.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/50">
                      <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Organisation</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Country</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Joined</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Plan</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell">Users</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden lg:table-cell">Clients</th>
                      <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden lg:table-cell">Invoices</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {filteredOrgs.map(org => (
                      <OrgRow
                        key={org.id}
                        org={org}
                        isOwnOrg={currentOrgId && org.id === currentOrgId}
                        onSuspend={setSuspendTarget}
                        onUnsuspend={doUnsuspend}
                        onDelete={setDeleteTarget}
                        onPlanChange={changePlan}
                        onBillingExempt={setBillingExemptTarget}
                        onRemoveBillingExempt={doRemoveBillingExempt}
                        onToggleTestOrg={doToggleTestOrg}
                        onToggleWhatsappDisabled={doToggleWhatsappDisabled}
                        onToggleSubsidiariesEnabled={doToggleSubsidiariesEnabled}
                        onWipeFoodOrders={setFoodOrderCleanupTarget}
                        onFeeSettings={setFeeSettingsTarget}
                        onGenerateApiKey={doGenerateApiKey}
                        onTestWebhook={doTestExternalInvoiceWebhook}
                        testingWebhookOrgId={testingWebhookOrgId}
                        onGenerateCarWashApiKey={doGenerateCarWashApiKey}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── ENGAGEMENT TAB ──────────────────────────────────────────────────── */}
      {tab === "engagement" && (() => {
        const engFiltered = engagement.filter(o => {
          const q = engSearch.toLowerCase();
          return !q || o.orgName?.toLowerCase().includes(q) || o.orgEmail?.toLowerCase().includes(q);
        });
        const contactedCount = engagement.filter(o => o.outreachSentAt).length;
        const qualifyingCount = engagement.filter(o =>
          o.createdFirstInvoice && !o.suspended && !o.fraudFlagged && !o.outreachSentAt
        ).length;

        const handleSendOutreach = async (orgId) => {
          setSendingOutreach(prev => new Set([...prev, orgId]));
          try {
            const res = await api.post(`/api/superadmin/outreach/${orgId}`);
            setEngagement(prev => prev.map(o => o.orgId === orgId
              ? { ...o, outreachSentAt: new Date().toISOString(), outreachChannels: res.data.channels?.join(",") }
              : o
            ));
            showToast(`Outreach sent to ${res.data.orgName} via ${res.data.channels?.join(" + ")}`);
          } catch (err) {
            showToast(err.response?.data?.message ?? "Failed to send outreach");
          } finally {
            setSendingOutreach(prev => { const s = new Set(prev); s.delete(orgId); return s; });
          }
        };

        const handleBulkOutreach = async () => {
          setBulkOutreachLoading(true);
          try {
            const res = await api.post("/api/superadmin/outreach/all");
            const results = res.data ?? [];
            const now = new Date().toISOString();
            setEngagement(prev => prev.map(o => {
              const hit = results.find(r => r.orgId === o.orgId);
              return hit ? { ...o, outreachSentAt: now, outreachChannels: hit.channels?.join(",") } : o;
            }));
            showToast(`Outreach sent to ${results.length} organisation${results.length === 1 ? "" : "s"}`);
          } catch {
            showToast("Bulk outreach failed — check server logs");
          } finally {
            setBulkOutreachLoading(false);
          }
        };

        return (
          <div className="space-y-4">
            {/* Explainer */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl px-5 py-4 text-sm text-blue-700 dark:text-blue-300">
              <strong>Engagement score</strong> — 4 milestones tracked per org. Each tick = they did the thing. Score 4/4 = fully activated user.
              <span className="ml-2 text-blue-500 dark:text-blue-400">Logins track from today onwards (historical logins not captured).</span>
            </div>

            {/* Toolbar */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-48">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search org name or email…"
                  value={engSearch}
                  onChange={e => setEngSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700/50 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
                />
              </div>
              <span className="text-xs text-slate-400">{engagement.length} orgs</span>
              {contactedCount > 0 && (
                <span className="text-xs px-2 py-1 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-full font-semibold">
                  {contactedCount} contacted
                </span>
              )}
              {qualifyingCount > 0 && (
                <button
                  onClick={handleBulkOutreach}
                  disabled={bulkOutreachLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition disabled:opacity-50"
                >
                  {bulkOutreachLoading
                    ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending...</>
                    : <><Mail size={13} /> Send to All Qualifying ({qualifyingCount})</>
                  }
                </button>
              )}
            </div>

            {/* Table */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Organisation</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Business Type</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Score</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">1st Invoice</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Returned</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-violet-600 dark:text-violet-400 uppercase tracking-wider">Added Client</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Reports</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Plan</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Outreach</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {engFiltered.map(o => {
                      const scoreColor = o.score === 4 ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                        : o.score >= 2 ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                        : o.score === 1 ? "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300"
                        : "bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400";
                      const canSend = o.createdFirstInvoice && !o.suspended && !o.fraudFlagged && !o.outreachSentAt;
                      const isSending = sendingOutreach.has(o.orgId);
                      return (
                        <tr key={o.orgId} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                                {o.orgName?.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-medium text-slate-900 dark:text-white">{o.orgName}</p>
                                {o.orgEmail && <p className="text-xs text-slate-400">{o.orgEmail}</p>}
                                {o.ownerPhone && <p className="text-xs text-slate-400">{o.ownerPhone}</p>}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={o.businessType ?? ""}
                              onChange={e => saveBusinessType(o.orgId, e.target.value, "engagement")}
                              className="text-xs border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition w-full min-w-[130px]"
                            >
                              <option value="">— not set —</option>
                              {BUSINESS_TYPES.map(bt => (
                                <option key={bt.value} value={bt.value}>{bt.label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex items-center justify-center w-10 h-7 rounded-full text-xs font-extrabold ${scoreColor}`}>
                              {o.score}/4
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {o.createdFirstInvoice
                              ? <div className="flex flex-col items-center gap-0.5">
                                  <span className="text-lg leading-none">✅</span>
                                  <span className="text-[10px] text-slate-400">{o.totalInvoices} total</span>
                                  {o.firstInvoiceAt && <span className="text-[10px] text-slate-400">{fmtDateShort(o.firstInvoiceAt)}</span>}
                                </div>
                              : <span className="text-lg leading-none">❌</span>
                            }
                          </td>
                          <td className="px-4 py-3 text-center">
                            {o.returnedAfterSignup
                              ? <div className="flex flex-col items-center gap-0.5">
                                  <span className="text-lg leading-none">✅</span>
                                  <span className="text-[10px] text-slate-400">{o.totalLogins} logins</span>
                                  {o.lastLoginAt && <span className="text-[10px] text-slate-400">Last: {fmtDateShort(o.lastLoginAt)}</span>}
                                </div>
                              : <span className="text-lg leading-none" title={o.totalLogins === 1 ? "Only logged in once (signup)" : "Not yet"}>
                                  {o.totalLogins === 1 ? "1×" : "❌"}
                                </span>
                            }
                          </td>
                          <td className="px-4 py-3 text-center">
                            {o.addedCustomer
                              ? <div className="flex flex-col items-center gap-0.5">
                                  <span className="text-lg leading-none">✅</span>
                                  <span className="text-[10px] text-slate-400">{o.totalClients} clients</span>
                                </div>
                              : <span className="text-lg leading-none">❌</span>
                            }
                          </td>
                          <td className="px-4 py-3 text-center">
                            {o.exploredReports
                              ? <div className="flex flex-col items-center gap-0.5">
                                  <span className="text-lg leading-none">✅</span>
                                  <span className="text-[10px] text-slate-400">{o.totalReportViews}× viewed</span>
                                  {o.firstReportAt && <span className="text-[10px] text-slate-400">{fmtDateShort(o.firstReportAt)}</span>}
                                </div>
                              : <span className="text-lg leading-none">❌</span>
                            }
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${PLAN_STYLE[o.plan] ?? ""}`}>
                              {PLAN_LABEL[o.plan] ?? o.plan}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {o.outreachSentAt ? (
                              <div className="flex flex-col items-center gap-0.5">
                                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Sent</span>
                                <span className="text-[10px] text-slate-400">{fmtDateShort(o.outreachSentAt)}</span>
                                {o.outreachChannels && (
                                  <span className="text-[9px] text-slate-400 uppercase tracking-wide">{o.outreachChannels.replace(",", " + ")}</span>
                                )}
                              </div>
                            ) : canSend ? (
                              <button
                                onClick={() => handleSendOutreach(o.orgId)}
                                disabled={isSending}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold rounded-lg transition disabled:opacity-50"
                              >
                                {isSending
                                  ? <div className="w-2.5 h-2.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                  : <Mail size={10} />
                                }
                                {isSending ? "..." : "Send"}
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-300 dark:text-slate-600">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {engFiltered.length === 0 && (
                  <div className="py-12 text-center text-sm text-slate-400">No organisations found.</div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── CRM / FOLLOWUP TAB ──────────────────────────────────────────────── */}
      {tab === "crm" && (() => {
        const excludedCount = followupOrgs.filter(o => o.followupExcluded).length;
        const crmFiltered = followupOrgs.filter(o => {
          const q = crmSearch.toLowerCase();
          const matchSearch = !q || o.orgName?.toLowerCase().includes(q) || o.orgEmail?.toLowerCase().includes(q) || o.ownerPhone?.includes(q);
          const matchHide = showExcluded ? o.followupExcluded : !o.followupExcluded;
          return matchSearch && matchHide;
        });
        const activeFiltered = followupOrgs.filter(o => {
          const q = crmSearch.toLowerCase();
          return (!o.followupExcluded) && (!q || o.orgName?.toLowerCase().includes(q) || o.orgEmail?.toLowerCase().includes(q) || o.ownerPhone?.includes(q));
        });
        const rows = showExcluded ? crmFiltered : activeFiltered;

        const toggleExclude = async (o) => {
          try {
            const res = await api.post(`/api/superadmin/followup/organisations/${o.orgId}/toggle-exclude`);
            setFollowupOrgs(prev => prev.map(x => x.orgId === o.orgId ? { ...x, followupExcluded: res.data.followupExcluded } : x));
            showToast(res.data.followupExcluded ? `${o.orgName} excluded from followup` : `${o.orgName} added back to followup`);
          } catch { showToast("Failed to update.", "error"); }
        };

        return (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email or phone…"
                value={crmSearch}
                onChange={e => setCrmSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700/50 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
              />
            </div>
            {boardToken && (
              <a href={`/followup-board/${boardToken}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition shadow-sm">
                <Link2 className="w-4 h-4" /> Open Board
              </a>
            )}
            {boardToken && (
              <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/followup-board/${boardToken}`); showToast("Board link copied!"); }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-sm font-semibold rounded-xl transition">
                <Copy className="w-4 h-4" /> Copy Board Link
              </button>
            )}
            <a href="#" className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition shadow-sm"
              onClick={e => { e.preventDefault(); import("../services/api").then(({ default: a }) => { a.get("/api/superadmin/followup/export.csv", { responseType: "blob" }).then(res => { const url = URL.createObjectURL(res.data); const link = document.createElement("a"); link.href = url; link.download = `followup-export-${new Date().toISOString().slice(0,10)}.csv`; link.click(); URL.revokeObjectURL(url); }); }); }}>
              <Download className="w-4 h-4" /> Export CSV
            </a>
          </div>

          {/* View toggle strip */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-800 shadow-sm">
              <button
                onClick={() => setShowExcluded(false)}
                className={`px-4 py-2 text-sm font-semibold transition ${!showExcluded ? "bg-blue-600 text-white" : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"}`}
              >
                Active ({followupOrgs.filter(o => !o.followupExcluded).length})
              </button>
              <button
                onClick={() => setShowExcluded(true)}
                className={`px-4 py-2 text-sm font-semibold transition border-l border-slate-200 dark:border-slate-700 ${showExcluded ? "bg-slate-600 text-white" : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"}`}
              >
                Excluded ({excludedCount})
              </button>
            </div>
            {showExcluded && excludedCount > 0 && (
              <p className="text-xs text-slate-400">Tick the checkbox on any row to move it back to Active.</p>
            )}
          </div>

          {/* Table */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-12">
                      {showExcluded ? "Re-add" : "Active"}
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Organisation</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Business Type</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Phone</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Plan</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Invoices</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Notes</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Last Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Followup Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {rows.map(o => (
                    <tr key={o.orgId} className={`transition-colors ${showExcluded ? "bg-slate-50/60 dark:bg-slate-800/40 hover:bg-slate-100/60 dark:hover:bg-slate-700/30" : "hover:bg-slate-50 dark:hover:bg-slate-700/50"}`}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={!o.followupExcluded}
                          title={o.followupExcluded ? "Click to move back to Active" : "Click to exclude from followup"}
                          onChange={() => toggleExclude(o)}
                          className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0 ${showExcluded ? "bg-slate-400" : "bg-gradient-to-br from-blue-500 to-indigo-600"}`}>
                            {o.orgName?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className={`font-medium ${showExcluded ? "text-slate-400 dark:text-slate-500" : "text-slate-900 dark:text-white"}`}>{o.orgName}</p>
                            {o.orgEmail && <p className="text-xs text-slate-400">{o.orgEmail}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={o.businessType ?? ""}
                          disabled={showExcluded}
                          onChange={e => saveBusinessType(o.orgId, e.target.value, "crm")}
                          className="text-xs border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition w-full min-w-[130px] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <option value="">— not set —</option>
                          {BUSINESS_TYPES.map(bt => (
                            <option key={bt.value} value={bt.value}>{bt.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className={`px-4 py-3 font-mono text-xs ${showExcluded ? "text-slate-400" : "text-slate-600 dark:text-slate-300"}`}>{o.ownerPhone ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${showExcluded ? "bg-slate-100 dark:bg-slate-700 text-slate-400" : (PLAN_STYLE[o.plan] ?? "")}`}>
                          {PLAN_LABEL[o.plan] ?? o.plan}
                        </span>
                      </td>
                      <td className={`px-4 py-3 ${showExcluded ? "text-slate-400" : "text-slate-700 dark:text-slate-300"}`}>{o.invoiceCount}</td>
                      <td className="px-4 py-3">
                        {o.noteCount > 0
                          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full text-xs font-semibold">
                              <MessageSquare className="w-3 h-3" /> {o.noteCount}
                            </span>
                          : <span className="text-slate-300 dark:text-slate-600 text-xs">—</span>
                        }
                      </td>
                      <td className="px-4 py-3">
                        {o.latestStatus
                          ? <span className={`px-2 py-0.5 rounded text-xs font-semibold ${FOLLOWUP_STATUS_COLOR[o.latestStatus] ?? ""}`}>
                              {FOLLOWUP_STATUS_LABEL[o.latestStatus] ?? o.latestStatus}
                            </span>
                          : <span className="text-slate-300 dark:text-slate-600 text-xs">—</span>
                        }
                      </td>
                      <td className="px-4 py-3">
                        {!showExcluded && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <a href={o.followupLink} target="_blank" rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium transition">
                              <Link2 className="w-3 h-3" /> Open
                            </a>
                            <button onClick={() => { navigator.clipboard.writeText(o.followupLink); showToast("Link copied!"); }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium transition">
                              <Copy className="w-3 h-3" /> Copy
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm(`Regenerate link for ${o.orgName}? The old link will stop working.`)) return;
                                try {
                                  const res = await api.post(`/api/superadmin/followup/organisations/${o.orgId}/regenerate-token`);
                                  const newToken = res.data.followupToken;
                                  const newLink = `${window.location.origin}/followup/${newToken}`;
                                  setFollowupOrgs(prev => prev.map(x => x.orgId === o.orgId ? { ...x, followupToken: newToken, followupLink: newLink } : x));
                                  showToast("New link generated!");
                                } catch { showToast("Failed to regenerate link.", "error"); }
                              }}
                              title="Regenerate link — invalidates old URL"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded-lg text-xs font-medium transition">
                              <RotateCcw className="w-3 h-3" /> Regen
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && (
                <div className="py-12 text-center">
                  <p className="text-sm text-slate-400">
                    {showExcluded ? "No excluded organisations." : "No active organisations found."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* ── SUSPICIOUS TAB ───────────────────────────────────────────────────── */}
      {tab === "suspicious" && (
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center gap-2 flex-wrap">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Suspicious Registrations</h2>
            <span className="text-xs text-slate-400 ml-1">— duplicate phone, same email local-part, similar org name, or same IP</span>
            {suspicious.length > 0 && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">
                {suspicious.length}
              </span>
            )}
            <button
              onClick={() => setFraudScanModal("confirm")}
              className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/30 transition"
            >
              <AlertTriangle className="w-3 h-3" /> Scan for Fraud
            </button>
          </div>
          {suspicious.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No suspicious registrations detected.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Organisation</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Phone / IP</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Country</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Plan</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Registered</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Fraud Signals</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {suspicious.map((s, i) => (
                    <tr key={i} className={`transition-colors ${s.fraudFlagged ? "bg-rose-50/30 dark:bg-rose-900/10 hover:bg-rose-50/60" : "hover:bg-amber-50/40 dark:hover:bg-amber-900/10"}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {s.fraudFlagged && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-600 text-white uppercase tracking-wide">AUTO-FLAGGED</span>
                          )}
                        </div>
                        <p className="font-medium text-slate-900 dark:text-white mt-0.5">{s.orgName}</p>
                        {s.orgEmail && <p className="text-xs text-slate-400">{s.orgEmail}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-slate-700 dark:text-slate-300 text-xs">{s.phone ?? "—"}</p>
                        {s.registrationIp && <p className="font-mono text-[10px] text-slate-400 mt-0.5">IP: {s.registrationIp}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">
                        {COUNTRY_FLAG[s.country] ?? ""} {COUNTRY_NAME[s.country] ?? s.country ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${PLAN_STYLE[s.plan] ?? ""}`}>
                          {PLAN_LABEL[s.plan] ?? s.plan}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {s.suspended
                          ? <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">Suspended</span>
                          : <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">Active</span>
                        }
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">{fmtDate(s.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(s.abuseFlags ?? s.reason ?? "").split("|").map((flag, fi) => flag && (
                            <span key={fi} className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 uppercase tracking-wide whitespace-nowrap">
                              {flag.replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {s.suspended && (
                          <button
                            onClick={async () => {
                              await api.post(`/api/superadmin/organisations/${s.orgId}/unsuspend`);
                              setSuspicious(prev => prev.map(x => x.orgId === s.orgId ? { ...x, suspended: false, fraudFlagged: false, abuseFlags: null } : x));
                            }}
                            className="px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition whitespace-nowrap"
                          >
                            Clear &amp; Unsuspend
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── REFERRALS TAB ────────────────────────────────────────────────────── */}
      {tab === "referrals" && (
        <div className="space-y-6">
          {/* Commission Rate Setting */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Gift className="w-4 h-4 text-purple-600" /> Commission Rate
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Applied to all new subscription payments going forward. Existing commission records are not affected.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={commissionRateInput}
                    onChange={e => setCommissionRateInput(e.target.value)}
                    className="w-28 px-3 py-2 pr-8 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-right font-mono"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
                </div>
                <button
                  disabled={savingRate}
                  onClick={async () => {
                    const pct = parseFloat(commissionRateInput);
                    if (isNaN(pct) || pct < 0 || pct > 100) { showToast("Enter a value between 0 and 100", "error"); return; }
                    setSavingRate(true);
                    try {
                      await api.put("/api/superadmin/settings/referral_commission_rate", { value: String(pct / 100) });
                      showToast(`Commission rate updated to ${pct}%`);
                    } catch { showToast("Failed to update rate", "error"); }
                    finally { setSavingRate(false); }
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition disabled:opacity-50"
                >
                  {savingRate ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </div>

          {/* Payout Requests */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center gap-2">
              <Gift className="w-4 h-4 text-purple-600" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Payout Requests</h2>
              <span className="ml-auto text-xs text-slate-400">{referralPayouts.filter(p => p.payoutStatus === "PENDING").length} pending</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/30">
                    {["User", "Amount", "Status", "Date", "Notes", "Actions"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                  {referralPayouts.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">No payout requests yet</td></tr>
                  )}
                  {referralPayouts.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{p.username ?? p.userId}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">₦{Number(p.amount).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          p.payoutStatus === "PAID"     ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                          p.payoutStatus === "APPROVED" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                          p.payoutStatus === "REJECTED" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                                                          "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        }`}>{p.payoutStatus}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "—"}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs max-w-[180px] truncate">{p.notes || "—"}</td>
                      <td className="px-4 py-3">
                        {p.payoutStatus === "PENDING" && (
                          <div className="flex gap-1.5">
                            <button
                              disabled={payoutActionId === p.id}
                              onClick={async () => {
                                setPayoutActionId(p.id);
                                try {
                                  await api.post(`/api/superadmin/referrals/payouts/${p.id}/approve`);
                                  setReferralPayouts(prev => prev.map(x => x.id === p.id ? { ...x, payoutStatus: "APPROVED" } : x));
                                  showToast("Payout approved");
                                } catch { showToast("Failed to approve", "error"); }
                                finally { setPayoutActionId(null); }
                              }}
                              className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg hover:bg-blue-100 transition disabled:opacity-50"
                            >Approve</button>
                            <button
                              disabled={payoutActionId === p.id}
                              onClick={async () => {
                                setPayoutActionId(p.id);
                                try {
                                  await api.post(`/api/superadmin/referrals/payouts/${p.id}/reject`);
                                  setReferralPayouts(prev => prev.map(x => x.id === p.id ? { ...x, payoutStatus: "REJECTED" } : x));
                                  showToast("Payout rejected");
                                } catch { showToast("Failed to reject", "error"); }
                                finally { setPayoutActionId(null); }
                              }}
                              className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg hover:bg-red-100 transition disabled:opacity-50"
                            >Reject</button>
                          </div>
                        )}
                        {p.payoutStatus === "APPROVED" && (
                          <button
                            disabled={payoutActionId === p.id}
                            onClick={async () => {
                              setPayoutActionId(p.id);
                              try {
                                await api.post(`/api/superadmin/referrals/payouts/${p.id}/pay`);
                                setReferralPayouts(prev => prev.map(x => x.id === p.id ? { ...x, payoutStatus: "PAID" } : x));
                                showToast("Marked as paid");
                              } catch { showToast("Failed to mark paid", "error"); }
                              finally { setPayoutActionId(null); }
                            }}
                            className="px-2 py-1 text-xs font-medium text-green-600 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg hover:bg-green-100 transition disabled:opacity-50"
                          >Mark Paid</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Referrals list */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center gap-2">
              <Gift className="w-4 h-4 text-purple-600" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">All Referrals</h2>
              <span className="ml-auto text-xs text-slate-400">{referrals.length} total</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/30">
                    {["Referrer", "Referred Org", "Code", "Date", "End Date", "Status", "Actions"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                  {referrals.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">No referrals yet</td></tr>
                  )}
                  {referrals.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{r.referrerUsername ?? r.referrerId}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{r.referredOrgName ?? r.referredOrgId}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">{r.referralCode}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">{r.referralDate ? new Date(r.referralDate).toLocaleDateString() : "—"}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">{r.commissionEndDate ? new Date(r.commissionEndDate).toLocaleDateString() : "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          r.status === "ACTIVE"   ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                          r.status === "EXPIRED"  ? "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400" :
                                                    "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        }`}>{r.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        {r.status === "ACTIVE" && (
                          <button
                            onClick={async () => {
                              try {
                                await api.post(`/api/superadmin/referrals/${r.id}/suspend`);
                                setReferrals(prev => prev.map(x => x.id === r.id ? { ...x, status: "SUSPENDED" } : x));
                                showToast("Referral suspended");
                              } catch { showToast("Failed to suspend", "error"); }
                            }}
                            className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg hover:bg-red-100 transition"
                          >Suspend</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Commission records */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center gap-2">
              <Gift className="w-4 h-4 text-purple-600" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Commission History</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/30">
                    {["Referrer", "Org", "Payment Ref", "Payment", "Commission", "Date", "Status"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                  {referralCommissions.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">No commissions recorded yet</td></tr>
                  )}
                  {referralCommissions.map(c => (
                    <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{c.referrerUsername ?? "—"}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{c.referredOrgName ?? "—"}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400 max-w-[120px] truncate">{c.paymentReference}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">₦{Number(c.paymentAmount).toLocaleString()}</td>
                      <td className="px-4 py-3 font-semibold text-purple-600 dark:text-purple-400">₦{Number(c.commissionAmount).toLocaleString()}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">{c.paymentDate ? new Date(c.paymentDate).toLocaleDateString() : "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          c.status === "PAID"    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                                                   "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        }`}>{c.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── PRICING TAB ──────────────────────────────────────────────────────── */}
      {tab === "pricing" && (
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Plan Pricing by Country</h2>
            <span className="text-xs text-slate-400 ml-1">— edit price per month, then save each row</span>
          </div>
          {pricingRows.length === 0 ? (
            <p className="px-6 py-8 text-sm text-slate-400 text-center">No pricing configured yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Country</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Plan</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Currency</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Amount / month</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {[...pricingRows]
                    .sort((a, b) => a.country.localeCompare(b.country) || a.plan.localeCompare(b.plan))
                    .map(row => {
                      const key = `${row.country}-${row.plan}`;
                      return (
                        <tr key={key} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                          <td className="px-4 py-3 font-mono font-semibold text-slate-700 dark:text-slate-200">
                            {COUNTRY_FLAG[row.country] ?? ""} {row.country}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${PLAN_STYLE[row.plan] ?? ""}`}>{PLAN_LABEL[row.plan] ?? row.plan}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono">{row.currency}</td>
                          <td className="px-4 py-3">
                            <input
                              type="number" min="0" step="1"
                              value={pricingEdits[key] ?? row.amount}
                              onChange={e => setPricingEdits(prev => ({ ...prev, [key]: e.target.value }))}
                              className="w-32 px-3 py-1.5 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => savePricingRow(row)} disabled={savingPricing}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50">
                              <Save size={12} /> Save
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── CUSTOM BILLING TAB ──────────────────────────────────────────────── */}
      {tab === "custom-billing" && (() => {
        const fmtMoney = (amount, currency) => {
          const sym = { NGN: "₦", GHS: "GH₵", ZAR: "R", KES: "KSh", USD: "$", GBP: "£", EUR: "€" }[currency] ?? currency + " ";
          return sym + Number(amount ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        };
        const STATUS_BADGE = {
          PENDING: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
          PAID:    "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300",
          OVERDUE: "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300",
        };

        const markPaid = async (record) => {
          setCustomMarkingPaid(record.id);
          try {
            await api.post(`/api/superadmin/custom-pricing/records/${record.id}/mark-paid`, { paymentReference: customPayRef || null });
            setCustomUnpaid(prev => prev.filter(r => r.id !== record.id));
            if (customOrgRecords?.orgId === record.orgId) {
              setCustomOrgRecords(prev => ({
                ...prev,
                records: prev.records.map(r => r.id === record.id ? { ...r, status: "PAID", paidAt: new Date().toISOString() } : r),
              }));
            }
            setCustomPayRef("");
            showToast("Marked as paid.");
          } catch { showToast("Failed to mark as paid.", "error"); }
          finally { setCustomMarkingPaid(null); }
        };

        const loadOrgRecords = async (orgId, orgName) => {
          try {
            const res = await api.get(`/api/superadmin/custom-pricing/organisations/${orgId}/records`);
            setCustomOrgRecords({ orgId, orgName, records: res.data ?? [] });
          } catch { showToast("Failed to load records.", "error"); }
        };

        const saveCustomPricing = async () => {
          if (!customEnableModal) return;
          setCustomSaving(true);
          try {
            await api.post(`/api/superadmin/custom-pricing/organisations/${customEnableModal.orgId}/enable`, {
              monthlyPrice: parseFloat(customForm.monthlyPrice),
              planLabel: customForm.planLabel,
              clientEmail: customForm.clientEmail,
              clientName: customForm.clientName,
              graceDays: parseInt(customForm.graceDays) || 7,
              whatsappQuotaOverride: customForm.whatsappQuotaOverride !== "" ? parseInt(customForm.whatsappQuotaOverride) : null,
            });
            showToast("Custom pricing enabled.");
            setCustomEnableModal(null);
            setCustomBillingLoaded(false);
          } catch (e) { showToast(e.response?.data?.message || "Failed.", "error"); }
          finally { setCustomSaving(false); }
        };

        return (
          <div className="space-y-6">
            {/* Header */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-blue-600" /> Custom Pricing
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">Exclusive deal customers — manual monthly billing via Flutterwave</p>
                </div>
                <button
                  onClick={() => {
                    const org = orgs.find(o => true); // placeholder — user picks from org list below
                    setCustomForm({ monthlyPrice: "", planLabel: "", clientEmail: "", clientName: "", graceDays: "7", whatsappQuotaOverride: "" });
                    setCustomEnableModal({ orgId: null, orgName: "" });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition"
                >
                  <Plus size={15} /> Enable for Org
                </button>
              </div>
            </div>

            {/* Active custom-pricing orgs */}
            {(() => {
              const customOrgs = orgs.filter(o => o.customPricing);
              if (customOrgs.length === 0) return null;

              const disableCustomPricing = async (org) => {
                setCustomDisabling(true);
                try {
                  await api.post(`/api/superadmin/custom-pricing/organisations/${org.id}/disable`);
                  setOrgs(prev => prev.map(o => o.id === org.id ? { ...o, customPricing: false, customMonthlyPrice: null, customPlanLabel: null } : o));
                  setCustomDisableTarget(null);
                  showToast("Custom pricing disabled.");
                } catch { showToast("Failed to disable.", "error"); }
                finally { setCustomDisabling(false); }
              };

              return (
                <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Active Custom Pricing Orgs</h3>
                    <span className="ml-auto px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">{customOrgs.length}</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Organisation</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Plan Label</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Monthly Price</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Client Email</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {customOrgs.map(org => (
                          <tr key={org.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                            <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                              <button onClick={() => loadOrgRecords(org.id, org.name)} className="hover:underline text-blue-600 dark:text-blue-400">
                                {org.name}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{org.customPlanLabel ?? "—"}</td>
                            <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                              {fmtMoney(org.customMonthlyPrice, org.country === "GH" ? "GHS" : org.country === "ZA" ? "ZAR" : "NGN")}
                            </td>
                            <td className="px-4 py-3 text-slate-500 text-xs">{org.customPricingClientEmail ?? "—"}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => {
                                    setCustomForm({
                                      monthlyPrice: String(org.customMonthlyPrice ?? ""),
                                      planLabel: org.customPlanLabel ?? "",
                                      clientEmail: org.customPricingClientEmail ?? "",
                                      clientName: org.customPricingClientName ?? "",
                                      graceDays: "7",
                                      whatsappQuotaOverride: org.whatsappQuotaOverride != null ? String(org.whatsappQuotaOverride) : "",
                                    });
                                    setCustomEnableModal({ orgId: org.id, orgName: org.name });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-600 border border-blue-200 hover:bg-blue-50 rounded-lg transition"
                                >
                                  <Edit2 size={11} /> Edit
                                </button>
                                <button
                                  onClick={() => setCustomDisableTarget(org)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-lg transition"
                                >
                                  <Trash2 size={11} /> Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Disable confirm */}
                  <ConfirmModal
                    visible={!!customDisableTarget}
                    title="Remove Custom Pricing"
                    message={`Remove custom pricing for "${customDisableTarget?.name}"? They will need a standard subscription to access the platform.`}
                    onConfirm={() => disableCustomPricing(customDisableTarget)}
                    onCancel={() => setCustomDisableTarget(null)}
                    loading={customDisabling}
                  />
                </div>
              );
            })()}

            {/* Unpaid records */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Pending & Overdue Invoices</h3>
                {customUnpaid.length > 0 && (
                  <span className="ml-auto px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">{customUnpaid.length}</span>
                )}
              </div>
              {!customBillingLoaded ? (
                <p className="px-6 py-8 text-sm text-slate-400 text-center">Loading…</p>
              ) : customUnpaid.length === 0 ? (
                <p className="px-6 py-8 text-sm text-slate-400 text-center">No pending or overdue invoices.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Organisation</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Month</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Due</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {customUnpaid.map(record => (
                        <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                            <button onClick={() => loadOrgRecords(record.orgId, record.orgName)} className="hover:underline text-blue-600 dark:text-blue-400">
                              {record.orgName}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {record.billingMonth ? new Date(record.billingMonth + "T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "—"}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{fmtMoney(record.amount, record.currency)}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{fmtDate(record.dueDate + "T00:00:00")}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${STATUS_BADGE[record.status] ?? ""}`}>{record.status}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2 flex-wrap">
                              {record.flutterwavePaymentLink && (
                                <a href={record.flutterwavePaymentLink} target="_blank" rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition">
                                  <Link2 size={11} /> Pay Link
                                </a>
                              )}
                              <button
                                onClick={() => markPaid(record)}
                                disabled={customMarkingPaid === record.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition disabled:opacity-50"
                              >
                                <CheckSquare size={12} /> Mark Paid
                              </button>
                              <button
                                onClick={() => setCustomSuspendTarget(record)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-lg transition"
                              >
                                <XCircle size={12} /> Suspend
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Org records panel */}
            {customOrgRecords && (
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      All Records — {customOrgRecords.orgName}
                    </h3>
                  </div>
                  <button onClick={() => setCustomOrgRecords(null)} className="text-slate-400 hover:text-slate-600 transition">
                    <X size={16} />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Month</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Due</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Paid At</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Reference</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {customOrgRecords.records.map(r => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                            {r.billingMonth ? new Date(r.billingMonth + "T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "—"}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{fmtMoney(r.amount, r.currency)}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{fmtDate(r.dueDate + "T00:00:00")}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${STATUS_BADGE[r.status] ?? ""}`}>{r.status}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{r.paidAt ? fmtDate(r.paidAt) : "—"}</td>
                          <td className="px-4 py-3 text-slate-500 font-mono text-xs">{r.paymentReference ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Enable Custom Pricing modal */}
            {customEnableModal !== null && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-md">
                  <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100">Enable Custom Pricing</h3>
                    <button onClick={() => setCustomEnableModal(null)} className="text-slate-400 hover:text-slate-600 transition"><X size={16} /></button>
                  </div>
                  <div className="p-6 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Organisation</label>
                      <select
                        value={customEnableModal.orgId ?? ""}
                        onChange={e => {
                          const org = orgs.find(o => o.id === e.target.value);
                          setCustomEnableModal(prev => ({ ...prev, orgId: e.target.value, orgName: org?.name ?? "" }));
                        }}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      >
                        <option value="">Select organisation…</option>
                        {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Plan Label</label>
                      <input type="text" placeholder="e.g. Food POS" value={customForm.planLabel}
                        onChange={e => setCustomForm(p => ({ ...p, planLabel: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Monthly Price</label>
                      <input type="number" min="0" step="1" placeholder="20000" value={customForm.monthlyPrice}
                        onChange={e => setCustomForm(p => ({ ...p, monthlyPrice: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Client Email (for invoices)</label>
                      <input type="email" placeholder="client@example.com" value={customForm.clientEmail}
                        onChange={e => setCustomForm(p => ({ ...p, clientEmail: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Client Name</label>
                      <input type="text" placeholder="Contact name" value={customForm.clientName}
                        onChange={e => setCustomForm(p => ({ ...p, clientName: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Grace Period (days after 1st)</label>
                      <input type="number" min="1" max="30" value={customForm.graceDays}
                        onChange={e => setCustomForm(p => ({ ...p, graceDays: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">
                        Monthly WhatsApp Quota Override
                      </label>
                      <input type="number" min="-1" placeholder="Blank = use plan default. -1 = unlimited" value={customForm.whatsappQuotaOverride}
                        onChange={e => setCustomForm(p => ({ ...p, whatsappQuotaOverride: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
                      <p className="text-[11px] text-slate-400 mt-1">For high-traffic brands negotiated outside the standard plan tiers.</p>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 flex gap-3 justify-end">
                    <button onClick={() => setCustomEnableModal(null)} className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition">Cancel</button>
                    <button
                      onClick={saveCustomPricing}
                      disabled={customSaving || !customEnableModal.orgId || !customForm.monthlyPrice}
                      className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition disabled:opacity-50"
                    >
                      {customSaving ? "Saving…" : "Enable Custom Pricing"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Suspend confirm */}
            <ConfirmModal
              visible={!!customSuspendTarget}
              title="Suspend for Non-Payment"
              message={`Suspend "${customSuspendTarget?.orgName}" for unpaid ${customSuspendTarget?.billingMonth ? new Date(customSuspendTarget.billingMonth + "T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : ""} invoice?`}
              onConfirm={async () => {
                setCustomSuspending(true);
                try {
                  await api.post(`/api/superadmin/custom-pricing/organisations/${customSuspendTarget.orgId}/suspend`);
                  setCustomUnpaid(prev => prev.filter(r => r.id !== customSuspendTarget.id));
                  showToast("Organisation suspended.");
                  setCustomSuspendTarget(null);
                } catch { showToast("Failed to suspend.", "error"); }
                finally { setCustomSuspending(false); }
              }}
              onCancel={() => setCustomSuspendTarget(null)}
              loading={customSuspending}
            />
          </div>
        );
      })()}

      {/* ── TIPS TAB ─────────────────────────────────────────────────────────── */}
      {tab === "tips" && (
        <div className="space-y-4">
          {/* Header */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <Lightbulb className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Invoice Tips</h2>
                  <p className="text-xs text-slate-400">Shown randomly after every invoice is created. Add as many as you like.</p>
                </div>
              </div>
              <button
                onClick={() => setAddingTip(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition shadow-sm"
              >
                <Plus className="w-4 h-4" /> Add Tip
              </button>
            </div>

            {/* Add new tip row */}
            {addingTip && (
              <div className="mt-4 flex items-start gap-3">
                <textarea
                  autoFocus
                  rows={2}
                  value={newTipText}
                  onChange={e => setNewTipText(e.target.value)}
                  placeholder="e.g. Did you know you can set automatic payment reminders for overdue invoices?"
                  className="flex-1 px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none transition"
                />
                <div className="flex flex-col gap-2">
                  <button
                    disabled={!newTipText.trim()}
                    onClick={async () => {
                      try {
                        const res = await api.post("/api/superadmin/tips", { message: newTipText.trim() });
                        setTips(prev => [res.data, ...prev]);
                        setNewTipText("");
                        setAddingTip(false);
                        showToast("Tip added!");
                      } catch { showToast("Failed to add tip.", "error"); }
                    }}
                    className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => { setAddingTip(false); setNewTipText(""); }}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-lg transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Tips table */}
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Message</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-24">Active</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {tips.map(t => (
                  <tr key={t.id} className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50 ${!t.active ? "opacity-50" : ""}`}>
                    <td className="px-5 py-3">
                      {editingTipId === t.id ? (
                        <div className="flex items-start gap-2">
                          <textarea
                            autoFocus
                            rows={2}
                            value={editingTipText}
                            onChange={e => setEditingTipText(e.target.value)}
                            className="flex-1 px-3 py-2 text-sm border border-blue-400 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none transition"
                          />
                          <div className="flex flex-col gap-1.5">
                            <button
                              onClick={async () => {
                                try {
                                  const res = await api.put(`/api/superadmin/tips/${t.id}`, { message: editingTipText });
                                  setTips(prev => prev.map(x => x.id === t.id ? res.data : x));
                                  setEditingTipId(null);
                                  showToast("Tip updated!");
                                } catch { showToast("Failed to update.", "error"); }
                              }}
                              className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg"
                            >Save</button>
                            <button
                              onClick={() => setEditingTipId(null)}
                              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-lg"
                            >Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{t.message}</p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <button
                        onClick={async () => {
                          try {
                            const res = await api.put(`/api/superadmin/tips/${t.id}`, { active: !t.active });
                            setTips(prev => prev.map(x => x.id === t.id ? res.data : x));
                          } catch { showToast("Failed to update.", "error"); }
                        }}
                        className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto transition ${t.active ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-200" : "bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-slate-200"}`}
                        title={t.active ? "Click to deactivate" : "Click to activate"}
                      >
                        {t.active ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      </button>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => { setEditingTipId(t.id); setEditingTipText(t.message); }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm("Delete this tip?")) return;
                            try {
                              await api.delete(`/api/superadmin/tips/${t.id}`);
                              setTips(prev => prev.filter(x => x.id !== t.id));
                              showToast("Tip deleted.");
                            } catch { showToast("Failed to delete.", "error"); }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {tips.length === 0 && tipsLoaded && (
                  <tr>
                    <td colSpan={3} className="px-5 py-12 text-center text-sm text-slate-400">
                      No tips yet. Click "Add Tip" to create the first one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── BUSINESS MANAGERS TAB ───────────────────────────────────────────── */}
      {tab === "bms" && (
        <div className="space-y-5">
          {/* BM create/edit modal */}
          {bmModal && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {bmModal.mode === "create" ? "Add Business Manager" : "Edit Business Manager"}
                  </h3>
                  <button onClick={() => setBmModal(null)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition"><X size={16} /></button>
                </div>
                <div className="px-6 py-5 space-y-4">
                  {[
                    { key: "name",           label: "Full Name",       placeholder: "John Doe" },
                    { key: "email",          label: "Email",           placeholder: "john@example.com", type: "email" },
                    { key: "phone",          label: "Phone",           placeholder: "+234 800 000 0000" },
                    { key: "commissionRate", label: "Commission Rate", placeholder: "0.08 (= 8%)", type: "number" },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{f.label}</label>
                      <input
                        type={f.type || "text"}
                        value={bmForm[f.key]}
                        onChange={e => setBmForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                        placeholder={f.placeholder}
                        step={f.type === "number" ? "0.01" : undefined}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  ))}
                  {bmModal.mode === "edit" && bmForm.referralCode && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Referral Code</label>
                      <p className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-blue-600 dark:text-blue-400 font-mono font-bold tracking-wider">
                        {bmForm.referralCode}
                      </p>
                    </div>
                  )}

                  <div className="border-t border-slate-100 dark:border-slate-700 pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Registration discount</label>
                      <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <input
                          type="checkbox"
                          checked={bmForm.discountActive}
                          onChange={e => setBmForm(prev => ({ ...prev, discountActive: e.target.checked }))}
                          className="rounded"
                        />
                        Active
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 -mt-2">
                      Applies to this partner's referred org's first billing cycle only — renewals bill at full price.
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Discount Type</label>
                        <select
                          value={bmForm.discountType}
                          onChange={e => setBmForm(prev => ({ ...prev, discountType: e.target.value }))}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="NONE">None</option>
                          <option value="PERCENTAGE">Percentage</option>
                          <option value="FIXED_AMOUNT">Fixed Amount</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                          {bmForm.discountType === "FIXED_AMOUNT" ? "Amount" : "Percent (e.g. 20)"}
                        </label>
                        <input
                          type="number" step="0.01"
                          value={bmForm.discountValue}
                          onChange={e => setBmForm(prev => ({ ...prev, discountValue: e.target.value }))}
                          disabled={bmForm.discountType === "NONE"}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    {bmForm.discountType === "PERCENTAGE" && (
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Max Discount Amount (optional cap)</label>
                        <input
                          type="number" step="0.01"
                          value={bmForm.discountMaxAmount}
                          onChange={e => setBmForm(prev => ({ ...prev, discountMaxAmount: e.target.value }))}
                          placeholder="No cap"
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Eligible Plans</label>
                      <input
                        type="text"
                        value={bmForm.discountEligiblePlans}
                        onChange={e => setBmForm(prev => ({ ...prev, discountEligiblePlans: e.target.value }))}
                        placeholder="Blank = all plans. Or e.g. GROWTH|PRO"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Start Date (optional)</label>
                        <input
                          type="date"
                          value={bmForm.discountStartDate}
                          onChange={e => setBmForm(prev => ({ ...prev, discountStartDate: e.target.value }))}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">End Date (optional)</label>
                        <input
                          type="date"
                          value={bmForm.discountEndDate}
                          onChange={e => setBmForm(prev => ({ ...prev, discountEndDate: e.target.value }))}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="px-6 pb-6 flex gap-2 justify-end">
                  <button onClick={() => setBmModal(null)} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition">Cancel</button>
                  <button
                    disabled={bmSaving}
                    onClick={async () => {
                      setBmSaving(true);
                      try {
                        const payload = {
                          ...bmForm,
                          commissionRate: parseFloat(bmForm.commissionRate),
                          discountValue: bmForm.discountValue !== "" ? parseFloat(bmForm.discountValue) : null,
                          discountMaxAmount: bmForm.discountMaxAmount !== "" ? parseFloat(bmForm.discountMaxAmount) : null,
                          discountStartDate: bmForm.discountStartDate || null,
                          discountEndDate: bmForm.discountEndDate || null,
                        };
                        if (bmModal.mode === "create") {
                          const r = await api.post("/api/superadmin/business-managers", payload);
                          setBms(prev => [r.data, ...prev]);
                        } else {
                          const r = await api.put(`/api/superadmin/business-managers/${bmModal.bm.id}`, payload);
                          setBms(prev => prev.map(b => b.id === r.data.id ? r.data : b));
                        }
                        setBmModal(null);
                        showToast("Saved.");
                      } catch (err) {
                        showToast(err.response?.data?.message || "Failed to save.", "error");
                      } finally { setBmSaving(false); }
                    }}
                    className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition disabled:opacity-50"
                  >
                    {bmSaving ? "Saving…" : "Save"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Earnings drawer */}
          {bmEarnings && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white dark:bg-slate-800 px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{bmEarnings.data.name} — Earnings</h3>
                  <button onClick={() => setBmEarnings(null)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition"><X size={16} /></button>
                </div>
                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: "Clients",  value: bmEarnings.data.totalClients },
                      { label: "Revenue",  value: `NGN ${Number(bmEarnings.data.totalRevenue||0).toLocaleString("en-NG", {minimumFractionDigits:2})}` },
                      { label: "Earned",   value: `NGN ${Number(bmEarnings.data.totalCommissionEarned||0).toLocaleString("en-NG", {minimumFractionDigits:2})}` },
                      { label: "Pending",  value: `NGN ${Number(bmEarnings.data.totalCommissionPending||0).toLocaleString("en-NG", {minimumFractionDigits:2})}` },
                    ].map(c => (
                      <div key={c.label} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400">{c.label}</p>
                        <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{c.value}</p>
                      </div>
                    ))}
                  </div>
                  {bmEarnings.data.recentPayments?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Recent Payments</p>
                      <div className="space-y-2">
                        {bmEarnings.data.recentPayments.map(r => (
                          <div key={r.id} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700 last:border-0">
                            <div>
                              <p className="text-sm font-medium text-slate-900 dark:text-white">{r.orgName}</p>
                              <p className="text-xs text-slate-500">{r.plan} · {new Date(r.paymentDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                            </div>
                            <div className="text-right flex items-center gap-3">
                              <div>
                                <p className="text-xs text-slate-500">
                                  {r.currency} {Number(r.paymentAmount).toLocaleString("en-NG",{minimumFractionDigits:2})}
                                  {r.discountAmount > 0 && (
                                    <span className="ml-1 text-emerald-600 dark:text-emerald-400">(−{r.currency} {Number(r.discountAmount).toLocaleString("en-NG",{minimumFractionDigits:2})} discount)</span>
                                  )}
                                </p>
                                <p className="text-sm font-bold text-blue-600">+{r.currency} {Number(r.commissionAmount).toLocaleString("en-NG",{minimumFractionDigits:2})}</p>
                              </div>
                              {r.payoutStatus === "PENDING" && (
                                <button
                                  onClick={async () => {
                                    try {
                                      await api.post(`/api/superadmin/commission-records/${r.id}/mark-paid`);
                                      setBmEarnings(prev => ({
                                        ...prev,
                                        data: {
                                          ...prev.data,
                                          recentPayments: prev.data.recentPayments.map(x => x.id === r.id ? { ...x, payoutStatus: "PAID" } : x),
                                        },
                                      }));
                                      showToast("Marked as paid.");
                                    } catch { showToast("Failed.", "error"); }
                                  }}
                                  className="text-xs px-2 py-1 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-lg hover:bg-emerald-200 dark:hover:bg-emerald-900/60 font-semibold transition"
                                >
                                  Mark Paid
                                </button>
                              )}
                              {r.payoutStatus === "PAID" && (
                                <span className="text-xs px-2 py-1 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-lg font-semibold">Paid</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="pt-2">
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Public earnings link: <a href={`/commission/${bmEarnings.bmViewToken}`} target="_blank" rel="noreferrer" className="text-blue-500 underline font-mono">/commission/{bmEarnings.bmViewToken}</a>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Business Managers</h2>
            <button
              onClick={() => { setBmForm({
                name: "", email: "", phone: "", referralCode: "", commissionRate: "0.08",
                discountType: "NONE", discountValue: "", discountMaxAmount: "", discountEligiblePlans: "",
                discountActive: false, discountStartDate: "", discountEndDate: "",
              }); setBmModal({ mode: "create" }); }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition"
            >
              <Plus size={13} /> Add Manager
            </button>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-700/40 border-b border-slate-200 dark:border-slate-700">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Referral Code</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Rate</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {bms.map(bm => (
                    <tr key={bm.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900 dark:text-white">{bm.name}</p>
                        <p className="text-xs text-slate-500">{bm.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400 tracking-wider">{bm.referralCode}</span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">{(bm.commissionRate * 100).toFixed(1)}%</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
                          bm.active
                            ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                            : "bg-slate-100 dark:bg-slate-700 text-slate-500"
                        }`}>
                          <span className={`w-1 h-1 rounded-full ${bm.active ? "bg-emerald-500" : "bg-slate-400"}`} />
                          {bm.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={async () => {
                              const r = await api.get(`/api/superadmin/business-managers/${bm.id}/earnings`).catch(() => null);
                              if (r) setBmEarnings({ bmId: bm.id, bmViewToken: bm.viewToken, data: r.data });
                            }}
                            className="text-xs px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-medium transition"
                          >
                            Earnings
                          </button>
                          <button
                            onClick={() => {
                              setBmForm({
                                name: bm.name, email: bm.email, phone: bm.phone || "", referralCode: bm.referralCode,
                                commissionRate: String(bm.commissionRate),
                                discountType: bm.discountType || "NONE",
                                discountValue: bm.discountValue != null ? String(bm.discountValue) : "",
                                discountMaxAmount: bm.discountMaxAmount != null ? String(bm.discountMaxAmount) : "",
                                discountEligiblePlans: bm.discountEligiblePlans || "",
                                discountActive: !!bm.discountActive,
                                discountStartDate: bm.discountStartDate || "",
                                discountEndDate: bm.discountEndDate || "",
                              });
                              setBmModal({ mode: "edit", bm });
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              try {
                                await api.post(`/api/superadmin/business-managers/${bm.id}/toggle`);
                                setBms(prev => prev.map(b => b.id === bm.id ? { ...b, active: !b.active } : b));
                                showToast(bm.active ? "Deactivated." : "Activated.");
                              } catch { showToast("Failed.", "error"); }
                            }}
                            className={`p-1.5 rounded-lg transition ${
                              bm.active
                                ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                                : "text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                            }`}
                            title={bm.active ? "Deactivate" : "Activate"}
                          >
                            {bm.active ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => {
                              const url = `${window.location.origin}/register?ref=${bm.referralCode}`;
                              navigator.clipboard.writeText(url).then(() => showToast("Registration link copied."));
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
                            title="Copy registration link"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              const url = `${window.location.origin}/commission/${bm.viewToken}`;
                              navigator.clipboard.writeText(url).then(() => showToast("Earnings link copied."));
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                            title="Copy earnings link"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setBmDeleteTarget(bm)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {bmsLoaded && bms.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-400">
                        No business managers yet. Click "Add Manager" to create the first one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Hardware tab ─────────────────────────────────────────────────── */}
      {tab === "hardware" && (() => {
        const fmt = (n) => "₦" + Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        const ASSET_LABEL = { TABLET: "Tablet", THERMAL_PRINTER: "Thermal Printer" };
        const ASSET_ICON  = { TABLET: <Monitor className="w-3.5 h-3.5" />, THERMAL_PRINTER: <Printer className="w-3.5 h-3.5" /> };
        const STATUS_BADGE = {
          DEPLOYED:  "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
          PAID_OFF:  "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300",
          RETURNED:  "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400",
          LOST:      "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300",
        };
        const CONDITION_BADGE = {
          NEW:     "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300",
          GOOD:    "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
          FAIR:    "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
          DAMAGED: "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300",
        };

        const posOrgs = orgs.filter(o => o.posType);
        const filteredOrgs = orgs.filter(o => !hwOrgSearch || o.name?.toLowerCase().includes(hwOrgSearch.toLowerCase()));

        const doDeployDevice = async () => {
          if (!hwDeployModal?.orgId || !hwDeployForm.agreedValue || !hwDeployForm.deployedDate) return;
          setHwDeploySaving(true);
          try {
            const payload = {
              assetType: hwDeployForm.assetType,
              deviceModel: hwDeployForm.deviceModel || null,
              serialNumber: hwDeployForm.serialNumber || null,
              agreedValue: parseFloat(hwDeployForm.agreedValue),
              initialDeposit: hwDeployForm.initialDeposit ? parseFloat(hwDeployForm.initialDeposit) : 0,
              depositDate: hwDeployForm.depositDate || hwDeployForm.deployedDate,
              deployedDate: hwDeployForm.deployedDate,
              condition: hwDeployForm.condition || null,
              notes: hwDeployForm.notes || null,
            };
            const res = await api.post(`/api/superadmin/hardware/organisations/${hwDeployModal.orgId}`, payload);
            setHardwareDeployments(prev => [res.data, ...prev]);
            showToast("Device deployed successfully.");
            setHwDeployModal(null);
          } catch (e) { showToast(e.response?.data?.message || "Failed to deploy device.", "error"); }
          finally { setHwDeploySaving(false); }
        };

        const doRecordPayment = async () => {
          if (!hwPaymentModal?.deploymentId || !hwPaymentForm.amount) return;
          setHwPaymentSaving(true);
          try {
            const res = await api.post(`/api/superadmin/hardware/${hwPaymentModal.deploymentId}/payments`, {
              amount: parseFloat(hwPaymentForm.amount),
              paymentDate: hwPaymentForm.paymentDate || new Date().toISOString().slice(0, 10),
              note: hwPaymentForm.note || null,
            });
            setHardwareDeployments(prev => prev.map(d => d.id === hwPaymentModal.deploymentId ? res.data : d));
            if (hwDetailModal?.id === hwPaymentModal.deploymentId) setHwDetailModal(res.data);
            showToast("Payment recorded.");
            setHwPaymentModal(null);
          } catch (e) { showToast(e.response?.data?.message || "Failed to record payment.", "error"); }
          finally { setHwPaymentSaving(false); }
        };

        const doSetPosType = async () => {
          if (!hwPosTypeModal?.orgId) return;
          setHwPosTypeSaving(true);
          try {
            await api.put(`/api/superadmin/hardware/organisations/${hwPosTypeModal.orgId}/pos-type`, { posType: hwPosTypeModal.posType || null });
            setOrgs(prev => prev.map(o => o.id === hwPosTypeModal.orgId ? { ...o, posType: hwPosTypeModal.posType || null } : o));
            showToast("POS type updated.");
            setHwPosTypeModal(null);
          } catch { showToast("Failed to update POS type.", "error"); }
          finally { setHwPosTypeSaving(false); }
        };

        const totalOutstanding = hardwareDeployments.reduce((sum, d) => sum + (d.balanceDue ?? 0), 0);

        return (
          <div className="space-y-6">
            {/* Header */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-blue-600" /> Hardware Deployments
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">Tablets and thermal printers deployed to Food POS and Retail POS customers</p>
                </div>
                <button
                  onClick={() => {
                    setHwDeployForm({ assetType: "TABLET", deviceModel: "", serialNumber: "", agreedValue: "", initialDeposit: "", depositDate: "", deployedDate: new Date().toISOString().slice(0, 10), condition: "", notes: "" });
                    setHwDeployModal({ orgId: null, orgName: "" });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition"
                >
                  <Plus size={15} /> Deploy Device
                </button>
              </div>

              {/* Summary stats */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                  <p className="text-xs text-slate-400">Active Deployments</p>
                  <p className="text-xl font-bold text-slate-800 dark:text-white mt-0.5">
                    {hardwareDeployments.filter(d => d.status === "DEPLOYED").length}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                  <p className="text-xs text-slate-400">Paid Off</p>
                  <p className="text-xl font-bold text-emerald-600 mt-0.5">
                    {hardwareDeployments.filter(d => d.status === "PAID_OFF").length}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3">
                  <p className="text-xs text-slate-400">Total Outstanding</p>
                  <p className="text-xl font-bold text-blue-600 mt-0.5">{fmt(totalOutstanding)}</p>
                </div>
              </div>
            </div>

            {/* POS Organisations */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">POS Organisations</h3>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={hwOrgSearch}
                    onChange={e => setHwOrgSearch(e.target.value)}
                    placeholder="Search orgs…"
                    className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Org</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">POS Type</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Devices</th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {filteredOrgs.slice(0, hwOrgSearch ? 50 : 20).map(org => {
                      const orgDevices = hardwareDeployments.filter(d => d.orgId === org.id);
                      return (
                        <tr key={org.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                          <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-100">{org.name}</td>
                          <td className="px-3 py-2.5">
                            {org.posType ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                                {org.posType === "FOOD_POS" ? "Food POS" : "Retail POS"}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-slate-500">{orgDevices.length > 0 ? `${orgDevices.length} device${orgDevices.length > 1 ? "s" : ""}` : "—"}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                onClick={() => setHwPosTypeModal({ orgId: org.id, orgName: org.name, posType: org.posType || "" })}
                                className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 transition"
                              >
                                {org.posType ? "Change" : "Set POS Type"}
                              </button>
                              {org.posType && (
                                <button
                                  onClick={() => {
                                    setHwDeployForm({ assetType: "TABLET", deviceModel: "", serialNumber: "", agreedValue: "", initialDeposit: "", depositDate: "", deployedDate: new Date().toISOString().slice(0, 10), condition: "", notes: "" });
                                    setHwDeployModal({ orgId: org.id, orgName: org.name });
                                  }}
                                  className="text-xs text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 transition flex items-center gap-0.5"
                                >
                                  <Plus size={11} /> Deploy
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredOrgs.length === 0 && (
                      <tr><td colSpan={4} className="px-3 py-8 text-center text-xs text-slate-400">No organisations found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Deployments table */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">All Deployments</h3>
              {!hardwareLoaded ? (
                <p className="text-xs text-slate-400 py-8 text-center">Loading…</p>
              ) : hardwareDeployments.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No devices deployed yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-700">
                        <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Org</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Device</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Agreed</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Paid</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Balance Due</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Status</th>
                        <th className="text-left px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Condition</th>
                        <th className="px-3 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {hardwareDeployments.map(d => (
                        <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                          <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-100">{d.orgName}</td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                              {ASSET_ICON[d.assetType]} {d.deviceModel || (ASSET_LABEL[d.assetType] ?? d.assetType)}
                            </span>
                            {d.serialNumber && <p className="text-xs text-slate-400 mt-0.5">S/N: {d.serialNumber}</p>}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">{fmt(d.agreedValue)}</td>
                          <td className="px-3 py-2.5 text-xs text-emerald-600 dark:text-emerald-400">{fmt(d.totalPaid)}</td>
                          <td className="px-3 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400">{fmt(d.balanceDue)}</td>
                          <td className="px-3 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[d.status] ?? ""}`}>
                              {d.status?.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            {d.condition ? (
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CONDITION_BADGE[d.condition] ?? ""}`}>{d.condition}</span>
                            ) : <span className="text-xs text-slate-400">—</span>}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                onClick={() => {
                                  setHwPaymentForm({ amount: "", paymentDate: new Date().toISOString().slice(0, 10), note: "" });
                                  setHwPaymentModal({ deploymentId: d.id, orgName: d.orgName, assetType: d.assetType });
                                }}
                                disabled={d.status === "PAID_OFF"}
                                className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 disabled:opacity-40 disabled:cursor-not-allowed transition"
                              >
                                + Payment
                              </button>
                              <button
                                onClick={() => setHwDetailModal(d)}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                                title="View history"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* ── Deploy Device Modal ── */}
            {hwDeployModal && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md">
                  <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100">Deploy Device</h3>
                    <button onClick={() => setHwDeployModal(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition"><X size={16} /></button>
                  </div>
                  <div className="p-5 space-y-3">
                    {/* Org picker */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Organisation *</label>
                      <select
                        value={hwDeployModal.orgId ?? ""}
                        onChange={e => {
                          const org = orgs.find(o => o.id === e.target.value);
                          setHwDeployModal(prev => ({ ...prev, orgId: e.target.value, orgName: org?.name ?? "" }));
                        }}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select a POS organisation…</option>
                        {orgs.filter(o => o.posType).map(o => (
                          <option key={o.id} value={o.id}>{o.name} ({o.posType === "FOOD_POS" ? "Food POS" : "Retail POS"})</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Asset Type *</label>
                        <select
                          value={hwDeployForm.assetType}
                          onChange={e => setHwDeployForm(f => ({ ...f, assetType: e.target.value }))}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="TABLET">Tablet</option>
                          <option value="THERMAL_PRINTER">Thermal Printer</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Condition</label>
                        <select
                          value={hwDeployForm.condition}
                          onChange={e => setHwDeployForm(f => ({ ...f, condition: e.target.value }))}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">— Select —</option>
                          <option value="NEW">New</option>
                          <option value="GOOD">Good</option>
                          <option value="FAIR">Fair</option>
                          <option value="DAMAGED">Damaged</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        {hwDeployForm.assetType === "TABLET" ? "Tablet Brand / Model" : "Printer Brand / Model"}
                      </label>
                      <input
                        value={hwDeployForm.deviceModel}
                        onChange={e => setHwDeployForm(f => ({ ...f, deviceModel: e.target.value }))}
                        placeholder={hwDeployForm.assetType === "TABLET" ? "e.g. Samsung Tab A8, Lenovo Tab M10" : "e.g. Epson TM-T82, MUNBYN ITPP047"}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Serial Number</label>
                      <input
                        value={hwDeployForm.serialNumber}
                        onChange={e => setHwDeployForm(f => ({ ...f, serialNumber: e.target.value }))}
                        placeholder="e.g. SN-20240712"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Agreed Value (₦) *</label>
                        <input
                          type="number" min="0" step="100"
                          value={hwDeployForm.agreedValue}
                          onChange={e => setHwDeployForm(f => ({ ...f, agreedValue: e.target.value }))}
                          placeholder="0.00"
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Initial Deposit (₦)</label>
                        <input
                          type="number" min="0" step="100"
                          value={hwDeployForm.initialDeposit}
                          onChange={e => setHwDeployForm(f => ({ ...f, initialDeposit: e.target.value }))}
                          placeholder="0.00"
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Deployed Date *</label>
                        <input
                          type="date"
                          value={hwDeployForm.deployedDate}
                          onChange={e => setHwDeployForm(f => ({ ...f, deployedDate: e.target.value }))}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Deposit Date</label>
                        <input
                          type="date"
                          value={hwDeployForm.depositDate}
                          onChange={e => setHwDeployForm(f => ({ ...f, depositDate: e.target.value }))}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Notes</label>
                      <textarea
                        value={hwDeployForm.notes}
                        onChange={e => setHwDeployForm(f => ({ ...f, notes: e.target.value }))}
                        rows={2}
                        placeholder="Agreement details, terms, etc."
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 p-5 border-t border-slate-100 dark:border-slate-700">
                    <button onClick={() => setHwDeployModal(null)} className="flex-1 px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">Cancel</button>
                    <button
                      onClick={doDeployDevice}
                      disabled={hwDeploySaving || !hwDeployModal.orgId || !hwDeployForm.agreedValue || !hwDeployForm.deployedDate}
                      className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50 transition"
                    >
                      {hwDeploySaving ? "Saving…" : "Deploy Device"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── Record Payment Modal ── */}
            {hwPaymentModal && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-sm">
                  <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
                    <div>
                      <h3 className="font-semibold text-slate-800 dark:text-slate-100">Record Payment</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{hwPaymentModal.orgName} — {ASSET_LABEL[hwPaymentModal.assetType] ?? hwPaymentModal.assetType}</p>
                    </div>
                    <button onClick={() => setHwPaymentModal(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition"><X size={16} /></button>
                  </div>
                  <div className="p-5 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Amount (₦) *</label>
                      <input
                        type="number" min="0.01" step="100"
                        value={hwPaymentForm.amount}
                        onChange={e => setHwPaymentForm(f => ({ ...f, amount: e.target.value }))}
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Payment Date *</label>
                      <input
                        type="date"
                        value={hwPaymentForm.paymentDate}
                        onChange={e => setHwPaymentForm(f => ({ ...f, paymentDate: e.target.value }))}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Note</label>
                      <input
                        value={hwPaymentForm.note}
                        onChange={e => setHwPaymentForm(f => ({ ...f, note: e.target.value }))}
                        placeholder="e.g. Bank transfer, cash"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 p-5 border-t border-slate-100 dark:border-slate-700">
                    <button onClick={() => setHwPaymentModal(null)} className="flex-1 px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">Cancel</button>
                    <button
                      onClick={doRecordPayment}
                      disabled={hwPaymentSaving || !hwPaymentForm.amount}
                      className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl disabled:opacity-50 transition"
                    >
                      {hwPaymentSaving ? "Saving…" : "Record Payment"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── Set POS Type Modal ── */}
            {hwPosTypeModal && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-sm">
                  <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
                    <div>
                      <h3 className="font-semibold text-slate-800 dark:text-slate-100">Set POS Type</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{hwPosTypeModal.orgName}</p>
                    </div>
                    <button onClick={() => setHwPosTypeModal(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition"><X size={16} /></button>
                  </div>
                  <div className="p-5">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">POS Type</label>
                    <select
                      value={hwPosTypeModal.posType ?? ""}
                      onChange={e => setHwPosTypeModal(prev => ({ ...prev, posType: e.target.value }))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">None (remove POS status)</option>
                      <option value="FOOD_POS">Food POS</option>
                      <option value="RETAIL_POS">Retail POS</option>
                    </select>
                  </div>
                  <div className="flex gap-2 p-5 border-t border-slate-100 dark:border-slate-700">
                    <button onClick={() => setHwPosTypeModal(null)} className="flex-1 px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">Cancel</button>
                    <button
                      onClick={doSetPosType}
                      disabled={hwPosTypeSaving}
                      className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50 transition"
                    >
                      {hwPosTypeSaving ? "Saving…" : "Save"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── Payment History Detail Modal ── */}
            {hwDetailModal && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
                  <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
                    <div>
                      <h3 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        {ASSET_ICON[hwDetailModal.assetType]} {hwDetailModal.deviceModel || (ASSET_LABEL[hwDetailModal.assetType] ?? hwDetailModal.assetType)}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{hwDetailModal.orgName} · Deployed {hwDetailModal.deployedDate}</p>
                    </div>
                    <button onClick={() => setHwDetailModal(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition"><X size={16} /></button>
                  </div>
                  <div className="p-5 overflow-y-auto space-y-4">
                    {/* Summary */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 text-center">
                        <p className="text-xs text-slate-400">Agreed Value</p>
                        <p className="text-sm font-bold text-slate-800 dark:text-white mt-0.5">{fmt(hwDetailModal.agreedValue)}</p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 text-center">
                        <p className="text-xs text-slate-400">Total Paid</p>
                        <p className="text-sm font-bold text-emerald-600 mt-0.5">{fmt(hwDetailModal.totalPaid)}</p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 text-center">
                        <p className="text-xs text-slate-400">Balance Due</p>
                        <p className="text-sm font-bold text-rose-600 mt-0.5">{fmt(hwDetailModal.balanceDue)}</p>
                      </div>
                    </div>
                    {/* Meta */}
                    <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                      {hwDetailModal.serialNumber && <p>Serial: <span className="font-medium text-slate-700 dark:text-slate-300">{hwDetailModal.serialNumber}</span></p>}
                      {hwDetailModal.condition && <p>Condition: <span className={`px-1.5 py-0.5 rounded-full font-medium ${CONDITION_BADGE[hwDetailModal.condition] ?? ""}`}>{hwDetailModal.condition}</span></p>}
                      {hwDetailModal.notes && <p className="italic">"{hwDetailModal.notes}"</p>}
                    </div>
                    {/* Payment history */}
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">Payment History</h4>
                      {(hwDetailModal.payments ?? []).length === 0 ? (
                        <p className="text-xs text-slate-400">No payments recorded yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {[...(hwDetailModal.payments ?? [])].sort((a, b) => a.paymentDate > b.paymentDate ? -1 : 1).map(p => (
                            <div key={p.id} className="flex items-center justify-between bg-slate-50 dark:bg-slate-700/40 rounded-xl px-3 py-2">
                              <div>
                                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">{fmt(p.amount)}</p>
                                {p.note && <p className="text-xs text-slate-400">{p.note}</p>}
                              </div>
                              <p className="text-xs text-slate-400">{p.paymentDate}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="p-5 border-t border-slate-100 dark:border-slate-700 flex-shrink-0">
                    <button
                      onClick={() => {
                        setHwPaymentForm({ amount: "", paymentDate: new Date().toISOString().slice(0, 10), note: "" });
                        setHwPaymentModal({ deploymentId: hwDetailModal.id, orgName: hwDetailModal.orgName, assetType: hwDetailModal.assetType });
                      }}
                      disabled={hwDetailModal.status === "PAID_OFF"}
                      className="w-full px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      + Record Payment
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── CONVENIENCE FEES TAB ────────────────────────────────────────────── */}
      {tab === "conv-fees" && (() => {
        const fmtMoney = (v) => v == null ? "—" : Number(v).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const rows = convFees?.rows ?? [];
        const filtered = rows.filter(r =>
          !convFeeSearch || r.orgName?.toLowerCase().includes(convFeeSearch.toLowerCase())
        );
        const outstanding = rows.filter(r => !r.paid);

        const getPortalLink = async (orgId) => {
          try {
            const res = await api.post(`/api/superadmin/organisations/${orgId}/fee-portal`);
            await navigator.clipboard.writeText(res.data.portalUrl);
            showToast("Portal link copied to clipboard!");
          } catch { showToast("Failed to generate portal link.", "error"); }
        };

        const confirmNotif = async (notifId, orgName) => {
          setConfirmingNotif(notifId);
          try {
            await api.post(`/api/superadmin/fee-notifications/${notifId}/confirm`);
            setPendingNotifs(prev => prev.filter(n => n.id !== notifId));
            setConvFeesLoaded(false); // force reload
            showToast(`${orgName} UBA payment confirmed & settled.`);
          } catch (e) {
            showToast(e.response?.data?.message || "Failed to confirm payment.", "error");
          } finally { setConfirmingNotif(null); }
        };

        const openDetail = async (r) => {
          setConvFeeDetail({ orgId: r.orgId, orgName: r.orgName, date: r.settlementDate, orders: [], loading: true });
          try {
            const res = await api.get(`/api/superadmin/convenience-fees/${r.orgId}/${r.settlementDate}/orders`);
            setConvFeeDetail(prev => prev && ({ ...prev, orders: res.data, loading: false }));
          } catch {
            setConvFeeDetail(prev => prev && ({ ...prev, loading: false }));
            showToast("Failed to load order details.", "error");
          }
        };

        const markPaid = async (orgId, date) => {
          const key = `${orgId}_${date}`;
          setMarkingPaid(prev => new Set(prev).add(key));
          try {
            await api.post(`/api/superadmin/convenience-fees/${orgId}/${date}/mark-paid`, {});
            setConvFees(prev => ({
              ...prev,
              rows: prev.rows.map(r =>
                r.orgId === orgId && r.settlementDate === date
                  ? { ...r, paid: true, paidAt: new Date().toISOString() }
                  : r
              ),
              totalPaid: (parseFloat(prev.totalPaid) + parseFloat(rows.find(r => r.orgId === orgId && r.settlementDate === date)?.totalFees ?? 0)).toFixed(4),
              totalOutstanding: (parseFloat(prev.totalOutstanding) - parseFloat(rows.find(r => r.orgId === orgId && r.settlementDate === date)?.totalFees ?? 0)).toFixed(4),
            }));
            showToast("Marked as paid.");
          } catch (e) {
            showToast(e.response?.data?.message || "Failed to mark as paid.", "error");
          } finally {
            setMarkingPaid(prev => { const s = new Set(prev); s.delete(key); return s; });
          }
        };

        const unmarkPaid = async (orgId, date) => {
          const key = `${orgId}_${date}`;
          setMarkingPaid(prev => new Set(prev).add(key));
          try {
            await api.delete(`/api/superadmin/convenience-fees/${orgId}/${date}/mark-paid`);
            setConvFees(prev => ({
              ...prev,
              rows: prev.rows.map(r =>
                r.orgId === orgId && r.settlementDate === date
                  ? { ...r, paid: false, paidAt: null }
                  : r
              ),
            }));
            showToast("Unmarked.");
          } catch { showToast("Failed to unmark.", "error"); }
          finally {
            setMarkingPaid(prev => { const s = new Set(prev); s.delete(key); return s; });
          }
        };

        return (
          <div className="space-y-5">
            {/* Summary cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Total Earned (all time)</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">₦{fmtMoney(convFees?.totalEarned)}</p>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-emerald-200 dark:border-emerald-800 p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Total Received</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">₦{fmtMoney(convFees?.totalPaid)}</p>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-amber-200 dark:border-amber-800 p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Outstanding ({outstanding.length} days)</p>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">₦{fmtMoney(convFees?.totalOutstanding)}</p>
              </div>
            </div>

            {/* Search + refresh */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={convFeeSearch}
                  onChange={e => setConvFeeSearch(e.target.value)}
                  placeholder="Search org…"
                  className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                />
              </div>
              <button
                onClick={() => { setConvFeesLoaded(false); setConvFeesLoading(true); api.get("/api/superadmin/convenience-fees").then(r => { setConvFees(r.data); setConvFeesLoaded(true); }).catch(() => {}).finally(() => setConvFeesLoading(false)); }}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-blue-600"
              >
                <RefreshCw size={14} className={convFeesLoading ? "animate-spin" : ""} />
              </button>
            </div>

            {/* Pending confirmations — can be UBA (always manual) or Flutterwave (should
                auto-confirm via webhook; one showing up here usually means that failed) */}
            {pendingNotifs.length > 0 && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-4 space-y-2">
                <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-2">
                  <Clock size={14} /> {pendingNotifs.length} Pending Confirmation{pendingNotifs.length > 1 ? "s" : ""}
                </p>
                {pendingNotifs.map(n => (
                  <div key={n.id} className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg px-3 py-2 text-sm">
                    <div>
                      <p className="font-medium text-slate-800 dark:text-slate-100">{n.organisation?.name || "Organisation"}</p>
                      <p className="text-xs text-slate-400">₦{Number(n.totalAmount).toLocaleString("en-NG", { minimumFractionDigits: 2 })} · {n.paymentMethod || "—"} · {new Date(n.notifiedAt).toLocaleString("en-NG", { dateStyle: "short", timeStyle: "short" })}</p>
                    </div>
                    <button
                      onClick={() => confirmNotif(n.id, n.organisation?.name)}
                      disabled={confirmingNotif === n.id}
                      className="px-3 py-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-50 transition">
                      {confirmingNotif === n.id ? "Confirming…" : "Confirm Received"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Table */}
            {convFeesLoading ? (
              <div className="flex justify-center py-16"><Spinner /></div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-sm">No convenience fee records found.</div>
            ) : (
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700 text-left">
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Date</th>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Organisation</th>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide text-center">Orders</th>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide text-right">Fee Owed</th>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide text-center">Status</th>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide text-right">Action</th>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide text-center">Portal</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {filtered.map(r => {
                      const key = `${r.orgId}_${r.settlementDate}`;
                      const busy = markingPaid.has(key);
                      return (
                        <tr key={key} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{fmtDate(r.settlementDate)}</td>
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{r.orgName}</td>
                          <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-300">{r.orderCount}</td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-800 dark:text-slate-100">₦{fmtMoney(r.totalFees)}</td>
                          <td className="px-4 py-3 text-center">
                            {r.paid ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-full">
                                <CheckCircle size={11} /> Paid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded-full">
                                <Clock size={11} /> Pending
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {r.paid ? (
                              <button
                                onClick={() => unmarkPaid(r.orgId, r.settlementDate)}
                                disabled={busy}
                                className="text-xs text-slate-400 hover:text-rose-500 disabled:opacity-40 transition"
                              >
                                {busy ? "…" : "Unmark"}
                              </button>
                            ) : (
                              <button
                                onClick={() => markPaid(r.orgId, r.settlementDate)}
                                disabled={busy}
                                className="px-3 py-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-40 transition"
                              >
                                {busy ? "…" : "Mark Paid"}
                              </button>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button onClick={() => getPortalLink(r.orgId)}
                              className="text-xs text-blue-600 hover:text-blue-800 underline underline-offset-2 font-medium"
                              title="Copy portal link for this org">
                              Copy Link
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => openDetail(r)}
                              className="p-1.5 rounded text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                              title="View orders">
                              <Eye size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Conv Fee Order Detail Modal */}
      {convFeeDetail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-700">
              <div>
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">{convFeeDetail.orgName}</h3>
                <p className="text-sm text-slate-500">{convFeeDetail.date} &mdash; Order Breakdown</p>
              </div>
              <button onClick={() => setConvFeeDetail(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-auto flex-1 p-2">
              {convFeeDetail.loading ? (
                <div className="flex justify-center items-center py-16">
                  <RefreshCw size={24} className="animate-spin text-blue-500" />
                </div>
              ) : convFeeDetail.orders.length === 0 ? (
                <p className="text-center py-12 text-slate-400 text-sm">No orders found for this date.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs uppercase text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50">
                      <th className="px-3 py-2 text-left">Order #</th>
                      <th className="px-3 py-2 text-left">Time</th>
                      <th className="px-3 py-2 text-right">Order Total</th>
                      <th className="px-3 py-2 text-right">Conv. Fee</th>
                      <th className="px-3 py-2 text-center">Method</th>
                      <th className="px-3 py-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {convFeeDetail.orders.map(o => (
                      <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="px-3 py-2 font-mono text-xs text-slate-700 dark:text-slate-200">{o.orderNumber}</td>
                        <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                          {new Date(o.createdAt).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-slate-800 dark:text-slate-100">
                          ₦{Number(o.total).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-blue-600">
                          ₦{Number(o.convenienceFee).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2 text-center text-slate-500 capitalize">{o.paymentMethod || "—"}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            o.status === "completed" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                            : o.status === "cancelled" ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                          }`}>{o.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 font-semibold">
                      <td colSpan={3} className="px-3 py-2 text-slate-700 dark:text-slate-200">Total ({convFeeDetail.orders.length} orders)</td>
                      <td className="px-3 py-2 text-right text-blue-700 dark:text-blue-400">
                        ₦{convFeeDetail.orders.reduce((s, o) => s + Number(o.convenienceFee), 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                      </td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "inventory-resets" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Inventory Reset Requests</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Restaurants requesting a fresh start — permanently wiping stock movement/purchase
                history and zeroing ingredient stock. Nothing happens until you approve.
              </p>
            </div>
            <button onClick={() => { setInventoryResetsLoaded(false); }}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-500 hover:text-blue-600">
              <RefreshCw size={14} className={inventoryResetsLoading ? "animate-spin" : ""} />
            </button>
          </div>

          {inventoryResetsLoading ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : inventoryResets.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-sm">No pending fresh-start requests.</div>
          ) : (
            <div className="space-y-3">
              {inventoryResets.map(r => (
                <div key={r.id} className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{r.orgName}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Requested by {r.requestedBy} · {new Date(r.createdAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                      {r.note && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 italic">"{r.note}"</p>}
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 font-medium">{r.ingredientCount} ingredients</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 font-medium">{r.movementCount} movements</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 font-medium">{r.receiptCount} receipts</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => doDecideInventoryReset(r, false)} disabled={decidingResetId === r.id}
                        className="px-3 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg disabled:opacity-50 hover:bg-slate-200 dark:hover:bg-slate-600 transition">
                        Reject
                      </button>
                      <button onClick={() => doDecideInventoryReset(r, true)} disabled={decidingResetId === r.id}
                        className="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg disabled:opacity-50 transition">
                        {decidingResetId === r.id ? "Processing…" : "Approve & Wipe"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "fee-intel" && (() => {
        const fmtMoney = (v) => v == null ? "—" : Number(v).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const activeRecs = feeRecommendations.filter(r => !r.dismissed);
        const TREND_STYLE = {
          UP: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300",
          DOWN: "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300",
          NEW: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
          INACTIVE: "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400",
          FLAT: "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400",
        };
        const RECON_STYLE = {
          RECONCILED: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300",
          PARTIALLY_RECONCILED: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
          UNRECONCILED: "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300",
          EXCEPTION: "bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300",
        };

        return (
          <div className="space-y-6">
            <DateRangeFilter value={feeIntelRange} onChange={(r) => { setFeeIntelRange(r); setFeeOrgsPage(0); }} />

            {/* KPI overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Total Fees Generated" value={feeOverview ? `₦${fmtMoney(feeOverview.totalEarned)}` : "—"} icon={DollarSign} color="bg-blue-500" />
              <StatCard label="Fees Received" value={feeOverview ? `₦${fmtMoney(feeOverview.totalCollected)}` : "—"} icon={CheckCircle} color="bg-emerald-500" />
              <StatCard label="Outstanding Fees" value={feeOverview ? `₦${fmtMoney(feeOverview.totalOutstanding)}` : "—"} icon={AlertTriangle} color="bg-amber-500" />
              <StatCard label="Orgs Generating Fees" value={feeOverview?.organisationsGeneratingFees ?? "—"} icon={Building2} color="bg-indigo-500" />
              <StatCard label="Total Eligible Sales" value={feeOverview ? `₦${fmtMoney(feeOverview.eligibleSales)}` : "—"} icon={TrendingUp} color="bg-purple-500" />
              <StatCard label="Effective Fee Rate" value={feeOverview?.effectiveFeeRatePercent != null ? `${feeOverview.effectiveFeeRatePercent.toFixed(2)}%` : "—"} icon={Tag} color="bg-pink-500" />
              <StatCard label="Collection Rate" value={feeOverview?.collectionRatePercent != null ? `${feeOverview.collectionRatePercent.toFixed(1)}%` : "—"} icon={CheckSquare} color="bg-teal-500" />
              <StatCard label="Reconciliation" value={feeOverview ? `${feeOverview.reconciledCount} ok / ${feeOverview.unreconciledCount + feeOverview.partiallyReconciledCount + feeOverview.exceptionCount} flagged` : "—"} icon={Clock} color="bg-slate-500" />
            </div>

            {/* Fee backfill — recovers online orders that recorded 0 fee before the server-side fallback shipped */}
            <div className="bg-amber-50 dark:bg-amber-900/20 backdrop-blur-sm rounded-2xl shadow-sm border border-amber-200 dark:border-amber-800 p-5">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-1 flex items-center gap-2">
                <AlertTriangle size={16} /> Backfill today's missing online fees
              </p>
              <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mb-4">
                Movara/online orders placed before the fix recorded ₦0 convenience fee. This recomputes and sets the fee
                for today's affected orders only — it never changes what the customer already paid.
              </p>
              {feeBackfillResult && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400 mb-3">
                  ✅ Updated {feeBackfillResult.ordersUpdated} orders, added ₦{Number(feeBackfillResult.totalFeeAdded).toLocaleString("en", { minimumFractionDigits: 2 })} in fees.
                </p>
              )}
              {!feeBackfillPreview && (
                <button onClick={previewFeeBackfill}
                        className="px-4 py-2 text-sm font-medium rounded-lg bg-amber-600 text-white hover:bg-amber-700">
                  Preview today's affected orders
                </button>
              )}
              {feeBackfillPreview?.loading && <div className="flex justify-center py-4"><Spinner /></div>}
              {feeBackfillPreview && !feeBackfillPreview.loading && (
                <div>
                  {feeBackfillPreview.rows.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">No affected orders found for today.</p>
                  ) : (
                    <>
                      <div className="overflow-x-auto max-h-64 mb-3 border border-amber-200 dark:border-amber-800 rounded-lg">
                        <table className="w-full text-xs">
                          <thead className="bg-amber-100 dark:bg-amber-900/40 sticky top-0">
                            <tr>
                              <th className="px-3 py-2 text-left">Order</th>
                              <th className="px-3 py-2 text-left">Org</th>
                              <th className="px-3 py-2 text-right">Subtotal</th>
                              <th className="px-3 py-2 text-right">Fee to add</th>
                            </tr>
                          </thead>
                          <tbody>
                            {feeBackfillPreview.rows.map(row => (
                              <tr key={row.orderId} className="border-t border-amber-100 dark:border-amber-900/40">
                                <td className="px-3 py-1.5">{row.orderNumber}</td>
                                <td className="px-3 py-1.5">{row.orgName}</td>
                                <td className="px-3 py-1.5 text-right">₦{Number(row.subtotal).toLocaleString("en", { minimumFractionDigits: 2 })}</td>
                                <td className="px-3 py-1.5 text-right font-semibold">₦{Number(row.computedFee).toLocaleString("en", { minimumFractionDigits: 2 })}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="text-sm font-medium text-amber-800 dark:text-amber-300 mb-3">
                        Total fee to add: ₦{feeBackfillPreview.rows.reduce((s, r) => s + Number(r.computedFee), 0).toLocaleString("en", { minimumFractionDigits: 2 })}
                        {" "}across {feeBackfillPreview.rows.length} orders
                      </p>
                      <div className="flex gap-2">
                        <button onClick={applyFeeBackfill} disabled={feeBackfillApplying}
                                className="px-4 py-2 text-sm font-medium rounded-lg bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50">
                          {feeBackfillApplying ? "Applying…" : "Apply backfill"}
                        </button>
                        <button onClick={() => setFeeBackfillPreview(null)} disabled={feeBackfillApplying}
                                className="px-4 py-2 text-sm font-medium rounded-lg border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400">
                          Cancel
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Ask Lumi Insights */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-2">
                <Lightbulb size={16} className="text-amber-500" /> Ask Lumi — Business Insights
              </p>
              <p className="text-xs text-slate-400 mb-4">Computed from real numbers, not AI-generated text — ask Lumi in chat to discuss any of these.</p>
              {feeIntelLoading ? (
                <div className="flex justify-center py-6"><Spinner /></div>
              ) : activeRecs.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">No active recommendations — all clear for this period.</p>
              ) : (
                <div className="space-y-3">
                  {activeRecs.map(r => (
                    <div key={r.key} className="border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 dark:text-white">{r.title}</p>
                          <p className="text-xs text-slate-500 mt-1">{r.metrics}</p>
                          <p className="text-xs text-slate-400 mt-1">{r.reason}</p>
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">{r.period}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300">{r.confidence}</span>
                          </div>
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-medium">Next: {r.nextAction}</p>
                        </div>
                        <div className="flex flex-col gap-1.5 items-end shrink-0">
                          {r.orgId && (
                            <button onClick={() => openFeeOrgDetail(r.orgId, r.orgName)}
                              className="text-xs text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap">View org</button>
                          )}
                          <button onClick={() => dismissFeeRecommendation(r.key)}
                            className="text-xs text-slate-400 hover:text-rose-600 whitespace-nowrap">Dismiss</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Organisation Performance */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="flex items-center justify-between p-5 pb-4 flex-wrap gap-2">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Organisation Performance</p>
                <select value={feeOrgsSort} onChange={e => { setFeeOrgsSort(e.target.value); setFeeOrgsPage(0); }}
                  className="text-xs border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-700 dark:text-white">
                  <option value="fees">Highest fees generated</option>
                  <option value="outstanding">Highest outstanding</option>
                  <option value="sales">Highest sales</option>
                  <option value="collectionRateAsc">Lowest collection rate</option>
                  <option value="inactive">Longest inactive</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60">
                      {["Organisation", "Arrangement", "Sales", "Orders", "Avg Order", "Avg Orders/Wk", "Avg Sales/Wk", "Earned", "Received", "Outstanding", "Collection %", "Trend", "Status", ""].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {(feeOrgs?.content ?? []).map(row => (
                      <tr key={row.orgId} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-white whitespace-nowrap">{row.orgName}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{row.feeArrangement}</td>
                        <td className="px-4 py-3 whitespace-nowrap">₦{fmtMoney(row.eligibleSales)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{row.totalOrders}</td>
                        <td className="px-4 py-3 whitespace-nowrap">₦{fmtMoney(row.avgOrderValue)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{row.avgOrdersPerWeek != null ? row.avgOrdersPerWeek.toFixed(1) : "—"}</td>
                        <td className="px-4 py-3 whitespace-nowrap">₦{fmtMoney(row.avgSalesPerWeek)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">₦{fmtMoney(row.feesEarned)}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-emerald-600 dark:text-emerald-400">₦{fmtMoney(row.feesReceived)}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-amber-600 dark:text-amber-400">₦{fmtMoney(row.outstanding)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{row.collectionRatePercent != null ? `${row.collectionRatePercent.toFixed(0)}%` : "—"}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${TREND_STYLE[row.trend] || TREND_STYLE.FLAT}`}>{row.trend}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${RECON_STYLE[row.reconciliationStatus] || RECON_STYLE.UNRECONCILED}`}>
                            {row.reconciliationStatus.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => openFeeOrgDetail(row.orgId, row.orgName)}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium">View</button>
                        </td>
                      </tr>
                    ))}
                    {(feeOrgs?.content ?? []).length === 0 && (
                      <tr><td colSpan={14} className="px-4 py-10 text-center text-slate-400 text-sm">
                        {feeIntelLoading ? "Loading…" : "No fee-generating organisations in this period."}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {feeOrgs && feeOrgs.totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t border-slate-100 dark:border-slate-700">
                  <button disabled={feeOrgsPage === 0} onClick={() => setFeeOrgsPage(p => p - 1)}
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 disabled:opacity-40">Prev</button>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Page {feeOrgsPage + 1} of {feeOrgs.totalPages}</span>
                  <button disabled={feeOrgsPage + 1 >= feeOrgs.totalPages} onClick={() => setFeeOrgsPage(p => p + 1)}
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 disabled:opacity-40">Next</button>
                </div>
              )}
            </div>

            {/* Revenue Trends */}
            <div className="grid md:grid-cols-2 gap-6">
              <ChartCard title="Fees Generated vs Received — Monthly" loading={feeIntelLoading}>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={feeTrends?.monthlyEarnedVsCollected ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={70} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="earned" name="Earned" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
              <ChartCard title="Revenue Contribution by Organisation" loading={feeIntelLoading}>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={feeTrends?.revenueByOrg ?? []} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="orgName" tick={{ fontSize: 10 }} width={110} />
                    <Tooltip />
                    <Bar dataKey="fees" fill="#6366f1" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
              <ChartCard title="Collection Rate Trend" loading={feeIntelLoading}>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={feeTrends?.collectionRateTrend ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={50} tickFormatter={v => `${v}%`} />
                    <Tooltip formatter={v => `${Number(v).toFixed(1)}%`} />
                    <Area type="monotone" dataKey="collectionRatePercent" name="Collection %" stroke="#10b981" fill="#10b98133" />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* Reconciliation Exceptions */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Reconciliation Exceptions</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
                Manually confirmed via the Conv. Fees tab — not yet verified against actual bank receipts.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      {["Organisation", "Period", "Type", "Amount Due", "Days Outstanding", "Note"].map(h => (
                        <th key={h} className="text-left px-3 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {feeExceptions.map((e, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 whitespace-nowrap">{e.orgName}</td>
                        <td className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{e.periodDate}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${RECON_STYLE[e.type] || RECON_STYLE.UNRECONCILED}`}>
                            {e.type.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">₦{fmtMoney(e.amountDue)}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{e.daysOutstanding}d</td>
                        <td className="px-3 py-2 text-xs text-slate-400 dark:text-slate-500">{e.note || "—"}</td>
                      </tr>
                    ))}
                    {feeExceptions.length === 0 && (
                      <tr><td colSpan={6} className="px-3 py-10 text-center text-slate-400 text-sm">
                        {feeIntelLoading ? "Loading…" : "No reconciliation exceptions in this period."}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Fee Intelligence — organisation detail */}
      {feeOrgDetail && (() => {
        const fmtMoney = (v) => v == null ? "—" : Number(v).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
               onClick={() => setFeeOrgDetail(null)}>
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto"
                 onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">{feeOrgDetail.orgName}</h3>
                <button onClick={() => setFeeOrgDetail(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                  <X size={18} />
                </button>
              </div>
              <div className="p-5">
                {feeOrgDetail.loading ? (
                  <div className="flex justify-center py-10"><Spinner /></div>
                ) : !feeOrgDetail.data ? (
                  <p className="text-sm text-slate-400 text-center py-10">Failed to load organisation detail.</p>
                ) : (
                  <div className="space-y-5">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{feeOrgDetail.data.feeArrangement}</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div><p className="text-xs text-slate-400">Eligible Sales</p><p className="font-semibold text-slate-800 dark:text-white">₦{fmtMoney(feeOrgDetail.data.eligibleSales)}</p></div>
                      <div><p className="text-xs text-slate-400">Earned</p><p className="font-semibold text-slate-800 dark:text-white">₦{fmtMoney(feeOrgDetail.data.feesEarned)}</p></div>
                      <div><p className="text-xs text-slate-400">Received</p><p className="font-semibold text-emerald-600 dark:text-emerald-400">₦{fmtMoney(feeOrgDetail.data.feesReceived)}</p></div>
                      <div><p className="text-xs text-slate-400">Outstanding</p><p className="font-semibold text-amber-600 dark:text-amber-400">₦{fmtMoney(feeOrgDetail.data.outstanding)}</p></div>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Order Activity</p>
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={feeOrgDetail.data.dailyOrders}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Bar dataKey="orderCount" name="Orders" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Settlement History</p>
                      <div className="space-y-1 max-h-48 overflow-y-auto">
                        {feeOrgDetail.data.settlementHistory.length === 0 && (
                          <p className="text-xs text-slate-400">No settlement records in this period.</p>
                        )}
                        {feeOrgDetail.data.settlementHistory.map((s, i) => (
                          <div key={i} className="flex justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-700">
                            <span className="text-slate-600 dark:text-slate-300">{s.settlementDate}</span>
                            <span className="text-slate-600 dark:text-slate-300">₦{fmtMoney(s.totalFees)}</span>
                            <span className={s.paid ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                              {s.paid ? "Paid" : "Unpaid"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    {feeOrgDetail.data.rateChangeHistory?.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Fee Rate Change History</p>
                        <div className="space-y-1">
                          {feeOrgDetail.data.rateChangeHistory.map((c, i) => (
                            <div key={i} className="text-xs text-slate-500 dark:text-slate-400">
                              {c.field}: {c.oldValue ?? "none"} → {c.newValue ?? "none"} by {c.changedBy} on {new Date(c.changedAt).toLocaleDateString()}
                              {c.note && ` — "${c.note}"`}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modals & toasts */}
      <Toast {...toast} onClose={() => setToast({ ...toast, visible: false })} />
      <SuspendModal org={suspendTarget} onConfirm={doSuspend} onCancel={() => setSuspendTarget(null)} loading={suspending} />
      <BillingExemptModal org={billingExemptTarget} onConfirm={doSetBillingExempt} onCancel={() => setBillingExemptTarget(null)} loading={settingBillingExempt} />
      <FeeSettingsModal key={feeSettingsTarget?.id || "none"} org={feeSettingsTarget} onConfirm={doUpdateFeeSettings}
        onCancel={() => setFeeSettingsTarget(null)} loading={savingFeeSettings} />
      <FoodOrderCleanupModal org={foodOrderCleanupTarget}
        onCancel={() => setFoodOrderCleanupTarget(null)}
        onDone={(msg) => { showToast(msg); setFoodOrderCleanupTarget(null); }} />
      <ConfirmModal
        visible={!!deleteTarget}
        title="Delete Organisation"
        message={`Permanently delete "${deleteTarget?.name}"? This will remove all users, invoices, clients, and data. This cannot be undone.`}
        onConfirm={doDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
      <ConfirmModal
        visible={!!bmDeleteTarget}
        title="Delete Business Manager"
        message={`Delete "${bmDeleteTarget?.name}"? This will also remove all their commission records. This cannot be undone.`}
        onConfirm={async () => {
          setBmDeleting(true);
          try {
            await api.delete(`/api/superadmin/business-managers/${bmDeleteTarget.id}`);
            setBms(prev => prev.filter(b => b.id !== bmDeleteTarget.id));
            showToast("Business manager deleted.");
            setBmDeleteTarget(null);
          } catch { showToast("Failed to delete.", "error"); }
          finally { setBmDeleting(false); }
        }}
        onCancel={() => setBmDeleteTarget(null)}
        loading={bmDeleting}
      />
    </div>
  );
}

export default SuperAdmin;
