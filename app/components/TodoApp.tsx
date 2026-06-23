'use client';

import { useEffect, useRef, useState } from 'react';

type Priority = 'H' | 'M' | 'L';
type Filter = 'pending' | 'all' | 'done' | 'overdue';

interface Task {
  id: number;
  name: string;
  priority: Priority;
  due: string | null;
  done: boolean;
  createdAt: string;
}

const STORAGE_KEY = 'todo_next_tasks';
const PRIORITY_ORDER: Record<Priority, number> = { H: 0, M: 1, L: 2 };
const PRIORITY_LABEL: Record<Priority, string> = { H: '高', M: '中', L: '低' };
const PRIORITY_COLOR: Record<Priority, string> = {
  H: 'bg-red-500/15 text-red-400',
  M: 'bg-yellow-500/15 text-yellow-400',
  L: 'bg-blue-500/15 text-blue-400',
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function Snackbar({ message }: { message: string }) {
  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 px-5 py-3 rounded-xl
        bg-[#22222e] border border-[#2e2e3e] text-sm shadow-2xl
        transition-all duration-200
        ${message ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}
    >
      {message}
    </div>
  );
}

export default function TodoApp() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<Filter>('pending');
  const [name, setName] = useState('');
  const [priority, setPriority] = useState<Priority>('M');
  const [due, setDue] = useState('');
  const [snackbar, setSnackbar] = useState('');
  const snackbarTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ハイドレーション後にlocalStorageを読み込む
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setTasks(JSON.parse(stored));
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  function showSnackbar(msg: string) {
    setSnackbar(msg);
    if (snackbarTimer.current) clearTimeout(snackbarTimer.current);
    snackbarTimer.current = setTimeout(() => setSnackbar(''), 2200);
  }

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) { inputRef.current?.focus(); return; }

    const task: Task = {
      id: tasks.length ? Math.max(...tasks.map(t => t.id)) + 1 : 1,
      name: trimmed,
      priority,
      due: due || null,
      done: false,
      createdAt: today(),
    };
    setTasks(prev => [...prev, task]);
    setName('');
    inputRef.current?.focus();
    showSnackbar(`✓ 追加しました: ${trimmed}`);
  }

  function toggleDone(id: number) {
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t;
      showSnackbar(t.done ? `↩ 保留中に戻しました: ${t.name}` : `✓ 完了しました: ${t.name}`);
      return { ...t, done: !t.done };
    }));
  }

  function deleteTask(id: number) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    setTasks(prev => prev.filter(t => t.id !== id));
    showSnackbar(`✗ 削除しました: ${task.name}`);
  }

  const todayStr = today();

  const visible = tasks
    .filter(t => {
      if (filter === 'pending') return !t.done;
      if (filter === 'done') return t.done;
      if (filter === 'overdue') return !t.done && !!t.due && t.due < todayStr;
      return true;
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const pd = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      if (pd !== 0) return pd;
      if (a.due && b.due) return a.due.localeCompare(b.due);
      if (a.due) return -1;
      if (b.due) return 1;
      return 0;
    });

  const pendingCount = tasks.filter(t => !t.done).length;
  const doneCount = tasks.filter(t => t.done).length;
  const overdueCount = tasks.filter(t => !t.done && !!t.due && t.due < todayStr).length;
  const pct = tasks.length ? Math.round(doneCount / tasks.length * 100) : 0;

  const TABS: { key: Filter; label: string; count?: number }[] = [
    { key: 'pending', label: '保留中', count: pendingCount },
    { key: 'all',     label: 'すべて',  count: tasks.length },
    { key: 'done',    label: '完了済み', count: doneCount },
    { key: 'overdue', label: '期限超過', count: overdueCount },
  ];

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="flex items-baseline gap-3 mb-6">
        <h1 className="text-2xl font-bold tracking-tight">TODO</h1>
        <span className="text-xs text-[#6b6b80] bg-[#22222e] px-3 py-1 rounded-full">
          {pendingCount} 件保留中
        </span>
      </div>

      {/* Progress */}
      <div className="mb-6">
        <div className="h-1.5 bg-[#22222e] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 rounded-full transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-[#6b6b80] mt-1.5 text-right">
          {doneCount} / {tasks.length} 完了 ({pct}%)
        </p>
      </div>

      {/* Add form */}
      <form onSubmit={addTask} className="mb-4">
        <div className="flex gap-2 mb-2">
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="新しいタスクを入力..."
            className="flex-1 bg-[#1a1a22] border border-[#2e2e3e] rounded-lg px-3.5 py-2.5
              text-sm placeholder-[#6b6b80] outline-none
              focus:border-violet-500 transition-colors"
          />
          <button
            type="submit"
            className="bg-violet-600 hover:bg-violet-500 active:scale-95 text-white
              font-semibold text-sm px-4 rounded-lg transition-all"
          >
            追加
          </button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={priority}
            onChange={e => setPriority(e.target.value as Priority)}
            className="bg-[#1a1a22] border border-[#2e2e3e] rounded-lg px-3 py-2
              text-sm text-[#e8e8f0] outline-none focus:border-violet-500 cursor-pointer transition-colors"
          >
            <option value="H">優先度: 高 [H]</option>
            <option value="M">優先度: 中 [M]</option>
            <option value="L">優先度: 低 [L]</option>
          </select>
          <input
            type="date"
            value={due}
            onChange={e => setDue(e.target.value)}
            className="bg-[#1a1a22] border border-[#2e2e3e] rounded-lg px-3 py-2
              text-sm text-[#e8e8f0] outline-none focus:border-violet-500 cursor-pointer transition-colors
              [color-scheme:dark]"
          />
          {due && (
            <button
              type="button"
              onClick={() => setDue('')}
              className="text-xs text-[#6b6b80] hover:text-[#e8e8f0] px-3 py-2
                bg-[#1a1a22] border border-[#2e2e3e] rounded-lg transition-colors"
            >
              期限をクリア
            </button>
          )}
        </div>
      </form>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-[#1a1a22] p-1 rounded-lg mb-4">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-all
              ${filter === tab.key
                ? 'bg-[#22222e] text-[#e8e8f0]'
                : 'text-[#6b6b80] hover:text-[#e8e8f0]'
              }`}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full
                ${tab.key === 'overdue' ? 'bg-red-500/20 text-red-400' : 'bg-[#2e2e3e] text-[#6b6b80]'}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Task list */}
      <ul className="space-y-2">
        {visible.length === 0 ? (
          <li className="text-center py-16 text-[#6b6b80]">
            <div className="text-4xl mb-3">{filter === 'done' ? '🎉' : '✅'}</div>
            <div className="text-sm">
              {filter === 'done' ? '完了したタスクはありません' : 'タスクはありません'}
            </div>
          </li>
        ) : (
          visible.map(task => {
            const isOverdue = !task.done && !!task.due && task.due < todayStr;
            const isToday   = !task.done && !!task.due && task.due === todayStr;
            return (
              <li
                key={task.id}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl
                  bg-[#1a1a22] border border-[#2e2e3e]
                  hover:border-violet-500/50 transition-all group
                  ${task.done ? 'opacity-50' : ''}`}
              >
                {/* Checkbox */}
                <button
                  onClick={() => toggleDone(task.id)}
                  aria-label="完了切替"
                  className={`w-5 h-5 rounded-full border-2 flex-shrink-0 transition-all
                    flex items-center justify-center
                    ${task.done
                      ? 'bg-emerald-400 border-emerald-400'
                      : 'border-[#3e3e50] hover:border-emerald-400'}`}
                >
                  {task.done && (
                    <svg className="w-2.5 h-2.5 text-[#0f0f13]" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4l3 3 5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </button>

                {/* Priority badge */}
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${PRIORITY_COLOR[task.priority]}`}>
                  {task.priority}
                </span>

                {/* Task name + meta */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm truncate ${task.done ? 'line-through text-[#6b6b80]' : ''}`}>
                    {task.name}
                  </p>
                  {task.due && (
                    <p className={`text-xs mt-0.5
                      ${isOverdue ? 'text-red-400' : isToday ? 'text-yellow-400' : 'text-[#6b6b80]'}`}>
                      {isOverdue ? `⚠ 期限超過 ${task.due}` : isToday ? `⚡ 今日まで ${task.due}` : `📅 ${task.due}`}
                    </p>
                  )}
                </div>

                {/* Priority label */}
                <span className="text-xs text-[#6b6b80] flex-shrink-0 hidden sm:block">
                  {PRIORITY_LABEL[task.priority]}
                </span>

                {/* Delete */}
                <button
                  onClick={() => deleteTask(task.id)}
                  aria-label="削除"
                  className="text-[#3e3e50] hover:text-red-400 opacity-0 group-hover:opacity-100
                    transition-all text-lg leading-none flex-shrink-0"
                >
                  ×
                </button>
              </li>
            );
          })
        )}
      </ul>

      {/* Stats footer */}
      {tasks.length > 0 && (
        <div className="mt-8 grid grid-cols-3 gap-3">
          {[
            { label: '保留中', value: pendingCount, color: 'text-yellow-400' },
            { label: '完了',   value: doneCount,    color: 'text-emerald-400' },
            { label: '期限超過', value: overdueCount, color: 'text-red-400' },
          ].map(s => (
            <div key={s.label} className="bg-[#1a1a22] border border-[#2e2e3e] rounded-xl p-3 text-center">
              <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-[#6b6b80] mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <Snackbar message={snackbar} />
    </div>
  );
}
