const CACHE_NAME = 'kai-x-cache-v8.1';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// 1. インストール処理：最新のファイルをキャッシュに保存
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        console.log('[Service Worker] Cache Opened (v8.1)');
        return cache.addAll(urlsToCache);
      })
  );
  // 新しいバージョンを即座に待機状態からアクティブにする
  self.skipWaiting();
});

// 2. アクティベート処理：古いキャッシュ（v8.0以前）を削除してクリーンアップ
self.addEventListener('activate', function(event) {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // 新しいサービスワーカーのコントロールを即座に開始
  self.clients.claim();
});

// 3. フェッチ処理：ネットワークファースト（繋がらない時はキャッシュから返す）
self.addEventListener('fetch', function(event) {
  // 拡張機能など、http/https以外のリクエストはスルー
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    fetch(event.request)
      .then(function(response) {
        // ネットワークから正常にデータが取れた場合は、キャッシュを最新に更新して返す
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        let responseToCache = response.clone();
        caches.open(CACHE_NAME)
          .then(function(cache) {
            cache.put(event.request, responseToCache);
          });
        return response;
      })
      .catch(function() {
        // オフライン（通信エラー）の場合はキャッシュから返す
        return caches.match(event.request);
      })
  );
});
