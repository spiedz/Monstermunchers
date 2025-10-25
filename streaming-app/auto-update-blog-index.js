#!/usr/bin/env node

/**
 * Auto-Update Blog Index
 * Watches for changes in blog posts and automatically regenerates index.json
 * Run once and leave it running in the background
 */

const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');

const BLOG_DIR = path.join(__dirname, 'public', 'blog', 'posts');
const INDEX_FILE = path.join(__dirname, 'public', 'blog', 'index.json');

// Parse YAML frontmatter from markdown
function parseFrontmatter(content) {
  const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/;
  const match = content.match(frontmatterRegex);
  
  if (!match) {
    return null;
  }

  const frontmatterText = match[1];
  const markdownContent = match[2];
  
  const data = {};
  const lines = frontmatterText.split('\n');
  let currentKey = '';
  let inArray = false;
  let arrayValues = [];

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;

    // Handle array continuation
    if (inArray) {
      if (trimmedLine.startsWith('-')) {
        const value = trimmedLine.substring(1).trim().replace(/^["']|["']$/g, '');
        arrayValues.push(value);
      } else if (trimmedLine.includes(':')) {
        data[currentKey] = arrayValues;
        inArray = false;
        arrayValues = [];
        
        const colonIndex = trimmedLine.indexOf(':');
        currentKey = trimmedLine.substring(0, colonIndex).trim();
        let value = trimmedLine.substring(colonIndex + 1).trim();
        value = value.replace(/^["']|["']$/g, '');
        data[currentKey] = value;
      }
      continue;
    }

    // Handle key-value pairs
    if (trimmedLine.includes(':')) {
      const colonIndex = trimmedLine.indexOf(':');
      currentKey = trimmedLine.substring(0, colonIndex).trim();
      let value = trimmedLine.substring(colonIndex + 1).trim();

      // Check if it's an array
      if (value.startsWith('[') && value.endsWith(']')) {
        value = value
          .slice(1, -1)
          .split(',')
          .map(v => v.trim().replace(/^["']|["']$/g, ''));
        data[currentKey] = value;
      } else if (!value || value === '') {
        inArray = true;
        arrayValues = [];
      } else {
        value = value.replace(/^["']|["']$/g, '');
        data[currentKey] = value;
      }
    }
  }

  // Handle last array
  if (inArray && arrayValues.length > 0) {
    data[currentKey] = arrayValues;
  }

  // Calculate reading time
  const wordCount = markdownContent.trim().split(/\s+/).length;
  const readingTime = Math.ceil(wordCount / 200);

  return {
    ...data,
    readingTime
  };
}

// Generate blog index
function generateBlogIndex() {
  console.log('🔄 Scanning blog posts...');
  
  if (!fs.existsSync(BLOG_DIR)) {
    console.error('❌ Blog posts directory not found:', BLOG_DIR);
    return;
  }

  const posts = [];
  const files = fs.readdirSync(BLOG_DIR).filter(file => file.endsWith('.md'));

  for (const file of files) {
    try {
      const filePath = path.join(BLOG_DIR, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      const metadata = parseFrontmatter(content);

      if (metadata) {
        const slug = path.basename(file, '.md');
        posts.push({
          slug,
          title: metadata.title || 'Untitled',
          date: metadata.date || new Date().toISOString().split('T')[0],
          author: metadata.author || 'MonsterMunchers Team',
          category: metadata.category || 'Uncategorized',
          tags: Array.isArray(metadata.tags) ? metadata.tags : [],
          excerpt: metadata.excerpt || '',
          featuredImage: metadata.featuredImage || metadata.featured_image || '/blog/images/default.jpg',
          readingTime: metadata.readingTime || 5,
          content: content // * Include full markdown content
        });
      }
    } catch (error) {
      console.error(`⚠️  Error processing ${file}:`, error.message);
    }
  }

  // Sort by date (newest first)
  posts.sort((a, b) => new Date(b.date) - new Date(a.date));

  // Write to index.json with "posts" wrapper for blog service compatibility
  const indexData = { posts: posts };
  fs.writeFileSync(INDEX_FILE, JSON.stringify(indexData, null, 2), 'utf-8');
  
  console.log(`✅ Blog index updated! Found ${posts.length} posts`);
  posts.forEach(post => {
    console.log(`   - ${post.title} (${post.date})`);
  });
}

// Watch for changes
function startWatching() {
  console.log('👀 Watching for blog post changes...');
  console.log(`📂 Directory: ${BLOG_DIR}`);
  console.log('');
  
  // Initial generation
  generateBlogIndex();
  console.log('');
  console.log('🎯 Auto-update is now active!');
  console.log('   - Edit any .md file in /public/blog/posts/');
  console.log('   - index.json will update automatically');
  console.log('   - Press Ctrl+C to stop');
  console.log('');

  // Watch for file changes
  const watcher = chokidar.watch(BLOG_DIR, {
    ignored: /(^|[\/\\])\../,
    persistent: true,
    ignoreInitial: true
  });

  watcher
    .on('add', filepath => {
      const filename = path.basename(filepath);
      console.log(`📝 New post detected: ${filename}`);
      generateBlogIndex();
      console.log('');
    })
    .on('change', filepath => {
      const filename = path.basename(filepath);
      console.log(`✏️  Post updated: ${filename}`);
      generateBlogIndex();
      console.log('');
    })
    .on('unlink', filepath => {
      const filename = path.basename(filepath);
      console.log(`🗑️  Post deleted: ${filename}`);
      generateBlogIndex();
      console.log('');
    })
    .on('error', error => {
      console.error('❌ Watcher error:', error);
    });
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n👋 Stopping blog index auto-update...');
  process.exit(0);
});

// Start watching
startWatching();

