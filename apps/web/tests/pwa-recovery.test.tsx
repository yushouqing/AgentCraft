import fs from 'node:fs';
import path from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GlobalRouteError from '@/app/error';
import {
  clearServiceWorkerAndCaches,
  isLocalDevelopmentHost,
  PwaRegistrar,
} from '@/components/nav/PwaRegistrar';

describe('PWA Service Worker safety & error recovery', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('identifies localhost origins and excludes production domains', () => {
    expect(isLocalDevelopmentHost('localhost')).toBe(true);
    expect(isLocalDevelopmentHost('127.0.0.1')).toBe(true);
    expect(isLocalDevelopmentHost('[::1]')).toBe(true);
    expect(isLocalDevelopmentHost('agentcraft.dev')).toBe(false);
  });

  it('purges stale Service Workers and Cache Storage via clearServiceWorkerAndCaches', async () => {
    const unregister = vi.fn(async () => true);
    const getRegistrations = vi.fn(async () => [{ unregister }]);
    const deleteCache = vi.fn(async () => true);
    const cacheKeys = vi.fn(async () => ['agentcraft-offline-v5']);

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { getRegistrations, register: vi.fn() },
    });
    Object.defineProperty(window, 'caches', {
      configurable: true,
      value: { keys: cacheKeys, delete: deleteCache },
    });

    await clearServiceWorkerAndCaches();
    expect(getRegistrations).toHaveBeenCalledTimes(1);
    expect(unregister).toHaveBeenCalledTimes(1);
    expect(deleteCache).toHaveBeenCalledWith('agentcraft-offline-v5');
  });

  it('unregisters Service Workers on localhost instead of registering /sw.js', () => {
    const register = vi.fn(async () => undefined);
    const getRegistrations = vi.fn(async () => []);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { getRegistrations, register },
    });

    render(<PwaRegistrar />);
    expect(register).not.toHaveBeenCalled();
  });

  it('ensures sw.js self-cleans on localhost and never falls back to homepage HTML', () => {
    const swPath = path.resolve(process.cwd(), 'public/sw.js');
    const swSource = fs.readFileSync(swPath, 'utf8');
    expect(swSource).toContain('agentcraft-offline-v6');
    expect(swSource).toContain('IS_LOCALHOST');
    expect(swSource).toContain('self.registration.unregister()');
    expect(swSource).not.toContain("caches.match('/')");
  });

  it('renders clear-cache hard refresh recovery button in GlobalRouteError', () => {
    const reset = vi.fn();
    render(<GlobalRouteError error={new Error('ChunkLoadError: Loading chunk 123 failed')} reset={reset} />);
    expect(screen.getByText('页面加载遇到临时异常')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '清除缓存并刷新' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新尝试渲染' })).toBeInTheDocument();
  });
});
