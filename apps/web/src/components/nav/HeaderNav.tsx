'use client';

import { ChevronDown, Menu, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const PRIMARY_NAV_LINKS = [
  { href: '/learn/stage-00/ch-00-01', label: '工作台', matchPrefix: '/learn' },
  { href: '/studio', label: '编排画布', matchPrefix: '/studio' },
  { href: '/playground', label: '活体沙盒', matchPrefix: '/playground' },
  { href: '/drills', label: '排障/CTF', matchPrefix: '/drills' },
  { href: '/glossary', label: '术语库', matchPrefix: '/glossary' },
  { href: '/progress', label: '进度', matchPrefix: '/progress' },
];

const LAB_SUITE_LINKS = [
  { href: '/debugger', label: 'Trace 黑匣子排障器', desc: '6 场 OTel 瀑布抓真凶 & 补丁重放', matchPrefix: '/debugger' },
  { href: '/eval-arena', label: '30 题 A/B 评测竞技场', desc: 'McNemar 统计门禁 & 幻觉 Veto', matchPrefix: '/eval-arena' },
  { href: '/map', label: '知识星云 & 代码解剖', desc: '31 章因果脉络 + 逐行删行事故', matchPrefix: '/map' },
  { href: '/finops', label: 'FinOps 成本算账台', desc: '美元/人民币月账单 & 立项表导出', matchPrefix: '/finops' },
  { href: '/interview', label: '模拟面试 & .NET 9 脚手架', desc: '15 道真题自检 + 企业融合代码生成', matchPrefix: '/interview' },
  { href: '/shoppilot', label: 'ShopPilot 演化全景图', desc: 'v0.1 → v1.0 交互式架构数据流', matchPrefix: '/shoppilot' },
  { href: '/cases', label: '45 例生产案例库', desc: '100% 反模式 vs 生产修复代码对照', matchPrefix: '/cases' },
  { href: '/tech-radar', label: 'AI 技术成熟度雷达', desc: '生产稳态 vs 前沿探索选型坐标', matchPrefix: '/tech-radar' },
];

const ALL_MOBILE_LINKS = [
  ...PRIMARY_NAV_LINKS,
  ...LAB_SUITE_LINKS.map((l) => ({ href: l.href, label: l.label, matchPrefix: l.matchPrefix })),
];

export function HeaderNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [suiteOpen, setSuiteOpen] = useState(false);
  const mobileRef = useRef<HTMLDivElement | null>(null);
  const suiteRef = useRef<HTMLDivElement | null>(null);
  const suiteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const pathname = usePathname() ?? '';

  useEffect(() => {
    setMobileOpen(false);
    setSuiteOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen && !suiteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const wasSuiteOpen = suiteOpen;
        setMobileOpen(false);
        setSuiteOpen(false);
        if (wasSuiteOpen) suiteTriggerRef.current?.focus();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (!(e.target instanceof Node)) return;
      if (mobileOpen && !mobileRef.current?.contains(e.target)) setMobileOpen(false);
      if (suiteOpen && !suiteRef.current?.contains(e.target)) setSuiteOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [mobileOpen, suiteOpen]);

  const suiteActive = LAB_SUITE_LINKS.some((l) => pathname.startsWith(l.matchPrefix));

  return (
    <>
      <nav aria-label="主导航" className="hidden items-center gap-3.5 text-xs font-medium text-slate-300 lg:flex">
        {PRIMARY_NAV_LINKS.map((item) => {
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

        <div ref={suiteRef} className="relative">
          <button
            ref={suiteTriggerRef}
            type="button"
            onClick={() => setSuiteOpen((v) => !v)}
            aria-expanded={suiteOpen}
            aria-controls="lab-suite-panel"
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 transition ${
              suiteActive || suiteOpen
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-sky-500/40 hover:text-sky-300'
            }`}
          >
            <Sparkles className="h-3 w-3 text-sky-400" />
            工程实验室
            <ChevronDown className={`h-3 w-3 transition ${suiteOpen ? 'rotate-180' : ''}`} />
          </button>

          {suiteOpen && (
            <div
              id="lab-suite-panel"
              aria-label="5.0 工程实验室导航"
              className="absolute right-0 top-10 z-50 grid w-[420px] grid-cols-2 gap-1.5 rounded-xl border border-slate-700 bg-slate-900 p-2.5 shadow-2xl"
            >
              {LAB_SUITE_LINKS.map((item) => {
                const active = pathname.startsWith(item.matchPrefix);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSuiteOpen(false)}
                    className={`rounded-lg border p-2 transition ${
                      active
                        ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                        : 'border-transparent hover:border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-semibold text-slate-100">{item.label}</div>
                    <div className="mt-0.5 text-[10px] leading-snug text-slate-400">{item.desc}</div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      <div ref={mobileRef} className="relative lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? '关闭导航菜单' : '打开导航菜单'}
          className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 p-1.5 text-slate-200 hover:border-sky-500/50 hover:text-sky-300"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>

        {mobileOpen && (
          <nav
            aria-label="移动端主导航"
            className="absolute right-0 top-11 z-50 max-h-[75vh] w-60 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl"
          >
            <ul className="space-y-1 text-xs font-medium">
              {ALL_MOBILE_LINKS.map((item) => {
                const active = pathname.startsWith(item.matchPrefix);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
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
