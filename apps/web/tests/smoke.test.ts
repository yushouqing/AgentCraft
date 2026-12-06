import { describe, expect, it } from 'vitest';
import { APP_NAME } from '../src/lib/constants';

describe('workspace smoke', () => {
  it('exports application name', () => {
    expect(APP_NAME).toBe('AgentCraft');
  });
});
