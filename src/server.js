#!/usr/bin/env node

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');
const fs = require('fs-extra');
const path = require('path');

const KNOWLEDGE_BASE_PATH = path.resolve(__dirname, '..');
const CATEGORIES = ['daily-logs', 'meeting-records', 'project-ideas', 'tech-notes'];

// Utility functions
function getCategoryPath(category) {
  return path.join(KNOWLEDGE_BASE_PATH, category);
}

async function ensureCategoryExists(category) {
  const categoryPath = getCategoryPath(category);
  if (!fs.existsSync(categoryPath)) {
    await fs.mkdir(categoryPath, { recursive: true });
  }
}

function formatDate() {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

function formatFileStats(stats, filePath) {
  return {
    size: stats.size,
    createdAt: stats.birthtime,
    modifiedAt: stats.mtime,
    path: filePath
  };
}

// Initialize server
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

// Tool definitions
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      // Create operations
      {
        name: 'knowledge_create_item',
        description: 'Create a new knowledge item in the specified category',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: 'Category of the knowledge item (daily-logs, meeting-records, project-ideas, tech-notes)',
              enum: CATEGORIES,
            },
            filename: {
              type: 'string',
              description: 'Filename for the knowledge item (including extension like .md). If not provided and category is daily-logs, will use today\'s date.',
            },
            content: {
              type: 'string',
              description: 'Content of the knowledge item in Markdown format',
            },
            auto_filename: {
              type: 'boolean',
              description: 'If true, auto-generate filename (for daily-logs category)',
              default: false
            }
          },
          required: ['category', 'content'],
        },
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: false,
        },
      },
      
      // Read operations
      {
        name: 'knowledge_read_item',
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
        name: 'knowledge_list_items',
        description: 'List all knowledge items in a category with metadata',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: 'Category to list items from',
              enum: CATEGORIES,
            },
            include_metadata: {
              type: 'boolean',
              description: 'Include file metadata (size, modification time)',
              default: true
            }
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
      
      // Update operations
      {
        name: 'knowledge_update_item',
        description: 'Update an existing knowledge item',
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
            append: {
              type: 'boolean',
              description: 'If true, append content instead of replacing',
              default: false
            }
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
        name: 'knowledge_append_to_daily_log',
        description: 'Append content to today\'s daily log (convenient shortcut)',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: 'Content to append to the daily log',
            },
            header: {
              type: 'string',
              description: 'Optional section header for the new content',
            }
          },
          required: ['content'],
        },
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: false,
        },
      },
      
      // Delete operations
      {
        name: 'knowledge_delete_item',
        description: 'Delete a knowledge item',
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
      
      // Search operations
      {
        name: 'knowledge_search',
        description: 'Search for knowledge items containing specific text',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query text',
            },
            category: {
              type: 'string',
              description: 'Optional category to limit search',
              enum: CATEGORIES,
            },
            max_results: {
              type: 'number',
              description: 'Maximum number of results to return (default: 20)',
              default: 20
            }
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
      
      // Utility operations
      {
        name: 'knowledge_get_info',
        description: 'Get information about the knowledge base (statistics, structure)',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      
      {
        name: 'knowledge_get_categories',
        description: 'Get list of available categories and their descriptions',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      }
    ],
  };
});

// Tool handlers
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'knowledge_create_item': {
        await ensureCategoryExists(args.category);
        
        let filename = args.filename;
        if (args.auto_filename || !filename) {
          if (args.category === 'daily-logs') {
            filename = `${formatDate()}.md`;
          } else {
            throw new Error('Filename is required for this category');
          }
        }
        
        const filePath = path.join(getCategoryPath(args.category), filename);
        await fs.writeFile(filePath, args.content, 'utf8');
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Created knowledge item: ${filename}`,
                category: args.category,
                filename: filename,
                path: filePath
              }, null, 2),
            },
          ],
        };
      }

      case 'knowledge_read_item': {
        const filePath = path.join(getCategoryPath(args.category), args.filename);
        
        if (!fs.existsSync(filePath)) {
          throw new Error(`Knowledge item not found: ${args.filename} in ${args.category}`);
        }
        
        const content = await fs.readFile(filePath, 'utf8');
        const stats = await fs.stat(filePath);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                category: args.category,
                filename: args.filename,
                content: content,
                metadata: formatFileStats(stats, filePath)
              }, null, 2),
            },
          ],
        };
      }

      case 'knowledge_list_items': {
        const categoryPath = getCategoryPath(args.category);
        
        if (!fs.existsSync(categoryPath)) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({ category: args.category, items: [] }, null, 2),
              },
            ],
          };
        }
        
        const files = await fs.readdir(categoryPath);
        const knowledgeItems = [];
        
        for (const file of files) {
          if (file === '.gitkeep') continue;
          
          if (args.include_metadata) {
            const filePath = path.join(categoryPath, file);
            const stats = await fs.stat(filePath);
            knowledgeItems.push({
              filename: file,
              ...formatFileStats(stats, filePath)
            });
          } else {
            knowledgeItems.push({ filename: file });
          }
        }
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                category: args.category,
                count: knowledgeItems.length,
                items: knowledgeItems
              }, null, 2),
            },
          ],
        };
      }

      case 'knowledge_update_item': {
        const filePath = path.join(getCategoryPath(args.category), args.filename);
        
        if (!fs.existsSync(filePath)) {
          throw new Error(`Knowledge item not found: ${args.filename} in ${args.category}`);
        }
        
        if (args.append) {
          const existingContent = await fs.readFile(filePath, 'utf8');
          const newContent = existingContent + '\n\n' + args.content;
          await fs.writeFile(filePath, newContent, 'utf8');
        } else {
          await fs.writeFile(filePath, args.content, 'utf8');
        }
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Updated knowledge item: ${args.filename}`,
                category: args.category,
                filename: args.filename,
                mode: args.append ? 'appended' : 'replaced'
              }, null, 2),
            },
          ],
        };
      }

      case 'knowledge_append_to_daily_log': {
        const category = 'daily-logs';
        const filename = `${formatDate()}.md`;
        const filePath = path.join(getCategoryPath(category), filename);
        
        await ensureCategoryExists(category);
        
        let content = '';
        if (fs.existsSync(filePath)) {
          content = await fs.readFile(filePath, 'utf8') + '\n\n';
        } else {
          content = `# ${formatDate()} Daily Log\n\n`;
        }
        
        if (args.header) {
          content += `## ${args.header}\n\n`;
        }
        content += args.content;
        
        await fs.writeFile(filePath, content, 'utf8');
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Appended to daily log: ${filename}`,
                category: category,
                filename: filename
              }, null, 2),
            },
          ],
        };
      }

      case 'knowledge_delete_item': {
        const filePath = path.join(getCategoryPath(args.category), args.filename);
        
        if (!fs.existsSync(filePath)) {
          throw new Error(`Knowledge item not found: ${args.filename} in ${args.category}`);
        }
        
        await fs.unlink(filePath);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Deleted knowledge item: ${args.filename}`,
                category: args.category,
                filename: args.filename
              }, null, 2),
            },
          ],
        };
      }

      case 'knowledge_search': {
        const categories = args.category ? [args.category] : CATEGORIES;
        const results = [];
        const maxResults = args.max_results || 20;

        for (const category of categories) {
          const categoryPath = getCategoryPath(category);
          
          if (!fs.existsSync(categoryPath)) continue;
          
          const files = await fs.readdir(categoryPath);

          for (const file of files) {
            if (file === '.gitkeep') continue;
            if (results.length >= maxResults) break;

            const filePath = path.join(categoryPath, file);
            const content = await fs.readFile(filePath, 'utf8');

            if (content.toLowerCase().includes(args.query.toLowerCase())) {
              results.push({
                category,
                filename: file,
                preview: content.substring(0, 300) + (content.length > 300 ? '...' : ''),
                matchLength: (content.toLowerCase().match(new RegExp(args.query.toLowerCase(), 'g')) || []).length
              });
            }
          }
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                query: args.query,
                totalResults: results.length,
                results: results
              }, null, 2),
            },
          ],
        };
      }

      case 'knowledge_get_info': {
        const info = {
          totalItems: 0,
          categories: {}
        };

        for (const category of CATEGORIES) {
          const categoryPath = getCategoryPath(category);
          let count = 0;
          
          if (fs.existsSync(categoryPath)) {
            const files = await fs.readdir(categoryPath);
            count = files.filter(f => f !== '.gitkeep').length;
          }
          
          info.categories[category] = {
            count: count,
            path: categoryPath
          };
          info.totalItems += count;
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                server: 'knowledge-base-mcp-server',
                version: '1.0.0',
                basePath: KNOWLEDGE_BASE_PATH,
                ...info
              }, null, 2),
            },
          ],
        };
      }

      case 'knowledge_get_categories': {
        const categoryInfo = [
          {
            id: 'daily-logs',
            name: 'Daily Logs',
            description: 'Daily work logs and journal entries',
            usage: 'Typically auto-named with date format YYYY-MM-DD.md'
          },
          {
            id: 'meeting-records',
            name: 'Meeting Records',
            description: 'Meeting minutes and notes',
            usage: 'Store meeting agendas, notes, and action items'
          },
          {
            id: 'project-ideas',
            name: 'Project Ideas',
            description: 'Project brainstorming and creative ideas',
            usage: 'Capture inspiration and project concepts'
          },
          {
            id: 'tech-notes',
            name: 'Technical Notes',
            description: 'Technical learning notes and documentation',
            usage: 'Store tech tutorials, code snippets, and learnings'
          }
        ];

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(categoryInfo, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}. Available tools: knowledge_create_item, knowledge_read_item, knowledge_list_items, knowledge_update_item, knowledge_append_to_daily_log, knowledge_delete_item, knowledge_search, knowledge_get_info, knowledge_get_categories`);
    }
  } catch (error) {
    console.error('Tool execution error:', error);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            success: false,
            error: error.message,
            suggestion: error.message.includes('not found') ? 
              'Check if the file exists and the filename is correct' : 
              'Please check your input parameters and try again'
          }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

// Resource handlers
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
        description: `${category} - ${file}`,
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
    throw new Error(`Invalid knowledge URI format. Expected: knowledge://<category>/<filename>, got: ${uri}`);
  }

  const [, category, filename] = match;
  const filePath = path.join(getCategoryPath(category), filename);
  
  if (!fs.existsSync(filePath)) {
    throw new Error(`Knowledge resource not found: ${uri}`);
  }
  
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

// Server startup
async function main() {
  // Ensure all category directories exist
  for (const category of CATEGORIES) {
    await ensureCategoryExists(category);
  }
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Knowledge Base MCP Server running on stdio');
  console.error(`Base path: ${KNOWLEDGE_BASE_PATH}`);
}

main().catch((error) => {
  console.error('Server startup error:', error);
  process.exit(1);
});
