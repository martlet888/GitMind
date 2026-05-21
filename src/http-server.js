const http = require('http');
const url = require('url');
const path = require('path');
const KnowledgeService = require('./knowledgeService');
const ConfigManager = require('./configManager');

const configManager = new ConfigManager();
const knowledgeBasePath = configManager.getKnowledgeBasePath();
const categories = configManager.getCategories();
const knowledgeService = new KnowledgeService(knowledgeBasePath, categories);

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // 获取请求体
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });

  req.on('end', async () => {
    try {
      let result;

      // 路由处理
      if (pathname === '/health' && method === 'GET') {
        result = { status: 'ok', message: 'Knowledge Base API is running' };
      } else if (pathname === '/config' && method === 'GET') {
        result = { config: configManager.getConfig() };
      } else if (pathname === '/categories' && method === 'GET') {
        result = { categories: knowledgeService.categories };
      } else if (pathname.startsWith('/items/') && method === 'GET') {
        const parts = pathname.split('/');
        const category = parts[2];
        const filename = parts.slice(3).join('/');
        
        if (filename) {
          const readResult = await knowledgeService.readItem(category, filename);
          result = { category, filename, content: readResult.content };
        } else {
          const listResult = await knowledgeService.listItems(category);
          result = { category, items: listResult.items };
        }
      } else if (pathname.startsWith('/items/') && method === 'POST') {
        const parts = pathname.split('/');
        const category = parts[2];
        const filename = parts.slice(3).join('/');
        const data = JSON.parse(body);
        
        await knowledgeService.createItem(category, filename, data.content);
        result = { message: `Created ${filename} in ${category}` };
      } else if (pathname.startsWith('/items/') && method === 'PUT') {
        const parts = pathname.split('/');
        const category = parts[2];
        const filename = parts.slice(3).join('/');
        const data = JSON.parse(body);
        
        await knowledgeService.updateItem(category, filename, data.content);
        result = { message: `Updated ${filename} in ${category}` };
      } else if (pathname.startsWith('/items/') && method === 'DELETE') {
        const parts = pathname.split('/');
        const category = parts[2];
        const filename = parts.slice(3).join('/');
        
        await knowledgeService.deleteItem(category, filename);
        result = { message: `Deleted ${filename} from ${category}` };
      } else if (pathname === '/search' && method === 'GET') {
        const query = parsedUrl.query.q;
        const category = parsedUrl.query.category;
        const useRegex = parsedUrl.query.useRegex === 'true';
        const sortByRelevance = parsedUrl.query.sortByRelevance !== 'false';
        
        const searchResult = await knowledgeService.searchKnowledge(query, category || null, {
          useRegex,
          sortByRelevance
        });
        result = { query, results: searchResult.results };
      } else if (pathname === '/resources' && method === 'GET') {
        const resourcesResult = await knowledgeService.listAllResources();
        result = { resources: resourcesResult.resources };
      } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
    } catch (error) {
      console.error('Error:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: error.message }));
    }
  });
});

server.listen(PORT, () => {
  console.log(`Knowledge Base HTTP Server running on http://localhost:${PORT}`);
  console.log(`
Available endpoints:
  GET  /health                  - 健康检查
  GET  /config                  - 获取配置
  GET  /categories              - 获取所有分类
  GET  /items/:category         - 列出分类中的所有项目
  GET  /items/:category/:filename - 读取特定项目
  POST /items/:category/:filename - 创建新项目
  PUT  /items/:category/:filename - 更新项目
  DELETE /items/:category/:filename - 删除项目
  GET  /search?q=query          - 搜索项目
  GET  /resources               - 列出所有资源
`);
});
