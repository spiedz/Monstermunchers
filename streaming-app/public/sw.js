/**
 * Service Worker for MonsterMunchers PWA
 * Provides offline functionality and caching
 */

const CACHE_NAME = 'monstermunchers-v1.1.0';
const STATIC_CACHE = 'monstermunchers-static-v1.1.0';
const DYNAMIC_CACHE = 'monstermunchers-dynamic-v1.1.0';
const API_CACHE = 'monstermunchers-api-v1.1.0';

// Files to cache immediately
const STATIC_FILES = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css',
  '/manifest.json',
  '/favicon.ico',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// API endpoints to cache
const API_ENDPOINTS = [
  '/api/movies',
  '/api/series',
  '/api/search'
];

// Install event - cache static files
self.addEventListener('install', (event) => {
  console.log('🔧 Service Worker installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('📦 Caching static files');
        return cache.addAll(STATIC_FILES);
      })
      .then(() => {
        console.log('✅ Static files cached successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('❌ Failed to cache static files:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('🚀 Service Worker activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && 
                cacheName !== DYNAMIC_CACHE && 
                cacheName !== API_CACHE) {
              console.log('🗑️ Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('✅ Service Worker activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache or network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Skip chrome-extension and other non-http requests
  if (!url.protocol.startsWith('http')) {
    return;
  }
  
  event.respondWith(
    handleRequest(request)
  );
});

async function handleRequest(request) {
  const url = new URL(request.url);
  
  try {
    // Skip Service Worker for external affiliate resources
    if (isExternalAffiliateResource(url)) {
      return await fetch(request);
    }
    
    // Strategy 0: Blog resources - Network First (always fresh content)
    if (isBlogResource(url)) {
      return await networkFirst(request, DYNAMIC_CACHE);
    }
    
    // Strategy 1: Static files - Cache First
    if (isStaticFile(url)) {
      return await cacheFirst(request, STATIC_CACHE);
    }
    
    // Strategy 2: API calls - Network First with Cache Fallback
    if (isApiCall(url)) {
      return await networkFirst(request, API_CACHE);
    }
    
    // Strategy 3: Images - Cache First with Network Fallback
    if (isImage(url)) {
      return await cacheFirst(request, DYNAMIC_CACHE);
    }
    
    // Strategy 4: Everything else - Network First
    return await networkFirst(request, DYNAMIC_CACHE);
    
  } catch (error) {
    console.error('❌ Fetch error:', error);
    
    // Fallback: try to serve from cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Ultimate fallback: offline page
    if (request.destination === 'document') {
      return await caches.match('/offline.html') || 
             new Response('Offline - Please check your connection', {
               status: 503,
               statusText: 'Service Unavailable'
             });
    }
    
    throw error;
  }
}

// Cache First Strategy
async function cacheFirst(request, cacheName) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }
  
  const networkResponse = await fetch(request);
  if (networkResponse.ok) {
    const cache = await caches.open(cacheName);
    cache.put(request, networkResponse.clone());
  }
  
  return networkResponse;
}

// Network First Strategy
async function networkFirst(request, cacheName) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    throw error;
  }
}

// Helper functions
function isStaticFile(url) {
  return url.pathname.startsWith('/static/') ||
         url.pathname.endsWith('.js') ||
         url.pathname.endsWith('.css') ||
         (url.pathname.endsWith('.json') && !url.pathname.startsWith('/blog/')) || // Exclude blog index
         url.pathname === '/' ||
         url.pathname === '/manifest.json';
}

function isApiCall(url) {
  return url.pathname.startsWith('/api/') ||
         url.hostname.includes('themoviedb.org') ||
         url.hostname.includes('api.imdbapi.dev');
}

function isImage(url) {
  return url.pathname.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i);
}

function isExternalAffiliateResource(url) {
  // Skip caching for external affiliate resources (they may block localhost)
  return url.hostname.includes('affiliates.purevpn.com') ||
         url.hostname.includes('affiliate');
}

function isBlogResource(url) {
  // Blog posts and related resources
  return url.pathname.startsWith('/blog/');
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('🔄 Background sync:', event.tag);
  
  if (event.tag === 'review-sync') {
    event.waitUntil(syncReviews());
  } else if (event.tag === 'analytics-sync') {
    event.waitUntil(syncAnalytics());
  }
});

async function syncReviews() {
  try {
    // Get pending reviews from IndexedDB
    const pendingReviews = await getPendingReviews();
    
    for (const review of pendingReviews) {
      try {
        await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(review)
        });
        
        // Remove from pending
        await removePendingReview(review.id);
        console.log('✅ Synced review:', review.id);
      } catch (error) {
        console.error('❌ Failed to sync review:', error);
      }
    }
  } catch (error) {
    console.error('❌ Review sync failed:', error);
  }
}

async function syncAnalytics() {
  try {
    // Get pending analytics from IndexedDB
    const pendingAnalytics = await getPendingAnalytics();
    
    for (const event of pendingAnalytics) {
      try {
        await fetch('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event)
        });
        
        // Remove from pending
        await removePendingAnalytics(event.id);
        console.log('✅ Synced analytics event:', event.id);
      } catch (error) {
        console.error('❌ Failed to sync analytics:', error);
      }
    }
  } catch (error) {
    console.error('❌ Analytics sync failed:', error);
  }
}

// Push notifications
self.addEventListener('push', (event) => {
  console.log('📱 Push notification received');
  
  const options = {
    body: event.data ? event.data.text() : 'New content available!',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [200, 100, 200],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: 'Explore',
        icon: '/icons/explore-96x96.png'
      },
      {
        action: 'close',
        title: 'Close',
        icon: '/icons/close-96x96.png'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification('MonsterMunchers', options)
  );
});

// Notification click
self.addEventListener('notificationclick', (event) => {
  console.log('🔔 Notification clicked:', event.action);
  
  event.notification.close();
  
  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Helper functions for IndexedDB operations
async function getPendingReviews() {
  // Implementation would use IndexedDB
  return [];
}

async function removePendingReview(id) {
  // Implementation would use IndexedDB
  return true;
}

async function getPendingAnalytics() {
  // Implementation would use IndexedDB
  return [];
}

async function removePendingAnalytics(id) {
  // Implementation would use IndexedDB
  return true;
}

