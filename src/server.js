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

function getCategoryPath(category) {
  return path.join(KNOWLEDGE_BASE_PATH, category);
}

function ensureCategoryExists(category) {
  const categoryPath = getCategoryPath(category);
  if (!fs.existsSync(categoryPath)) {
    fs.mkdirSync(categoryPath, { recursive: true });
  }
}

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'create_knowledge_item',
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
            },
            content: {
              type: 'string',
              description: 'Content of the knowledge item',
            },
          },
          required: ['category', 'filename', 'content'],
        },
      },
      {
        name: 'read_knowledge_item',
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
      },
      {
        name: 'update_knowledge_item',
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
          },
          required: ['category', 'filename', 'content'],
        },
      },
      {
        name: 'delete_knowledge_item',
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
      },
      {
        name: 'list_knowledge_items',
        description: 'List all knowledge items in a category',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: 'Category to list items from',
              enum: CATEGORIES,
            },
          },
          required: ['category'],
        },
      },
      {
        name: 'search_knowledge',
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
          },
          required: ['query'],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'create_knowledge_item': {
        ensureCategoryExists(args.category);
        const filePath = path.join(getCategoryPath(args.category), args.filename);
        await fs.writeFile(filePath, args.content, 'utf8');
        return {
          content: [
            {
              type: 'text',
              text: `Successfully created knowledge item: ${args.filename} in ${args.category}`,
            },
          ],
        };
      }

      case 'read_knowledge_item': {
        const filePath = path.join(getCategoryPath(args.category), args.filename);
        const content = await fs.readFile(filePath, 'utf8');
        return {
          content: [
            {
              type: 'text',
              text: content,
            },
          ],
        };
      }

      case 'update_knowledge_item': {
        const filePath = path.join(getCategoryPath(args.category), args.filename);
        await fs.writeFile(filePath, args.content, 'utf8');
        return {
          content: [
            {
              type: 'text',
              text: `Successfully updated knowledge item: ${args.filename} in ${args.category}`,
            },
          ],
        };
      }

      case 'delete_knowledge_item': {
        const filePath = path.join(getCategoryPath(args.category), args.filename);
        await fs.unlink(filePath);
        return {
          content: [
            {
              type: 'text',
              text: `Successfully deleted knowledge item: ${args.filename} from ${args.category}`,
            },
          ],
        };
      }

      case 'list_knowledge_items': {
        const categoryPath = getCategoryPath(args.category);
        const files = await fs.readdir(categoryPath);
        const knowledgeItems = files.filter(file => file !== '.gitkeep');
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(knowledgeItems, null, 2),
            },
          ],
        };
      }

      case 'search_knowledge': {
        const categories = args.category ? [args.category] : CATEGORIES;
        const results = [];

        for (const category of categories) {
          const categoryPath = getCategoryPath(category);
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

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(results, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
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
    throw new Error(`Invalid knowledge URI: ${uri}`);
  }

  const [, category, filename] = match;
  const filePath = path.join(getCategoryPath(category), filename);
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

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Knowledge Base MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
