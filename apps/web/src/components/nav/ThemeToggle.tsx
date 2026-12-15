'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'agentcraft-theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const active = saved === 'light' ? 'light' : 'dark';
      setTheme(active);
      document.documentElement.dataset.theme = active;
      document.documentElement.classList.toggle('dark', active === 'dark');
    } catch {
      document.documentElement.dataset.theme = 'dark';
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage quota errors
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? '切换为护眼亮色主题' : '切换为深空暗色主题'}
      title={theme === 'dark' ? '切换为亮色阅读模式' : '切换为暗色阅读模式'}
      className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 p-1.5 text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300"
    >
      {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-sky-400" />}
    </button>
  );
}
