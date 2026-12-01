"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, Bell, Check, CircleHelp, CreditCard, Eye, EyeOff, Keyboard, Pencil, Plus, Search, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { cn } from "@/lib/utils";
import { useFudgeSettings } from "@/lib/use-fudge-settings";
import { FINANCE_COUNTRIES } from "@/lib/fudge-settings";

type EntryKind = "expense" | "income";
type FinanceCategory = { id: string; name: string; kind: EntryKind; color: string; icon: string };
type FinanceAccount = { id: string; name: string; kind: "cash" | "bank" | "ewallet" | "credit"; openingBalance: number };
type FinanceRecord = { id: string; kind: EntryKind; categoryId: string; accountId: string; amount: number; note: string; date: string };
type PlanKind = "recurring" | "bill" | "subscription" | "goal" | "debt" | "split";
type FinancePlan = { id: string; kind: PlanKind; name: string; amount: number; date: string; detail: string; cadence: "monthly" | "yearly" | "one-time"; paid: number };
type FinanceData = { categories: FinanceCategory[]; accounts: FinanceAccount[]; records: FinanceRecord[]; budgets: Record<string, number>; plans: FinancePlan[] };
type ViewId = "overview" | "activity" | "budgets" | "accounts" | "plans";
const FINANCE_STORAGE_KEY = "fudge-finance-v2";
const LEGACY_STORAGE_KEY = "fudge-finance-records";
const DEFAULT_CATEGORIES: FinanceCategory[] = [
  { id: "food", name: "Food", kind: "expense", color: "#f3a46f", icon: "🍜" }, { id: "transport", name: "Transport", kind: "expense", color: "#7fb3f2", icon: "🚕" },
  { id: "bills", name: "Bills", kind: "expense", color: "#b39bf4", icon: "🧾" }, { id: "rent", name: "Rent", kind: "expense", color: "#d38cb4", icon: "🏠" },
  { id: "shopping", name: "Shopping", kind: "expense", color: "#ed8c82", icon: "🛍️" }, { id: "health", name: "Health", kind: "expense", color: "#83c8a2", icon: "✚" },
  { id: "entertainment", name: "Entertainment", kind: "expense", color: "#e0bd71", icon: "🎟️" }, { id: "savings", name: "Savings", kind: "expense", color: "#74c8c1", icon: "◈" },
  { id: "other", name: "Other", kind: "expense", color: "#a7a7ad", icon: "···" }, { id: "income", name: "Income", kind: "income", color: "#80c89b", icon: "↗" },
];
const DEFAULT_ACCOUNTS: FinanceAccount[] = [
  { id: "cash", name: "Cash", kind: "cash", openingBalance: 0 }, { id: "bank", name: "Bank", kind: "bank", openingBalance: 0 },
  { id: "ewallet", name: "E-wallet", kind: "ewallet", openingBalance: 0 }, { id: "credit", name: "Credit card", kind: "credit", openingBalance: 0 },
];
const PLAN_TYPES: { id: PlanKind; label: string; help: string }[] = [
  { id: "recurring", label: "Recurring", help: "Rent, salary, or regular transfers" }, { id: "bill", label: "Bill reminder", help: "Track an upcoming due date" },
  { id: "subscription", label: "Subscription", help: "Compare monthly and yearly cost" }, { id: "goal", label: "Savings goal", help: "Set a target and deadline" },
  { id: "debt", label: "Debt / loan", help: "Track who owes whom and partial payments" }, { id: "split", label: "Split expense", help: "Track a share a friend owes you" },
];
const localDateInput = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const makeId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function FinanceIslandTool() {
  const { settings, saveSettings } = useFudgeSettings();
  const currency = FINANCE_COUNTRIES[settings.financeCountry].currency;
  const amountRef = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<FinanceData>({ categories: DEFAULT_CATEGORIES, accounts: DEFAULT_ACCOUNTS, records: [], budgets: {}, plans: [] });
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<ViewId>("overview");
  const [kind, setKind] = useState<EntryKind>("expense");
  const [categoryId, setCategoryId] = useState("food");
  const [accountId, setAccountId] = useState("cash");
  const [amount, setAmount] = useState("");
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(localDateInput());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDate, setFilterDate] = useState("");
  const [filterAmount, setFilterAmount] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("✦");
  const [newCategoryColor, setNewCategoryColor] = useState("#8eabff");
  const [categoryEditorOpen, setCategoryEditorOpen] = useState(false);
  const [newAccount, setNewAccount] = useState("");
  const [newOpening, setNewOpening] = useState("");
  const [planKind, setPlanKind] = useState<PlanKind>("bill");
  const [planName, setPlanName] = useState("");
  const [planAmount, setPlanAmount] = useState("");
  const [planDate, setPlanDate] = useState(localDateInput());
  const [planDetail, setPlanDetail] = useState("");
  const [planCadence, setPlanCadence] = useState<FinancePlan["cadence"]>("monthly");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FINANCE_STORAGE_KEY) || "null") as Partial<FinanceData> | null;
      if (saved && typeof saved === "object") {
        setData({ categories: validCategories(saved.categories), accounts: validAccounts(saved.accounts), records: validRecords(saved.records), budgets: validBudgets(saved.budgets), plans: validPlans(saved.plans) });
      } else {
        const legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || "[]") as unknown;
        if (Array.isArray(legacy)) {
          const migrated = legacy.flatMap((raw) => {
            if (!raw || typeof raw !== "object") return [];
            const row = raw as { id?: unknown; category?: unknown; label?: unknown; amount?: unknown; createdAt?: unknown };
            if (typeof row.id !== "string" || typeof row.label !== "string" || typeof row.amount !== "number" || typeof row.createdAt !== "number") return [];
            return [{ id: row.id, kind: row.category === "credit" ? "income" as const : "expense" as const, categoryId: row.category === "credit" ? "income" : "other", accountId: "cash", amount: row.amount, note: row.label, date: localDateInput(new Date(row.createdAt)) }];
          });
          setData((current) => ({ ...current, records: migrated }));
        }
      }
    } catch { /* Use the starter data if local storage is unavailable. */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(data)); window.dispatchEvent(new Event("fudge-finance-updated")); }
    catch { /* Keep finance changes usable for this session. */ }
  }, [data, loaded]);
  useEffect(() => {
    const quickAdd = () => { setView("activity"); window.setTimeout(() => amountRef.current?.focus(), 0); };
    window.addEventListener("fudge-finance-quick-add", quickAdd);
    return () => window.removeEventListener("fudge-finance-quick-add", quickAdd);
  }, []);
  const now = new Date();
  const monthStart = localDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
  const monthRecords = data.records.filter((row) => row.date.slice(0, 7) === monthStart.slice(0, 7));
  const todayRecords = data.records.filter((row) => row.date === localDateInput(now));
  const weekStartDate = new Date(now); weekStartDate.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const weekStart = localDateInput(weekStartDate);
  const spentToday = sum(todayRecords, "expense");
  const spentWeek = sum(data.records.filter((row) => row.date >= weekStart && row.date <= localDateInput(now)), "expense");
  const spentMonth = sum(monthRecords, "expense");
  const incomeMonth = sum(monthRecords, "income");
  const monthBudget = Object.values(data.budgets).reduce((total, value) => total + value, 0);
  const remainingBudget = Math.max(0, monthBudget - spentMonth);
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const safeToSpend = monthBudget ? remainingBudget / daysLeft : 0;
  const categoryTotals = useMemo(() => Object.fromEntries(data.categories.map((category) => [category.id, sum(monthRecords, "expense", category.id)])) as Record<string, number>, [data.categories, monthRecords]);
  const currentCategory = data.categories.find((item) => item.id === categoryId && item.kind === kind) ?? data.categories.find((item) => item.kind === kind)!;
  const filteredRecords = data.records.filter((record) => {
    const category = data.categories.find((item) => item.id === record.categoryId);
    return (!search || `${record.note} ${category?.name ?? ""}`.toLowerCase().includes(search.toLowerCase()))
      && (filterCategory === "all" || record.categoryId === filterCategory)
      && (!filterDate || record.date === filterDate)
      && (!filterAmount || record.amount >= Number(filterAmount));
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const latestOverviewRecord = [...data.records].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))[0];
  const latestOverviewCategory = latestOverviewRecord && data.categories.find((item) => item.id === latestOverviewRecord.categoryId);
  const accountsWithBalance = data.accounts.map((account) => {
    const activity = data.records.filter((record) => record.accountId === account.id).reduce((total, row) => total + (row.kind === "income" ? row.amount : -row.amount), 0);
    return { ...account, balance: account.openingBalance + activity };
  });
  const cashAccountIds = new Set(data.accounts.filter((account) => account.kind !== "credit").map((account) => account.id));
  const monthCashExpenses = sum(monthRecords.filter((record) => cashAccountIds.has(record.accountId)), "expense");
  const liquidBalance = accountsWithBalance.filter((account) => account.kind !== "credit").reduce((total, account) => total + account.balance, 0);
  const availableBalance = Math.max(0, liquidBalance);
  const budgetCapacity = Math.max(0, liquidBalance + monthCashExpenses);
  const dueSoon = data.plans.filter((plan) => plan.kind === "bill" && plan.date >= localDateInput(now) && plan.date <= localDateInput(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2)));
  const nearLimit = data.categories.filter((category) => category.kind === "expense" && (data.budgets[category.id] ?? 0) > 0 && categoryTotals[category.id] / data.budgets[category.id] >= 0.8);

  useEffect(() => {
    if (!loaded || monthBudget <= budgetCapacity) return;
    setData((current) => {
      let room = budgetCapacity;
      const budgets: Record<string, number> = {};
      for (const category of current.categories.filter((item) => item.kind === "expense")) {
        const nextLimit = Math.min(current.budgets[category.id] ?? 0, room);
        if (nextLimit > 0) budgets[category.id] = nextLimit;
        room -= nextLimit;
      }
      return { ...current, budgets };
    });
  }, [loaded, monthBudget, budgetCapacity]);

  const submitRecord = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || !categoryId || !accountId) return;
    const record: FinanceRecord = { id: editingId ?? makeId(), kind, categoryId: currentCategory.id, accountId, amount: value, note: note.trim(), date: date || localDateInput() };
    setData((current) => ({ ...current, records: editingId ? current.records.map((row) => row.id === editingId ? record : row) : [record, ...current.records] }));
    setEditingId(null); setAmount(""); setNote(""); setDate(localDateInput()); setKeypadOpen(false);
  };
  const editRecord = (record: FinanceRecord) => { setEditingId(record.id); setKind(record.kind); setCategoryId(record.categoryId); setAccountId(record.accountId); setAmount(String(record.amount)); setNote(record.note); setDate(record.date); amountRef.current?.focus(); };
  const addCategory = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newCategory.trim();
    if (!name || data.categories.some((item) => item.name.toLowerCase() === name.toLowerCase())) return;
    const category = { id: makeId(), name, kind, color: newCategoryColor, icon: newCategoryIcon || "✦" };
    setData((current) => ({ ...current, categories: [...current.categories, category] })); setCategoryId(category.id); setNewCategory(""); setCategoryEditorOpen(false);
  };
  const removeCategory = (id: string) => {
    const removed = data.categories.find((item) => item.id === id);
    if (!removed) return;
    const sameKind = data.categories.filter((item) => item.kind === removed.kind && item.id !== id);
    if (sameKind.length === 0) return;
    const fallback = sameKind.find((item) => item.id === (removed.kind === "expense" ? "other" : "income")) ?? sameKind[0];
    setData((current) => {
      const budgets = { ...current.budgets };
      delete budgets[id];
      return {
        ...current,
        categories: current.categories.filter((item) => item.id !== id),
        records: current.records.map((record) => record.categoryId === id ? { ...record, categoryId: fallback.id } : record),
        budgets,
      };
    });
    if (categoryId === id) setCategoryId(fallback.id);
  };
  const addPlan = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const value = Number(planAmount); if (!planName.trim() || !Number.isFinite(value) || value <= 0) return;
    setData((current) => ({ ...current, plans: [{ id: makeId(), kind: planKind, name: planName.trim(), amount: value, date: planDate, detail: planDetail.trim(), cadence: planCadence, paid: 0 }, ...current.plans] }));
    setPlanName(""); setPlanAmount(""); setPlanDetail("");
  };
  const addAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!newAccount.trim()) return;
    setData((current) => ({ ...current, accounts: [...current.accounts, { id: makeId(), name: newAccount.trim(), kind: "ewallet", openingBalance: Number(newOpening) || 0 }] })); setNewAccount(""); setNewOpening("");
  };

  return <div aria-label="Finance tracker content" tabIndex={0} data-hide-amounts={settings.financeAmountsHidden ? "true" : undefined} className="finance-tool flex h-full min-h-0 w-full touch-pan-y flex-col overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-3 text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/30">
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] pb-2.5">
      <div className="flex items-center gap-1" role="tablist" aria-label="Finance views">{([ ["overview", "Overview"], ["activity", "Activity"], ["budgets", "Budgets"], ["accounts", "Accounts"], ["plans", "Plans"] ] as [ViewId, string][]).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={cn("rounded-md px-2.5 py-1.5 text-[9px] transition-colors", view === id ? "bg-white text-black" : "text-white/48 hover:bg-white/[0.07] hover:text-white")}>{label}</button>)}</div>
      <div className="flex shrink-0 items-center gap-2"><button type="button" aria-pressed={settings.financeAmountsHidden} onClick={() => saveSettings({ ...settings, financeAmountsHidden: !settings.financeAmountsHidden })} title={settings.financeAmountsHidden ? "Show amounts" : "Hide amounts for screen sharing"} className="flex h-7 items-center gap-1.5 rounded-md border border-white/[0.09] px-2 text-[9px] text-white/55 transition-colors hover:border-white/20 hover:bg-white/[0.04] hover:text-white"><span className="grid size-3.5 place-items-center">{settings.financeAmountsHidden ? <EyeOff aria-hidden="true" className="size-3.5" /> : <Eye aria-hidden="true" className="size-3.5" />}</span>{settings.financeAmountsHidden ? "Amounts hidden" : "Hide amounts"}</button><span className="text-[8px] text-white/34">{currency}</span></div>
    </div>
    <section className="flex shrink-0 items-stretch divide-x divide-white/[0.08] border-b border-white/[0.08] py-2.5" aria-label="Spending summary">
      <Metric label="Today" value={formatMoney(spentToday, currency)} /> <Metric label="This week" value={formatMoney(spentWeek, currency)} /> <Metric label="This month" value={formatMoney(spentMonth, currency)} /> <Metric label="Net this month" value={formatMoney(incomeMonth - spentMonth, currency)} positive={incomeMonth >= spentMonth} />
    </section>
    {dueSoon.length > 0 && <button type="button" onClick={() => setView("plans")} className="my-1.5 flex shrink-0 items-center gap-2 rounded-md bg-[#e9b858]/[0.11] px-2.5 py-1.5 text-left text-[9px] text-[#f0c66f]"><Bell aria-hidden="true" className="size-3" />{dueSoon[0].name} due {daysUntil(dueSoon[0].date) === 0 ? "today" : `in ${daysUntil(dueSoon[0].date)} day${daysUntil(dueSoon[0].date) === 1 ? "" : "s"}`}</button>}

    {view === "overview" && <section aria-label="Finance overview" className="flex min-h-[220px] flex-1 flex-col justify-between px-6 py-5 text-white">
      <div className="flex items-center justify-between"><p className="text-[10px] font-medium tracking-[0.04em] text-white/45">AVAILABLE BALANCE</p><span className="rounded-full border border-white/[0.08] bg-white/[0.06] px-3 py-1.5 text-[10px] text-white/65">This month</span></div>
      <p className="my-3 font-display text-[clamp(2.25rem,6vw,3rem)] font-medium leading-none tracking-[-0.055em] tabular-nums">{formatMoney(availableBalance, currency)}</p>
      <div className="grid grid-cols-2 border-t border-white/[0.08] pt-4">
        <div className="pr-5"><p className="text-[10px] text-white/45">Spent</p><p className="mt-2 font-display text-[16px] font-medium tabular-nums">{formatMoney(spentMonth, currency)}</p></div>
        <div className="border-l border-white/[0.08] pl-5"><p className="text-[10px] text-white/45">Recent</p>{latestOverviewRecord ? <><p className="mt-2 truncate text-[13px] font-medium">{latestOverviewRecord.note || latestOverviewCategory?.name || "Transaction"}, {formatMoney(latestOverviewRecord.amount, currency)}</p><p className="mt-1 text-[9px] text-white/35">{latestOverviewCategory?.name ?? "Transaction"}</p></> : <p className="mt-2 text-[11px] text-white/35">No recent transactions</p>}</div>
      </div>
    </section>}

    {view === "activity" && <div className="flex flex-none flex-col pt-2">
      <div className="mb-2 flex shrink-0 items-center justify-between"><p className="text-[9px] text-white/45">Quick add <span className="ml-1 text-white/25">Alt + Shift + E</span></p><div className="flex rounded-md border border-white/[0.09] p-0.5"><button type="button" onClick={() => { setKind("expense"); setCategoryId("food"); }} className={cn("flex items-center gap-1 rounded px-2 py-1 text-[8px]", kind === "expense" ? "bg-white/[0.1] text-white" : "text-white/40")}><ArrowUpRight className="size-3" />Expense</button><button type="button" onClick={() => { setKind("income"); setCategoryId("income"); }} className={cn("flex items-center gap-1 rounded px-2 py-1 text-[8px]", kind === "income" ? "bg-white/[0.1] text-white" : "text-white/40")}><ArrowDownLeft className="size-3" />Income</button></div></div>
      <div className="mb-2 flex shrink-0 items-center gap-1 overflow-x-auto pb-1">{data.categories.filter((item) => item.kind === kind).map((item) => <button key={item.id} type="button" aria-pressed={categoryId === item.id} onClick={() => setCategoryId(item.id)} className={cn("flex h-7 shrink-0 items-center gap-1 rounded-full border px-2 text-[8px] transition-colors", categoryId === item.id ? "border-white/25 bg-white/[0.09] text-white" : "border-white/[0.08] text-white/46 hover:bg-white/[0.04]")}><span style={{ color: item.color }}>{item.icon}</span>{item.name}</button>)}<button type="button" aria-label="Manage categories" title="Manage categories" onClick={() => setCategoryEditorOpen((open) => !open)} className="grid size-7 shrink-0 place-items-center rounded-full border border-dashed border-white/20 text-white/45 hover:text-white"><Plus className="size-3" /></button></div>
      {categoryEditorOpen && <div className="mb-2 shrink-0 rounded-lg border border-white/[0.1] bg-white/[0.025] p-2"><p className="mb-2 text-[10px] font-medium text-white/70">Manage {kind} categories</p><form onSubmit={addCategory} className="flex items-center gap-2"><Input aria-label="New category name" autoFocus value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="Category name" className="h-9 min-w-0 flex-1 border-white/10 bg-black/20 px-3 text-[12px]" /><Input aria-label="Category icon" value={newCategoryIcon} maxLength={4} onChange={(event) => setNewCategoryIcon(event.target.value)} className="h-9 w-12 border-white/10 bg-black/20 px-1 text-center text-[12px]" /><Input aria-label="Category color" type="color" value={newCategoryColor} onChange={(event) => setNewCategoryColor(event.target.value)} className="h-9 w-11 border-white/10 bg-black/20 p-1.5" /><Button type="submit" disabled={!newCategory.trim()} className="h-9 rounded-md bg-white px-3 text-[11px] text-black hover:bg-white/85">Add category</Button></form><p className="mb-1.5 mt-3 text-[9px] text-white/38">Remove a category to move its transactions to a matching fallback.</p><div className="flex flex-wrap gap-1.5">{data.categories.filter((item) => item.kind === kind).map((item) => <span key={item.id} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/[0.09] bg-black/20 pl-2 pr-1.5 text-[9px] text-white/65"><span style={{ color: item.color }}>{item.icon}</span>{item.name}<button type="button" aria-label={`Remove ${item.name} category`} disabled={data.categories.filter((category) => category.kind === kind).length <= 1} onClick={() => removeCategory(item.id)} className="grid size-5 place-items-center rounded text-white/35 transition-colors hover:bg-white/[0.08] hover:text-white disabled:cursor-not-allowed disabled:opacity-25"><Trash2 aria-hidden="true" className="size-3" /></button></span>)}</div></div>}
      <form onSubmit={submitRecord} className="relative mb-2 grid shrink-0 grid-cols-[1fr_1fr_auto] gap-1.5 border-y border-white/[0.08] py-2">
        <label className="flex h-9 min-w-0 w-full items-center border border-white/10 bg-[#101010] px-2"><span className="mr-1 shrink-0 text-[8px] text-white/35">{currency}</span><Input ref={amountRef} aria-label="Transaction amount" type="number" inputMode="decimal" min="0.01" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" className="h-7 min-w-0 border-0 bg-transparent px-0 text-right font-mono text-[10px] shadow-none focus-visible:ring-0" /><button type="button" aria-label="Toggle amount keypad" aria-expanded={keypadOpen} onClick={() => setKeypadOpen((open) => !open)} className="ml-1 grid size-6 shrink-0 place-items-center rounded text-white/35 hover:bg-white/[0.07] hover:text-white"><Keyboard className="size-3" /></button></label>
        {keypadOpen && <div className="absolute left-0 top-11 z-20 grid w-[144px] grid-cols-3 gap-1 border border-white/[0.12] bg-[#191919] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.55)]" aria-label="Amount keypad">{["7", "8", "9", "4", "5", "6", "1", "2", "3", "C", "0", ".", "⌫"].map((key) => <button key={key} type="button" aria-label={key === "⌫" ? "Delete last digit" : key === "C" ? "Clear amount" : `Enter ${key}`} onClick={() => setAmount((current) => key === "C" ? "" : key === "⌫" ? current.slice(0, -1) : key === "." ? current.includes(".") ? current : `${current || "0"}.` : `${current}${key}`)} className="h-7 rounded border border-white/[0.06] bg-white/[0.025] font-mono text-[10px] text-white/75 hover:bg-white/[0.1]">{key}</button>)}</div>}
        <Input aria-label="Optional transaction note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note (optional)" className="h-9 min-w-0 w-full border-white/10 bg-[#101010] px-2 text-[9px] placeholder:text-white/25" />
        <Button type="submit" aria-label={editingId ? "Save transaction" : "Add transaction"} disabled={!amount || Number(amount) <= 0} className="h-9 gap-1.5 bg-white px-2.5 text-[9px] text-black hover:bg-white/85">{editingId ? <Check className="size-3" /> : <Plus className="size-3" />}{editingId ? "Save" : "Add"}</Button>
        <label className="flex h-9 min-w-0 items-center gap-2 text-[9px] text-white/45">Date <DatePicker label="Transaction date" value={date} onChange={setDate} className="min-w-0 flex-1" /></label>
        <Select value={accountId} onValueChange={(value) => { if (typeof value === "string") setAccountId(value); }} items={data.accounts.map((account) => ({ label: account.name, value: account.id }))}>
          <SelectTrigger aria-label="Account" className="h-9 w-full text-[11px]"><SelectValue /></SelectTrigger>
          <SelectContent>{data.accounts.map((account) => <SelectItem key={account.id} value={account.id}>{account.name}</SelectItem>)}</SelectContent>
        </Select>
      </form>
      <div className="mb-1.5 flex shrink-0 items-center gap-2"><label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-white/[0.12] bg-[#141414] px-2.5"><Search aria-hidden="true" className="size-3.5 text-white/40" /><Input aria-label="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search transactions" className="h-full min-w-0 flex-1 border-0 bg-transparent px-0 text-[12px] shadow-none focus-visible:ring-0" /></label><Select value={filterCategory} onValueChange={(value) => { if (typeof value === "string") setFilterCategory(value); }} items={[{ label: "All categories", value: "all" }, ...data.categories.map((item) => ({ label: item.name, value: item.id }))]}>
          <SelectTrigger aria-label="Filter by category" className="h-9 w-[150px] shrink-0 px-2.5 text-[11px]"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All categories</SelectItem>{data.categories.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
        </Select><DatePicker label="Filter by date" value={filterDate} onChange={setFilterDate} placeholder="Any date" className="w-[158px] shrink-0" /><Input aria-label="Minimum amount filter" type="number" min="0" value={filterAmount} onChange={(event) => setFilterAmount(event.target.value)} placeholder="Min amount" className="h-9 w-[110px] shrink-0 border-white/[0.12] bg-[#141414] px-2 text-[11px]" /></div>
      <ul aria-label="Transactions" className="divide-y divide-white/[0.06]">
        {filteredRecords.map((record) => { const category = data.categories.find((item) => item.id === record.categoryId); const account = data.accounts.find((item) => item.id === record.accountId); return <li key={record.id} className="group flex items-center gap-2 py-2"><span className="grid size-7 shrink-0 place-items-center rounded-md bg-white/[0.045] text-[11px]" style={{ color: category?.color }}>{category?.icon ?? "·"}</span><span className="min-w-0 flex-1"><span className="block truncate text-[9px] text-white/78">{record.note || category?.name}</span><span className="block text-[7px] text-white/32">{category?.name} · {account?.name ?? "Account"} · {new Date(`${record.date}T12:00:00`).toLocaleDateString()}</span></span><span className={cn("font-mono text-[9px] tabular-nums", record.kind === "income" ? "text-emerald-200/80" : "text-white/68")}>{record.kind === "income" ? "+" : "−"}{formatMoney(record.amount, currency)}</span><button type="button" aria-label={`Edit ${record.note || category?.name}`} onClick={() => editRecord(record)} className="grid size-7 place-items-center text-white/25 opacity-0 transition-opacity hover:text-white group-hover:opacity-100 focus:opacity-100"><Pencil className="size-3.5" /></button><button type="button" aria-label={`Delete ${record.note || category?.name}`} onClick={() => setData((current) => ({ ...current, records: current.records.filter((item) => item.id !== record.id) }))} className="grid size-7 place-items-center text-white/25 opacity-0 transition-opacity hover:text-red-200 group-hover:opacity-100 focus:opacity-100"><Trash2 className="size-3.5" /></button></li>; })}
        {filteredRecords.length === 0 && <li className="py-5 text-center text-[9px] text-white/34">No transactions match these filters.</li>}
      </ul>
    </div>}

    {view === "budgets" && <div className="flex-none pt-3">
      <div className="mb-3 grid grid-cols-4 gap-2"><SummaryTile label="Budgeted" value={formatMoney(monthBudget, currency)} /><SummaryTile label="Left this month" value={formatMoney(remainingBudget, currency)} /><SummaryTile label="Safe to spend / day" value={formatMoney(safeToSpend, currency)} /><SummaryTile label="Available balance" value={formatMoney(availableBalance, currency)} /></div>
      {availableBalance <= 0 && <button type="button" onClick={() => setView("accounts")} className="mb-2 flex w-full items-center gap-2 rounded-md border border-[#f0c66f]/20 bg-[#f0c66f]/[0.07] px-3 py-2 text-left text-[10px] text-[#f0c66f]"><Wallet aria-hidden="true" className="size-3.5 shrink-0" />Add an account balance or record income before setting category budgets.</button>}
      {nearLimit.length > 0 && <div role="status" className="mb-2 flex flex-wrap items-center gap-1.5">{nearLimit.map((item) => <span key={item.id} className="inline-flex items-center gap-1.5 rounded-full border border-[#f0c66f]/20 bg-[#f0c66f]/[0.08] px-2 py-1 text-[8px] text-[#f0c66f]"><Bell className="size-2.5" />{item.name} budget {Math.round(categoryTotals[item.id] / data.budgets[item.id] * 100)}% used</span>)}</div>}
      <div className="mb-2 flex items-center justify-between border-b border-white/[0.07] pb-2"><span className="text-[9px] text-white/48">Monthly category limits</span><span className="font-mono text-[8px] text-white/42">Max total {formatMoney(budgetCapacity, currency)}</span></div>
      <p className="mb-2 text-[8px] text-white/30">Category limits share this total, so their combined amount can’t exceed your available funds.</p>
      {data.categories.filter((item) => item.kind === "expense").map((category) => { const cap = data.budgets[category.id] ?? 0; const spent = categoryTotals[category.id] ?? 0; const ratio = cap ? spent / cap : 0; return <div key={category.id} className="border-b border-white/[0.05] py-2"><div className="flex items-center gap-2"><span style={{ color: category.color }}>{category.icon}</span><span className="min-w-0 flex-1 text-[9px] text-white/75">{category.name}</span><span className={cn("font-mono tabular-nums text-[8px]", ratio >= 1 ? "text-red-200" : ratio >= 0.8 ? "text-[#f0c66f]" : "text-white/40")}>{formatMoney(spent, currency)} /</span><label className="flex h-8 w-[148px] items-center gap-1 rounded-md border border-white/[0.12] bg-[#141414] px-2 focus-within:border-white/35 focus-within:ring-2 focus-within:ring-white/10"><span className="text-[8px] text-white/40">{currency}</span><Input aria-label={`${category.name} monthly budget`} type="number" min="0" max={Math.max(0, budgetCapacity - (monthBudget - cap))} value={cap || ""} disabled={availableBalance <= 0} onChange={(event) => { const maxForCategory = Math.max(0, budgetCapacity - (monthBudget - cap)); const requested = Number(event.target.value) || 0; setData((current) => ({ ...current, budgets: { ...current.budgets, [category.id]: Math.min(requested, maxForCategory) } })); }} placeholder={availableBalance > 0 ? "Monthly limit" : "Add balance first"} className="h-7 min-w-0 border-0 bg-transparent px-0 text-right font-mono text-[12px] shadow-none focus-visible:ring-0" /></label></div><div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07]"><div className={cn("h-full rounded-full transition-all", ratio >= 1 ? "bg-red-300" : ratio >= 0.8 ? "bg-[#f0c66f]" : "bg-white/65")} style={{ width: `${Math.min(100, ratio * 100)}%` }} /></div></div>; })}
      <p className="mt-2 flex items-start gap-1.5 text-[8px] leading-4 text-white/30"><CircleHelp className="mt-0.5 size-3 shrink-0" />Budgets reset each month. Safe to spend is remaining category budget divided by days left.</p>
    </div>}

    {view === "accounts" && <div className="flex-none pt-3"><p className="mb-2 text-[9px] text-white/42">Income adds to the selected account; expenses subtract from it automatically.</p>{accountsWithBalance.map((account) => <div key={account.id} className="flex items-center gap-2.5 border-b border-white/[0.07] py-2.5"><span className="grid size-7 place-items-center rounded-md bg-white/[0.05] text-white/48">{account.kind === "credit" ? <CreditCard className="size-3.5" /> : <Wallet className="size-3.5" />}</span><span className="min-w-0 flex-1"><span className="block text-[10px] text-white/75">{account.name}</span><span className="flex items-center gap-1 text-[8px] text-white/33"><span className="capitalize">{account.kind === "ewallet" ? "E-wallet" : account.kind} · Start</span><Input aria-label={`${account.name} starting balance`} type="number" value={account.openingBalance || ""} onChange={(event) => setData((current) => ({ ...current, accounts: current.accounts.map((item) => item.id === account.id ? { ...item, openingBalance: Number(event.target.value) || 0 } : item) }))} placeholder="Starting balance" className="h-7 w-[130px] border-white/[0.12] bg-[#141414] px-2 text-[11px]" />{account.kind === "ewallet" && <span>GCash / Maya</span>}</span></span><span className="font-mono text-[10px] tabular-nums text-white/75">{formatMoney(account.balance, currency)}</span><button type="button" aria-label={`Delete ${account.name}`} onClick={() => setData((current) => current.accounts.length > 1 ? { ...current, accounts: current.accounts.filter((item) => item.id !== account.id) } : current)} className="grid size-6 place-items-center text-white/28 hover:text-red-200"><Trash2 className="size-3" /></button></div>)}<form onSubmit={addAccount} className="mt-3 flex items-center gap-1.5"><Input aria-label="New account name" value={newAccount} onChange={(event) => setNewAccount(event.target.value)} placeholder="Add wallet (GCash, Maya…)" className="h-8 min-w-0 flex-1 border-white/10 bg-[#101010] px-2 text-[9px]" /><Input aria-label="Starting balance" type="number" value={newOpening} onChange={(event) => setNewOpening(event.target.value)} placeholder="Start" className="h-8 w-[82px] border-white/10 bg-[#101010] px-2 text-right font-mono text-[9px]" /><Button type="submit" disabled={!newAccount.trim()} className="h-8 bg-white px-2 text-[9px] text-black hover:bg-white/85"><Plus className="size-3" />Add</Button></form><p className="mt-2 text-[8px] leading-4 text-white/30">Cash, bank, e-wallet and credit card accounts are ready to use. Add individual wallets above.</p></div>}

    {view === "plans" && <div className="flex-none flex-col pt-2"><form onSubmit={addPlan} className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-white/[0.08] pb-2"><Select value={planKind} onValueChange={(value) => { if (typeof value === "string") setPlanKind(value as PlanKind); }} items={PLAN_TYPES.map((type) => ({ label: type.label, value: type.id }))}><SelectTrigger aria-label="Planned money type" className="h-9 w-full text-[11px]"><SelectValue /></SelectTrigger><SelectContent>{PLAN_TYPES.map((type) => <SelectItem key={type.id} value={type.id}>{type.label}</SelectItem>)}</SelectContent></Select><Input aria-label="Plan name" value={planName} onChange={(event) => setPlanName(event.target.value)} placeholder="Name (rent, salary…)" className="h-9 min-w-0 w-full border-white/10 bg-[#101010] px-2 text-[9px]" /><Button type="submit" disabled={!planName.trim() || !planAmount || Number(planAmount) <= 0} className="h-9 w-full gap-1 bg-white px-2 text-[9px] text-black hover:bg-white/85"><Plus className="size-3" />Add</Button><Input aria-label="Planned amount" type="number" min="0.01" step="0.01" value={planAmount} onChange={(event) => setPlanAmount(event.target.value)} placeholder={`Amount (${currency})`} className="h-9 min-w-0 w-full border-white/10 bg-[#101010] px-2 text-[9px]" /><DatePicker label="Due date or goal deadline" value={planDate} onChange={setPlanDate} className="w-full" /><Select value={planCadence} onValueChange={(value) => { if (typeof value === "string") setPlanCadence(value as FinancePlan["cadence"]); }} items={[{ label: "Monthly", value: "monthly" }, { label: "Yearly", value: "yearly" }, { label: "One-time", value: "one-time" }]}><SelectTrigger aria-label="Plan cadence" className="h-9 w-full text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="monthly">Monthly</SelectItem><SelectItem value="yearly">Yearly</SelectItem><SelectItem value="one-time">One-time</SelectItem></SelectContent></Select><Input aria-label="Person or details" value={planDetail} onChange={(event) => setPlanDetail(event.target.value)} placeholder="Person / details (optional)" className="col-span-3 h-9 min-w-0 w-full border-white/10 bg-[#101010] px-2 text-[9px]" /></form><div className="flex-none flex-col"><div className="grid shrink-0 grid-cols-2 gap-2 py-2"><SummaryTile label="Subscriptions / month" value={formatMoney(data.plans.filter((item) => item.kind === "subscription").reduce((total, item) => total + item.amount * (item.cadence === "yearly" ? 1 / 12 : item.cadence === "one-time" ? 0 : 1), 0), currency)} /><SummaryTile label="Subscriptions / year" value={formatMoney(data.plans.filter((item) => item.kind === "subscription").reduce((total, item) => total + item.amount * (item.cadence === "monthly" ? 12 : item.cadence === "one-time" ? 0 : 1), 0), currency)} /></div>{data.plans.map((plan) => { const type = PLAN_TYPES.find((item) => item.id === plan.kind)!; const left = Math.max(0, plan.amount - plan.paid); const progress = plan.kind === "goal" ? plan.paid / plan.amount : 0; const monthlyTarget = plan.kind === "goal" ? left / Math.max(1, Math.ceil((new Date(`${plan.date}T12:00:00`).getTime() - Date.now()) / (86400000 * 30))) : 0; return <div key={plan.id} className="group flex items-center gap-2 border-b border-white/[0.06] py-2"><span className="grid size-6 shrink-0 place-items-center rounded bg-white/[0.045] text-white/45">{plan.kind === "bill" ? <Bell className="size-3" /> : plan.kind === "split" || plan.kind === "debt" ? <ArrowDownLeft className="size-3" /> : <Wallet className="size-3" />}</span><span className="min-w-0 flex-1"><span className="block truncate text-[9px] text-white/75">{plan.name}{plan.detail ? <span className="text-white/35"> · {plan.detail}</span> : null}</span><span className="block text-[7px] text-white/34">{type.label} · {plan.kind === "goal" ? `${Math.round(progress * 100)}% saved · ${formatMoney(monthlyTarget, currency)}/mo suggested` : plan.kind === "debt" || plan.kind === "split" ? `${formatMoney(plan.paid, currency)} paid · ${formatMoney(left, currency)} remaining · ${plan.date}` : `${plan.cadence} · ${plan.date}`}</span></span><span className="font-mono text-[9px] text-white/65">{formatMoney(left, currency)}</span>{(plan.kind === "goal" || plan.kind === "debt" || plan.kind === "split") && <Button type="button" onClick={() => { const payment = Number(window.prompt("Enter payment or savings contribution amount", "")); if (Number.isFinite(payment) && payment > 0) setData((current) => ({ ...current, plans: current.plans.map((item) => item.id === plan.id ? { ...item, paid: Math.min(item.amount, item.paid + payment) } : item) })); }} className="h-6 bg-white/[0.08] px-2 text-[7px] text-white hover:bg-white/[0.13]">Add payment</Button>}<button type="button" aria-label={`Delete ${plan.name}`} onClick={() => setData((current) => ({ ...current, plans: current.plans.filter((item) => item.id !== plan.id) }))} className="grid size-6 place-items-center text-white/25 hover:text-red-200"><Trash2 className="size-3" /></button></div>; })}{data.plans.length === 0 && <p className="py-5 text-center text-[9px] text-white/32">Add a bill, subscription, goal, loan, or split expense above.</p>}</div></div>}
  </div>;
}

export function FinanceIslandCompact({ hideAmounts }: { hideAmounts?: boolean }) {
  const { settings } = useFudgeSettings();
  const amountsHidden = hideAmounts ?? settings.financeAmountsHidden;
  const currency = FINANCE_COUNTRIES[settings.financeCountry].currency;
  const [snapshot, setSnapshot] = useState<{ records: FinanceRecord[]; budgets: Record<string, number>; plans: FinancePlan[] }>({ records: [], budgets: {}, plans: [] });
  useEffect(() => {
    const refresh = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(FINANCE_STORAGE_KEY) || "null") as Partial<FinanceData> | null;
        setSnapshot({ records: validRecords(saved?.records), budgets: validBudgets(saved?.budgets), plans: validPlans(saved?.plans) });
      } catch { setSnapshot({ records: [], budgets: {}, plans: [] }); }
    };
    refresh();
    window.addEventListener("fudge-finance-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("fudge-finance-updated", refresh); window.removeEventListener("storage", refresh); };
  }, []);
  const now = new Date();
  const today = localDateInput(now);
  const month = today.slice(0, 7);
  const spentToday = sum(snapshot.records.filter((row) => row.date === today), "expense");
  const spentMonth = sum(snapshot.records.filter((row) => row.date.slice(0, 7) === month), "expense");
  const cap = Object.values(snapshot.budgets).reduce((total, item) => total + item, 0);
  const left = Math.max(0, cap - spentMonth);
  const progress = cap > 0 ? Math.min(1, spentMonth / cap) : 0;
  const reminder = snapshot.plans.filter((plan) => plan.kind === "bill" && plan.date >= today && plan.date <= localDateInput(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2))).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (reminder) return <div role="status" aria-label={`${reminder.name} due ${daysUntil(reminder.date) === 0 ? "today" : `in ${daysUntil(reminder.date)} days`}`} data-hide-amounts={amountsHidden ? "true" : undefined} className="finance-compact flex h-full w-full items-center justify-center gap-2 px-3"><Bell aria-hidden="true" className="size-3.5 shrink-0 text-[#f0c66f]" /><span className="min-w-0"><span className="block text-[7px] text-white/35">UPCOMING BILL</span><span className="block truncate text-[10px] text-white/85">{reminder.name} · {daysUntil(reminder.date) === 0 ? "due today" : `due in ${daysUntil(reminder.date)}d`}</span></span><span className="ml-auto shrink-0 font-mono tabular-nums text-[9px] text-white/60">{formatMoney(reminder.amount, currency)}</span></div>;
  return <div aria-label={amountsHidden ? "Finance amounts hidden" : `Finance: ${formatMoney(spentToday, currency)} spent today${cap ? `, ${formatMoney(left, currency)} left this month` : ""}`} data-hide-amounts={amountsHidden ? "true" : undefined} className="finance-compact flex h-full w-full items-center justify-center gap-3 px-3">
    <span className="relative grid size-7 shrink-0 place-items-center"><svg aria-hidden="true" viewBox="0 0 28 28" className="absolute inset-0 size-full -rotate-90"><circle cx="14" cy="14" r="11" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="2" /><circle cx="14" cy="14" r="11" fill="none" stroke={progress >= 0.8 ? "#f0c66f" : "rgba(255,255,255,.82)"} strokeWidth="2" strokeLinecap="round" strokeDasharray={`${progress * 69.12} 69.12`} /></svg><Wallet aria-hidden="true" className="size-3 text-white/65" /></span>
    <span className="min-w-0 flex flex-1 items-center justify-center gap-3"><span className="min-w-0"><span className="block text-[7px] text-white/35">TODAY</span><span className="block truncate font-mono text-[10px] tabular-nums text-white/85">{formatMoney(spentToday, currency)} spent</span></span>{cap > 0 && <span className="h-5 w-px bg-white/10" />}<span className="min-w-0"><span className="block text-[7px] text-white/35">{cap ? "LEFT THIS MONTH" : "THIS MONTH"}</span><span className="block truncate font-mono text-[10px] tabular-nums text-white/85">{cap ? formatMoney(left, currency) : formatMoney(spentMonth, currency)}</span></span></span>
  </div>;
}

function Metric({ label, value, positive }: { label: string; value: string; positive?: boolean }) { return <div className="min-w-0 flex-1 px-2 first:pl-0 last:pr-0"><p className="truncate text-[7px] text-white/35">{label}</p><p className={cn("mt-1 truncate font-mono text-[10px] tabular-nums", positive === undefined ? "text-white/80" : positive ? "text-emerald-200/80" : "text-red-200/80")}>{value}</p></div>; }
function SummaryTile({ label, value }: { label: string; value: string }) { return <div className="min-w-0 rounded-md border border-white/[0.08] bg-white/[0.025] px-2.5 py-2"><p className="truncate text-[7px] text-white/35">{label}</p><p className="mt-1 truncate font-mono text-[10px] text-white/80">{value}</p></div>; }
function sum(records: FinanceRecord[], kind: EntryKind, categoryId?: string) { return records.filter((row) => row.kind === kind && (!categoryId || row.categoryId === categoryId)).reduce((total, row) => total + row.amount, 0); }
function formatMoney(amount: number, currency: string) { return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount); }
function daysUntil(date: string) { const today = new Date(`${localDateInput()}T00:00:00`); return Math.round((new Date(`${date}T00:00:00`).getTime() - today.getTime()) / 86400000); }
function validCategories(value: unknown): FinanceCategory[] { if (!Array.isArray(value)) return DEFAULT_CATEGORIES; const valid = value.filter((item): item is FinanceCategory => !!item && typeof item === "object" && typeof item.id === "string" && typeof item.name === "string" && (item.kind === "expense" || item.kind === "income") && typeof item.color === "string" && typeof item.icon === "string"); return valid.length ? valid : DEFAULT_CATEGORIES; }
function validAccounts(value: unknown): FinanceAccount[] { if (!Array.isArray(value)) return DEFAULT_ACCOUNTS; const valid = value.filter((item): item is FinanceAccount => !!item && typeof item === "object" && typeof item.id === "string" && typeof item.name === "string" && ["cash", "bank", "ewallet", "credit"].includes(item.kind) && typeof item.openingBalance === "number"); return valid.length ? valid : DEFAULT_ACCOUNTS; }
function validRecords(value: unknown): FinanceRecord[] { if (!Array.isArray(value)) return []; return value.filter((item): item is FinanceRecord => !!item && typeof item === "object" && typeof item.id === "string" && (item.kind === "expense" || item.kind === "income") && typeof item.categoryId === "string" && typeof item.accountId === "string" && typeof item.amount === "number" && item.amount > 0 && typeof item.note === "string" && typeof item.date === "string"); }
function validBudgets(value: unknown): Record<string, number> { if (!value || typeof value !== "object" || Array.isArray(value)) return {}; return Object.fromEntries(Object.entries(value).filter((item): item is [string, number] => typeof item[1] === "number" && item[1] >= 0)); }
function validPlans(value: unknown): FinancePlan[] { if (!Array.isArray(value)) return []; return value.filter((item): item is FinancePlan => !!item && typeof item === "object" && typeof item.id === "string" && PLAN_TYPES.some((type) => type.id === item.kind) && typeof item.name === "string" && typeof item.amount === "number" && item.amount > 0 && typeof item.date === "string" && typeof item.detail === "string" && ["monthly", "yearly", "one-time"].includes(item.cadence) && typeof item.paid === "number"); }
