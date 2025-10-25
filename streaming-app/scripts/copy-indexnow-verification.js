#!/usr/bin/env node

/**
 * Copy IndexNow Verification File Script
 *
 * This script ensures the IndexNow verification file is copied to the build directory
 * after each build process, ensuring the verification file is always available
 * for search engine validation.
 */

const fs = require('fs');
const path = require('path');

// Configuration
const INDEXNOW_API_KEY = '439526c0c5cf4f589430c61f4854a4b5';
const SOURCE_FILE = path.join(__dirname, '../public', `${INDEXNOW_API_KEY}.txt`);
const BUILD_DIR = path.join(__dirname, '../build');

function copyIndexNowVerification() {
  console.log('🔍 Setting up IndexNow verification file...');

  // Check if source verification file exists
  if (!fs.existsSync(SOURCE_FILE)) {
    console.warn(`⚠️  IndexNow verification file not found: ${SOURCE_FILE}`);
    console.log('Creating verification file...');

    // Create the verification file if it doesn't exist
    try {
      fs.writeFileSync(SOURCE_FILE, INDEXNOW_API_KEY, 'utf8');
      console.log('✅ IndexNow verification file created successfully');
    } catch (error) {
      console.error('❌ Failed to create IndexNow verification file:', error.message);
      return false;
    }
  }

  // Create build directory if it doesn't exist
  if (!fs.existsSync(BUILD_DIR)) {
    try {
      fs.mkdirSync(BUILD_DIR, { recursive: true });
      console.log('📁 Build directory created');
    } catch (error) {
      console.error('❌ Failed to create build directory:', error.message);
      return false;
    }
  }

  // Copy verification file to build directory
  const targetFile = path.join(BUILD_DIR, `${INDEXNOW_API_KEY}.txt`);

  try {
    fs.copyFileSync(SOURCE_FILE, targetFile);
    console.log('✅ IndexNow verification file copied to build directory');
    console.log(`📍 Verification file available at: /${INDEXNOW_API_KEY}.txt`);
    return true;
  } catch (error) {
    console.error('❌ Failed to copy IndexNow verification file:', error.message);
    return false;
  }
}

function createRobotsTxtWithIndexNow() {
  const robotsTxtPath = path.join(BUILD_DIR, 'robots.txt');

  const robotsContent = `# MonsterMunchers Robots.txt
# Allow all search engines to crawl the site
User-agent: *
Allow: /

# Block AI crawlers and scrapers
User-agent: ChatGPT-User
Disallow: /
User-agent: GPTBot
Disallow: /
User-agent: CCBot
Disallow: /
User-agent: anthropic-ai
Disallow: /
User-agent: Claude-Web
Disallow: /

# Block admin areas
User-agent: *
Disallow: /admin/
Disallow: /api/
Disallow: /private/

# Allow important pages
User-agent: *
Allow: /movies/
Allow: /series/
Allow: /genre/
Allow: /collections/

# Sitemap location
Sitemap: https://monstermunchers.club/sitemap.xml

# IndexNow verification
# Search engines can verify ownership via: https://monstermunchers.club/439526c0c5cf4f589430c61f4854a4b5.txt
`;

  try {
    fs.writeFileSync(robotsTxtPath, robotsContent, 'utf8');
    console.log('✅ robots.txt updated with IndexNow information');
    return true;
  } catch (error) {
    console.error('❌ Failed to create robots.txt:', error.message);
    return false;
  }
}

function generateIndexNowInfo() {
  const infoPath = path.join(BUILD_DIR, 'indexnow-info.json');

  const info = {
    apiKey: INDEXNOW_API_KEY,
    verificationUrl: `https://monstermunchers.club/${INDEXNOW_API_KEY}.txt`,
    apiUrl: 'https://api.indexnow.org/indexnow',
    host: 'monstermunchers.club',
    lastUpdated: new Date().toISOString(),
    documentation: 'https://www.bing.com/webmasters/help/indexnow'
  };

  try {
    fs.writeFileSync(infoPath, JSON.stringify(info, null, 2), 'utf8');
    console.log('✅ IndexNow info file created for debugging');
    return true;
  } catch (error) {
    console.error('❌ Failed to create IndexNow info file:', error.message);
    return false;
  }
}

// Main execution
function main() {
  console.log('🚀 Starting IndexNow verification setup...');

  let success = true;

  success &= copyIndexNowVerification();
  success &= createRobotsTxtWithIndexNow();
  success &= generateIndexNowInfo();

  if (success) {
    console.log('🎉 IndexNow verification setup completed successfully!');
    console.log('');
    console.log('📋 Summary:');
    console.log(`  ✓ Verification file: /${INDEXNOW_API_KEY}.txt`);
    console.log('  ✓ Updated robots.txt');
    console.log('  ✓ Created debugging info');
    console.log('');
    console.log('🔗 Verify at: https://www.bing.com/webmasters/tools/indexnow');
  } else {
    console.error('💥 IndexNow verification setup failed!');
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = {
  copyIndexNowVerification,
  createRobotsTxtWithIndexNow,
  generateIndexNowInfo
};