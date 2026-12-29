/* (주)한성렌터카 자동차 임대차 계약서 — 앱 껍데기(HTML/아이콘)만 오프라인 캐시. 고객 데이터는 저장하지 않습니다.
   manifest.json 과 index.html 은 항상 네트워크 우선(no-cache)으로 받아 앱 이름·화면 업데이트가 바로 반영되게 합니다. */
const CACHE = 'hs-id-scanner-shell-v23';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

/* 앱 이름·화면 껍데기처럼 자주 바뀌는 파일은 네트워크 우선 */
function isNetworkFirst(req, url) {
  return req.mode === 'navigate' ||
    /\/$/.test(url.pathname) ||
    /\/index\.html$/.test(url.pathname) ||
    /\/manifest\.json$/.test(url.pathname);
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // CDN(엔진·엑셀 라이브러리)은 브라우저 기본 캐시 사용

  /* manifest.json · index.html · 앱 진입(/) 은 네트워크 우선 — 오프라인일 때만 캐시 사용 */
  if (isNetworkFirst(req, url)) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (res) {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          return /\/manifest\.json$/.test(url.pathname) ? caches.match('./manifest.json') : caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* 아이콘 등 나머지 껍데기 파일은 캐시 우선 */
  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
