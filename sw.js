// Service Worker - نظام مختبر جودة المشاريع
// الإصدار: 1.0

const CACHE_NAME = 'lab-quality-v602';
const STATIC_ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './icons/icon-192x192.png',
  './icons/icon-512x512.png'
];

// تثبيت Service Worker
self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(STATIC_ASSETS).catch(function(err) {
        console.log('تخطي بعض الملفات:', err);
      });
    })
  );
  console.log('✅ Service Worker تم تثبيته');
});

// تفعيل Service Worker
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
  console.log('✅ Service Worker مفعّل');
});

// استراتيجية الشبكة أولاً، ثم الكاش
self.addEventListener('fetch', function(event) {
  // تجاهل طلبات Supabase و CDN (تذهب للشبكة دائماً)
  const url = event.request.url;
  if (url.includes('supabase.co') || 
      url.includes('chatglm.cn') || 
      url.includes('cdn.jsdelivr') || 
      url.includes('cdnjs.cloudflare')) {
    return; // دع المتصفح يتعامل معها
  }

  // للملفات المحلية: الشبكة أولاً ثم الكاش
  event.respondWith(
    fetch(event.request)
      .then(function(response) {
        // نسخ الاستجابة للكاش
        if (response.status === 200 && event.request.method === 'GET') {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(function() {
        // لو فشلت الشبكة، استخدم الكاش
        return caches.match(event.request);
      })
  );
});
