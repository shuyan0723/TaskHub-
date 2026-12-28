#!/usr/bin/env node
/**
 * BookHub 本地笔记 MCP Server（stdio），用于演示 BookHub AI 作为 MCP Client。
 * 笔记保存在 BOOKHUB_NOTES_FILE 或 .local/mcp-notes.json。
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const NOTES_FILE = process.env.BOOKHUB_NOTES_FILE || path.resolve('.local/mcp-notes.json');

function readNotes() {
  try {
    const raw = fs.readFileSync(NOTES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeNotes(notes) {
  fs.mkdirSync(path.dirname(NOTES_FILE), { recursive: true });
  fs.writeFileSync(NOTES_FILE, `${JSON.stringify(notes, null, 2)}\n`, 'utf8');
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

const tools = [
  {
    name: 'save_note',
    description: '保存一条读书笔记到本地笔记库，返回笔记 id。',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: '笔记内容' },
        bookTitle: { type: 'string', description: '书名，可选' },
        chapterTitle: { type: 'string', description: '章节名，可选' },
      },
      required: ['content'],
    },
  },
  {
    name: 'list_notes',
    description: '列出最近的读书笔记。',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: '返回数量，默认 10，最多 50' },
      },
    },
  },
  {
    name: 'search_notes',
    description: '按关键词搜索读书笔记。',
    inputSchema: {
      type: 'object',
      properties: {
        keyword: { type: 'string', description: '搜索关键词' },
      },
      required: ['keyword'],
    },
  },
];

function callTool(name, args = {}) {
  const notes = readNotes();
  if (name === 'save_note') {
    const content = String(args.content || '').trim();
    if (!content) {
      throw new Error('content 不能为空');
    }
    const note = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      content,
      bookTitle: args.bookTitle ? String(args.bookTitle) : null,
      chapterTitle: args.chapterTitle ? String(args.chapterTitle) : null,
      createdAt: new Date().toISOString(),
    };
    notes.push(note);
    writeNotes(notes);
    return { saved: true, note };
  }
  if (name === 'list_notes') {
    const limit = Math.max(1, Math.min(50, Number(args.limit) || 10));
    const items = [...notes].reverse().slice(0, limit);
    return { items, total: notes.length };
  }
  if (name === 'search_notes') {
    const keyword = String(args.keyword || '').trim().toLowerCase();
    if (!keyword) {
      throw new Error('keyword 不能为空');
    }
    const items = notes.filter((note) => {
      const text = `${note.content} ${note.bookTitle || ''} ${note.chapterTitle || ''}`.toLowerCase();
      return text.includes(keyword);
    });
    return { items, total: items.length };
  }
  throw new Error(`未知工具：${name}`);
}

async function handle(message) {
  const { id, method, params } = message;
  if (!method || method.startsWith('notifications/')) {
    return;
  }
  try {
    if (method === 'initialize') {
      result(id, {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'bookhub-notes-mcp', version: '0.1.0' },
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
      try {
        const value = callTool(params?.name, params?.arguments || {});
        result(id, {
          content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
          isError: false,
        });
      } catch (toolError) {
        result(id, {
          content: [{ type: 'text', text: toolError.message }],
          isError: true,
        });
      }
      return;
    }
    error(id, -32601, `Method not found: ${method}`);
  } catch (unexpected) {
    error(id, -32603, unexpected.message || 'Internal error');
  }
}

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) {
    return;
  }
  try {
    void handle(JSON.parse(trimmed));
  } catch {
    console.error('[bookhub-notes-mcp] invalid JSON input');
  }
});
console.error(`[bookhub-notes-mcp] started, file=${NOTES_FILE}`);
