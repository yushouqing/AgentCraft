import { describe, expect, it } from 'vitest';
import {
  fromAnthropicJsonResponse,
  toAnthropicRequest,
  transformAnthropicSseToOpenAi,
} from '../src/lib/proxy/anthropic-adapter';

describe('anthropic-adapter', () => {
  it('converts OpenAI messages + tools into Anthropic Messages payload', () => {
    const out = toAnthropicRequest({
      model: 'claude-sonnet-4-5',
      messages: [
        { role: 'system', content: 'Be helpful.' },
        { role: 'user', content: 'Check ORD-1' },
      ],
      tools: [
        {
          type: 'function',
          function: {
            name: 'get_order',
            description: 'Lookup order',
            parameters: { type: 'object', properties: { id: { type: 'string' } } },
          },
        },
      ],
      stream: true,
    });
    expect(out.system).toBe('Be helpful.');
    expect(out.messages).toEqual([{ role: 'user', content: 'Check ORD-1' }]);
    expect((out.tools as Array<{ name: string }>)[0].name).toBe('get_order');
  });

  it('handles fragmented SSE chunks with thinking_delta, text_delta, input_json_delta, and cache usage', async () => {
    const rawSse = [
      'event: message_start\ndata: {"type":"message_start","message":{"id":"msg_1","model":"claude-sonnet","usage":{"input_tokens":100,"cache_read_input_tokens":80}}}\n\n',
      'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"Check "}}\n\n',
      'event: content_block_start\ndata: {"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"toolu_1","name":"get_order"}}\n\n',
      'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\\"id\\":\\"1\\"}"}}\n\n',
      'event: content_block_delta\ndata: {"type":"content_block_delta","index":2,"delta":{"type":"text_delta","text":"Done"}}\n\n',
      'event: message_stop\ndata: {"type":"message_stop"}\n\n',
    ].join('');

    const bytes = new TextEncoder().encode(rawSse);
    const fragmented = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < bytes.length; i += 17) {
          controller.enqueue(bytes.slice(i, i + 17));
        }
        controller.close();
      },
    });

    const outStream = transformAnthropicSseToOpenAi(fragmented);
    const text = await new Response(outStream).text();
    expect(text).toContain('"reasoning_content":"Check "');
    expect(text).toContain('"name":"get_order"');
    expect(text).toContain('\\"id\\":\\"1\\"');
    expect(text).toContain('"content":"Done"');
    expect(text).toContain('"cached_tokens":80');
    expect(text).toContain('data: [DONE]');
  });

  it('converts non-streaming Anthropic JSON response to OpenAI chat.completion format', () => {
    const converted = fromAnthropicJsonResponse({
      id: 'msg_99',
      model: 'claude-sonnet-4-5',
      content: [
        { type: 'thinking', thinking: 'Checking tool.' },
        { type: 'text', text: 'Order is shipped.' },
        { type: 'tool_use', id: 'toolu_9', name: 'get_order', input: { id: 'ORD-1' } },
      ],
      usage: { input_tokens: 120, output_tokens: 30, cache_read_input_tokens: 60 },
      stop_reason: 'tool_use',
    });
    const choice = (converted.choices as Array<{ message: Record<string, unknown>; finish_reason: string }>)[0];
    expect(choice.message.reasoning_content).toBe('Checking tool.');
    expect(choice.message.content).toBe('Order is shipped.');
    expect((choice.message.tool_calls as Array<{ function: { name: string } }>)[0].function.name).toBe('get_order');
    expect((converted.usage as { prompt_tokens_details: { cached_tokens: number } }).prompt_tokens_details.cached_tokens).toBe(60);
  });
});
