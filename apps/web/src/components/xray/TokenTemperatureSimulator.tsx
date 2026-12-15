'use client';

import { CheckCircle2, Sliders, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { recordT1LabCompletion } from '@/lib/progress/record-t1-completion';
import { estimateTokens, softmaxWithTemperature } from '@/lib/xray/token-math';

const SAMPLE_CANDIDATES = [
  { token: '已发货', logit: 4.2, desc: '最符合上下文事实（确定性首选）' },
  { token: '运输中', logit: 2.7, desc: '语义接近的同义词' },
  { token: '预计明日达', logit: 1.5, desc: '开始发散补充未核实细节' },
  { token: '包裹在月球', logit: 0.1, desc: '高温采样下可能出现的离谱幻觉' },
];

const KIND_STYLE: Record<'cjk' | 'word' | 'number' | 'punct', string> = {
  cjk: 'bg-sky-500/20 text-sky-200 border-sky-500/40',
  word: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
  number: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
  punct: 'bg-slate-700/60 text-slate-300 border-slate-600/60',
};

export function TokenTemperatureSimulator({
  chapterId,
  labId,
}: {
  chapterId?: string;
  labId?: string;
} = {}) {
  const [text, setText] = useState(
    '你是 ShopPilot 客服助手。请查询订单 ORD-1001（金额 299.00 元）并返回 JSON。'
  );
  const [temperature, setTemperature] = useState(0.2);
  const [editedText, setEditedText] = useState(false);
  const [testedHighTemp, setTestedHighTemp] = useState(false);
  const [completed, setCompleted] = useState(false);
  const recordedRef = useRef(false);

  useEffect(() => {
    if (editedText && testedHighTemp && !recordedRef.current) {
      recordedRef.current = true;
      setCompleted(true);
      if (chapterId && labId) {
        void recordT1LabCompletion(chapterId, labId, 2);
      }
    }
  }, [editedText, testedHighTemp, chapterId, labId]);

  const tokens = useMemo(() => estimateTokens(text), [text]);
  const probs = useMemo(
    () => softmaxWithTemperature(SAMPLE_CANDIDATES.map((c) => c.logit), temperature),
    [temperature]
  );

  const estCostPer10kCalls = ((tokens.length * 10_000) / 1_000_000) * 0.5; // ~$0.50/1M input

  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-sky-200">
          <Sparkles className="h-4 w-4 text-sky-400" />
          Lab 0.1 零代码互动实验台：Token 分词 & Temperature 采样直觉
        </span>
        <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
          零 Key 实时模拟（免配置）
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-400">快速预设对比：</span>
        {[
          { label: '中英混合业务句', val: '你是 ShopPilot 客服助手。请查询订单 ORD-1001（金额 299.00 元）并返回 JSON。' },
          { label: '纯英文句子', val: 'Check order ORD-1001 status and return clean JSON.' },
          { label: '结构化 JSON', val: '{"order_id":"ORD-1001","status":"SHIPPED","paid_cents":29900}' },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setText(preset.val);
              setEditedText(true);
            }}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="token-sim-input" className="block font-medium text-slate-200">
          输入任意文本或代码观察分词（试试对比中文、英文单词与 JSON 符号）
        </label>
        <textarea
          id="token-sim-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setEditedText(true);
          }}
          rows={3}
          className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 font-mono text-xs text-slate-100"
        />

        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
            <div className="text-[11px] text-slate-400">Token 总数（近似）</div>
            <div className="mt-0.5 font-mono text-base font-bold text-sky-300">{tokens.length}</div>
          </div>
          <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
            <div className="text-[11px] text-slate-400">原始字符数</div>
            <div className="mt-0.5 font-mono text-base font-bold text-slate-200">{text.length}</div>
          </div>
          <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
            <div className="text-[11px] text-slate-400">万次调用输入估算</div>
            <div className="mt-0.5 font-mono text-base font-bold text-amber-300">
              ${estCostPer10kCalls.toFixed(3)}
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
          {tokens.map((t) => (
            <span
              key={t.index}
              className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${KIND_STYLE[t.kind]}`}
            >
              {t.text}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="temp-slider"
            className="inline-flex items-center gap-1.5 font-medium text-slate-200"
          >
            <Sliders className="h-3.5 w-3.5 text-sky-400" />
            Temperature 采样温度：{temperature.toFixed(1)}
          </label>
          <span className="font-mono text-[11px] text-slate-400">
            {temperature <= 0.2
              ? '工具调用/JSON 推荐（极稳）'
              : temperature <= 0.8
                ? '常规对话平衡区'
                : '高发散（易幻觉/不适合工具调用）'}
          </span>
        </div>

        <input
          id="temp-slider"
          type="range"
          min="0"
          max="1.5"
          step="0.1"
          value={temperature}
          onChange={(e) => {
            const val = Number(e.target.value);
            setTemperature(val);
            if (val >= 1.0) setTestedHighTemp(true);
          }}
          className="mt-2 w-full accent-sky-400"
        />

        <div className="mt-3 space-y-2">
          {SAMPLE_CANDIDATES.map((cand, idx) => {
            const pct = Math.round((probs[idx] ?? 0) * 100);
            return (
              <div key={cand.token} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono text-slate-200">
                    &quot;{cand.token}&quot;{' '}
                    <span className="font-sans text-slate-500">— {cand.desc}</span>
                  </span>
                  <span className="font-mono font-semibold text-sky-300">{pct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        className={`rounded-lg border px-3 py-2 text-[11px] ${
          completed
            ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
            : 'border-slate-800 bg-slate-950/60 text-slate-400'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className={`h-3.5 w-3.5 ${completed ? 'text-emerald-400' : 'text-slate-600'}`} />
            {completed ? 'Lab 0.1 互动探索已通关（已同步能力雷达）' : '完成以下 2 项互动观察即可点亮 Lab 0.1 通关：'}
          </span>
          <span className="font-mono">{(editedText ? 1 : 0) + (testedHighTemp ? 1 : 0)}/2</span>
        </div>
        {!completed && (
          <div className="mt-1 flex flex-wrap gap-3 text-[10px]">
            <span className={editedText ? 'text-emerald-300' : ''}>
              {editedText ? '✓' : '○'} 修改上方文本观察 Token 变化
            </span>
            <span className={testedHighTemp ? 'text-emerald-300' : ''}>
              {testedHighTemp ? '✓' : '○'} 将温度拖至 ≥ 1.0 观察低概率幻觉词抬升
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
