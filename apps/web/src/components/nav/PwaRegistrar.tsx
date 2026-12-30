'use client';

import { useEffect } from 'react';
import { IS_STATIC_EXPORT, withBasePath } from '@/lib/runtime/base-path';

const CHUNK_RELOAD_GUARD_KEY = 'agentcraft:chunk-reload-attempted';

export function isLocalDevelopmentHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname.endsWith('.local')
  );
}

export async function clearServiceWorkerAndCaches(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch {
    // ignore in restricted contexts
  }
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } catch {
    // ignore cache cleanup failures
  }
}

function isChunkLoadErrorMessage(message: unknown): boolean {
  if (typeof message !== 'string') return false;
  return (
    message.includes('ChunkLoadError') ||
    message.includes('Loading chunk') ||
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed')
  );
}

export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Auto-recover once if a stale browser tab hits a retired hashed chunk after an upgrade
    const recoverFromChunkError = () => {
      try {
        if (window.sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY) === '1') return;
        window.sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, '1');
      } catch {
        // continue even if sessionStorage is unavailable
      }
      void clearServiceWorkerAndCaches().finally(() => {
        window.location.reload();
      });
    };

    const onError = (event: ErrorEvent) => {
      if (isChunkLoadErrorMessage(event.message) || isChunkLoadErrorMessage(event.error?.message)) {
        recoverFromChunkError();
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const msg =
        typeof reason === 'string'
          ? reason
          : reason && typeof reason === 'object' && 'message' in reason
            ? String((reason as { message?: unknown }).message)
            : '';
      if (isChunkLoadErrorMessage(msg)) {
        recoverFromChunkError();
      }
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    // Never keep a caching Service Worker active on localhost or non-production builds,
    // because frequent local rebuilds change chunk hashes and stale SW caches brick navigation.
    if (
      !('serviceWorker' in navigator) ||
      process.env.NODE_ENV !== 'production' ||
      IS_STATIC_EXPORT ||
      isLocalDevelopmentHost(window.location.hostname)
    ) {
      void clearServiceWorkerAndCaches();
      return () => {
        window.removeEventListener('error', onError);
        window.removeEventListener('unhandledrejection', onUnhandledRejection);
      };
    }

    const register = () => {
      void navigator.serviceWorker.register(withBasePath('/sw.js')).catch(() => {
        // stay graceful in restricted contexts
      });
    };

    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register, { once: true });
    }

    return () => {
      window.removeEventListener('load', register);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  return null;
}
