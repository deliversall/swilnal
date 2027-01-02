/* 쉴날 PWA 서비스 워커 — 간단 오프라인 지원 (버전을 올리면 새 빌드를 받아옵니다) */
const CACHE = 'gyodaekok-v0.9.0-79y1j3';
/* 빌드 시 vite 설정(precachePlugin)이 해시된 assets 목록을 채워 넣는다 */
const PRECACHE_ASSETS = ["./assets/PretendardVariable-CJuje-Rk.woff2","./assets/dist-D9AhH7QO.js","./assets/index-CN8gr-BV.css","./assets/index-LbOwV08z.js"];
/* v0.8.3 — 2단 보이스팩 + v0.9 쉐어(품앗이) 보이스 4개 = 22개 (메시지 8종×남/여 + 시스템 안내 6종 여성) — 오프라인 0초 재생 */
const VOICE_ASSETS = [
  './audio/voice/msg_chat_f.mp3',
  './audio/voice/msg_chat_m.mp3',
  './audio/voice/msg_yield_req_f.mp3',
  './audio/voice/msg_yield_req_m.mp3',
  './audio/voice/msg_yield_ok_f.mp3',
  './audio/voice/msg_yield_ok_m.mp3',
  './audio/voice/msg_swap_req_f.mp3',
  './audio/voice/msg_swap_req_m.mp3',
  './audio/voice/msg_swap_ok_f.mp3',
  './audio/voice/msg_swap_ok_m.mp3',
  './audio/voice/msg_swap_no_f.mp3',
  './audio/voice/msg_swap_no_m.mp3',
  './audio/voice/msg_share_req_f.mp3',
  './audio/voice/msg_share_req_m.mp3',
  './audio/voice/msg_share_ok_f.mp3',
  './audio/voice/msg_share_ok_m.mp3',
  './audio/voice/sys_submit.mp3',
  './audio/voice/sys_dup.mp3',
  './audio/voice/sys_done.mp3',
  './audio/voice/sys_prealert.mp3',
  './audio/voice/sys_notice.mp3',
  './audio/voice/sys_emergency.mp3',
];
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  ...VOICE_ASSETS,
  ...PRECACHE_ASSETS,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(CORE).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 페이지 이동: 네트워크 우선, 실패하면 캐시된 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreVary: true }).then((r) => r || caches.match('./', { ignoreVary: true }))),
    );
    return;
  }

  // 정적 자산: 캐시 우선 + 뒤에서 갱신 (stale-while-revalidate)
  event.respondWith(
    caches
      .match(req, { ignoreVary: true })
      .then((cached) => cached || caches.match(url.origin + url.pathname, { ignoreVary: true }))
      .then((cached) => {
        if (cached) {
          // 온라인이면 조용히 최신본으로 갱신
          fetch(req)
            .then((res) => {
              if (res && res.status === 200 && res.type === 'basic') {
                const copy = res.clone();
                caches.open(CACHE).then((c) => c.put(req, copy));
              }
            })
            .catch(() => undefined);
          return cached;
        }
        return fetch(req)
          .then((res) => {
            if (res && res.status === 200 && res.type === 'basic') {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(
            () =>
              new Response('오프라인 상태입니다. 한 번 열어 본 화면만 다시 열 수 있어요.', {
                status: 503,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
              }),
          );
      }),
  );
});
