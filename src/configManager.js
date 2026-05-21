const fs = require('fs-extra');
const path = require('path');

const DEFAULT_CONFIG = {
  knowledgeBasePath: path.resolve(__dirname, '..'),
  categories: ['daily-logs', 'meeting-records', 'project-ideas', 'tech-notes']
};

class ConfigManager {
  constructor(configPath = null) {
    this.configPath = configPath || this.getDefaultConfigPath();
    this.config = this.loadConfig();
  }

  getDefaultConfigPath() {
    return path.resolve(__dirname, '..', 'config.json');
  }

  loadConfig() {
    try {
      if (fs.existsSync(this.configPath)) {
        const configData = fs.readFileSync(this.configPath, 'utf8');
        const userConfig = JSON.parse(configData);
        return { ...DEFAULT_CONFIG, ...userConfig };
      }
    } catch (error) {
      console.error(`Error loading config file: ${error.message}`);
    }
    return { ...DEFAULT_CONFIG };
  }

  saveConfig(config) {
    this.config = { ...this.config, ...config };
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
    return this.config;
  }

  getConfig() {
    return this.config;
  }

  getKnowledgeBasePath() {
    let kbPath = this.config.knowledgeBasePath;
    if (!path.isAbsolute(kbPath)) {
      kbPath = path.resolve(path.dirname(this.configPath), kbPath);
    }
    return kbPath;
  }

  getCategories() {
    return this.config.categories;
  }

  addCategory(category) {
    if (!this.config.categories.includes(category)) {
      this.config.categories.push(category);
      this.saveConfig(this.config);
    }
    return this.config.categories;
  }

  removeCategory(category) {
    this.config.categories = this.config.categories.filter(c => c !== category);
    this.saveConfig(this.config);
    return this.config.categories;
  }
}

module.exports = ConfigManager;
