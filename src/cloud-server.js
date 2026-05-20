#!/usr/bin/env node

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');

const KNOWLEDGE_BASE_API_URL = process.env.KNOWLEDGE_BASE_API_URL || 'http://localhost:3000/api';
const KNOWLEDGE_BASE_API_KEY = process.env.KNOWLEDGE_BASE_API_KEY || '';

async function apiRequest(endpoint, options = {}) {
  const url = `${KNOWLEDGE_BASE_API_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(KNOWLEDGE_BASE_API_KEY && { 'Authorization': `Bearer ${KNOWLEDGE_BASE_API_KEY}` }),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

const server = new Server(
  {
    name: 'cloud-knowledge-base-mcp-server',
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
        name: 'cloud_upload_document',
        description: 'Upload a document to the cloud knowledge base',
        inputSchema: {
          type: 'object',
          properties: {
            filename: {
              type: 'string',
              description: 'Filename of the document',
            },
            content: {
              type: 'string',
              description: 'Content of the document',
            },
            category: {
              type: 'string',
              description: 'Category for the document',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: 'Optional tags for the document',
            },
          },
          required: ['filename', 'content'],
        },
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: false,
        },
      },
      {
        name: 'cloud_download_document',
        description: 'Download or read a document from the cloud knowledge base',
        inputSchema: {
          type: 'object',
          properties: {
            document_id: {
              type: 'string',
              description: 'Document ID to download',
            },
          },
          required: ['document_id'],
        },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      {
        name: 'cloud_list_documents',
        description: 'List all documents in the knowledge base with optional filtering',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: 'Filter by category (optional)',
            },
            page: {
              type: 'number',
              description: 'Page number for pagination (default: 1)',
              default: 1,
            },
            limit: {
              type: 'number',
              description: 'Number of items per page (default: 20)',
              default: 20,
            },
          },
        },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      {
        name: 'cloud_search_documents',
        description: 'Search for documents in the knowledge base',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query text',
            },
            category: {
              type: 'string',
              description: 'Filter by category (optional)',
            },
            max_results: {
              type: 'number',
              description: 'Maximum number of results (default: 20)',
              default: 20,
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
      {
        name: 'cloud_update_document',
        description: 'Update an existing document in the knowledge base',
        inputSchema: {
          type: 'object',
          properties: {
            document_id: {
              type: 'string',
              description: 'Document ID to update',
            },
            content: {
              type: 'string',
              description: 'New content for the document',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: 'Updated tags (optional)',
            },
          },
          required: ['document_id', 'content'],
        },
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: false,
          openWorldHint: false,
        },
      },
      {
        name: 'cloud_delete_document',
        description: 'Delete a document from the knowledge base',
        inputSchema: {
          type: 'object',
          properties: {
            document_id: {
              type: 'string',
              description: 'Document ID to delete',
            },
          },
          required: ['document_id'],
        },
        annotations: {
          readOnlyHint: false,
          destructiveHint: true,
          idempotentHint: false,
          openWorldHint: false,
        },
      },
      {
        name: 'cloud_get_categories',
        description: 'Get list of available document categories',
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
        name: 'cloud_get_document_info',
        description: 'Get detailed information about a document',
        inputSchema: {
          type: 'object',
          properties: {
            document_id: {
              type: 'string',
              description: 'Document ID',
            },
          },
          required: ['document_id'],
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
      case 'cloud_upload_document': {
        const data = await apiRequest('/documents', {
          method: 'POST',
          body: JSON.stringify({
            filename: args.filename,
            content: args.content,
            category: args.category,
            tags: args.tags,
          }),
        });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: 'Document uploaded successfully',
                document: data,
              }, null, 2),
            },
          ],
        };
      }

      case 'cloud_download_document': {
        const data = await apiRequest(`/documents/${args.document_id}`);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                document: data,
              }, null, 2),
            },
          ],
        };
      }

      case 'cloud_list_documents': {
        const params = new URLSearchParams({
          page: args.page || 1,
          limit: args.limit || 20,
          ...(args.category && { category: args.category }),
        });
        
        const data = await apiRequest(`/documents?${params}`);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                documents: data.documents || data,
                pagination: data.pagination || null,
              }, null, 2),
            },
          ],
        };
      }

      case 'cloud_search_documents': {
        const params = new URLSearchParams({
          q: args.query,
          limit: args.max_results || 20,
          ...(args.category && { category: args.category }),
        });
        
        const data = await apiRequest(`/documents/search?${params}`);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                query: args.query,
                results: data.results || data,
                total: data.total || (data.results || data).length,
              }, null, 2),
            },
          ],
        };
      }

      case 'cloud_update_document': {
        const data = await apiRequest(`/documents/${args.document_id}`, {
          method: 'PUT',
          body: JSON.stringify({
            content: args.content,
            tags: args.tags,
          }),
        });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: 'Document updated successfully',
                document: data,
              }, null, 2),
            },
          ],
        };
      }

      case 'cloud_delete_document': {
        await apiRequest(`/documents/${args.document_id}`, {
          method: 'DELETE',
        });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: 'Document deleted successfully',
                document_id: args.document_id,
              }, null, 2),
            },
          ],
        };
      }

      case 'cloud_get_categories': {
        const data = await apiRequest('/categories');
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                categories: data.categories || data,
              }, null, 2),
            },
          ],
        };
      }

      case 'cloud_get_document_info': {
        const data = await apiRequest(`/documents/${args.document_id}/info`);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                document: data,
              }, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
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
            suggestion: 'Please check your API URL and authentication credentials',
          }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  try {
    const data = await apiRequest('/documents?limit=100');
    const documents = data.documents || data;
    
    const resources = documents.map(doc => ({
      uri: `cloud-knowledge://${doc.id}`,
      name: doc.filename || doc.title || doc.id,
      description: doc.description || `Document in ${doc.category || 'knowledge base'}`,
      mimeType: 'text/plain',
    }));

    return { resources };
  } catch (error) {
    console.error('Failed to list resources:', error);
    return { resources: [] };
  }
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const uri = request.params.uri;
  const match = uri.match(/^cloud-knowledge:\/\/(.+)$/);

  if (!match) {
    throw new Error(`Invalid cloud knowledge URI format: ${uri}`);
  }

  const documentId = match[1];
  const data = await apiRequest(`/documents/${documentId}`);

  return {
    contents: [
      {
        uri,
        mimeType: 'text/plain',
        text: typeof data === 'string' ? data : JSON.stringify(data, null, 2),
      },
    ],
  };
});

async function main() {
  console.error('Cloud Knowledge Base MCP Server starting...');
  console.error(`API URL: ${KNOWLEDGE_BASE_API_URL}`);
  console.error(`Auth: ${KNOWLEDGE_BASE_API_KEY ? 'Enabled' : 'Disabled'}`);
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Cloud Knowledge Base MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Server startup error:', error);
  process.exit(1);
});
