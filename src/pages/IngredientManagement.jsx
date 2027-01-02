// IngredientManagement.jsx — Restaurant ingredient catalog + stock ledger (Food POS)
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";
import DateRangeFilter from "../components/DateRangeFilter";
import { useOrg } from "../context/OrgContext";
import {
  Plus, Search, Edit2, Trash2, Wheat, AlertTriangle, X, Check,
  RefreshCw, History, SlidersHorizontal, UtensilsCrossed, BarChart3,
  Banknote, PackageSearch, TrendingDown, Truck, Trash,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

const STOCK_UNITS = ["g", "kg", "ml", "l", "pcs", "pack", "bottle", "bag", "box"];
const CATEGORIES = ["Grains", "Vegetables", "Meat", "Seafood", "Dairy", "Cooking Oil", "Spices", "Beverages", "Soft Drinks", "Pastries", "Soup", "Swallow", "Packaging", "Other"];

const inputCls = "w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition";

const emptyForm = () => ({
  name: "", category: "", stockUnit: "kg", quantityOnHand: 0, lowStockThreshold: 0,
  reorderQuantity: "", purchaseCost: "", supplierName: "", storageLocation: "", active: true,
  purchaseUnit: "", purchaseUnitQuantity: "",
});

// Units a stock-receipt line can be entered in for this ingredient: its own stock unit, its
// configured purchase unit (e.g. "pack"), and the fixed SI pair UnitConversionService supports.
const SI_PAIR = { g: "kg", kg: "g", ml: "l", l: "ml" };
function receiptUnitOptions(ingredient) {
  if (!ingredient) return [];
  const opts = [ingredient.stockUnit];
  if (ingredient.purchaseUnit && !opts.includes(ingredient.purchaseUnit)) opts.push(ingredient.purchaseUnit);
  const pair = SI_PAIR[ingredient.stockUnit];
  if (pair && !opts.includes(pair)) opts.push(pair);
  return opts;
}

const SI_FACTOR_TO_STOCK = { "g->kg": 1 / 1000, "kg->g": 1000, "ml->l": 1 / 1000, "l->ml": 1000 };
// Client-side mirror of UnitConversionService.convertToIngredientStockUnit — purely for live
// preview text; the backend remains the actual source of truth and re-validates on submit.
function convertPreview(qty, unit, ingredient) {
  if (!ingredient || !unit) return null;
  const u = unit.trim().toLowerCase();
  const stock = (ingredient.stockUnit || "").toLowerCase();
  if (u === stock) return qty;
  if (ingredient.purchaseUnit && u === ingredient.purchaseUnit.trim().toLowerCase() && ingredient.purchaseUnitQuantity) {
    return qty * parseFloat(ingredient.purchaseUnitQuantity);
  }
  const factor = SI_FACTOR_TO_STOCK[`${u}->${stock}`];
  return factor != null ? qty * factor : null;
}

const fmtQty = (n) => (Math.round(n * 10000) / 10000).toString();

const emptyReceiptLine = () => ({ ingredientId: "", quantity: "", unit: "", unitCost: "" });
const emptyReceiptForm = () => ({
  supplierName: "", invoiceReference: "", receivedDate: new Date().toISOString().slice(0, 10),
  notes: "", lines: [emptyReceiptLine()],
});

const WASTE_REASONS = ["Spoilage", "Prep Loss", "Burnt/Cooking Error", "Dropped/Damaged", "Expired", "Other"];
const emptyWasteLine = () => ({ ingredientId: "", quantity: "", unit: "" });
const emptyWasteForm = () => ({ reason: WASTE_REASONS[0], notes: "", lines: [emptyWasteLine()] });

const MOVEMENT_STYLES = {
  RESTOCK:            "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-700",
  RECIPE_CONSUMPTION: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-700",
  WASTE:              "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-700",
  ADJUSTMENT:         "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-700",
  RETURN:             "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-700",
  REVERSAL:           "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-400 dark:border-cyan-700",
};

function MovementTypeBadge({ type }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${MOVEMENT_STYLES[type] || "bg-slate-50 text-slate-600 border-slate-200"}`}>
      {type}
    </span>
  );
}

// Lets non-technical staff enter "1 full bag + half a bag" instead of pre-computing the kg
// themselves — each row is a bag/container count x its size, summed into the real stock unit.
function BagCalculator({ unit, onApply, onClose }) {
  const [rows, setRows] = useState([{ count: "", size: "" }]);
  const total = rows.reduce((sum, r) => {
    const c = parseFloat(r.count), s = parseFloat(r.size);
    return sum + (isNaN(c) || isNaN(s) ? 0 : c * s);
  }, 0);
  const setRow = (idx, k, v) => setRows(rs => rs.map((r, i) => i === idx ? { ...r, [k]: v } : r));
  const addRow = () => setRows(rs => [...rs, { count: "", size: "" }]);
  const removeRow = (idx) => setRows(rs => rs.filter((_, i) => i !== idx));

  return (
    <div className="mt-2 p-3 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
      <p className="text-xs text-slate-500">How much do you have? Add a row per bag size — e.g. 1 bag of 50, plus half a bag of 25.</p>
      {rows.map((r, idx) => (
        <div key={idx} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] gap-2 items-center">
          <input type="number" value={r.count} onChange={e => setRow(idx, "count", e.target.value)}
            placeholder="Bags" min="0" step="0.1" className={`${inputCls} !py-1.5 !w-full !px-2`} />
          <span className="text-xs text-slate-400">×</span>
          <input type="number" value={r.size} onChange={e => setRow(idx, "size", e.target.value)}
            placeholder={`${unit} each`} min="0" step="0.01" className={`${inputCls} !py-1.5 !w-full !px-2`} />
          <button onClick={() => removeRow(idx)} disabled={rows.length === 1}
            className="p-1 text-slate-300 hover:text-rose-500 disabled:opacity-30 transition">
            <Trash className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      <div className="flex items-center justify-between pt-1">
        <button onClick={addRow} className="text-xs font-semibold text-amber-600 hover:text-amber-700 inline-flex items-center gap-1">
          <Plus className="w-3 h-3" /> Add another size
        </button>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">= {total} {unit}</p>
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={onClose}
          className="flex-1 px-3 py-1.5 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 transition">
          Cancel
        </button>
        <button onClick={() => onApply(total)}
          className="flex-1 px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold hover:bg-amber-700 transition">
          Use This Total
        </button>
      </div>
    </div>
  );
}

// Resolves a DateRangeFilter preset to actual {from, to} ISO dates — the ingredient reports
// endpoints take explicit dates, no server-side preset resolution (unlike Fee Intelligence,
// which has multiple consumers; this is a single page, so keeping it client-side is simpler).
function resolveRange(r) {
  const iso = (d) => d.toISOString().slice(0, 10);
  const today = new Date();
  if (r.range === "custom") return { from: r.from, to: r.to };
  switch (r.range) {
    case "today": return { from: iso(today), to: iso(today) };
    case "yesterday": { const d = new Date(today); d.setDate(d.getDate() - 1); return { from: iso(d), to: iso(d) }; }
    case "last7": { const d = new Date(today); d.setDate(d.getDate() - 6); return { from: iso(d), to: iso(today) }; }
    case "thisMonth": { const d = new Date(today.getFullYear(), today.getMonth(), 1); return { from: iso(d), to: iso(today) }; }
    case "lastMonth": {
      const s = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const e = new Date(today.getFullYear(), today.getMonth(), 0);
      return { from: iso(s), to: iso(e) };
    }
    case "last30":
    default: { const d = new Date(today); d.setDate(d.getDate() - 29); return { from: iso(d), to: iso(today) }; }
  }
}

export default function IngredientManagement() {
  const { fmtDate, fmt } = useOrg();
  const navigate = useNavigate();

  const [dlg, setDlg] = useState({ visible: false, title: "", message: "", action: null });
  const [confirming, setConfirming] = useState(false);
  const openConfirm = (title, message, action) => setDlg({ visible: true, title, message, action });
  const runConfirm = async () => { setConfirming(true); try { await dlg.action(); } finally { setConfirming(false); setDlg(d => ({ ...d, visible: false })); } };

  const [toast, setToast] = useState({ visible: false, message: "", type: "info" });
  const notify = (message, type = "success") => setToast({ visible: true, message, type });

  const [activeTab, setActiveTab] = useState("Ingredients");
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [showCalc, setShowCalc] = useState(false);

  const [adjustTarget, setAdjustTarget] = useState(null); // { id, name, currentQty, unit }
  const [adjustQty, setAdjustQty] = useState("");
  const [adjusting, setAdjusting] = useState(false);

  const [movements, setMovements] = useState([]);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movementsIngredientId, setMovementsIngredientId] = useState(null);

  // ── Purchases / Stock Receipts ──
  const [receipts, setReceipts] = useState([]);
  const [receiptsLoading, setReceiptsLoading] = useState(false);
  const [showReceiptForm, setShowReceiptForm] = useState(false);
  const [receiptForm, setReceiptForm] = useState(emptyReceiptForm());
  const [savingReceipt, setSavingReceipt] = useState(false);

  // ── Waste ──
  const [showWasteForm, setShowWasteForm] = useState(false);
  const [wasteForm, setWasteForm] = useState(emptyWasteForm());
  const [savingWaste, setSavingWaste] = useState(false);

  // ── Reports ──
  const [reportRange, setReportRange] = useState({ range: "last30" });
  const [reportOverview, setReportOverview] = useState(null);
  const [reportLowStock, setReportLowStock] = useState([]);
  const [reportConsumption, setReportConsumption] = useState([]);
  const [reportWaste, setReportWaste] = useState([]);
  const [reportFoodCosting, setReportFoodCosting] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  // ── Danger Zone: fresh-start inventory reset ──
  const [resetRequest, setResetRequest] = useState(null); // null = no pending request
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetNote, setResetNote] = useState("");
  const [requestingReset, setRequestingReset] = useState(false);

  // ── Bulk permanent delete (select-all + delete, distinct from the soft "Remove" above) ──
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showBulkDeleteWarning, setShowBulkDeleteWarning] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/ingredients");
      setIngredients(res.data || []);
    } catch { notify("Failed to load ingredients", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const lowStock = ingredients.filter(i => i.lowStock && i.active);
  const filtered = search.trim()
    ? ingredients.filter(i =>
        i.name.toLowerCase().includes(search.toLowerCase()) ||
        (i.category || "").toLowerCase().includes(search.toLowerCase()))
    : ingredients;

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowCalc(false);
    setShowForm(true);
  };

  const openEdit = (i) => {
    setEditing(i.id);
    setForm({
      name: i.name, category: i.category || "", stockUnit: i.stockUnit,
      quantityOnHand: i.quantityOnHand, lowStockThreshold: i.lowStockThreshold,
      reorderQuantity: i.reorderQuantity ?? "", purchaseCost: i.purchaseCost ?? "",
      supplierName: i.supplierName || "", storageLocation: i.storageLocation || "", active: i.active,
      purchaseUnit: i.purchaseUnit || "", purchaseUnitQuantity: i.purchaseUnitQuantity ?? "",
    });
    setShowCalc(false);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.stockUnit) { notify("Name and stock unit are required", "error"); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        quantityOnHand: parseFloat(form.quantityOnHand) || 0,
        lowStockThreshold: parseFloat(form.lowStockThreshold) || 0,
        reorderQuantity: form.reorderQuantity !== "" ? parseFloat(form.reorderQuantity) : null,
        purchaseCost: form.purchaseCost !== "" ? parseFloat(form.purchaseCost) : null,
        purchaseUnit: form.purchaseUnit.trim() || null,
        purchaseUnitQuantity: form.purchaseUnitQuantity !== "" ? parseFloat(form.purchaseUnitQuantity) : null,
      };
      if (editing) {
        await api.put(`/api/ingredients/${editing}`, payload);
        notify("Ingredient updated");
      } else {
        await api.post("/api/ingredients", payload);
        notify("Ingredient added");
      }
      setShowForm(false);
      load();
    } catch (e) {
      notify(e.response?.data?.message || "Failed to save ingredient", "error");
    } finally { setSaving(false); }
  };

  const handleDelete = (id, name) => {
    openConfirm("Remove Ingredient", `Remove "${name}" from the catalog? Existing recipes using it will stop deducting stock.`, async () => {
      try {
        await api.delete(`/api/ingredients/${id}`);
        notify("Ingredient removed");
        load();
      } catch { notify("Failed to remove ingredient", "error"); }
    });
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds(prev =>
      prev.size === filtered.length ? new Set() : new Set(filtered.map(i => i.id)));
  };

  const handleBulkDelete = async () => {
    setBulkDeleting(true);
    try {
      await api.delete("/api/ingredients/bulk", { data: { ids: Array.from(selectedIds) } });
      notify(`${selectedIds.size} ingredient${selectedIds.size > 1 ? "s" : ""} permanently deleted`);
      setSelectedIds(new Set());
      setShowBulkDeleteWarning(false);
      load();
    } catch (e) {
      notify(e.response?.data?.message || "Failed to delete ingredients", "error");
    } finally { setBulkDeleting(false); }
  };

  const openAdjust = (i) => {
    setAdjustTarget({ id: i.id, name: i.name, currentQty: i.quantityOnHand, unit: i.stockUnit, full: i });
    setAdjustQty("");
  };

  const handleAdjust = async () => {
    const delta = parseFloat(adjustQty);
    if (!delta || isNaN(delta)) { notify("Enter a non-zero quantity", "error"); return; }
    setAdjusting(true);
    try {
      const i = adjustTarget.full;
      const payload = {
        name: i.name, category: i.category || "", stockUnit: i.stockUnit,
        quantityOnHand: adjustTarget.currentQty + delta,
        lowStockThreshold: i.lowStockThreshold,
        reorderQuantity: i.reorderQuantity, purchaseCost: i.purchaseCost,
        supplierName: i.supplierName || "", storageLocation: i.storageLocation || "", active: i.active,
      };
      await api.put(`/api/ingredients/${adjustTarget.id}`, payload);
      notify(`Stock adjusted by ${delta > 0 ? "+" : ""}${delta} ${adjustTarget.unit}`);
      setAdjustTarget(null);
      load();
    } catch (e) {
      notify(e.response?.data?.message || "Adjustment failed", "error");
    } finally { setAdjusting(false); }
  };

  const loadMovements = async (ingredientId) => {
    setMovementsIngredientId(ingredientId);
    setMovementsLoading(true);
    try {
      const res = await api.get(`/api/ingredients/${ingredientId}/movements?size=100`);
      setMovements(res.data.content || []);
    } catch { notify("Failed to load stock movements", "error"); }
    finally { setMovementsLoading(false); }
  };

  useEffect(() => {
    if (activeTab !== "Movements") return;
    if (!movementsIngredientId && ingredients.length > 0) loadMovements(ingredients[0].id);
  }, [activeTab, ingredients]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadReceipts = async () => {
    setReceiptsLoading(true);
    try {
      const res = await api.get("/api/ingredients/stock-receipts?size=50");
      setReceipts(res.data.content || []);
    } catch { notify("Failed to load purchase history", "error"); }
    finally { setReceiptsLoading(false); }
  };

  useEffect(() => {
    if (activeTab !== "Purchases") return;
    loadReceipts();
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const openRecordPurchase = () => { setReceiptForm(emptyReceiptForm()); setShowReceiptForm(true); };

  const setReceiptField = (k, v) => setReceiptForm(f => ({ ...f, [k]: v }));
  const setReceiptLine = (idx, k, v) => setReceiptForm(f => ({
    ...f, lines: f.lines.map((l, i) => i === idx ? { ...l, [k]: v, ...(k === "ingredientId" ? { unit: "" } : {}) } : l),
  }));
  const addReceiptLine = () => setReceiptForm(f => ({ ...f, lines: [...f.lines, emptyReceiptLine()] }));
  const removeReceiptLine = (idx) => setReceiptForm(f => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }));

  const receiptLineMeaning = (line, ingredient) => {
    const qty = parseFloat(line.quantity);
    if (!ingredient || !line.unit || isNaN(qty) || qty <= 0) return null;
    const converted = convertPreview(qty, line.unit, ingredient);
    if (converted == null) return null;
    let text = `→ ${fmtQty(qty)} ${line.unit} = ${fmtQty(converted)} ${ingredient.stockUnit} added to ${ingredient.name}'s stock`;
    const cost = parseFloat(line.unitCost);
    if (!isNaN(cost) && cost > 0 && converted > 0) {
      const perStockUnit = (cost * qty) / converted;
      text += ` (${fmt(cost * qty)} → ${fmt(perStockUnit)}/${ingredient.stockUnit})`;
    }
    return text;
  };

  const handleSaveReceipt = async () => {
    const lines = receiptForm.lines.filter(l => l.ingredientId && l.quantity !== "");
    if (lines.length === 0) { notify("Add at least one line with an ingredient and quantity", "error"); return; }
    if (lines.some(l => !l.unit)) { notify("Pick a unit for every line", "error"); return; }
    setSavingReceipt(true);
    try {
      await api.post("/api/ingredients/stock-receipts", {
        supplierName: receiptForm.supplierName.trim() || null,
        invoiceReference: receiptForm.invoiceReference.trim() || null,
        receivedDate: receiptForm.receivedDate || null,
        notes: receiptForm.notes.trim() || null,
        lines: lines.map(l => ({
          ingredientId: l.ingredientId,
          quantity: parseFloat(l.quantity),
          unit: l.unit,
          unitCost: l.unitCost !== "" ? parseFloat(l.unitCost) : null,
        })),
      });
      notify("Purchase recorded — stock updated");
      setShowReceiptForm(false);
      loadReceipts();
      load();
    } catch (e) {
      notify(e.response?.data?.message || "Failed to record purchase", "error");
    } finally { setSavingReceipt(false); }
  };

  const openRecordWaste = () => { setWasteForm(emptyWasteForm()); setShowWasteForm(true); };

  const setWasteField = (k, v) => setWasteForm(f => ({ ...f, [k]: v }));
  const setWasteLine = (idx, k, v) => setWasteForm(f => ({
    ...f, lines: f.lines.map((l, i) => i === idx ? { ...l, [k]: v, ...(k === "ingredientId" ? { unit: "" } : {}) } : l),
  }));
  const addWasteLine = () => setWasteForm(f => ({ ...f, lines: [...f.lines, emptyWasteLine()] }));
  const removeWasteLine = (idx) => setWasteForm(f => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }));

  const wasteLineMeaning = (line, ingredient) => {
    const qty = parseFloat(line.quantity);
    if (!ingredient || !line.unit || isNaN(qty) || qty <= 0) return null;
    const converted = convertPreview(qty, line.unit, ingredient);
    if (converted == null) return null;
    let text = `→ ${fmtQty(qty)} ${line.unit} = ${fmtQty(converted)} ${ingredient.stockUnit} removed from ${ingredient.name}'s stock`;
    if (ingredient.purchaseCost) {
      text += ` (${fmt(converted * ingredient.purchaseCost)} lost)`;
    }
    return text;
  };

  const handleSaveWaste = async () => {
    const lines = wasteForm.lines.filter(l => l.ingredientId && l.quantity !== "");
    if (lines.length === 0) { notify("Add at least one line with an ingredient and quantity", "error"); return; }
    if (lines.some(l => !l.unit)) { notify("Pick a unit for every line", "error"); return; }
    setSavingWaste(true);
    try {
      await api.post("/api/ingredients/waste", {
        reason: wasteForm.reason,
        notes: wasteForm.notes.trim() || null,
        lines: lines.map(l => ({
          ingredientId: l.ingredientId,
          quantity: parseFloat(l.quantity),
          unit: l.unit,
        })),
      });
      notify("Waste recorded — stock updated");
      setShowWasteForm(false);
      load();
      if (activeTab === "Movements" && movementsIngredientId) loadMovements(movementsIngredientId);
    } catch (e) {
      notify(e.response?.data?.message || "Failed to record waste", "error");
    } finally { setSavingWaste(false); }
  };

  useEffect(() => {
    if (activeTab !== "Reports") return;
    const { from, to } = resolveRange(reportRange);
    setReportsLoading(true);
    Promise.all([
      api.get("/api/ingredients/reports/overview"),
      api.get("/api/ingredients/reports/low-stock"),
      api.get(`/api/ingredients/reports/consumption?from=${from}&to=${to}`),
      api.get(`/api/ingredients/reports/waste?from=${from}&to=${to}`),
      api.get("/api/ingredients/reports/food-costing"),
    ]).then(([ovRes, lowRes, consRes, wasteRes, costRes]) => {
      setReportOverview(ovRes.data);
      setReportLowStock(lowRes.data ?? []);
      setReportConsumption(consRes.data ?? []);
      setReportWaste(wasteRes.data ?? []);
      setReportFoodCosting(costRes.data ?? []);
    }).catch(() => notify("Failed to load reports.", "error"))
      .finally(() => setReportsLoading(false));
  }, [activeTab, reportRange]);

  useEffect(() => {
    api.get("/api/ingredients/reset-requests/mine")
      .then(res => setResetRequest(res.data))
      .catch(() => {});
  }, []);

  const handleRequestReset = async () => {
    setRequestingReset(true);
    try {
      const res = await api.post("/api/ingredients/reset-requests", { note: resetNote });
      setResetRequest(res.data);
      setShowResetModal(false);
      setResetNote("");
      notify("Fresh-start request sent — nothing changes until it's approved.");
    } catch (e) {
      notify(e.response?.data?.message || "Failed to send request", "error");
    } finally {
      setRequestingReset(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <Toast {...toast} onClose={() => setToast(t => ({ ...t, visible: false }))} />
      <ConfirmModal visible={dlg.visible} title={dlg.title} message={dlg.message} loading={confirming}
        onConfirm={runConfirm} onCancel={() => setDlg(d => ({ ...d, visible: false }))} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wheat className="w-6 h-6 text-amber-600" /> Ingredients
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage raw ingredients and stock levels for recipe-based deduction</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate("/menu")}
            className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-xl font-semibold text-sm hover:bg-slate-200 dark:hover:bg-slate-600 transition">
            <UtensilsCrossed className="w-4 h-4" /> Go to Menu
          </button>
          {activeTab === "Ingredients" && (
            <>
              {selectedIds.size > 0 && (
                <button onClick={() => setShowBulkDeleteWarning(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 bg-rose-600 text-white rounded-xl font-semibold text-sm hover:bg-rose-700 transition">
                  <Trash2 className="w-4 h-4" /> Delete {selectedIds.size} selected
                </button>
              )}
              <button onClick={openRecordWaste}
                className="inline-flex items-center gap-2 px-3 py-2 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-700 rounded-xl font-semibold text-sm hover:bg-rose-100 dark:hover:bg-rose-900/30 transition">
                <TrendingDown className="w-4 h-4" /> Record Waste
              </button>
              <button onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 text-white rounded-xl font-semibold text-sm hover:bg-amber-700 transition">
                <Plus className="w-4 h-4" /> Add Item/Ingredient
              </button>
            </>
          )}
          {activeTab === "Purchases" && (
            <button onClick={openRecordPurchase}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 text-white rounded-xl font-semibold text-sm hover:bg-amber-700 transition">
              <Truck className="w-4 h-4" /> Record Purchase
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto max-w-full w-fit">
        {["Ingredients", "Purchases", "Movements", "Reports"].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === tab
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
            }`}>
            {tab === "Movements" && <History className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />}
            {tab === "Ingredients" && <Wheat className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />}
            {tab === "Purchases" && <Truck className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />}
            {tab === "Reports" && <BarChart3 className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />}
            {tab}
          </button>
        ))}
      </div>

      {/* Danger Zone */}
      <div className="bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-800 rounded-2xl p-5">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 mb-1 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> Danger Zone
        </p>
        <p className="text-xs text-rose-600 dark:text-rose-400/80 mb-4 leading-relaxed">
          Starting fresh permanently deletes every stock movement and purchase record for this
          business, and sets every ingredient's stock to zero. The ingredient list itself
          (names, categories, suppliers) is kept. This can't be undone.
        </p>
        {resetRequest ? (
          <div className="flex items-center gap-2 text-sm text-rose-700 dark:text-rose-300 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 rounded-xl px-4 py-3">
            <RefreshCw className="w-4 h-4 shrink-0" />
            Fresh-start request sent — awaiting platform admin approval.
          </div>
        ) : (
          <button onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-rose-600 text-white rounded-xl font-semibold text-sm hover:bg-rose-700 transition">
            <Trash className="w-4 h-4" /> Request Fresh Start
          </button>
        )}
      </div>

      {activeTab === "Ingredients" && (
        <>
          {lowStock.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  {lowStock.length} ingredient{lowStock.length > 1 ? "s" : ""} running low on stock
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                  {lowStock.map(i => `${i.name} (${i.quantityOnHand} ${i.stockUnit} left)`).join(" · ")}
                </p>
              </div>
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or category…"
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition" />
          </div>

          {loading ? (
            <div className="text-center py-16 text-slate-400">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <Wheat className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-500">No ingredients yet. Add your first ingredient to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-3 text-left w-8">
                      <input type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                        checked={filtered.length > 0 && selectedIds.size === filtered.length}
                        onChange={toggleSelectAll} />
                    </th>
                    {["Ingredient", "Category", "Stock", "Low Stock At", "Supplier", ""].map(h => (
                      <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {filtered.map(i => (
                    <tr key={i.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition ${!i.active ? "opacity-50" : ""}`}>
                      <td className="px-4 py-3">
                        <input type="checkbox"
                          className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                          checked={selectedIds.has(i.id)}
                          onChange={() => toggleSelect(i.id)} />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-white">{i.name}</p>
                        {!i.active && <span className="text-[10px] text-slate-400 font-semibold uppercase">Inactive</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{i.category || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                            i.lowStock ? "bg-rose-50 text-rose-600 border-rose-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}>
                            {i.lowStock && <AlertTriangle className="w-3 h-3" />}
                            {i.quantityOnHand} {i.stockUnit}
                          </span>
                          <button onClick={() => openAdjust(i)}
                            className="p-0.5 rounded text-slate-300 hover:text-amber-500 transition" title="Adjust stock">
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{i.lowStockThreshold} {i.stockUnit}</td>
                      <td className="px-4 py-3 text-slate-500">{i.supplierName || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => { setActiveTab("Movements"); loadMovements(i.id); }}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition" title="View movements">
                            <History className="w-4 h-4" />
                          </button>
                          <button onClick={() => openEdit(i)} className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(i.id, i.name)} className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === "Purchases" && (
        <>
          {receiptsLoading ? (
            <div className="text-center py-16 text-slate-400">Loading…</div>
          ) : receipts.length === 0 ? (
            <div className="text-center py-16">
              <Truck className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-500">No purchases recorded yet. Record one to track supplier deliveries.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    {["Date", "Supplier", "Invoice Ref", "Lines", "Total Cost", "Recorded By"].map(h => (
                      <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {receipts.map(r => {
                    const total = (r.lines || []).reduce((s, l) => s + (l.lineTotal || 0), 0);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{fmtDate(r.receivedDate)}</td>
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-white">{r.supplierName || "—"}</td>
                        <td className="px-4 py-3 text-slate-500">{r.invoiceReference || "—"}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {(r.lines || []).map(l => `${l.ingredientName} (+${l.quantityInStockUnit} ${l.stockUnit})`).join(", ")}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white">{total > 0 ? fmt(total) : "—"}</td>
                        <td className="px-4 py-3 text-slate-500">{r.receivedBy || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === "Movements" && (
        <>
          <div className="flex flex-wrap gap-2 items-center">
            <select value={movementsIngredientId || ""} onChange={e => loadMovements(e.target.value)}
              className={`${inputCls} max-w-xs`}>
              {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            {!movementsLoading && movementsIngredientId && (
              <button onClick={() => loadMovements(movementsIngredientId)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-400 hover:text-blue-600 hover:border-blue-300 transition">
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
          </div>
          {movementsLoading ? (
            <div className="text-center py-16 text-slate-400">Loading…</div>
          ) : movements.length === 0 ? (
            <div className="text-center py-16">
              <History className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-500">No stock movements recorded yet for this ingredient.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    {["Date", "Type", "Quantity", "Notes", "By"].map(h => (
                      <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {movements.map(m => (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">
                        {fmtDate(m.createdAt, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="px-4 py-3"><MovementTypeBadge type={m.movementType} /></td>
                      <td className="px-4 py-3">
                        <span className={`font-semibold tabular-nums ${Number(m.quantity) >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                          {Number(m.quantity) >= 0 ? `+${m.quantity}` : m.quantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 truncate max-w-[220px]">{m.notes || "—"}</td>
                      <td className="px-4 py-3 text-slate-500">{m.createdBy || "system"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === "Reports" && (
        <div className="space-y-6">
          <DateRangeFilter value={reportRange} onChange={setReportRange} />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <Banknote className="w-4 h-4" /><span className="text-xs font-semibold uppercase">Inventory Value</span>
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{reportOverview ? fmt(reportOverview.totalInventoryValue) : "—"}</p>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <div className="flex items-center gap-2 text-amber-500 mb-2">
                <AlertTriangle className="w-4 h-4" /><span className="text-xs font-semibold uppercase">Low Stock</span>
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{reportOverview?.lowStockCount ?? "—"}</p>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <div className="flex items-center gap-2 text-rose-500 mb-2">
                <TrendingDown className="w-4 h-4" /><span className="text-xs font-semibold uppercase">Waste Cost (Month)</span>
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{reportOverview ? fmt(reportOverview.wasteCostThisMonth) : "—"}</p>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
              <div className="flex items-center gap-2 text-blue-500 mb-2">
                <PackageSearch className="w-4 h-4" /><span className="text-xs font-semibold uppercase">Ingredients Tracked</span>
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{reportOverview?.ingredientCount ?? "—"}</p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">Low Stock</p>
            {reportLowStock.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">{reportsLoading ? "Loading…" : "Nothing low on stock right now."}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500 dark:text-slate-400 uppercase">
                      <th className="pb-2 pr-4">Ingredient</th><th className="pb-2 pr-4">Category</th>
                      <th className="pb-2 pr-4">On Hand</th><th className="pb-2 pr-4">Threshold</th><th className="pb-2">% of Threshold</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {reportLowStock.map(r => (
                      <tr key={r.ingredientId}>
                        <td className="py-2 pr-4 font-medium text-slate-800 dark:text-white">{r.name}</td>
                        <td className="py-2 pr-4 text-slate-500">{r.category || "—"}</td>
                        <td className="py-2 pr-4">{r.quantityOnHand} {r.stockUnit}</td>
                        <td className="py-2 pr-4 text-slate-500">{r.lowStockThreshold} {r.stockUnit}</td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            r.percentOfThreshold != null && r.percentOfThreshold < 50
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400"
                              : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                          }`}>
                            {r.percentOfThreshold != null ? `${r.percentOfThreshold.toFixed(0)}%` : "—"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">Top Ingredients by Usage</p>
            {reportConsumption.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">{reportsLoading ? "Loading…" : "No consumption recorded in this period."}</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={reportConsumption.slice(0, 10)} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip formatter={(v) => fmt(v)} />
                  <Bar dataKey="cost" fill="#d97706" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">Waste Report</p>
            {reportWaste.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">{reportsLoading ? "Loading…" : "No waste recorded in this period."}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500 dark:text-slate-400 uppercase">
                      <th className="pb-2 pr-4">Ingredient</th><th className="pb-2 pr-4">Quantity Wasted</th><th className="pb-2">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {reportWaste.map(r => (
                      <tr key={r.ingredientId}>
                        <td className="py-2 pr-4 font-medium text-slate-800 dark:text-white">{r.name}</td>
                        <td className="py-2 pr-4">{r.quantity} {r.stockUnit}</td>
                        <td className="py-2 text-rose-600 dark:text-rose-400 font-semibold">{fmt(r.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">Food Costing</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Cost per serving vs menu price — worst margin shown first.</p>
            {reportFoodCosting.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">{reportsLoading ? "Loading…" : "No menu items have a recipe attached yet."}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500 dark:text-slate-400 uppercase">
                      <th className="pb-2 pr-4">Dish</th><th className="pb-2 pr-4">Cost/Serving</th>
                      <th className="pb-2 pr-4">Price</th><th className="pb-2 pr-4">Food Cost %</th><th className="pb-2">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {reportFoodCosting.map(r => (
                      <tr key={r.menuItemId}>
                        <td className="py-2 pr-4 font-medium text-slate-800 dark:text-white">{r.menuItemName}</td>
                        <td className="py-2 pr-4">{fmt(r.costPerServing)}</td>
                        <td className="py-2 pr-4">{fmt(r.price)}</td>
                        <td className="py-2 pr-4">{r.foodCostPercent != null ? `${r.foodCostPercent.toFixed(1)}%` : "—"}</td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            r.marginPercent == null ? "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400" :
                            r.marginPercent < 50 ? "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" :
                            r.marginPercent < 65 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                            "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                          }`}>
                            {r.marginPercent != null ? `${r.marginPercent.toFixed(1)}%` : "—"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Ingredient Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h2 className="font-bold text-slate-900 dark:text-white text-lg">{editing ? "Edit Ingredient" : "Add Item/Ingredient"}</h2>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Ingredient Name *</label>
                <input value={form.name} onChange={e => set("name", e.target.value)}
                  placeholder="e.g. Rice, Chicken, Cooking Oil" className={inputCls} autoFocus />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Category</label>
                  <select value={form.category} onChange={e => set("category", e.target.value)} className={inputCls}>
                    <option value="">Select category</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Stock Unit *</label>
                  <select value={form.stockUnit} onChange={e => set("stockUnit", e.target.value)} className={inputCls}>
                    {STOCK_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-500">
                      {editing ? "Quantity on Hand" : "Initial Stock"}
                    </label>
                    <button type="button" onClick={() => setShowCalc(v => !v)}
                      className="text-xs font-semibold text-amber-600 hover:text-amber-700 transition">
                      {showCalc ? "Hide calculator" : "Calculate from bags"}
                    </button>
                  </div>
                  <input type="number" value={form.quantityOnHand} onChange={e => set("quantityOnHand", e.target.value)}
                    min="0" step="0.01" className={inputCls} />
                  {editing && <p className="text-xs text-slate-400 mt-1">Editing this directly logs an ADJUSTMENT movement.</p>}
                  {showCalc && (
                    <BagCalculator unit={form.stockUnit}
                      onApply={(total) => { set("quantityOnHand", total); setShowCalc(false); }}
                      onClose={() => setShowCalc(false)} />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Low Stock Alert Below</label>
                  <input type="number" value={form.lowStockThreshold} onChange={e => set("lowStockThreshold", e.target.value)}
                    min="0" step="0.01" className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Reorder Quantity</label>
                  <input type="number" value={form.reorderQuantity} onChange={e => set("reorderQuantity", e.target.value)}
                    placeholder="Optional" min="0" step="0.01" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Purchase Cost (per {form.stockUnit})</label>
                  <input type="number" value={form.purchaseCost} onChange={e => set("purchaseCost", e.target.value)}
                    placeholder="Optional" min="0" step="0.01" className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Supplier</label>
                  <input value={form.supplierName} onChange={e => set("supplierName", e.target.value)}
                    placeholder="Optional" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Storage Location</label>
                  <input value={form.storageLocation} onChange={e => set("storageLocation", e.target.value)}
                    placeholder="e.g. Walk-in fridge" className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Purchase Unit</label>
                  <input value={form.purchaseUnit} onChange={e => set("purchaseUnit", e.target.value)}
                    placeholder="e.g. pack, carton" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    {form.stockUnit}s per {form.purchaseUnit || "unit"}
                  </label>
                  <input type="number" value={form.purchaseUnitQuantity} onChange={e => set("purchaseUnitQuantity", e.target.value)}
                    placeholder="e.g. 24" min="0" step="0.0001" className={inputCls} disabled={!form.purchaseUnit.trim()} />
                </div>
              </div>
              {form.purchaseUnit.trim() && (
                <p className="text-xs -mt-2">
                  {form.purchaseUnitQuantity !== "" && !isNaN(parseFloat(form.purchaseUnitQuantity)) ? (
                    <span className="text-amber-600 dark:text-amber-400 font-medium">
                      → 1 {form.purchaseUnit} = {form.purchaseUnitQuantity} {form.stockUnit} of {form.name || "this ingredient"}
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      Lets you record purchases in "{form.purchaseUnit}" on the Purchases tab — it'll convert to {form.stockUnit} automatically.
                    </span>
                  )}
                </p>
              )}

              {editing && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.active} onChange={e => set("active", e.target.checked)}
                    className="w-4 h-4 rounded text-amber-600" />
                  <span className="text-sm text-slate-700 dark:text-slate-200">Active</span>
                </label>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
                  Cancel
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 px-4 py-2.5 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700 disabled:opacity-60 transition flex items-center justify-center gap-2">
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {editing ? "Save Changes" : "Add Item/Ingredient"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-amber-500" /> Adjust Stock
              </h3>
              <button onClick={() => setAdjustTarget(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {adjustTarget.name} — currently {adjustTarget.currentQty} {adjustTarget.unit}
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Quantity ({adjustTarget.unit}) — positive to add, negative to remove
              </label>
              <input type="number" value={adjustQty} onChange={e => setAdjustQty(e.target.value)}
                placeholder="e.g. 10 or -5" step="0.01" className={inputCls} autoFocus />
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setAdjustTarget(null)}
                className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
                Cancel
              </button>
              <button onClick={handleAdjust} disabled={adjusting || !adjustQty}
                className="flex-1 px-4 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 disabled:opacity-60 transition flex items-center justify-center gap-2">
                {adjusting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Purchase / Stock Receipt Modal */}
      {showReceiptForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h2 className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-600" /> Record Purchase
              </h2>
              <button onClick={() => setShowReceiptForm(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Supplier</label>
                  <input value={receiptForm.supplierName} onChange={e => setReceiptField("supplierName", e.target.value)}
                    placeholder="Optional" className={inputCls} autoFocus />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Invoice Reference</label>
                  <input value={receiptForm.invoiceReference} onChange={e => setReceiptField("invoiceReference", e.target.value)}
                    placeholder="Optional" className={inputCls} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Received Date</label>
                  <input type="date" value={receiptForm.receivedDate} onChange={e => setReceiptField("receivedDate", e.target.value)}
                    className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Notes</label>
                  <input value={receiptForm.notes} onChange={e => setReceiptField("notes", e.target.value)}
                    placeholder="Optional" className={inputCls} />
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-500">Lines Received</label>
                {receiptForm.lines.map((line, idx) => {
                  const ingredient = ingredients.find(i => i.id === line.ingredientId);
                  const unitOptions = receiptUnitOptions(ingredient);
                  const meaning = receiptLineMeaning(line, ingredient);
                  return (
                    <div key={idx}>
                      <div className="grid grid-cols-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-2 items-start border border-slate-100 dark:border-slate-700 rounded-xl p-3 sm:border-0 sm:p-0">
                        <select value={line.ingredientId} onChange={e => setReceiptLine(idx, "ingredientId", e.target.value)}
                          className={`${inputCls} col-span-2 sm:col-span-1`}>
                          <option value="">Select ingredient</option>
                          {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                        </select>
                        <input type="number" value={line.quantity} onChange={e => setReceiptLine(idx, "quantity", e.target.value)}
                          placeholder="Qty" min="0" step="0.0001" className={inputCls} />
                        <select value={line.unit} onChange={e => setReceiptLine(idx, "unit", e.target.value)}
                          disabled={!ingredient} className={inputCls}>
                          <option value="">Unit</option>
                          {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                        <input type="number" value={line.unitCost} onChange={e => setReceiptLine(idx, "unitCost", e.target.value)}
                          placeholder="Cost" min="0" step="0.01" className={inputCls} />
                        <button onClick={() => removeReceiptLine(idx)} disabled={receiptForm.lines.length === 1}
                          className="w-full sm:w-auto h-full flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 disabled:opacity-30 disabled:hover:bg-transparent transition">
                          <Trash className="w-4 h-4" /><span className="text-xs font-semibold sm:hidden">Remove line</span>
                        </button>
                      </div>
                      {meaning && <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 ml-0.5">{meaning}</p>}
                    </div>
                  );
                })}
                <button onClick={addReceiptLine}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:text-amber-700 transition">
                  <Plus className="w-3.5 h-3.5" /> Add Line
                </button>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowReceiptForm(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
                  Cancel
                </button>
                <button onClick={handleSaveReceipt} disabled={savingReceipt}
                  className="flex-1 px-4 py-2.5 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700 disabled:opacity-60 transition flex items-center justify-center gap-2">
                  {savingReceipt ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Record Purchase
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Record Waste Modal */}
      {showWasteForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h2 className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-rose-600" /> Record Waste
              </h2>
              <button onClick={() => setShowWasteForm(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Reason</label>
                  <select value={wasteForm.reason} onChange={e => setWasteField("reason", e.target.value)} className={inputCls}>
                    {WASTE_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Notes</label>
                  <input value={wasteForm.notes} onChange={e => setWasteField("notes", e.target.value)}
                    placeholder="Optional" className={inputCls} />
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-500">Ingredients Lost</label>
                {wasteForm.lines.map((line, idx) => {
                  const ingredient = ingredients.find(i => i.id === line.ingredientId);
                  const unitOptions = receiptUnitOptions(ingredient);
                  const meaning = wasteLineMeaning(line, ingredient);
                  return (
                    <div key={idx}>
                      <div className="grid grid-cols-2 sm:grid-cols-[2fr_1fr_1fr_auto] gap-2 items-start border border-slate-100 dark:border-slate-700 rounded-xl p-3 sm:border-0 sm:p-0">
                        <select value={line.ingredientId} onChange={e => setWasteLine(idx, "ingredientId", e.target.value)}
                          className={`${inputCls} col-span-2 sm:col-span-1`}>
                          <option value="">Select ingredient</option>
                          {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                        </select>
                        <input type="number" value={line.quantity} onChange={e => setWasteLine(idx, "quantity", e.target.value)}
                          placeholder="Qty" min="0" step="0.0001" className={inputCls} />
                        <select value={line.unit} onChange={e => setWasteLine(idx, "unit", e.target.value)}
                          disabled={!ingredient} className={inputCls}>
                          <option value="">Unit</option>
                          {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                        <button onClick={() => removeWasteLine(idx)} disabled={wasteForm.lines.length === 1}
                          className="w-full sm:w-auto h-full flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 disabled:opacity-30 disabled:hover:bg-transparent transition">
                          <Trash className="w-4 h-4" /><span className="text-xs font-semibold sm:hidden">Remove line</span>
                        </button>
                      </div>
                      {meaning && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 ml-0.5">{meaning}</p>}
                    </div>
                  );
                })}
                <button onClick={addWasteLine}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 transition">
                  <Plus className="w-3.5 h-3.5" /> Add Line
                </button>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowWasteForm(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
                  Cancel
                </button>
                <button onClick={handleSaveWaste} disabled={savingWaste}
                  className="flex-1 px-4 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 disabled:opacity-60 transition flex items-center justify-center gap-2">
                  {savingWaste ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Record Waste
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request Fresh Start Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h2 className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" /> Request Fresh Start
              </h2>
              <button onClick={() => setShowResetModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                This sends a request to LumiLedger to permanently wipe every ingredient's stock
                level back to zero and delete all Movements and Purchases history for your
                business. Your ingredient list itself is kept. <strong>Nothing happens until it's
                approved</strong> — and once approved, it can't be undone.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Note for the approver (optional)</label>
                <textarea value={resetNote} onChange={e => setResetNote(e.target.value)} rows={3}
                  placeholder="e.g. Starting the new year with a clean count"
                  className={inputCls} />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowResetModal(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
                  Cancel
                </button>
                <button onClick={handleRequestReset} disabled={requestingReset}
                  className="flex-1 px-4 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 disabled:opacity-60 transition flex items-center justify-center gap-2">
                  {requestingReset ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Send Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Permanent Delete Warning Modal */}
      {showBulkDeleteWarning && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-rose-200 dark:border-rose-800 w-full max-w-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-rose-100 dark:bg-rose-900/40 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Permanent Deletion Warning</h2>
            </div>

            <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-xl p-4 mb-5">
              <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 mb-1">
                You are about to permanently delete {selectedIds.size} ingredient{selectedIds.size > 1 ? "s" : ""}.
              </p>
              <p className="text-sm text-rose-600 dark:text-rose-400">
                This removes them from the catalog entirely — not just marks them inactive — and
                wipes their stock-movement and purchase-receipt history. Any recipe using one of
                these ingredients will silently lose that line.
                <strong className="block mt-1">This action cannot be undone.</strong>
              </p>
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Are you absolutely sure you want to continue? There is no way to recover deleted ingredients.
            </p>

            <div className="flex items-center gap-3 justify-end">
              <button
                onClick={() => setShowBulkDeleteWarning(false)}
                disabled={bulkDeleting}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
                className="flex items-center gap-2 px-5 py-2 text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition disabled:opacity-60"
              >
                {bulkDeleting ? (
                  <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Deleting…</>
                ) : (
                  <><Trash2 className="w-4 h-4" /> Yes, delete permanently</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
