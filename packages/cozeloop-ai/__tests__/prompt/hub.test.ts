// Copyright (c) 2026 Bytedance Ltd. and/or its affiliates
// SPDX-License-Identifier: MIT
import { setTimeout } from 'node:timers/promises';

import { config } from 'dotenv';

import { setupPromptHubMock } from '../__mock__/prompt-hub';
import { simpleConsoleLogger } from '../../src/utils/logger';
import { cozeLoopTracer } from '../../src/tracer';
import { PromptCache } from '../../src/prompt/cache';
import { PromptHub, type PromptVariables } from '../../src/prompt';
import { PromptApi, type LoopMessage } from '../../src/api';

config();

cozeLoopTracer.initialize({
  apiClient: {
    logger: simpleConsoleLogger,
  },
  ultraLargeReport: true,
  processor: 'simple',
});

describe('Test Prompt Hub', () => {
  const httpMock = setupPromptHubMock();
  beforeAll(async () => {
    httpMock.start();
    await setTimeout(1000, 1);
  });
  afterAll(async () => {
    await setTimeout(1000, 1);
    httpMock.close();
  });
  afterEach(() => httpMock.reset());

  it('#1 getPrompt and formatPrompt', async () => {
    const hub = new PromptHub({
      apiClient: {
        headers: { 'x-template-type': 'normal' }, // for mock
      },
      traceable: false,
    });

    const key = 'loop1';
    const version = '0.0.2';
    const prompt = await hub.getPrompt(key, version);

    expect(prompt?.prompt_key).toBe(key);
    expect(prompt?.version).toBe(version);
    expect(hub.cache).toBeInstanceOf(PromptCache);

    // 1) format prompt without variables
    (() => {
      const messages = hub.formatPrompt(prompt);

      expect(messages.length + 1).toBe(prompt?.prompt_template.messages.length);
      expect(messages[0].content).contains('{{var1}}');
      expect(messages[1].content).contains('{{var2}}');
    })();

    // 2) format prompt with:
    // var1: str
    // placeholder: messages
    (() => {
      const placeholderMessages: LoopMessage[] = [
        { role: 'assistant', content: 'fake_content' },
        { role: 'user', content: 'fake_content' },
      ];
      const variables: PromptVariables = {
        var1: 'value_of_var1',
        placeholder: placeholderMessages,
      };
      const messages = hub.formatPrompt(prompt, variables);

      expect(messages[0].content).contains(variables.var1);
      expect(messages[1].content).contains('{{var2}}');
      expect(messages.length).toBe(
        (prompt?.prompt_template.messages.length || 0) +
          placeholderMessages.length -
          1,
      );
    })();

    // 3) format prompt with:
    // var1: ''
    // var2: str
    (() => {
      const variables: PromptVariables = {
        var1: '',
        var2: 'value_of_var2',
      };
      const messages = hub.formatPrompt(prompt, variables);

      expect(messages[0].content?.includes('{{var1}}')).toBe(false);
      expect(messages[1].content).contains(variables.var2);
    })();
  });

  it('#2 prompt hub cache', async () => {
    // refresh in 2000 ms
    const refreshInterval = 200;
    const cache = new PromptCache({ refreshInterval }, new PromptApi({}));
    const spy = vi
      .spyOn(cache, 'pollingUpdate')
      .mockImplementation(() => Promise.resolve());
    vi.useFakeTimers();
    cache.startPollingUpdate('12345');
    // mock 4 times
    await vi.advanceTimersByTimeAsync(refreshInterval);
    await vi.advanceTimersByTimeAsync(refreshInterval);
    await vi.advanceTimersByTimeAsync(refreshInterval);
    await vi.advanceTimersByTimeAsync(refreshInterval);
    expect(spy).toHaveBeenCalledTimes(4);

    vi.useRealTimers();
    expect(cache.get({ prompt_key: 'non_exist_key' })).toBeUndefined();
    expect(cache.delete({ prompt_key: 'non_exist_key' })).toBe(false);

    cache.clear();
    // @ts-expect-error skip
    expect(cache._timer).toBeUndefined();
  });

  it('#3 jinja2 prompt', async () => {
    const hub = new PromptHub({
      apiClient: {
        headers: { 'x-template-type': 'jinja2' }, // for mock
      },
      traceable: true,
    });

    const key = 'loop12';
    const version = '0.0.3';
    const prompt = await hub.getPrompt(key, version);

    expect(prompt?.prompt_key).toBe(key);
    expect(prompt?.version).toBe(version);

    const messageList = hub.formatPrompt(prompt, {
      title: '示例标题',
      user: {
        is_authenticated: true,
        name: '张三',
      },
      items: [{ name: '项目一' }, { name: '项目二' }, { name: '项目三' }],
      pl: [{ role: 'user', content: 'hi hi hi' }],
    });

    expect(messageList.length).toBeGreaterThan(0);
  });

  it('#4 multi-part prompt', async () => {
    const hub = new PromptHub({
      apiClient: {
        headers: { 'x-template-type': 'multi-part' }, // for mock
      },
      traceable: false,
    });
    const key = 'loop';
    const version = '0.0.3';
    const prompt = await hub.getPrompt(key, version);
    expect(prompt?.prompt_key).toBe(key);
    expect(prompt?.version).toBe(version);
    const messageList = hub.formatPrompt(prompt, {
      var1: 'value_of_var1',
      var2: 'value_of_var2',
      var3: 'value_of_var3',
      placeholder1: { role: 'assistant', content: 'user' },
      img1: [
        { type: 'text', text: 'text' },
        {
          type: 'image_url',
          image_url: {
            url: 'https://lf-coze-web-cdn.coze.cn/obj/coze-web-cn/obric/coze/static/image/PE3.29a1178e.webp',
          },
        },
      ],
    });
    expect(messageList.length).toBe(4);
    expect(messageList[messageList.length - 1]).toMatchObject({
      role: 'user',
      content: '',
      parts: [
        { type: 'text', text: 'text2value_of_var2\n' },
        { type: 'text', text: 'text' },
        {
          type: 'image_url',
          image_url: {
            url: 'https://lf-coze-web-cdn.coze.cn/obj/coze-web-cn/obric/coze/static/image/PE3.29a1178e.webp',
          },
        },
        { type: 'text', text: '\ntext3value_of_var3' },
      ],
    });
  });

  it('#5 get prompt with label', async () => {
    const hub = new PromptHub({
      apiClient: {
        headers: { 'x-template-type': 'beta-label' }, // for mock
      },
      traceable: false,
    });

    const key = 'loop';
    const label = 'beta';
    const prompt = await hub.getPrompt(key, undefined, label);

    expect(prompt?.prompt_key).toBe(key);
    expect(prompt?.version).toBe('0.0.2');
  });
});
