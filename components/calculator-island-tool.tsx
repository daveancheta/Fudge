"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { FINANCE_COUNTRIES } from "@/lib/fudge-settings";

type Operator = "+" | "−" | "×" | "÷";
type Mode = "calculator" | "currency";
const currencies = [...new Set(Object.values(FINANCE_COUNTRIES).map(({ currency }) => currency))].sort();
const rateStorageKey = "fudge-currency-rate-cache";
type CachedRate = { rate: number; date: string };
const currencyCountry = new Map<string, string>();
for (const [country, details] of Object.entries(FINANCE_COUNTRIES)) {
  if (!currencyCountry.has(details.currency)) currencyCountry.set(details.currency, country);
}
function CurrencyFlag({ currency }: { currency: string }) {
  const country = currencyCountry.get(currency)?.toLowerCase();
  if (!country) return null;
  return <img aria-hidden="true" src={`/flags/${country}.png`} className="inline-block h-[13px] w-[19px] shrink-0 rounded-[2px] object-cover shadow-[0_0_0_1px_rgb(255_255_255_/_0.12)]" />;
}

function trimNumber(value: number) {
  if (!Number.isFinite(value)) return "Error";
  return String(Number(value.toPrecision(12)));
}

function calculate(left: number, right: number, operator: Operator) {
  if (operator === "+") return left + right;
  if (operator === "−") return left - right;
  if (operator === "×") return left * right;
  return right === 0 ? Number.NaN : left / right;
}

export function CalculatorIslandTool() {
  const [mode, setMode] = useState<Mode>("calculator");
  const [display, setDisplay] = useState("0");
  const [storedValue, setStoredValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForValue, setWaitingForValue] = useState(false);
  const [amount, setAmount] = useState("1");
  const [fromCurrency, setFromCurrency] = useState("PHP");
  const [toCurrency, setToCurrency] = useState("USD");
  const [rate, setRate] = useState("");
  const [expression, setExpression] = useState("");

  const rateKey = `${fromCurrency}-${toCurrency}`;
  const [rateStatus, setRateStatus] = useState("Loading latest rate…");
  useEffect(() => {
    if (mode !== "currency") return;
    if (fromCurrency === toCurrency) {
      setRate("1");
      setRateStatus("Same currency");
      return;
    }
    let cancelled = false;
    let cached: CachedRate | null = null;
    try {
      const saved = JSON.parse(localStorage.getItem(rateStorageKey) || "{}") as Record<string, CachedRate>;
      const candidate = saved[rateKey];
      if (candidate && Number.isFinite(candidate.rate) && candidate.rate > 0) cached = candidate;
    } catch { /* Start without a cached value and try the network. */ }
    setRate(cached ? String(cached.rate) : "");
    setRateStatus("Checking for the latest rate…");
    void fetch(`https://api.frankfurter.dev/v2/rate/${encodeURIComponent(fromCurrency)}/${encodeURIComponent(toCurrency)}`, { headers: { Accept: "application/json" } })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Rate source returned ${response.status}`);
        return await response.json() as { base?: string; quote?: string; date?: string; rate?: number };
      })
      .then((data) => {
        if (cancelled) return;
        if (typeof data.rate !== "number" || !Number.isFinite(data.rate) || data.rate <= 0) throw new Error("Rate is unavailable");
        const record: CachedRate = { rate: data.rate, date: data.date || "Latest available" };
        setRate(String(record.rate));
        setRateStatus(`Reference rate · ${record.date}`);
        try {
          const saved = JSON.parse(localStorage.getItem(rateStorageKey) || "{}") as Record<string, CachedRate>;
          saved[rateKey] = record;
          localStorage.setItem(rateStorageKey, JSON.stringify(saved));
        } catch { /* The current conversion still works if storage is unavailable. */ }
      })
      .catch(() => {
        if (cancelled) return;
        setRate(cached ? String(cached.rate) : "");
        setRateStatus(cached ? `Saved rate · ${cached.date}` : "Connect once to load this rate");
      });
    return () => { cancelled = true; };
  }, [fromCurrency, mode, toCurrency, rateKey]);

  const enterDigit = (digit: string) => {
    if (display === "Error") { setDisplay(digit === "." ? "0." : digit); setWaitingForValue(false); return; }
    if (waitingForValue) { setDisplay(digit === "." ? "0." : digit); setWaitingForValue(false); return; }
    if (digit === "." && display.includes(".")) return;
    setDisplay(display === "0" && digit !== "." ? digit : `${display}${digit}`);
  };

  const chooseOperator = (nextOperator: Operator) => {
    const current = Number(display);
    setExpression(`${operator && storedValue !== null && !waitingForValue ? trimNumber(calculate(storedValue, current, operator)) : display} ${nextOperator}`);
    if (operator && storedValue !== null && !waitingForValue) {
      const result = calculate(storedValue, current, operator);
      setDisplay(trimNumber(result));
      setStoredValue(result);
    } else setStoredValue(current);
    setOperator(nextOperator);
    setWaitingForValue(true);
  };

  const equals = () => {
    if (!operator || storedValue === null) return;
    const result = calculate(storedValue, Number(display), operator);
    setExpression(`${trimNumber(storedValue)} ${operator} ${display} =`);
    setDisplay(trimNumber(result));
    setStoredValue(null);
    setOperator(null);
    setWaitingForValue(true);
  };

  const clear = () => { setDisplay("0"); setStoredValue(null); setOperator(null); setWaitingForValue(false); setExpression(""); };
  const press = (key: string) => {
    if (/^\d$/.test(key) || key === ".") return enterDigit(key);
    if (["+", "−", "×", "÷"].includes(key)) return chooseOperator(key as Operator);
    if (key === "=") return equals();
    if (key === "C") return clear();
    if (key === "CE") { setDisplay("0"); setWaitingForValue(false); return; }
    if (key === "⌫") { setDisplay((value) => value.length <= 1 || value === "Error" ? "0" : value.slice(0, -1)); return; }
    if (key === "%") { setDisplay(trimNumber(Number(display) / 100)); setWaitingForValue(false); return; }
    if (key === "±") { setDisplay((value) => trimNumber(-Number(value))); return; }
    if (key === "1/x") { setDisplay(trimNumber(1 / Number(display))); return; }
    if (key === "x²") { setDisplay(trimNumber(Number(display) ** 2)); return; }
    if (key === "√") { setDisplay(trimNumber(Math.sqrt(Number(display)))); return; }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))) return;
      const keys: Record<string, string> = { "*": "×", "/": "÷", "-": "−", Enter: "=", "=": "=", Backspace: "⌫", Escape: "C", "%": "%" };
      const key = keys[event.key] ?? event.key;
      if (/^\d$/.test(key) || [".", "+", "−", "×", "÷", "=", "⌫", "C", "%"].includes(key)) {
        event.preventDefault();
        press(key);
      } else if (event.key === "F9") {
        event.preventDefault();
        press("±");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const result = useMemo(() => {
    if (!amount.trim()) return null;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount)) return null;
    if (fromCurrency === toCurrency) return numericAmount;
    const numericRate = Number(rate);
    if (!rate || !Number.isFinite(numericRate) || numericRate <= 0) return null;
    return numericAmount * numericRate;
  }, [amount, fromCurrency, rate, toCurrency]);

  const swapCurrencies = () => {
    const nextRate = fromCurrency === toCurrency ? "1" : rate && Number(rate) > 0 ? String(1 / Number(rate)) : "";
    if (nextRate && fromCurrency !== toCurrency) {
      try {
        const saved = JSON.parse(localStorage.getItem(rateStorageKey) || "{}") as Record<string, CachedRate>;
        saved[`${toCurrency}-${fromCurrency}`] = { rate: Number(nextRate), date: "Calculated from saved rate" };
        localStorage.setItem(rateStorageKey, JSON.stringify(saved));
      } catch { /* Swapping remains available for this session. */ }
    }
    setRate(nextRate);
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const buttons = ["%", "CE", "C", "⌫", "1/x", "x²", "√", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "±", "0", ".", "="];
  return <section aria-label="Calculator" className="flex h-full w-full min-h-0 flex-col gap-1.5 px-4 py-1">
    <div className="flex h-8 shrink-0 items-center gap-1 border-b border-white/[0.08] pb-1">
      {(["calculator", "currency"] as const).map((item) => <button key={item} type="button" aria-pressed={mode === item} onClick={() => setMode(item)} className={`rounded-md px-3 py-1.5 text-[10px] capitalize transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 ${mode === item ? "bg-white text-black" : "text-white/50 hover:bg-white/[0.06] hover:text-white"}`}>{item === "calculator" ? "Standard" : "Currency"}</button>)}
    </div>
    {mode === "calculator" ? <>
      <div className="flex h-10 shrink-0 flex-col items-end justify-end overflow-hidden px-2"><p aria-hidden="true" className="h-3 max-w-full truncate font-mono text-[9px] tabular-nums text-white/35">{expression}</p><output aria-live="polite" aria-label={`Calculator display ${display}`} className="max-w-full truncate font-mono text-[26px] font-light tabular-nums text-white/95">{display === "0" && !expression ? "" : display}</output></div>
      <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-[repeat(6,minmax(20px,1fr))] gap-1">
        {buttons.map((key) => <button key={key} type="button" aria-label={key === "⌫" ? "Backspace" : key === "±" ? "Change sign" : key === "√" ? "Square root" : key === "x²" ? "Square" : key === "1/x" ? "Reciprocal" : key} onClick={() => press(key)} className={`min-h-0 rounded-[10px] border border-white/[0.045] text-[12px] font-medium transition-[background-color,border-color,transform] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/75 ${["÷", "×", "−", "+", "="].includes(key) ? key === "=" ? "border-white bg-white text-black hover:bg-white/85" : "border-white/[0.09] bg-white/[0.11] text-white hover:bg-white/[0.18]" : ["%", "CE", "C", "⌫", "1/x", "x²", "√", "±"].includes(key) ? "bg-[#181818] text-white/58 hover:bg-[#222] hover:text-white/85" : "bg-[#222] text-white/90 hover:bg-[#2c2c2c]"}`}>{key}</button>)}
      </div>
    </> : <div className="flex min-h-0 flex-1 flex-col justify-center gap-4 px-3">
      <div className="grid grid-cols-[minmax(0,1fr)_36px_minmax(0,1fr)] items-end gap-3">
        <div className="min-w-0"><label className="text-[9px] text-white/45">You have</label><div className="relative mt-1.5"><span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center"><CurrencyFlag currency={fromCurrency} /></span><select aria-label="Convert from currency" value={fromCurrency} onChange={(event) => setFromCurrency(event.currentTarget.value)} className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#111] pl-9 pr-2 text-[11px] text-white outline-none focus:border-white/35">{currencies.map((currency) => <option key={currency} value={currency}>{currency}</option>)}</select></div><input aria-label="Amount to convert" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.currentTarget.value.replace(/[^\d.\-]/g, ""))} className="mt-2 h-12 w-full rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 font-mono text-[18px] text-white outline-none focus:border-white/35" /></div>
        <button type="button" aria-label="Swap currencies" title="Swap currencies" onClick={swapCurrencies} className="mb-1 grid size-9 place-items-center rounded-full border border-white/[0.1] bg-white/[0.04] text-white/55 transition-colors hover:bg-white/[0.1] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70"><ArrowLeftRight aria-hidden="true" className="size-4" /></button>
        <div className="min-w-0"><label className="text-[9px] text-white/45">You get</label><div className="relative mt-1.5"><span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center"><CurrencyFlag currency={toCurrency} /></span><select aria-label="Convert to currency" value={toCurrency} onChange={(event) => setToCurrency(event.currentTarget.value)} className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#111] pl-9 pr-2 text-[11px] text-white outline-none focus:border-white/35">{currencies.map((currency) => <option key={currency} value={currency}>{currency}</option>)}</select></div><output aria-live="polite" className="mt-2 flex h-12 items-center overflow-hidden rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 font-mono text-[16px] tabular-nums text-white/90">{result === null ? "—" : new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(result)}</output></div>
      </div>
      <div className="border-t border-white/[0.08] pt-3">
        <div className="flex items-center justify-between gap-3 text-[10px] text-white/60"><span className="shrink-0">Exchange rate</span><span className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-white/80"><CurrencyFlag currency={fromCurrency} />1 {fromCurrency} = {rate ? <>{new Intl.NumberFormat(undefined, { maximumSignificantDigits: 7 }).format(Number(rate))} <CurrencyFlag currency={toCurrency} /> {toCurrency}</> : "—"}</span></div>
        <p className="mt-2 text-[9px] text-white/45">{rateStatus}. The latest successful rate is saved on this device for offline use.</p>
      </div>
    </div>}
  </section>;
}
