const path = require('path');
const fs = require('fs-extra');
const ConfigManager = require('../configManager');

describe('ConfigManager', () => {
  const TEST_CONFIG_PATH = path.resolve(__dirname, 'test-config.json');

  beforeEach(async () => {
    await fs.remove(TEST_CONFIG_PATH);
  });

  afterEach(async () => {
    await fs.remove(TEST_CONFIG_PATH);
  });

  test('应该使用默认配置当没有配置文件时', () => {
    const manager = new ConfigManager(TEST_CONFIG_PATH);
    const config = manager.getConfig();
    
    expect(config.categories).toEqual(expect.arrayContaining([
      'daily-logs', 'meeting-records', 'project-ideas', 'tech-notes'
    ]));
  });

  test('应该能保存和加载配置', () => {
    const manager = new ConfigManager(TEST_CONFIG_PATH);
    const newCategories = ['custom-category1', 'custom-category2'];
    
    manager.saveConfig({ categories: newCategories });
    
    const newManager = new ConfigManager(TEST_CONFIG_PATH);
    expect(newManager.getCategories()).toEqual(newCategories);
  });

  test('应该能添加和删除分类', () => {
    const manager = new ConfigManager(TEST_CONFIG_PATH);
    
    // 添加分类
    let categories = manager.addCategory('new-category');
    expect(categories).toContain('new-category');
    
    // 删除分类
    categories = manager.removeCategory('new-category');
    expect(categories).not.toContain('new-category');
  });

  test('应该能正确处理知识库路径', () => {
    const manager = new ConfigManager(TEST_CONFIG_PATH);
    const kbPath = manager.getKnowledgeBasePath();
    
    expect(typeof kbPath).toBe('string');
    expect(path.isAbsolute(kbPath)).toBe(true);
  });
});
