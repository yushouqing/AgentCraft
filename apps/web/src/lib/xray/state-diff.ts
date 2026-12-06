import type { AgentTraceEvent } from '@/lib/types/runner';

export interface StateDiffEntry {
  key: string;
  change: 'added' | 'changed' | 'removed' | 'unchanged';
  before?: string;
  after?: string;
}

export interface StateSnapshotDiff {
  eventId: string;
  label: string;
  entries: StateDiffEntry[];
}

function stringifyVal(val: unknown): string {
  if (val === undefined) return 'undefined';
  if (typeof val === 'string') return val;
  return JSON.stringify(val);
}

function typedSignature(val: unknown): string {
  if (val === undefined) return 'undefined';
  return `${typeof val}:${JSON.stringify(val)}`;
}

export function buildStateDiffs(events: AgentTraceEvent[]): StateSnapshotDiff[] {
  const snapshots = events.filter((e) => e.kind === 'state_snapshot');
  const diffs: StateSnapshotDiff[] = [];
  let prevState: Record<string, unknown> = {};

  for (const snap of snapshots) {
    const label = String(snap.payload.label ?? `Snapshot #${diffs.length + 1}`);
    const rawState = snap.payload.state;
    const current: Record<string, unknown> =
      rawState === undefined
        ? {}
        : rawState && typeof rawState === 'object' && !Array.isArray(rawState)
          ? (rawState as Record<string, unknown>)
          : { value: rawState };

    const allKeys = Array.from(new Set([...Object.keys(prevState), ...Object.keys(current)]));
    const entries: StateDiffEntry[] = allKeys.map((key) => {
      const had = Object.prototype.hasOwnProperty.call(prevState, key);
      const has = Object.prototype.hasOwnProperty.call(current, key);
      const before = had ? stringifyVal(prevState[key]) : undefined;
      const after = has ? stringifyVal(current[key]) : undefined;

      if (!had && has) return { key, change: 'added', after };
      if (had && !has) return { key, change: 'removed', before };
      if (typedSignature(prevState[key]) !== typedSignature(current[key])) {
        return { key, change: 'changed', before, after };
      }
      return { key, change: 'unchanged', before, after };
    });

    diffs.push({ eventId: snap.eventId, label, entries });
    prevState = current;
  }

  return diffs;
}
