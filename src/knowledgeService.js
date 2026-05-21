const fs = require('fs-extra');
const path = require('path');

class KnowledgeService {
  constructor(basePath, categories = null) {
    this.basePath = basePath;
    this.categories = categories || ['daily-logs', 'meeting-records', 'project-ideas', 'tech-notes'];
  }

  getCategoryPath(category) {
    return path.join(this.basePath, category);
  }

  ensureCategoryExists(category) {
    const categoryPath = this.getCategoryPath(category);
    if (!fs.existsSync(categoryPath)) {
      fs.mkdirSync(categoryPath, { recursive: true });
    }
  }

  async createItem(category, filename, content) {
    this.ensureCategoryExists(category);
    const filePath = path.join(this.getCategoryPath(category), filename);
    await fs.writeFile(filePath, content, 'utf8');
    return { success: true, message: `Successfully created: ${filename}` };
  }

  async readItem(category, filename) {
    const filePath = path.join(this.getCategoryPath(category), filename);
    const content = await fs.readFile(filePath, 'utf8');
    return { success: true, content };
  }

  async updateItem(category, filename, content) {
    const filePath = path.join(this.getCategoryPath(category), filename);
    await fs.writeFile(filePath, content, 'utf8');
    return { success: true, message: `Successfully updated: ${filename}` };
  }

  async deleteItem(category, filename) {
    const filePath = path.join(this.getCategoryPath(category), filename);
    await fs.unlink(filePath);
    return { success: true, message: `Successfully deleted: ${filename}` };
  }

  async listItems(category) {
    const categoryPath = this.getCategoryPath(category);
    const files = await fs.readdir(categoryPath);
    const items = files.filter(file => file !== '.gitkeep');
    return { success: true, items };
  }

  async searchKnowledge(query, category = null, options = {}) {
    const { useRegex = false, sortByRelevance = true } = options;
    const categories = category ? [category] : this.categories;
    const results = [];

    for (const cat of categories) {
      const categoryPath = this.getCategoryPath(cat);
      if (!fs.existsSync(categoryPath)) continue;

      const files = await fs.readdir(categoryPath);
      for (const file of files) {
        if (file === '.gitkeep') continue;

        const filePath = path.join(categoryPath, file);
        const content = await fs.readFile(filePath, 'utf8');

        let matches = false;
        let relevanceScore = 0;

        if (useRegex) {
          try {
            const regex = new RegExp(query, 'i');
            matches = regex.test(content);
            if (matches) {
              const matchesCount = (content.match(regex) || []).length;
              relevanceScore = matchesCount;
            }
          } catch (error) {
            continue;
          }
        } else {
          const lowerQuery = query.toLowerCase();
          const lowerContent = content.toLowerCase();
          matches = lowerContent.includes(lowerQuery);
          if (matches) {
            relevanceScore = (lowerContent.match(new RegExp(lowerQuery, 'g')) || []).length;
          }
        }

        if (matches) {
          results.push({
            category: cat,
            filename: file,
            preview: content.substring(0, 200) + (content.length > 200 ? '...' : ''),
            relevanceScore
          });
        }
      }
    }

    if (sortByRelevance) {
      results.sort((a, b) => b.relevanceScore - a.relevanceScore);
    }

    return { success: true, results };
  }

  async listAllResources() {
    const resources = [];
    for (const category of this.categories) {
      const categoryPath = this.getCategoryPath(category);
      if (!fs.existsSync(categoryPath)) continue;

      const files = await fs.readdir(categoryPath);
      for (const file of files) {
        if (file === '.gitkeep') continue;
        resources.push({
          uri: `knowledge://${category}/${file}`,
          name: file,
          description: `${category} knowledge item`,
          mimeType: 'text/markdown'
        });
      }
    }
    return { success: true, resources };
  }

  parseKnowledgeUri(uri) {
    const match = uri.match(/^knowledge:\/\/([^/]+)\/(.+)$/);
    if (!match) {
      throw new Error(`Invalid knowledge URI: ${uri}`);
    }
    return { category: match[1], filename: match[2] };
  }
}

module.exports = KnowledgeService;
