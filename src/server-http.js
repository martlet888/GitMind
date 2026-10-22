#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import { randomUUID } from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const KNOWLEDGE_BASE_PATH = path.resolve(__dirname, '..');
const CATEGORIES = ['daily-logs', 'meeting-records', 'project-ideas', 'tech-notes'];
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function getCategoryPath(category) {
  return path.join(KNOWLEDGE_BASE_PATH, category);
}

function ensureCategoryExists(category) {
  const categoryPath = getCategoryPath(category);
  if (!fs.existsSync(categoryPath)) {
    fs.mkdirSync(categoryPath, { recursive: true });
  }
}

function sanitizePath(filePath, categoryPath) {
  const resolved = path.resolve(categoryPath, filePath);
  if (!resolved.startsWith(categoryPath)) {
    throw new Error('Invalid file path: directory traversal detected');
  }
  return resolved;
}

function createMCPServer() {
  const server = new Server(
    {
      name: 'knowledge-base-mcp-server',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
        resources: {},
      },
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: 'kb_create_knowledge_item',
          description: 'Create a new knowledge item in the specified category',
          inputSchema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                description: 'Category of the knowledge item',
                enum: CATEGORIES,
              },
              filename: {
                type: 'string',
                description: 'Filename for the knowledge item (including extension)',
                pattern: '^[a-zA-Z0-9_\\-\\.]+$',
              },
              content: {
                type: 'string',
                description: 'Content of the knowledge item',
              },
            },
            required: ['category', 'filename', 'content'],
          },
          annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: false,
            openWorldHint: false,
          },
        },
        {
          name: 'kb_read_knowledge_item',
          description: 'Read a knowledge item from the specified category',
          inputSchema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                description: 'Category of the knowledge item',
                enum: CATEGORIES,
              },
              filename: {
                type: 'string',
                description: 'Filename of the knowledge item',
              },
            },
            required: ['category', 'filename'],
          },
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
          },
        },
        {
          name: 'kb_update_knowledge_item',
          description: 'Update an existing knowledge item in the specified category',
          inputSchema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                description: 'Category of the knowledge item',
                enum: CATEGORIES,
              },
              filename: {
                type: 'string',
                description: 'Filename of the knowledge item',
              },
              content: {
                type: 'string',
                description: 'New content for the knowledge item',
              },
            },
            required: ['category', 'filename', 'content'],
          },
          annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            idempotentHint: true,
            openWorldHint: false,
          },
        },
        {
          name: 'kb_delete_knowledge_item',
          description: 'Delete a knowledge item from the specified category',
          inputSchema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                description: 'Category of the knowledge item',
                enum: CATEGORIES,
              },
              filename: {
                type: 'string',
                description: 'Filename of the knowledge item',
              },
            },
            required: ['category', 'filename'],
          },
          annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            idempotentHint: false,
            openWorldHint: false,
          },
        },
        {
          name: 'kb_list_knowledge_items',
          description: 'List all knowledge items in a category with pagination support',
          inputSchema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                description: 'Category to list items from',
                enum: CATEGORIES,
              },
              limit: {
                type: 'number',
                description: `Maximum number of items to return (default: ${DEFAULT_LIMIT}, max: ${MAX_LIMIT})`,
                minimum: 1,
                maximum: MAX_LIMIT,
              },
              offset: {
                type: 'number',
                description: 'Number of items to skip (for pagination)',
                minimum: 0,
              },
            },
            required: ['category'],
          },
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
          },
        },
        {
          name: 'kb_search_knowledge',
          description: 'Search for knowledge items containing specific text with pagination',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Search query text',
                minLength: 1,
              },
              category: {
                type: 'string',
                description: 'Optional category to limit search',
                enum: CATEGORIES,
              },
              limit: {
                type: 'number',
                description: `Maximum number of results to return (default: ${DEFAULT_LIMIT}, max: ${MAX_LIMIT})`,
                minimum: 1,
                maximum: MAX_LIMIT,
              },
              offset: {
                type: 'number',
                description: 'Number of results to skip (for pagination)',
                minimum: 0,
              },
            },
            required: ['query'],
          },
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
          },
        },
      ],
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case 'kb_create_knowledge_item': {
          ensureCategoryExists(args.category);
          const categoryPath = getCategoryPath(args.category);
          const filePath = sanitizePath(args.filename, categoryPath);
          await fs.writeFile(filePath, args.content, 'utf8');
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  message: `Successfully created knowledge item: ${args.filename} in ${args.category}`,
                  category: args.category,
                  filename: args.filename,
                }),
              },
            ],
          };
        }

        case 'kb_read_knowledge_item': {
          const categoryPath = getCategoryPath(args.category);
          const filePath = sanitizePath(args.filename, categoryPath);
          const content = await fs.readFile(filePath, 'utf8');
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  category: args.category,
                  filename: args.filename,
                  content: content,
                }),
              },
            ],
          };
        }

        case 'kb_update_knowledge_item': {
          const categoryPath = getCategoryPath(args.category);
          const filePath = sanitizePath(args.filename, categoryPath);
          await fs.writeFile(filePath, args.content, 'utf8');
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  message: `Successfully updated knowledge item: ${args.filename} in ${args.category}`,
                  category: args.category,
                  filename: args.filename,
                }),
              },
            ],
          };
        }

        case 'kb_delete_knowledge_item': {
          const categoryPath = getCategoryPath(args.category);
          const filePath = sanitizePath(args.filename, categoryPath);
          await fs.unlink(filePath);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  message: `Successfully deleted knowledge item: ${args.filename} from ${args.category}`,
                  category: args.category,
                  filename: args.filename,
                }),
              },
            ],
          };
        }

        case 'kb_list_knowledge_items': {
          const categoryPath = getCategoryPath(args.category);
          const files = await fs.readdir(categoryPath);
          const allItems = files.filter(file => file !== '.gitkeep');
          
          const limit = Math.min(args.limit || DEFAULT_LIMIT, MAX_LIMIT);
          const offset = args.offset || 0;
          const total = allItems.length;
          const items = allItems.slice(offset, offset + limit);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  items: items,
                  total: total,
                  limit: limit,
                  offset: offset,
                  has_more: offset + items.length < total,
                }, null, 2),
              },
            ],
          };
        }

        case 'kb_search_knowledge': {
          const categories = args.category ? [args.category] : CATEGORIES;
          const results = [];
          const limit = Math.min(args.limit || DEFAULT_LIMIT, MAX_LIMIT);
          const offset = args.offset || 0;

          for (const category of categories) {
            const categoryPath = getCategoryPath(category);
            if (!fs.existsSync(categoryPath)) continue;
            
            const files = await fs.readdir(categoryPath);

            for (const file of files) {
              if (file === '.gitkeep') continue;

              const filePath = path.join(categoryPath, file);
              const content = await fs.readFile(filePath, 'utf8');

              if (content.toLowerCase().includes(args.query.toLowerCase())) {
                results.push({
                  category,
                  filename: file,
                  preview: content.substring(0, 200) + (content.length > 200 ? '...' : ''),
                });
              }
            }
          }

          const total = results.length;
          const paginatedResults = results.slice(offset, offset + limit);
          
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  items: paginatedResults,
                  total: total,
                  limit: limit,
                  offset: offset,
                  has_more: offset + paginatedResults.length < total,
                  query: args.query,
                }, null, 2),
              },
            ],
          };
        }

        default:
          throw new Error(`Unknown tool: ${name}. Available tools: kb_create_knowledge_item, kb_read_knowledge_item, kb_update_knowledge_item, kb_delete_knowledge_item, kb_list_knowledge_items, kb_search_knowledge`);
      }
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              error: error.message,
              hint: error.message.includes('directory traversal') 
                ? 'Please use a valid filename without path separators'
                : 'Check if the file exists and you have the correct permissions',
            }),
          },
        ],
        isError: true,
      };
    }
  });

  server.setRequestHandler(ListResourcesRequestSchema, async () => {
    const resources = [];

    for (const category of CATEGORIES) {
      const categoryPath = getCategoryPath(category);
      if (!fs.existsSync(categoryPath)) continue;

      const files = await fs.readdir(categoryPath);
      for (const file of files) {
        if (file === '.gitkeep') continue;

        resources.push({
          uri: `knowledge://${category}/${file}`,
          name: file,
          description: `${category} knowledge item`,
          mimeType: 'text/markdown',
        });
      }
    }

    return { resources };
  });

  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const uri = request.params.uri;
    const match = uri.match(/^knowledge:\/\/([^/]+)\/(.+)$/);

    if (!match) {
      throw new Error(`Invalid knowledge URI format. Expected: knowledge://category/filename`);
    }

    const [, category, filename] = match;
    
    if (!CATEGORIES.includes(category)) {
      throw new Error(`Invalid category: ${category}. Valid categories: ${CATEGORIES.join(', ')}`);
    }

    const categoryPath = getCategoryPath(category);
    const filePath = sanitizePath(filename, categoryPath);
    const content = await fs.readFile(filePath, 'utf8');

    return {
      contents: [
        {
          uri,
          mimeType: 'text/markdown',
          text: content,
        },
      ],
    };
  });

  return server;
}

const sessions = new Map();

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';

const httpServer = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', server: 'knowledge-base-mcp-server' }));
    return;
  }

  if (req.method === 'POST' && req.url === '/mcp') {
    const sessionId = req.headers['mcp-session-id'];
    
    let transport;
    let mcpServer;
    
    if (sessionId && sessions.has(sessionId)) {
      const session = sessions.get(sessionId);
      transport = session.transport;
      mcpServer = session.server;
    } else {
      const newSessionId = randomUUID();
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => newSessionId,
      });
      mcpServer = createMCPServer();
      
      sessions.set(newSessionId, { transport, server: mcpServer });
      
      await mcpServer.connect(transport);
    }

    try {
      await transport.handleRequest(req, res, {
        sessionId: transport.sessionId,
      });
    } catch (error) {
      console.error('Error handling request:', error);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Internal server error' }));
      }
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

httpServer.listen(PORT, HOST, () => {
  console.error(`Knowledge Base MCP Server running on http://${HOST}:${PORT}`);
});
