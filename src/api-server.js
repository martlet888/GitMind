#!/usr/bin/env node

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const fs = require('fs-extra');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || 'dev-api-key-change-in-production';
const KNOWLEDGE_BASE_PATH = process.env.KNOWLEDGE_BASE_PATH || path.join(__dirname, '..');

const CATEGORIES = ['daily-logs', 'meeting-records', 'project-ideas', 'tech-notes'];

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later' }
});
app.use('/api/', limiter);

// Authentication middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!API_KEY || token === API_KEY) {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized' });
  }
};

// Initialize directories
for (const category of CATEGORIES) {
  const catPath = path.join(KNOWLEDGE_BASE_PATH, category);
  if (!fs.existsSync(catPath)) {
    fs.mkdirSync(catPath, { recursive: true });
  }
}

// Helper functions
function getCategoryPath(category) {
  return path.join(KNOWLEDGE_BASE_PATH, category);
}

function generateDocumentId() {
  return crypto.randomBytes(16).toString('hex');
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get categories
app.get('/api/categories', authenticate, (req, res) => {
  const categories = CATEGORIES.map(cat => ({
    id: cat,
    name: cat.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
    path: getCategoryPath(cat),
    exists: fs.existsSync(getCategoryPath(cat))
  }));
  res.json({ categories });
});

// Upload document
app.post('/api/documents', authenticate, async (req, res) => {
  try {
    const { filename, content, category, tags } = req.body;
    
    if (!filename || !content) {
      return res.status(400).json({ error: 'filename and content are required' });
    }
    
    const docCategory = category || 'tech-notes';
    if (!CATEGORIES.includes(docCategory)) {
      return res.status(400).json({ error: `Invalid category. Available: ${CATEGORIES.join(', ')}` });
    }
    
    const categoryPath = getCategoryPath(docCategory);
    const filePath = path.join(categoryPath, filename);
    
    await fs.writeFile(filePath, content, 'utf8');
    
    const stats = await fs.stat(filePath);
    
    const document = {
      id: `${docCategory}/${filename}`,
      filename,
      category: docCategory,
      tags: tags || [],
      size: stats.size,
      createdAt: stats.birthtime,
      modifiedAt: stats.mtime,
      path: filePath
    };
    
    res.status(201).json({ success: true, document });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// List documents
app.get('/api/documents', authenticate, async (req, res) => {
  try {
    const { category, page = 1, limit = 20 } = req.query;
    
    let categories = category ? [category] : CATEGORIES;
    const allDocuments = [];
    
    for (const cat of categories) {
      if (!CATEGORIES.includes(cat)) continue;
      
      const categoryPath = getCategoryPath(cat);
      if (!fs.existsSync(categoryPath)) continue;
      
      const files = await fs.readdir(categoryPath);
      
      for (const file of files) {
        if (file === '.gitkeep') continue;
        
        const filePath = path.join(categoryPath, file);
        const stats = await fs.stat(filePath);
        
        allDocuments.push({
          id: `${cat}/${file}`,
          filename: file,
          category: cat,
          size: stats.size,
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime
        });
      }
    }
    
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const documents = allDocuments.slice(startIndex, endIndex);
    
    res.json({
      documents,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: allDocuments.length,
        totalPages: Math.ceil(allDocuments.length / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get document
app.get('/api/documents/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const [category, ...filenameParts] = id.split('/');
    const filename = filenameParts.join('/');
    
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    
    const filePath = path.join(getCategoryPath(category), filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    const content = await fs.readFile(filePath, 'utf8');
    const stats = await fs.stat(filePath);
    
    res.json({
      id,
      filename,
      category,
      content,
      size: stats.size,
      createdAt: stats.birthtime,
      modifiedAt: stats.mtime
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update document
app.put('/api/documents/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { content, tags } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: 'content is required' });
    }
    
    const [category, ...filenameParts] = id.split('/');
    const filename = filenameParts.join('/');
    
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    
    const filePath = path.join(getCategoryPath(category), filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    await fs.writeFile(filePath, content, 'utf8');
    const stats = await fs.stat(filePath);
    
    res.json({
      success: true,
      document: {
        id,
        filename,
        category,
        tags: tags || [],
        size: stats.size,
        modifiedAt: stats.mtime
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete document
app.delete('/api/documents/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const [category, ...filenameParts] = id.split('/');
    const filename = filenameParts.join('/');
    
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    
    const filePath = path.join(getCategoryPath(category), filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    await fs.unlink(filePath);
    
    res.json({ success: true, id, message: 'Document deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Search documents
app.get('/api/documents/search', authenticate, async (req, res) => {
  try {
    const { q, category, limit = 20 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query (q) is required' });
    }
    
    const searchCategories = category ? [category] : CATEGORIES;
    const results = [];
    
    for (const cat of searchCategories) {
      if (!CATEGORIES.includes(cat)) continue;
      
      const categoryPath = getCategoryPath(cat);
      if (!fs.existsSync(categoryPath)) continue;
      
      const files = await fs.readdir(categoryPath);
      
      for (const file of files) {
        if (file === '.gitkeep') continue;
        
        const filePath = path.join(categoryPath, file);
        const content = await fs.readFile(filePath, 'utf8');
        
        if (content.toLowerCase().includes(q.toLowerCase())) {
          results.push({
            id: `${cat}/${file}`,
            filename: file,
            category: cat,
            preview: content.substring(0, 300) + (content.length > 300 ? '...' : ''),
            matchCount: (content.toLowerCase().match(new RegExp(q.toLowerCase(), 'g')) || []).length
          });
        }
        
        if (results.length >= parseInt(limit)) break;
      }
      
      if (results.length >= parseInt(limit)) break;
    }
    
    res.json({
      query: q,
      results,
      total: results.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get document info
app.get('/api/documents/:id/info', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const [category, ...filenameParts] = id.split('/');
    const filename = filenameParts.join('/');
    
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    
    const filePath = path.join(getCategoryPath(category), filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    const stats = await fs.stat(filePath);
    
    res.json({
      id,
      filename,
      category,
      size: stats.size,
      createdAt: stats.birthtime,
      modifiedAt: stats.mtime,
      path: filePath
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Cloud Knowledge Base API Server running on port ${PORT}`);
  console.log(`API URL: http://localhost:${PORT}/api`);
  console.log(`Knowledge base path: ${KNOWLEDGE_BASE_PATH}`);
  console.log(`API Key: ${API_KEY ? 'Configured' : 'Not set (development mode)'}`);
});
