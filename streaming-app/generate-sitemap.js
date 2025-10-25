/**
 * Comprehensive Sitemap Generator for MonsterMunchers
 * Generates 3000+ URLs from TMDB API
 * Run with: node generate-sitemap.js
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const SITE_URL = 'https://monstermunchers.club';
const TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// Static pages
const staticPages = [
  { url: '/', changefreq: 'daily', priority: 1.0 },
  { url: '/films', changefreq: 'daily', priority: 0.9 },
  { url: '/series', changefreq: 'daily', priority: 0.9 },
  { url: '/anime', changefreq: 'weekly', priority: 0.8 },
  { url: '/blog', changefreq: 'weekly', priority: 0.8 },
  { url: '/search', changefreq: 'weekly', priority: 0.7 },
  { url: '/watchlist', changefreq: 'weekly', priority: 0.6 },
  { url: '/ai-chatbot', changefreq: 'weekly', priority: 0.6 },
  { url: '/about', changefreq: 'monthly', priority: 0.7 },
  { url: '/help', changefreq: 'weekly', priority: 0.6 },
  { url: '/contact', changefreq: 'monthly', priority: 0.5 },
  { url: '/terms', changefreq: 'monthly', priority: 0.3 },
  { url: '/privacy', changefreq: 'monthly', priority: 0.3 },
  { url: '/cookie-policy', changefreq: 'monthly', priority: 0.3 },
  { url: '/disclaimer', changefreq: 'monthly', priority: 0.3 },
  { url: '/dmca', changefreq: 'monthly', priority: 0.3 },
];

// Helper function to make TMDB API requests
function fetchTMDB(endpoint) {
  return new Promise((resolve, reject) => {
    https.get(`${TMDB_BASE_URL}${endpoint}&api_key=${TMDB_API_KEY}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (error) {
          reject(error);
        }
      });
    }).on('error', reject);
  });
}

// Create slug from title
function createSlug(title) {
  if (!title) return 'untitled';
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim() || 'untitled';
}

// Fetch movies with pagination
async function fetchMovies(pages = 25) {
  console.log('📽️  Fetching popular movies...');
  const movies = new Set();
  
  // Popular movies
  for (let page = 1; page <= pages; page++) {
    try {
      const data = await fetchTMDB(`/movie/popular?page=${page}`);
      data.results?.forEach(movie => {
        if (movie.id && movie.title) {
          const slug = createSlug(movie.title);
          movies.add(JSON.stringify({ id: movie.id, title: movie.title, slug }));
        }
      });
    } catch (error) {
      console.warn(`⚠️  Failed to fetch movies page ${page}`);
    }
  }
  
  console.log(`✅ Fetched ${movies.size} popular movies`);
  
  // Top rated movies
  console.log('⭐ Fetching top rated movies...');
  for (let page = 1; page <= 20; page++) {
    try {
      const data = await fetchTMDB(`/movie/top_rated?page=${page}`);
      data.results?.forEach(movie => {
        if (movie.id && movie.title) {
          const slug = createSlug(movie.title);
          movies.add(JSON.stringify({ id: movie.id, title: movie.title, slug }));
        }
      });
    } catch (error) {
      console.warn(`⚠️  Failed to fetch top rated movies page ${page}`);
    }
  }
  
  console.log(`✅ Fetched ${movies.size} top rated movies`);
  
  // Upcoming movies
  console.log('🆕 Fetching upcoming movies...');
  for (let page = 1; page <= 10; page++) {
    try {
      const data = await fetchTMDB(`/movie/upcoming?page=${page}`);
      data.results?.forEach(movie => {
        if (movie.id && movie.title) {
          const slug = createSlug(movie.title);
          movies.add(JSON.stringify({ id: movie.id, title: movie.title, slug }));
        }
      });
    } catch (error) {
      console.warn(`⚠️  Failed to fetch upcoming movies page ${page}`);
    }
  }
  
  console.log(`✅ Fetched ${movies.size} upcoming movies`);
  
  return Array.from(movies).map(m => JSON.parse(m));
}

// Fetch TV series with pagination
async function fetchSeries(pages = 25) {
  console.log('📺 Fetching popular TV series...');
  const series = new Set();
  
  // Popular series
  for (let page = 1; page <= pages; page++) {
    try {
      const data = await fetchTMDB(`/tv/popular?page=${page}`);
      data.results?.forEach(show => {
        if (show.id && show.name) {
          const slug = createSlug(show.name);
          series.add(JSON.stringify({ id: show.id, title: show.name, slug }));
        }
      });
    } catch (error) {
      console.warn(`⚠️  Failed to fetch series page ${page}`);
    }
  }
  
  console.log(`✅ Fetched ${series.size} popular series`);
  
  // Top rated series
  console.log('⭐ Fetching top rated TV series...');
  for (let page = 1; page <= 15; page++) {
    try {
      const data = await fetchTMDB(`/tv/top_rated?page=${page}`);
      data.results?.forEach(show => {
        if (show.id && show.name) {
          const slug = createSlug(show.name);
          series.add(JSON.stringify({ id: show.id, title: show.name, slug }));
        }
      });
    } catch (error) {
      console.warn(`⚠️  Failed to fetch top rated series page ${page}`);
    }
  }
  
  console.log(`✅ Fetched ${series.size} top rated series`);
  
  return Array.from(series).map(s => JSON.parse(s));
}

// Fetch anime (TV shows with anime genre - 16)
async function fetchAnime(pages = 20) {
  console.log('🎌 Fetching anime...');
  const anime = new Set();
  
  for (let page = 1; page <= pages; page++) {
    try {
      const data = await fetchTMDB(`/discover/tv?with_genres=16&sort_by=popularity.desc&page=${page}`);
      data.results?.forEach(show => {
        if (show.id && show.name) {
          const slug = createSlug(show.name);
          anime.add(JSON.stringify({ id: show.id, title: show.name, slug }));
        }
      });
    } catch (error) {
      console.warn(`⚠️  Failed to fetch anime page ${page}`);
    }
  }
  
  console.log(`✅ Fetched ${anime.size} anime titles`);
  
  return Array.from(anime).map(a => JSON.parse(a));
}

// Fetch trending content
async function fetchTrending() {
  console.log('🔥 Fetching trending content...');
  const trending = new Set();
  
  try {
    // Trending movies
    const movies = await fetchTMDB(`/trending/movie/week?`);
    movies.results?.forEach(movie => {
      if (movie.id && movie.title) {
        const slug = createSlug(movie.title);
        trending.add(JSON.stringify({ id: movie.id, title: movie.title, slug, type: 'movie' }));
      }
    });
    
    // Trending TV
    const tv = await fetchTMDB(`/trending/tv/week?`);
    tv.results?.forEach(show => {
      if (show.id && show.name) {
        const slug = createSlug(show.name);
        trending.add(JSON.stringify({ id: show.id, title: show.name, slug, type: 'tv' }));
      }
    });
  } catch (error) {
    console.warn('⚠️  Failed to fetch trending content');
  }
  
  console.log(`✅ Fetched ${trending.size} trending items`);
  
  return Array.from(trending).map(t => JSON.parse(t));
}

// Generate sitemap XML
function generateSitemap(movies, series, anime, trending, blogPosts = []) {
  const today = new Date().toISOString().split('T')[0];
  
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">

  <!-- Static Pages -->
`;

  // Add static pages
  staticPages.forEach(page => {
    xml += `  <url>
    <loc>${SITE_URL}${page.url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>
`;
  });

  xml += `\n  <!-- Movies -->\n`;
  
  // Add movies
  movies.forEach(movie => {
    xml += `  <url>
    <loc>${SITE_URL}/movie/${movie.id}-${movie.slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
  });

  xml += `\n  <!-- TV Series -->\n`;
  
  // Add series
  series.forEach(show => {
    xml += `  <url>
    <loc>${SITE_URL}/series/${show.id}-${show.slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
  });

  xml += `\n  <!-- Anime -->\n`;
  
  // Add anime
  anime.forEach(show => {
    xml += `  <url>
    <loc>${SITE_URL}/series/${show.id}-${show.slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
`;
  });

  xml += `\n  <!-- Blog Posts -->\n`;
  
  // Add blog posts
  blogPosts.forEach(post => {
    xml += `  <url>
    <loc>${SITE_URL}/blog/${post.slug}</loc>
    <lastmod>${post.date || today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
`;
  });

  xml += `\n</urlset>`;

  return xml;
}

// Fetch blog posts
async function fetchBlogPosts() {
  console.log('📝 Loading blog posts...');
  try {
    const blogIndex = require('./public/blog/index.json');
    const posts = blogIndex.posts || [];
    console.log(`✅ Loaded ${posts.length} blog posts`);
    return posts;
  } catch (error) {
    console.warn('⚠️  No blog posts found');
    return [];
  }
}

// Main execution
async function main() {
  console.log('🚀 Generating dynamic sitemap with 3000+ entries...\n');
  
  try {
    // Fetch all content in parallel for speed
    const [movies, series, anime, trending, blogPosts] = await Promise.all([
      fetchMovies(45),    // ~1300 movies (popular + top rated + upcoming)
      fetchSeries(45),    // ~1300 series (popular + top rated)
      fetchAnime(35),     // ~700 anime
      fetchTrending(),    // ~40 trending
      fetchBlogPosts(),   // Blog posts
    ]);
    
    // Remove duplicates across categories
    const uniqueMovies = movies.filter((movie, index, self) =>
      index === self.findIndex((m) => m.id === movie.id)
    );
    
    const uniqueSeries = series.filter((show, index, self) =>
      index === self.findIndex((s) => s.id === show.id)
    );
    
    const uniqueAnime = anime.filter((show, index, self) =>
      index === self.findIndex((a) => a.id === show.id)
    );
    
    // Generate sitemap
    const sitemap = generateSitemap(uniqueMovies, uniqueSeries, uniqueAnime, trending, blogPosts);
    
    // Write to file
    const outputPath = path.join(__dirname, 'public', 'sitemap.xml');
    fs.writeFileSync(outputPath, sitemap, 'utf8');
    
    // Stats
    console.log('\n📊 Total unique entries:');
    console.log(`   Movies: ${uniqueMovies.length}`);
    console.log(`   Series: ${uniqueSeries.length}`);
    console.log(`   Anime: ${uniqueAnime.length}`);
    console.log(`   Blog Posts: ${blogPosts.length}`);
    console.log(`   Static: ${staticPages.length}`);
    console.log(`   TOTAL:  ${uniqueMovies.length + uniqueSeries.length + uniqueAnime.length + blogPosts.length + staticPages.length} URLs`);
    
    console.log('\n✅ Sitemap generated successfully!');
    console.log(`📄 Location: ${outputPath}`);
    console.log(`🌐 URL: ${SITE_URL}/sitemap.xml`);
    
    console.log('\n🎯 Next steps:');
    console.log('   1. Build your app: npm run build');
    console.log('   2. Deploy to server');
    console.log('   3. Submit to Google Search Console: https://search.google.com/search-console');
    console.log('   4. Verify sitemap: https://monstermunchers.club/sitemap.xml\n');
    
  } catch (error) {
    console.error('❌ Error generating sitemap:', error.message);
    process.exit(1);
  }
}

main();
