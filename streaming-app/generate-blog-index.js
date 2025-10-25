/**
 * Blog Index Generator
 * Automatically generates index.json from markdown files in public/blog/posts/
 * Run this script after creating new blog posts: node generate-blog-index.js
 */

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');

const BLOG_POSTS_DIR = path.join(__dirname, 'public', 'blog', 'posts');
const BLOG_INDEX_PATH = path.join(__dirname, 'public', 'blog', 'index.json');

/**
 * Calculate reading time based on word count
 * @param {string} content - Markdown content
 * @returns {number} - Estimated reading time in minutes
 */
function calculateReadingTime(content) {
  const wordsPerMinute = 200;
  const words = content.trim().split(/\s+/).length;
  const readingTime = Math.ceil(words / wordsPerMinute);
  return readingTime;
}

/**
 * Generate blog index from markdown files
 */
function generateBlogIndex() {
  console.log('🚀 Generating blog index...\n');

  // Check if blog posts directory exists
  if (!fs.existsSync(BLOG_POSTS_DIR)) {
    console.error('❌ Blog posts directory not found:', BLOG_POSTS_DIR);
    process.exit(1);
  }

  // Read all markdown files
  const files = fs.readdirSync(BLOG_POSTS_DIR).filter(file => file.endsWith('.md'));

  if (files.length === 0) {
    console.warn('⚠️  No markdown files found in', BLOG_POSTS_DIR);
    process.exit(0);
  }

  console.log(`📄 Found ${files.length} blog post(s):\n`);

  const posts = [];

  // Process each markdown file
  files.forEach(file => {
    const filePath = path.join(BLOG_POSTS_DIR, file);
    const fileContent = fs.readFileSync(filePath, 'utf8');

    try {
      // Parse frontmatter
      const { data, content } = matter(fileContent);

      // Auto-generate slug from filename if not provided
      const slug = data.slug || path.basename(file, '.md');

      // Validate required fields (slug is now auto-generated)
      const requiredFields = ['title', 'date', 'author', 'category', 'tags', 'excerpt'];
      const missingFields = requiredFields.filter(field => !data[field]);

      if (missingFields.length > 0) {
        console.warn(`⚠️  ${file}: Missing required fields: ${missingFields.join(', ')}`);
        return;
      }

      // Calculate reading time
      const readingTime = calculateReadingTime(content);

      // Create post metadata with full markdown content
      const post = {
        slug: slug,
        title: data.title,
        date: data.date,
        author: data.author,
        category: data.category,
        tags: Array.isArray(data.tags) ? data.tags : [data.tags],
        excerpt: data.excerpt,
        featuredImage: data.featured_image || data.featuredImage || '/blog/images/default.jpg',
        readingTime: readingTime,
        content: fileContent // * Include full markdown for direct loading
      };

      posts.push(post);
      console.log(`✅ ${file}`);
      console.log(`   Title: ${post.title}`);
      console.log(`   Slug: ${post.slug}`);
      console.log(`   Date: ${post.date}`);
      console.log(`   Reading Time: ${readingTime} min\n`);

    } catch (error) {
      console.error(`❌ Error parsing ${file}:`, error.message);
    }
  });

  // Sort posts by date (newest first)
  posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Create index object
  const index = {
    posts: posts,
    generated: new Date().toISOString(),
    totalPosts: posts.length
  };

  // Write to index.json
  try {
    fs.writeFileSync(BLOG_INDEX_PATH, JSON.stringify(index, null, 2), 'utf8');
    console.log('✅ Blog index generated successfully!\n');
    console.log(`📄 Location: ${BLOG_INDEX_PATH}`);
    console.log(`📊 Total posts: ${posts.length}`);
    console.log(`🕒 Generated: ${new Date().toLocaleString()}\n`);

    // Show categories summary
    const categories = [...new Set(posts.map(p => p.category))];
    console.log('📂 Categories:');
    categories.forEach(cat => {
      const count = posts.filter(p => p.category === cat).length;
      console.log(`   - ${cat}: ${count} post(s)`);
    });

    console.log('\n🎯 Next steps:');
    console.log('   1. Review the generated index.json');
    console.log('   2. Build your app: npm run build');
    console.log('   3. Test locally: npm start');
    console.log('   4. Deploy to production\n');

  } catch (error) {
    console.error('❌ Failed to write index.json:', error.message);
    process.exit(1);
  }
}

// Run the generator
try {
  generateBlogIndex();
} catch (error) {
  console.error('❌ Fatal error:', error);
  process.exit(1);
}



