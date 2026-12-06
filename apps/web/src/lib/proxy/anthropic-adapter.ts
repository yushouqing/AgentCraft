interface OpenAiMessage {
  role: string;
  content?: string | null;
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
}

interface OpenAiTool {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
}

export function toAnthropicRequest(openAiBody: Record<string, unknown>): Record<string, unknown> {
  const rawMessages = Array.isArray(openAiBody.messages)
    ? (openAiBody.messages as OpenAiMessage[])
    : [];

  const systemParts: string[] = [];
  const anthropicMessages: Array<{ role: 'user' | 'assistant'; content: unknown }> = [];

  for (const msg of rawMessages) {
    if (msg.role === 'system') {
      if (typeof msg.content === 'string' && msg.content.length > 0) {
        systemParts.push(msg.content);
      }
      continue;
    }

    if (msg.role === 'tool') {
      anthropicMessages.push({
        role: 'user',
        content: [
          {
            type: 'tool_result',
            tool_use_id: msg.tool_call_id || 'tool_call',
            content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content ?? ''),
          },
        ],
      });
      continue;
    }

    if (msg.role === 'assistant' && Array.isArray(msg.tool_calls) && msg.tool_calls.length > 0) {
      const blocks: Array<Record<string, unknown>> = [];
      if (typeof msg.content === 'string' && msg.content.length > 0) {
        blocks.push({ type: 'text', text: msg.content });
      }
      for (const tc of msg.tool_calls) {
        let parsedInput: unknown = {};
        try {
          parsedInput = JSON.parse(tc.function.arguments || '{}');
        } catch {
          parsedInput = {};
        }
        blocks.push({
          type: 'tool_use',
          id: tc.id,
          name: tc.function.name,
          input: parsedInput,
        });
      }
      anthropicMessages.push({ role: 'assistant', content: blocks });
      continue;
    }

    anthropicMessages.push({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content ?? '',
    });
  }

  const out: Record<string, unknown> = {
    model: openAiBody.model,
    max_tokens: typeof openAiBody.max_tokens === 'number' ? openAiBody.max_tokens : 4096,
    messages: anthropicMessages,
    stream: Boolean(openAiBody.stream),
  };

  if (systemParts.length > 0) {
    out.system = systemParts.join('\n\n');
  }

  if (Array.isArray(openAiBody.tools) && openAiBody.tools.length > 0) {
    out.tools = (openAiBody.tools as OpenAiTool[]).map((t) => ({
      name: t.function.name,
      description: t.function.description ?? '',
      input_schema: t.function.parameters ?? { type: 'object', properties: {} },
    }));
  }

  if (typeof openAiBody.temperature === 'number') {
    out.temperature = openAiBody.temperature;
  }

  return out;
}

export function fromAnthropicJsonResponse(body: Record<string, unknown>): Record<string, unknown> {
  const blocks = Array.isArray(body.content)
    ? (body.content as Array<Record<string, unknown>>)
    : [];

  const textParts: string[] = [];
  const thinkingParts: string[] = [];
  const toolCalls: Array<Record<string, unknown>> = [];

  for (const block of blocks) {
    if (block.type === 'text' && typeof block.text === 'string') {
      textParts.push(block.text);
    } else if (block.type === 'thinking' && typeof block.thinking === 'string') {
      thinkingParts.push(block.thinking);
    } else if (block.type === 'tool_use') {
      toolCalls.push({
        id: String(block.id ?? 'call_1'),
        type: 'function',
        function: {
          name: String(block.name ?? ''),
          arguments: JSON.stringify(block.input ?? {}),
        },
      });
    }
  }

  const message: Record<string, unknown> = {
    role: 'assistant',
    content: textParts.length > 0 ? textParts.join('') : null,
  };
  if (thinkingParts.length > 0) {
    message.reasoning_content = thinkingParts.join('');
  }
  if (toolCalls.length > 0) {
    message.tool_calls = toolCalls;
  }

  const rawUsage = (body.usage ?? {}) as Record<string, number>;
  const promptTokens = rawUsage.input_tokens ?? 0;
  const completionTokens = rawUsage.output_tokens ?? 0;
  const cachedTokens = rawUsage.cache_read_input_tokens ?? 0;

  return {
    id: String(body.id ?? 'chatcmpl-anthropic'),
    object: 'chat.completion',
    model: String(body.model ?? 'claude'),
    choices: [
      {
        index: 0,
        message,
        finish_reason: body.stop_reason === 'tool_use' ? 'tool_calls' : 'stop',
      },
    ],
    usage: {
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: promptTokens + completionTokens,
      prompt_tokens_details: { cached_tokens: cachedTokens },
    },
  };
}

export function transformAnthropicSseToOpenAi(
  stream: ReadableStream<Uint8Array>
): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder('utf-8');
  const encoder = new TextEncoder();
  let buffer = '';
  let msgId = 'chatcmpl-anthropic';
  let model = 'claude';
  let inputTokens = 0;
  let cachedTokens = 0;
  let outputTokens = 0;
  let toolIndex = -1;

  const makeChunk = (delta: Record<string, unknown>, finishReason: string | null = null, usage?: Record<string, unknown>) => {
    const payload: Record<string, unknown> = {
      id: msgId,
      object: 'chat.completion.chunk',
      model,
      choices: [{ index: 0, delta, finish_reason: finishReason }],
    };
    if (usage) payload.usage = usage;
    return encoder.encode(`data: ${JSON.stringify(payload)}\n\n`);
  };

  const processEventBlock = (block: string, controller: TransformStreamDefaultController<Uint8Array>) => {
    const lines = block.split(/\r?\n/);
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length === 0) return;

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = parsed.type;
    if (type === 'message_start') {
      const m = (parsed.message ?? {}) as Record<string, unknown>;
      if (typeof m.id === 'string') msgId = m.id;
      if (typeof m.model === 'string') model = m.model;
      const u = (m.usage ?? {}) as Record<string, number>;
      inputTokens = u.input_tokens ?? 0;
      cachedTokens = u.cache_read_input_tokens ?? 0;
      controller.enqueue(
        makeChunk({ role: 'assistant' }, null, {
          prompt_tokens: inputTokens,
          prompt_tokens_details: { cached_tokens: cachedTokens },
        })
      );
      return;
    }

    if (type === 'content_block_start') {
      const cb = (parsed.content_block ?? {}) as Record<string, unknown>;
      if (cb.type === 'tool_use') {
        toolIndex += 1;
        controller.enqueue(
          makeChunk({
            tool_calls: [
              {
                index: toolIndex,
                id: String(cb.id ?? `call_${toolIndex}`),
                type: 'function',
                function: { name: String(cb.name ?? ''), arguments: '' },
              },
            ],
          })
        );
      }
      return;
    }

    if (type === 'content_block_delta') {
      const delta = (parsed.delta ?? {}) as Record<string, unknown>;
      if (delta.type === 'thinking_delta' && typeof delta.thinking === 'string') {
        controller.enqueue(makeChunk({ reasoning_content: delta.thinking }));
      } else if (delta.type === 'text_delta' && typeof delta.text === 'string') {
        controller.enqueue(makeChunk({ content: delta.text }));
      } else if (delta.type === 'input_json_delta' && typeof delta.partial_json === 'string') {
        controller.enqueue(
          makeChunk({
            tool_calls: [
              {
                index: Math.max(0, toolIndex),
                function: { arguments: delta.partial_json },
              },
            ],
          })
        );
      }
      return;
    }

    if (type === 'message_delta') {
      const u = (parsed.usage ?? {}) as Record<string, number>;
      if (typeof u.output_tokens === 'number') outputTokens = u.output_tokens;
      return;
    }

    if (type === 'message_stop') {
      controller.enqueue(
        makeChunk({}, toolIndex >= 0 ? 'tool_calls' : 'stop', {
          prompt_tokens: inputTokens,
          completion_tokens: outputTokens,
          total_tokens: inputTokens + outputTokens,
          prompt_tokens_details: { cached_tokens: cachedTokens },
        })
      );
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
    }
  };

  return stream.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        let boundary = buffer.indexOf('\n\n');
        while (boundary !== -1) {
          const eventBlock = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          if (eventBlock.trim().length > 0) {
            processEventBlock(eventBlock, controller);
          }
          boundary = buffer.indexOf('\n\n');
        }
      },
      flush(controller) {
        buffer += decoder.decode();
        if (buffer.trim().length > 0) {
          processEventBlock(buffer, controller);
        }
      },
    })
  );
}
