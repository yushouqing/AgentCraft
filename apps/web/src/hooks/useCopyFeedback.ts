'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Shared safe clipboard copy hook with timer deduplication and unmount cleanup.
 */
export function useCopyFeedback(resetMs = 1500) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copy = useCallback(
    (text: string, key = 'default') => {
      if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return;
      void navigator.clipboard
        .writeText(text)
        .then(() => {
          if (!mountedRef.current) return;
          setCopiedKey(key);
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            if (mountedRef.current) setCopiedKey((cur) => (cur === key ? null : cur));
          }, resetMs);
        })
        .catch(() => {
          // ignore clipboard permission rejections
        });
    },
    [resetMs]
  );

  return {
    copied: copiedKey !== null,
    copiedKey,
    copy,
  };
}
