'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV_LINKS = [
  { href: '/learn/stage-00/ch-00-01', label: '交互工作台', matchPrefix: '/learn' },
  { href: '/cases', label: '案例与 ShopPilot', matchPrefix: '/cases' },
  { href: '/tech-radar', label: '技术雷达', matchPrefix: '/tech-radar' },
  { href: '/progress', label: '能力雷达', matchPrefix: '/progress' },
];

export function HeaderNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? '';

  return (
    <>
      <nav aria-label="主导航" className="hidden items-center gap-4 text-xs font-medium text-slate-300 md:flex">
        {NAV_LINKS.map((item) => {
          const active = pathname.startsWith(item.matchPrefix);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap transition hover:text-sky-300 ${
                active ? 'text-sky-300' : 'text-slate-300'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="relative md:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? '关闭导航菜单' : '打开导航菜单'}
          className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 p-1.5 text-slate-200 hover:border-sky-500/50 hover:text-sky-300"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>

        {open && (
          <nav
            aria-label="移动端主导航"
            className="absolute right-0 top-11 z-50 w-52 rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl"
          >
            <ul className="space-y-1 text-xs font-medium">
              {NAV_LINKS.map((item) => {
                const active = pathname.startsWith(item.matchPrefix);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`block whitespace-nowrap rounded-lg px-3 py-2 transition ${
                        active
                          ? 'bg-sky-500/20 text-sky-200'
                          : 'text-slate-200 hover:bg-slate-800 hover:text-sky-300'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>
    </>
  );
}
