/**
 * Blog Page
 * Display all blog posts with filtering, search, and pagination
 */

import React, { useState, useEffect } from 'react';
import { blogService, BlogMetadata } from '../services/blogService';
import BlogCard from '../components/BlogCard';
import SEO from '../components/SEO';

const BlogPage: React.FC = () => {
  const [posts, setPosts] = useState<BlogMetadata[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<BlogMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [categories, setCategories] = useState<string[]>([]);

  // Load posts and categories
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [loadedPosts, loadedCategories] = await Promise.all([
          blogService.getAllPosts(),
          blogService.getCategories(),
        ]);
        setPosts(loadedPosts);
        setFilteredPosts(loadedPosts);
        setCategories(loadedCategories);
      } catch (error) {
        console.error('Failed to load blog data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Filter posts based on search and category
  useEffect(() => {
    let filtered = [...posts];

    // Apply category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(post => post.category === selectedCategory);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(post =>
        post.title.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query) ||
        post.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    setFilteredPosts(filtered);
  }, [posts, searchQuery, selectedCategory]);

  return (
    <>
      <SEO
        title="Blog - Movie Reviews, Guides & Streaming Tips | MonsterMunchers"
        description="Discover movie recommendations, streaming guides, reviews, and entertainment tips on the MonsterMunchers blog. Your ultimate source for everything streaming."
        keywords="movie blog, streaming tips, tv show reviews, anime guides, korean drama, entertainment news"
      />

      <div className="min-h-screen bg-gradient-to-br from-dark to-dark-secondary py-8">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
              MonsterMunchers <span className="text-primary">Blog</span>
            </h1>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Your ultimate source for movie recommendations, streaming guides, reviews, and entertainment insights
            </p>
          </div>

          {/* Search & Filter Controls */}
          <div className="mb-8 space-y-4">
            {/* Search Bar */}
            <div className="relative max-w-2xl mx-auto">
              <input
                type="text"
                placeholder="Search posts by title, content, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-6 py-4 bg-dark-secondary border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all pl-14"
              />
              <svg className="w-6 h-6 text-gray-400 absolute left-5 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-5 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-6 py-2 rounded-full font-medium transition-all duration-300 ${
                  selectedCategory === 'all'
                    ? 'bg-primary text-white shadow-lg shadow-primary/50'
                    : 'bg-dark-secondary text-gray-400 hover:bg-dark-tertiary hover:text-white border border-white/10'
                }`}
              >
                All Posts
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-6 py-2 rounded-full font-medium transition-all duration-300 ${
                    selectedCategory === category
                      ? 'bg-primary text-white shadow-lg shadow-primary/50'
                      : 'bg-dark-secondary text-gray-400 hover:bg-dark-tertiary hover:text-white border border-white/10'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Results Count */}
          <div className="mb-6 text-center">
            <p className="text-gray-400">
              Showing <span className="text-white font-semibold">{filteredPosts.length}</span> {filteredPosts.length === 1 ? 'post' : 'posts'}
              {selectedCategory !== 'all' && <span> in <span className="text-primary">{selectedCategory}</span></span>}
              {searchQuery && <span> matching "<span className="text-primary">{searchQuery}</span>"</span>}
            </p>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-20">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
              <p className="text-gray-400">Loading blog posts...</p>
            </div>
          )}

          {/* No Results */}
          {!loading && filteredPosts.length === 0 && (
            <div className="text-center py-20">
              <div className="bg-dark-secondary rounded-2xl p-12 max-w-md mx-auto border border-white/10">
                <svg className="w-20 h-20 text-gray-600 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="text-2xl font-bold text-white mb-2">No posts found</h3>
                <p className="text-gray-400 mb-6">
                  {searchQuery ? 'Try adjusting your search or' : 'Try selecting a different category or'} check back soon for new content!
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="px-6 py-3 bg-primary hover:bg-primary/80 text-white font-semibold rounded-xl transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          )}

          {/* Blog Grid */}
          {!loading && filteredPosts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredPosts.map((post) => (
                <BlogCard key={post.slug} post={post} />
              ))}
            </div>
          )}

          {/* Call to Action */}
          {!loading && filteredPosts.length > 0 && (
            <div className="mt-16 text-center">
              <div className="bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl p-8 border border-primary/30">
                <h3 className="text-2xl font-bold text-white mb-3">Want More Content?</h3>
                <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
                  Check back regularly for new posts, or start exploring our extensive library of movies, TV shows, and anime!
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <a
                    href="/films"
                    className="px-6 py-3 bg-primary hover:bg-primary/80 text-white font-semibold rounded-xl transition-colors"
                  >
                    Browse Movies
                  </a>
                  <a
                    href="/series"
                    className="px-6 py-3 bg-secondary hover:bg-secondary/80 text-white font-semibold rounded-xl transition-colors"
                  >
                    Browse Series
                  </a>
                  <a
                    href="/anime"
                    className="px-6 py-3 bg-accent hover:bg-accent/80 text-white font-semibold rounded-xl transition-colors"
                  >
                    Browse Anime
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default BlogPage;

















