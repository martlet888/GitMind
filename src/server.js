#!/usr/bin/env node

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');
const path = require('path');
const KnowledgeService = require('./knowledgeService');
const ConfigManager = require('./configManager');

const configManager = new ConfigManager();
const knowledgeBasePath = configManager.getKnowledgeBasePath();
const categories = configManager.getCategories();
const knowledgeService = new KnowledgeService(knowledgeBasePath, categories);
const CATEGORIES = knowledgeService.categories;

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
            useRegex: {
              type: 'boolean',
              description: 'Use regular expression for search',
              default: false,
            },
            sortByRelevance: {
              type: 'boolean',
              description: 'Sort results by relevance',
              default: true,
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_config',
        description: 'Get current configuration',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'add_category',
        description: 'Add a new knowledge category',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: 'Name of the new category',
            },
          },
          required: ['category'],
        },
      },
      {
        name: 'remove_category',
        description: 'Remove an existing knowledge category',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: 'Name of the category to remove',
            },
          },
          required: ['category'],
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
        const result = await knowledgeService.createItem(args.category, args.filename, args.content);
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
        const result = await knowledgeService.readItem(args.category, args.filename);
        return {
          content: [
            {
              type: 'text',
              text: result.content,
            },
          ],
        };
      }

      case 'update_knowledge_item': {
        await knowledgeService.updateItem(args.category, args.filename, args.content);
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
        await knowledgeService.deleteItem(args.category, args.filename);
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
        const result = await knowledgeService.listItems(args.category);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result.items, null, 2),
            },
          ],
        };
      }

      case 'search_knowledge': {
        const result = await knowledgeService.searchKnowledge(args.query, args.category, {
          useRegex: args.useRegex,
          sortByRelevance: args.sortByRelevance
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result.results, null, 2),
            },
          ],
        };
      }

      case 'get_config': {
        const config = configManager.getConfig();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(config, null, 2),
            },
          ],
        };
      }

      case 'add_category': {
        const categories = configManager.addCategory(args.category);
        // 更新服务实例
        knowledgeService.categories = categories;
        return {
          content: [
            {
              type: 'text',
              text: `Successfully added category: ${args.category}. Categories: ${JSON.stringify(categories, null, 2)}`,
            },
          ],
        };
      }

      case 'remove_category': {
        const categories = configManager.removeCategory(args.category);
        // 更新服务实例
        knowledgeService.categories = categories;
        return {
          content: [
            {
              type: 'text',
              text: `Successfully removed category: ${args.category}. Categories: ${JSON.stringify(categories, null, 2)}`,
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
  const result = await knowledgeService.listAllResources();
  return { resources: result.resources };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const uri = request.params.uri;
  const { category, filename } = knowledgeService.parseKnowledgeUri(uri);
  const result = await knowledgeService.readItem(category, filename);

  return {
    contents: [
      {
        uri,
        mimeType: 'text/markdown',
        text: result.content,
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
