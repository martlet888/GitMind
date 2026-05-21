const path = require('path');
const fs = require('fs-extra');
const KnowledgeService = require('../knowledgeService');

describe('KnowledgeService', () => {
  const TEST_BASE_PATH = path.resolve(__dirname, 'test-knowledge-base');
  let service;

  beforeEach(async () => {
    // 清理之前的测试数据
    await fs.remove(TEST_BASE_PATH);
    // 创建测试目录
    await fs.ensureDir(TEST_BASE_PATH);
    // 初始化服务
    service = new KnowledgeService(TEST_BASE_PATH);
  });

  afterEach(async () => {
    // 清理测试数据
    await fs.remove(TEST_BASE_PATH);
  });

  describe('基本操作', () => {
    test('应该能创建、读取、更新和删除知识库项', async () => {
      const category = 'daily-logs';
      const filename = 'test-2026-05-21.md';
      const content = '# 测试日志\n\n这是测试内容。';

      // 创建
      const createResult = await service.createItem(category, filename, content);
      expect(createResult.success).toBe(true);
      expect(createResult.message).toContain(filename);

      // 读取
      const readResult = await service.readItem(category, filename);
      expect(readResult.success).toBe(true);
      expect(readResult.content).toBe(content);

      // 更新
      const newContent = '# 更新后的测试日志\n\n内容已更新。';
      const updateResult = await service.updateItem(category, filename, newContent);
      expect(updateResult.success).toBe(true);

      const updatedRead = await service.readItem(category, filename);
      expect(updatedRead.content).toBe(newContent);

      // 删除
      const deleteResult = await service.deleteItem(category, filename);
      expect(deleteResult.success).toBe(true);

      // 验证删除
      await expect(service.readItem(category, filename)).rejects.toThrow();
    });

    test('应该能列出分类中的所有知识库项', async () => {
      const category = 'tech-notes';
      await service.createItem(category, 'note1.md', '笔记1');
      await service.createItem(category, 'note2.md', '笔记2');
      await service.createItem(category, '.gitkeep', ''); // 这个应该被过滤掉

      const listResult = await service.listItems(category);
      expect(listResult.success).toBe(true);
      expect(listResult.items).toEqual(expect.arrayContaining(['note1.md', 'note2.md']));
      expect(listResult.items).not.toContain('.gitkeep');
    });
  });

  describe('搜索功能', () => {
    beforeEach(async () => {
      await service.createItem('tech-notes', 'mcp-intro.md', 
        '# MCP 介绍\n\nMCP 是一个协议，MCP 很重要，MCP 让 AI 更强大。');
      await service.createItem('tech-notes', 'javascript-tips.md',
        '# JavaScript 技巧\n\n学习 JavaScript 的基础知识。');
      await service.createItem('daily-logs', '2026-05-20.md',
        '# 工作日志\n\n今天学习了 MCP 和 JavaScript。');
    });

    test('应该能搜索包含关键词的知识库项', async () => {
      const result = await service.searchKnowledge('MCP');
      expect(result.success).toBe(true);
      expect(result.results.length).toBeGreaterThan(0);
      
      const filenames = result.results.map(r => r.filename);
      expect(filenames).toContain('mcp-intro.md');
      expect(filenames).toContain('2026-05-20.md');
    });

    test('应该能按分类限制搜索范围', async () => {
      const result = await service.searchKnowledge('MCP', 'daily-logs');
      expect(result.success).toBe(true);
      expect(result.results.length).toBe(1);
      expect(result.results[0].filename).toBe('2026-05-20.md');
    });

    test('应该能按相关度排序搜索结果', async () => {
      const result = await service.searchKnowledge('MCP');
      expect(result.success).toBe(true);
      
      // mcp-intro.md 包含更多 MCP，应该排在前面
      expect(result.results[0].filename).toBe('mcp-intro.md');
      expect(result.results[0].relevanceScore).toBeGreaterThan(result.results[1].relevanceScore);
    });

    test('应该支持正则表达式搜索', async () => {
      const result = await service.searchKnowledge('^#.*MCP', null, { useRegex: true });
      expect(result.success).toBe(true);
      expect(result.results.length).toBe(1);
      expect(result.results[0].filename).toBe('mcp-intro.md');
    });
  });

  describe('资源功能', () => {
    test('应该能列出所有资源', async () => {
      await service.createItem('daily-logs', 'log1.md', '日志1');
      await service.createItem('tech-notes', 'note1.md', '笔记1');

      const result = await service.listAllResources();
      expect(result.success).toBe(true);
      expect(result.resources.length).toBe(2);
      
      const uris = result.resources.map(r => r.uri);
      expect(uris).toContain('knowledge://daily-logs/log1.md');
      expect(uris).toContain('knowledge://tech-notes/note1.md');
    });

    test('应该能正确解析知识 URI', () => {
      const uri = 'knowledge://tech-notes/mcp-intro.md';
      const parsed = service.parseKnowledgeUri(uri);
      expect(parsed.category).toBe('tech-notes');
      expect(parsed.filename).toBe('mcp-intro.md');
    });

    test('解析无效 URI 应该抛出错误', () => {
      expect(() => {
        service.parseKnowledgeUri('invalid://uri');
      }).toThrow('Invalid knowledge URI');
    });
  });
});
