#!/usr/bin/env node
/**
 * BookHub 只读 MCP Server（stdio）。
 *
 * 协议：MCP over stdio，JSON-RPC 2.0，一行一个 JSON 消息。
 * 通过 BookHub REST API 工作，不直接连接数据库。
 *
 * 环境变量：
 *   BOOKHUB_BASE_URL  默认 http://127.0.0.1:8082
 *   BOOKHUB_TOKEN     登录 BookHub 后的 JWT（必须，不要提交到仓库）
 */
import readline from 'node:readline';

const BASE_URL = (process.env.BOOKHUB_BASE_URL || 'http://127.0.0.1:8082').replace(/\/+$/, '');
const TOKEN = (process.env.BOOKHUB_TOKEN || '').trim();
const SERVER_INFO = { name: 'bookhub-mcp', version: '0.1.0' };

function log(...args) {
  // stdio MCP 的 stdout 只能输出协议消息，日志必须走 stderr。
  console.error('[bookhub-mcp]', ...args);
}

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function result(id, value) {
  send({ jsonrpc: '2.0', id, result: value });
}

function error(id, code, message) {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

async function api(path, options = {}) {
  if (!TOKEN) {
    throw new Error('BOOKHUB_TOKEN 未配置，无法调用 BookHub API');
  }
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${TOKEN}`,
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { message: text };
  }
  if (!response.ok) {
    throw new Error(`BookHub API ${response.status}: ${body.message || '请求失败'}`);
  }
  return body;
}

function bookSummary(book) {
  return {
    id: book.id,
    title: book.title,
    authors: book.authors || [],
    tags: book.tags || [],
    chapterCount: book.chapterCount || 0,
    description: book.description || '',
  };
}

const tools = [
  {
    name: 'search_books',
    description: '按关键词搜索 BookHub 站内书库，返回书名、作者、标签和简介。',
    inputSchema: {
      type: 'object',
      properties: {
        keyword: { type: 'string', description: '书名、作者或关键词，例如“西游记”' },
        size: { type: 'number', description: '返回数量，默认 10，最多 20' },
      },
    },
  },
  {
    name: 'get_shelf',
    description: '读取当前用户的书架和阅读进度；status 可选 READING、WANT_TO_READ、FINISHED。',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['READING', 'WANT_TO_READ', 'FINISHED'] },
      },
    },
  },
  {
    name: 'get_chapters',
    description: '获取一本书的章节目录（章节 id、章节序号、标题、字数）。',
    inputSchema: {
      type: 'object',
      properties: {
        bookId: { type: 'number', description: '书籍 id' },
      },
      required: ['bookId'],
    },
  },
  {
    name: 'get_chapter_content',
    description: '读取指定章节的正文，用于分析人物、情节和原文。',
    inputSchema: {
      type: 'object',
      properties: {
        bookId: { type: 'number' },
        chapterId: { type: 'number' },
      },
      required: ['bookId', 'chapterId'],
    },
  },
  {
    name: 'ask_bookhub_ai',
    description: '让 BookHub AI 助手回答一个问题，会使用书架、章节 RAG 和对话上下文。',
    inputSchema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: '要问 AI 的问题' },
        conversationId: { type: 'number', description: '可选，继续某个已有对话' },
      },
      required: ['message'],
    },
  },
];

async function callTool(name, args = {}) {
  if (name === 'search_books') {
    const keyword = encodeURIComponent(String(args.keyword || '').trim());
    const size = Math.max(1, Math.min(20, Number(args.size) || 10));
    const body = await api(`/api/books?page=0&size=${size}&keyword=${keyword}`);
    const content = (body.data?.content || []).map(bookSummary);
    return { content, isEmpty: content.length === 0 };
  }
  if (name === 'get_shelf') {
    const status = args.status ? `?status=${encodeURIComponent(String(args.status))}` : '';
    const body = await api(`/api/shelf${status}`);
    const items = (body.data || []).map((item) => ({
      bookId: item.book?.id,
      title: item.book?.title,
      authors: item.book?.authors || [],
      status: item.status,
      chapterIndex: item.chapterIndex,
      chapterTitle: item.chapterTitle,
      updatedAt: item.updatedAt,
    }));
    return { items, isEmpty: items.length === 0 };
  }
  if (name === 'get_chapters') {
    const bookId = Number(args.bookId);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      throw new Error('bookId 必须是正整数');
    }
    const body = await api(`/api/books/${bookId}/chapters`);
    const chapters = (body.data || []).map((chapter) => ({
      chapterId: chapter.id,
      chapterIndex: chapter.chapterIndex,
      title: chapter.title,
      wordCount: chapter.wordCount,
    }));
    return { bookId, chapters, total: chapters.length };
  }
  if (name === 'get_chapter_content') {
    const bookId = Number(args.bookId);
    const chapterId = Number(args.chapterId);
    if (!Number.isInteger(bookId) || bookId <= 0 || !Number.isInteger(chapterId) || chapterId <= 0) {
      throw new Error('bookId 和 chapterId 必须是正整数');
    }
    const body = await api(`/api/books/${bookId}/chapters/${chapterId}`);
    const data = body.data || {};
    return {
      chapterId: data.chapterId,
      chapterIndex: data.chapterIndex,
      title: data.title,
      content: data.content,
    };
  }
  if (name === 'ask_bookhub_ai') {
    const message = String(args.message || '').trim();
    if (!message) {
      throw new Error('message 不能为空');
    }
    const payload = { message, history: [] };
    if (args.conversationId != null) {
      payload.conversationId = Number(args.conversationId);
    }
    const body = await api('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return body.data;
  }
  throw new Error(`未知工具：${name}`);
}

async function handle(message) {
  const { id, method, params } = message;
  if (method === undefined) {
    return; // 不是 JSON-RPC 请求，忽略。
  }
  if (method.startsWith('notifications/')) {
    return; // 通知没有响应。
  }
  try {
    if (method === 'initialize') {
      result(id, {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: 'BookHub 只读 MCP Server：可以搜索书籍、读取书架、查看章节、读取章节正文，或调用 BookHub AI。',
      });
      return;
    }
    if (method === 'ping') {
      result(id, {});
      return;
    }
    if (method === 'tools/list') {
      result(id, { tools });
      return;
    }
    if (method === 'tools/call') {
      const name = params?.name;
      const args = params?.arguments || {};
      try {
        const value = await callTool(name, args);
        result(id, {
          content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
          isError: false,
        });
      } catch (toolError) {
        log('tool failed:', toolError.message);
        result(id, {
          content: [{ type: 'text', text: toolError.message }],
          isError: true,
        });
      }
      return;
    }
    error(id, -32601, `Method not found: ${method}`);
  } catch (unexpected) {
    log('request failed:', unexpected.message);
    error(id, -32603, unexpected.message || 'Internal error');
  }
}

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) {
    return;
  }
  let message;
  try {
    message = JSON.parse(trimmed);
  } catch {
    log('invalid JSON input');
    return;
  }
  void handle(message);
});
input.on('close', () => {
  log('stdin closed, exiting');
});
log(`started, baseUrl=${BASE_URL}, token=${TOKEN ? 'configured' : 'missing'}`);
