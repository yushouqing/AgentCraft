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

  it('merges consecutive OpenAI tool messages into one Anthropic user turn for parallel tool calls', () => {
    const out = toAnthropicRequest({
      model: 'claude-sonnet-4-5',
      messages: [
        { role: 'user', content: 'Check two orders' },
        {
          role: 'assistant',
          content: null,
          tool_calls: [
            { id: 'c1', type: 'function', function: { name: 'get_order', arguments: '{"id":"1"}' } },
            { id: 'c2', type: 'function', function: { name: 'get_order', arguments: '{"id":"2"}' } },
          ],
        },
        { role: 'tool', tool_call_id: 'c1', content: '{"status":"Shipped"}' },
        { role: 'tool', tool_call_id: 'c2', content: '{"status":"Pending"}' },
      ],
    });
    const msgs = out.messages as Array<{ role: string; content: unknown }>;
    expect(msgs).toHaveLength(3);
    expect(msgs[2].role).toBe('user');
    expect(Array.isArray(msgs[2].content)).toBe(true);
    expect((msgs[2].content as Array<{ tool_use_id: string }>).map((b) => b.tool_use_id)).toEqual(['c1', 'c2']);
  });

  it('parses CRLF-delimited SSE frames, maps interleaved tool block indices, and preserves stop_reason', async () => {
    const crlfSse = [
      'event: message_start\r\ndata: {"type":"message_start","message":{"id":"msg_2","model":"claude","usage":{"input_tokens":10}}}\r\n\r\n',
      'event: content_block_start\r\ndata: {"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"t1","name":"tool_a"}}\r\n\r\n',
      'event: content_block_start\r\ndata: {"type":"content_block_start","index":2,"content_block":{"type":"tool_use","id":"t2","name":"tool_b"}}\r\n\r\n',
      'event: content_block_delta\r\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\\"a\\":1}"}}\r\n\r\n',
      'event: message_delta\r\ndata: {"type":"message_delta","delta":{"stop_reason":"max_tokens"},"usage":{"output_tokens":5}}\r\n\r\n',
      'event: message_stop\r\ndata: {"type":"message_stop"}\r\n\r\n',
    ].join('');

    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(new TextEncoder().encode(crlfSse));
        c.close();
      },
    });
    const text = await new Response(transformAnthropicSseToOpenAi(stream)).text();
    expect(text).toContain('"index":0,"function":{"arguments":"{\\"a\\":1}"}');
    expect(text).toContain('"finish_reason":"length"');
    expect(text).toContain('data: [DONE]');
  });
});
