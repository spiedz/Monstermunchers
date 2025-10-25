/**
 * Blog Service
 * Manages blog posts - loads markdown files and parses metadata
 */

export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  author: string;
  category: string;
  tags: string[];
  excerpt: string;
  featuredImage: string;
  content: string;
  readingTime: number; // minutes
}

export interface BlogMetadata {
  slug: string;
  title: string;
  date: string;
  author: string;
  category: string;
  tags: string[];
  excerpt: string;
  featuredImage: string;
}

class BlogService {
  private posts: BlogMetadata[] = [];
  private postsLoaded: boolean = false;

  /**
   * Load all blog posts metadata
   */
  async loadPosts(): Promise<BlogMetadata[]> {
    if (this.postsLoaded) {
      return this.posts;
    }

    try {
      // Load the blog index (metadata file)
      const response = await fetch('/blog/index.json');
      if (!response.ok) {
        console.warn('Blog index not found');
        return [];
      }

      const data = await response.json();
      this.posts = data.posts || [];
      this.postsLoaded = true;

      // Sort by date (newest first)
      this.posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      return this.posts;
    } catch (error) {
      console.error('Failed to load blog posts:', error);
      return [];
    }
  }

  /**
   * Get all posts
   */
  async getAllPosts(): Promise<BlogMetadata[]> {
    if (!this.postsLoaded) {
      await this.loadPosts();
    }
    return this.posts;
  }

  /**
   * Get a single post by slug
   */
  async getPost(slug: string): Promise<BlogPost | null> {
    try {
      console.log(`🔍 Loading blog post from index: ${slug}`);
      
      // Load posts from index if not already loaded
      if (!this.postsLoaded) {
        await this.loadPosts();
      }

      // Find post in index (which now includes full content)
      const postData = this.posts.find(p => p.slug === slug);
      
      if (!postData || !(postData as any).content) {
        console.error(`❌ Post not found in index or missing content: ${slug}`);
        return null;
      }

      // Parse markdown from index content
      const markdown = (postData as any).content;
      console.log(`📄 Markdown loaded from index, length: ${markdown.length} characters`);
      
      const post = this.parseMarkdown(markdown, slug);
      console.log(`✅ Blog post parsed successfully:`, post.title);
      return post;
    } catch (error) {
      console.error(`❌ Failed to load blog post: ${slug}`, error);
      return null;
    }
  }

  /**
   * Parse markdown with frontmatter (browser-compatible)
   */
  private parseMarkdown(markdown: string, slug: string): BlogPost {
    // Simple frontmatter parser (browser-compatible, no Buffer needed)
    console.log(`🔍 Debug: Markdown starts with: "${markdown.substring(0, 100)}..."`);
    const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/;
    const match = markdown.match(frontmatterRegex);

    if (!match) {
      console.error(`❌ Debug: No frontmatter match found. First 200 chars: "${markdown.substring(0, 200)}"`);
      throw new Error('Invalid markdown format - missing frontmatter');
    }

    const frontmatterText = match[1];
    const content = match[2];

    // Parse YAML frontmatter manually
    const data: any = {};
    const lines = frontmatterText.split('\n');
    let currentKey = '';
    let inArray = false;
    let arrayValues: string[] = [];

    for (const line of lines) {
      const trimmedLine = line.trim();
      
      if (!trimmedLine) continue;

      // Handle array continuation
      if (inArray) {
        if (trimmedLine.startsWith('-')) {
          const value = trimmedLine.substring(1).trim().replace(/^["']|["']$/g, '');
          arrayValues.push(value);
        } else if (trimmedLine.includes(':')) {
          // End of array, save it
          data[currentKey] = arrayValues;
          inArray = false;
          arrayValues = [];
          // Process new key-value pair
          const colonIndex = trimmedLine.indexOf(':');
          currentKey = trimmedLine.substring(0, colonIndex).trim();
          let value: any = trimmedLine.substring(colonIndex + 1).trim();
          value = value.replace(/^["']|["']$/g, ''); // Remove quotes
          data[currentKey] = value;
        }
        continue;
      }

      // Handle key-value pairs
      if (trimmedLine.includes(':')) {
        const colonIndex = trimmedLine.indexOf(':');
        currentKey = trimmedLine.substring(0, colonIndex).trim();
        let value: any = trimmedLine.substring(colonIndex + 1).trim();

        // Check if it's an array
        if (value.startsWith('[') && value.endsWith(']')) {
          // Inline array
          value = value
            .slice(1, -1)
            .split(',')
            .map((v: string) => v.trim().replace(/^["']|["']$/g, ''));
          data[currentKey] = value;
        } else if (!value || value === '') {
          // Empty value might indicate array on next lines
          inArray = true;
          arrayValues = [];
        } else {
          // Regular value
          value = value.replace(/^["']|["']$/g, ''); // Remove quotes
          data[currentKey] = value;
        }
      }
    }

    // Save last array if any
    if (inArray && arrayValues.length > 0) {
      data[currentKey] = arrayValues;
    }

    // Calculate reading time (average 200 words per minute)
    const wordCount = content.trim().split(/\s+/).length;
    const readingTime = Math.ceil(wordCount / 200);

    return {
      slug,
      title: data.title || 'Untitled',
      date: data.date || new Date().toISOString().split('T')[0],
      author: data.author || 'MonsterMunchers Team',
      category: data.category || 'Uncategorized',
      tags: Array.isArray(data.tags) ? data.tags : [],
      excerpt: data.excerpt || '',
      featuredImage: data.featuredImage || data.featured_image || '/blog/images/default.jpg',
      content: content.trim(),
      readingTime,
    };
  }

  /**
   * Get posts by category
   */
  async getPostsByCategory(category: string): Promise<BlogMetadata[]> {
    const posts = await this.getAllPosts();
    return posts.filter(post => post.category.toLowerCase() === category.toLowerCase());
  }

  /**
   * Get posts by tag
   */
  async getPostsByTag(tag: string): Promise<BlogMetadata[]> {
    const posts = await this.getAllPosts();
    return posts.filter(post => post.tags.some(t => t.toLowerCase() === tag.toLowerCase()));
  }

  /**
   * Search posts
   */
  async searchPosts(query: string): Promise<BlogMetadata[]> {
    const posts = await this.getAllPosts();
    const lowerQuery = query.toLowerCase();

    return posts.filter(post =>
      post.title.toLowerCase().includes(lowerQuery) ||
      post.excerpt.toLowerCase().includes(lowerQuery) ||
      post.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * Get all categories
   */
  async getCategories(): Promise<string[]> {
    const posts = await this.getAllPosts();
    const categories = new Set(posts.map(post => post.category));
    return Array.from(categories).sort();
  }

  /**
   * Get all tags
   */
  async getTags(): Promise<string[]> {
    const posts = await this.getAllPosts();
    const tags = new Set<string>();
    posts.forEach(post => post.tags.forEach(tag => tags.add(tag)));
    return Array.from(tags).sort();
  }

  /**
   * Get recent posts
   */
  async getRecentPosts(limit: number = 5): Promise<BlogMetadata[]> {
    const posts = await this.getAllPosts();
    return posts.slice(0, limit);
  }

  /**
   * Get related posts (by tags)
   */
  async getRelatedPosts(currentSlug: string, limit: number = 3): Promise<BlogMetadata[]> {
    const posts = await this.getAllPosts();
    const currentPost = posts.find(p => p.slug === currentSlug);

    if (!currentPost) {
      return posts.slice(0, limit);
    }

    // Find posts with matching tags
    const related = posts
      .filter(post => post.slug !== currentSlug)
      .map(post => {
        const matchingTags = post.tags.filter(tag =>
          currentPost.tags.includes(tag)
        ).length;
        return { post, score: matchingTags };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.post);

    // If not enough related posts, fill with recent posts
    if (related.length < limit) {
      const recentPosts = posts
        .filter(p => p.slug !== currentSlug && !related.includes(p))
        .slice(0, limit - related.length);
      return [...related, ...recentPosts];
    }

    return related;
  }
}

// Export singleton instance
export const blogService = new BlogService();


