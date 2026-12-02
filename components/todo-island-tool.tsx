"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, ListChecks, Plus, Trash2 } from "lucide-react";

type TodoTask = { id: string; text: string; completed: boolean };
const STORAGE_KEY = "fudge-todo-v1";

function readTasks(): TodoTask[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((task): task is TodoTask =>
      task && typeof task.id === "string" && typeof task.text === "string" && typeof task.completed === "boolean",
    );
  } catch {
    return [];
  }
}

export function TodoIslandTool() {
  const [tasks, setTasks] = useState<TodoTask[]>([]);
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const remaining = tasks.filter((task) => !task.completed).length;
  const sortedTasks = [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed));

  useEffect(() => {
    setTasks(readTasks());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      window.dispatchEvent(new Event("fudge-todo-updated"));
    } catch { /* Keep the list usable for this session when storage is unavailable. */ }
  }, [loaded, tasks]);

  const addTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setTasks((current) => [...current, { id, text, completed: false }]);
    setDraft("");
  };

  const toggleTask = (id: string) => setTasks((current) => current.map((task) => task.id === id ? { ...task, completed: !task.completed } : task));
  const removeTask = (id: string) => setTasks((current) => current.filter((task) => task.id !== id));
  const clearCompleted = () => setTasks((current) => current.filter((task) => !task.completed));

  return (
    <section aria-label="To-do list" tabIndex={0} className="scrollable-div mx-auto flex h-full min-h-0 w-full max-w-[470px] flex-col touch-pan-y overflow-x-hidden overflow-y-auto overscroll-y-contain px-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[color:var(--ac)]">
      <header className="flex shrink-0 items-end justify-between gap-3 pb-4">
        <div>
          <p className="text-[10px] font-medium tracking-[0.12em] text-[color:var(--ac)]">TASKS</p>
          <h2 className="mt-1 text-[20px] font-light tracking-[-0.035em] text-[color:var(--fg)]">Your task list</h2>
        </div>
        <span className="mb-0.5 rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-[color:var(--fg)] opacity-65">{remaining} remaining</span>
      </header>

      <form onSubmit={addTask} className="mb-4 flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] p-1.5 pl-3 transition-colors focus-within:border-[color:var(--ac)]/55">
        <input
          aria-label="New task"
          autoComplete="off"
          maxLength={120}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add a task…"
          className="h-8 min-w-0 flex-1 bg-transparent text-[12px] text-[color:var(--fg)] outline-none placeholder:text-[color:var(--fg)]/35"
        />
        <button type="submit" disabled={!draft.trim()} aria-label="Add task" className="grid size-8 shrink-0 place-items-center rounded-lg bg-[color:var(--ac)] text-[color:var(--bg)] transition-opacity hover:opacity-85 disabled:cursor-default disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ac)]">
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </form>

      <div className="pr-1">
        {sortedTasks.length === 0 ? (
          <div className="flex h-full min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-5 text-center">
            <span className="grid size-8 place-items-center rounded-full bg-[color:var(--ac)]/10 text-[color:var(--ac)]"><Check aria-hidden="true" className="size-4" /></span>
            <p className="mt-2 text-[11px] font-medium text-[color:var(--fg)]/75">No tasks yet.</p>
            <p className="mt-1 text-[10px] text-[color:var(--fg)]/40">Add a task to get started.</p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {sortedTasks.map((task) => (
              <li key={task.id} className="group flex min-h-11 items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 transition-colors hover:bg-white/[0.05]">
                <button type="button" role="checkbox" aria-checked={task.completed} aria-label={`${task.completed ? "Mark active" : "Complete"}: ${task.text}`} onClick={() => toggleTask(task.id)} className={`grid size-[18px] shrink-0 place-items-center rounded-full border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ac)] ${task.completed ? "border-[color:var(--ac)] bg-[color:var(--ac)] text-[color:var(--bg)]" : "border-[color:var(--fg)]/30 hover:border-[color:var(--ac)]"}`}>
                  {task.completed && <Check aria-hidden="true" className="size-3" strokeWidth={2.5} />}
                </button>
                <span className={`min-w-0 flex-1 break-words py-2 text-[12px] leading-5 ${task.completed ? "text-[color:var(--fg)]/40 line-through" : "text-[color:var(--fg)]/85"}`}>{task.text}</span>
                <button type="button" aria-label={`Delete ${task.text}`} onClick={() => removeTask(task.id)} className="grid size-7 shrink-0 place-items-center rounded-lg text-[color:var(--fg)]/35 opacity-60 transition-colors hover:bg-white/[0.07] hover:text-[color:var(--fg)] focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)] sm:opacity-0 sm:group-hover:opacity-100">
                  <Trash2 aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {tasks.some((task) => task.completed) && (
        <footer className="flex shrink-0 justify-end pt-3 pb-2">
          <button type="button" onClick={clearCompleted} className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-[color:var(--fg)]/55 transition-colors hover:border-[color:var(--ac)]/45 hover:bg-[color:var(--ac)]/10 hover:text-[color:var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)]">Clear completed</button>
        </footer>
      )}
    </section>
  );
}

export function TodoCollapsed() {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const refresh = () => setRemaining(readTasks().filter((task) => !task.completed).length);
    refresh();
    window.addEventListener("fudge-todo-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("fudge-todo-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return <div aria-label={`${remaining} tasks remaining`} className="island-compact-content flex h-full w-full items-center justify-center gap-2 px-3">
    <ListChecks aria-hidden="true" className="size-3.5 shrink-0 text-[color:var(--ac)]" />
    <span className="font-mono text-[13px] font-medium tabular-nums text-[color:var(--fg)]">{remaining}</span>
    <span className="text-[9px] text-[color:var(--fg)] opacity-55">remaining</span>
  </div>;
}
