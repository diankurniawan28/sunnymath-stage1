const CACHE_NAME = 'sunnymath-stage1-v23';
// Optional recordings must not block installation of the offline shell.
const extraVoice = [
  'buddy-ollie', 'buddy-pip', 'buddy-finn', 'buddy-bibi',
  'intro-hello', 'intro-name', 'intro-gender', 'intro-grade', 'intro-age', 'intro-ready',
  'core-hello-boy', 'core-hello-girl', 'core-hello-neutral',
  'test', 'daily', 'sticker', 'switch', 'done', 'q-word', 'q-blocks', 'q-tens',
  'q-ten', 'q-left', 'q-sides', 'q-solid', 'q-pattern', 'q-weight', 'q-length',
  'q-part', 'q-money', 'q-sound', 'q-rhyme', 'q-vocab', 'q-picture', 'q-sentence',
  'q-cat', 'q-bag', 'q-duck', 'q-living', 'q-plant', 'q-senses', 'q-material', 'q-volume'
].flatMap(key => [`${key}-id`, `${key}-en`]).concat(
  ['buddy','good','retry','combo','finish','accessory','q-count','q-missing','q-shape','q-clock','q-total'].map(k => `core-${k}-en`)
);
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './assets/icons.svg',
  './src/icons.js',
  './assets/characters/sunny-alpha.webp',
  './assets/characters/ollie-alpha.webp',
  './assets/characters/pip-alpha.webp',
  './assets/characters/finn-alpha.webp',
  './assets/characters/bibi-alpha.webp',
  ...['sunny', 'ollie', 'pip', 'finn', 'bibi'].flatMap(id =>
    ['blink', 'blinkhalf', 'talk', 'talkhalf', 'wave', 'wave2', 'happy'].map(frame => `./assets/characters/${id}-${frame}-alpha.webp`)
  ),
  './src/app.js',
  './src/intro.js',
  './src/lines.js',
  './src/audio.js',
  './src/family.js',
  './src/buddies.js',
  './src/components.js',
  './src/curriculum.js',
  './src/english.js',
  './src/i18n.js',
  './src/science.js',
  './src/storage.js',
  './src/voicepack.js',
  './src/voicepack-data.js',
  './assets/voice/chip-038cbb6b3f-en.mp3',
  './assets/voice/chip-038cbb6b3f-id.mp3',
  './assets/voice/chip-0bf6b3d208-en.mp3',
  './assets/voice/chip-0bf6b3d208-id.mp3',
  './assets/voice/chip-18b70cc3d2-en.mp3',
  './assets/voice/chip-18b70cc3d2-id.mp3',
  './assets/voice/chip-1c728833e5-en.mp3',
  './assets/voice/chip-1c728833e5-id.mp3',
  './assets/voice/chip-1cd96e1853-en.mp3',
  './assets/voice/chip-1cd96e1853-id.mp3',
  './assets/voice/chip-2cf3123780-en.mp3',
  './assets/voice/chip-2cf3123780-id.mp3',
  './assets/voice/chip-2d5d88ca58-en.mp3',
  './assets/voice/chip-2d5d88ca58-id.mp3',
  './assets/voice/chip-358b9678e2-en.mp3',
  './assets/voice/chip-358b9678e2-id.mp3',
  './assets/voice/chip-36680a12f6-en.mp3',
  './assets/voice/chip-36680a12f6-id.mp3',
  './assets/voice/chip-3e42164cb7-en.mp3',
  './assets/voice/chip-3e42164cb7-id.mp3',
  './assets/voice/chip-4c51b70f25-en.mp3',
  './assets/voice/chip-4c51b70f25-id.mp3',
  './assets/voice/chip-5a249b1d9e-en.mp3',
  './assets/voice/chip-5a249b1d9e-id.mp3',
  './assets/voice/chip-5b92f7f91a-en.mp3',
  './assets/voice/chip-5b92f7f91a-id.mp3',
  './assets/voice/chip-69a3ab3a4b-en.mp3',
  './assets/voice/chip-69a3ab3a4b-id.mp3',
  './assets/voice/chip-6b54956ad9-en.mp3',
  './assets/voice/chip-6b54956ad9-id.mp3',
  './assets/voice/chip-6ef50edd83-en.mp3',
  './assets/voice/chip-6ef50edd83-id.mp3',
  './assets/voice/chip-6f8f764c93-en.mp3',
  './assets/voice/chip-6f8f764c93-id.mp3',
  './assets/voice/chip-70ba42d052-en.mp3',
  './assets/voice/chip-70ba42d052-id.mp3',
  './assets/voice/chip-70c8f7ce82-en.mp3',
  './assets/voice/chip-70c8f7ce82-id.mp3',
  './assets/voice/chip-71054d160d-en.mp3',
  './assets/voice/chip-71054d160d-id.mp3',
  './assets/voice/chip-89b335822b-en.mp3',
  './assets/voice/chip-89b335822b-id.mp3',
  './assets/voice/chip-8dc379c032-en.mp3',
  './assets/voice/chip-8dc379c032-id.mp3',
  './assets/voice/chip-99d4ea82db-en.mp3',
  './assets/voice/chip-99d4ea82db-id.mp3',
  './assets/voice/chip-9a540d16c9-en.mp3',
  './assets/voice/chip-9a540d16c9-id.mp3',
  './assets/voice/chip-9f4108c07c-en.mp3',
  './assets/voice/chip-9f4108c07c-id.mp3',
  './assets/voice/chip-a4725223de-en.mp3',
  './assets/voice/chip-a4725223de-id.mp3',
  './assets/voice/chip-a86435e674-en.mp3',
  './assets/voice/chip-a86435e674-id.mp3',
  './assets/voice/chip-b175785d46-en.mp3',
  './assets/voice/chip-b175785d46-id.mp3',
  './assets/voice/chip-ba5a03190b-en.mp3',
  './assets/voice/chip-ba5a03190b-id.mp3',
  './assets/voice/chip-ba966bee07-en.mp3',
  './assets/voice/chip-ba966bee07-id.mp3',
  './assets/voice/chip-bd8ccb1f86-en.mp3',
  './assets/voice/chip-bd8ccb1f86-id.mp3',
  './assets/voice/chip-ddc8e92811-en.mp3',
  './assets/voice/chip-ddc8e92811-id.mp3',
  './assets/voice/chip-ebd1aaf5e8-en.mp3',
  './assets/voice/chip-ebd1aaf5e8-id.mp3',
  './assets/voice/clock-en-1-30.mp3',
  './assets/voice/clock-en-1.mp3',
  './assets/voice/clock-en-10-30.mp3',
  './assets/voice/clock-en-10.mp3',
  './assets/voice/clock-en-11-30.mp3',
  './assets/voice/clock-en-11.mp3',
  './assets/voice/clock-en-12-30.mp3',
  './assets/voice/clock-en-12.mp3',
  './assets/voice/clock-en-2-30.mp3',
  './assets/voice/clock-en-2.mp3',
  './assets/voice/clock-en-3-30.mp3',
  './assets/voice/clock-en-3.mp3',
  './assets/voice/clock-en-4-30.mp3',
  './assets/voice/clock-en-4.mp3',
  './assets/voice/clock-en-5-30.mp3',
  './assets/voice/clock-en-5.mp3',
  './assets/voice/clock-en-6-30.mp3',
  './assets/voice/clock-en-6.mp3',
  './assets/voice/clock-en-7-30.mp3',
  './assets/voice/clock-en-7.mp3',
  './assets/voice/clock-en-8-30.mp3',
  './assets/voice/clock-en-8.mp3',
  './assets/voice/clock-en-9-30.mp3',
  './assets/voice/clock-en-9.mp3',
  './assets/voice/clock-id-1-30.mp3',
  './assets/voice/clock-id-1.mp3',
  './assets/voice/clock-id-10-30.mp3',
  './assets/voice/clock-id-10.mp3',
  './assets/voice/clock-id-11-30.mp3',
  './assets/voice/clock-id-11.mp3',
  './assets/voice/clock-id-12-30.mp3',
  './assets/voice/clock-id-12.mp3',
  './assets/voice/clock-id-2-30.mp3',
  './assets/voice/clock-id-2.mp3',
  './assets/voice/clock-id-3-30.mp3',
  './assets/voice/clock-id-3.mp3',
  './assets/voice/clock-id-4-30.mp3',
  './assets/voice/clock-id-4.mp3',
  './assets/voice/clock-id-5-30.mp3',
  './assets/voice/clock-id-5.mp3',
  './assets/voice/clock-id-6-30.mp3',
  './assets/voice/clock-id-6.mp3',
  './assets/voice/clock-id-7-30.mp3',
  './assets/voice/clock-id-7.mp3',
  './assets/voice/clock-id-8-30.mp3',
  './assets/voice/clock-id-8.mp3',
  './assets/voice/clock-id-9-30.mp3',
  './assets/voice/clock-id-9.mp3',
  './assets/voice/core-accessory.mp3',
  './assets/voice/core-buddy.mp3',
  './assets/voice/core-combo.mp3',
  './assets/voice/core-finish.mp3',
  './assets/voice/core-good.mp3',
  './assets/voice/core-good2.mp3',
  './assets/voice/core-good3.mp3',
  './assets/voice/core-q-clock.mp3',
  './assets/voice/core-q-count.mp3',
  './assets/voice/core-q-missing.mp3',
  './assets/voice/core-q-shape.mp3',
  './assets/voice/core-q-total.mp3',
  './assets/voice/core-retry.mp3',
  './assets/voice/core-retry2.mp3',
  './assets/voice/lesson-addition-0-en.mp3',
  './assets/voice/lesson-addition-0-id.mp3',
  './assets/voice/lesson-addition-1-en.mp3',
  './assets/voice/lesson-addition-1-id.mp3',
  './assets/voice/lesson-addition-2-en.mp3',
  './assets/voice/lesson-addition-2-id.mp3',
  './assets/voice/lesson-barmodel-0-en.mp3',
  './assets/voice/lesson-barmodel-0-id.mp3',
  './assets/voice/lesson-barmodel-1-en.mp3',
  './assets/voice/lesson-barmodel-1-id.mp3',
  './assets/voice/lesson-barmodel-2-en.mp3',
  './assets/voice/lesson-barmodel-2-id.mp3',
  './assets/voice/lesson-counting-0-en.mp3',
  './assets/voice/lesson-counting-0-id.mp3',
  './assets/voice/lesson-counting-1-en.mp3',
  './assets/voice/lesson-counting-1-id.mp3',
  './assets/voice/lesson-counting-2-en.mp3',
  './assets/voice/lesson-counting-2-id.mp3',
  './assets/voice/lesson-living-0-en.mp3',
  './assets/voice/lesson-living-0-id.mp3',
  './assets/voice/lesson-living-1-en.mp3',
  './assets/voice/lesson-living-1-id.mp3',
  './assets/voice/lesson-materials-0-en.mp3',
  './assets/voice/lesson-materials-0-id.mp3',
  './assets/voice/lesson-measure-0-en.mp3',
  './assets/voice/lesson-measure-0-id.mp3',
  './assets/voice/lesson-measure-1-en.mp3',
  './assets/voice/lesson-measure-1-id.mp3',
  './assets/voice/lesson-phonics-0-en.mp3',
  './assets/voice/lesson-phonics-0-id.mp3',
  './assets/voice/lesson-phonics-1-en.mp3',
  './assets/voice/lesson-phonics-1-id.mp3',
  './assets/voice/lesson-placevalue-0-en.mp3',
  './assets/voice/lesson-placevalue-0-id.mp3',
  './assets/voice/lesson-placevalue-1-en.mp3',
  './assets/voice/lesson-placevalue-1-id.mp3',
  './assets/voice/lesson-senses-0-en.mp3',
  './assets/voice/lesson-senses-0-id.mp3',
  './assets/voice/lesson-sentences-0-en.mp3',
  './assets/voice/lesson-sentences-0-id.mp3',
  './assets/voice/lesson-shapes-0-en.mp3',
  './assets/voice/lesson-shapes-0-id.mp3',
  './assets/voice/lesson-shapes-1-en.mp3',
  './assets/voice/lesson-shapes-1-id.mp3',
  './assets/voice/lesson-subtraction-0-en.mp3',
  './assets/voice/lesson-subtraction-0-id.mp3',
  './assets/voice/lesson-subtraction-1-en.mp3',
  './assets/voice/lesson-subtraction-1-id.mp3',
  './assets/voice/lesson-vocab-0-en.mp3',
  './assets/voice/lesson-vocab-0-id.mp3',
  './assets/voice/listen-en.mp3',
  './assets/voice/listen-id.mp3',
  './assets/voice/num-en-0.mp3',
  './assets/voice/num-en-1.mp3',
  './assets/voice/num-en-10.mp3',
  './assets/voice/num-en-11.mp3',
  './assets/voice/num-en-12.mp3',
  './assets/voice/num-en-13.mp3',
  './assets/voice/num-en-14.mp3',
  './assets/voice/num-en-15.mp3',
  './assets/voice/num-en-16.mp3',
  './assets/voice/num-en-17.mp3',
  './assets/voice/num-en-18.mp3',
  './assets/voice/num-en-19.mp3',
  './assets/voice/num-en-2.mp3',
  './assets/voice/num-en-20.mp3',
  './assets/voice/num-en-3.mp3',
  './assets/voice/num-en-4.mp3',
  './assets/voice/num-en-5.mp3',
  './assets/voice/num-en-6.mp3',
  './assets/voice/num-en-7.mp3',
  './assets/voice/num-en-8.mp3',
  './assets/voice/num-en-9.mp3',
  './assets/voice/num-id-0.mp3',
  './assets/voice/num-id-1.mp3',
  './assets/voice/num-id-10.mp3',
  './assets/voice/num-id-11.mp3',
  './assets/voice/num-id-12.mp3',
  './assets/voice/num-id-13.mp3',
  './assets/voice/num-id-14.mp3',
  './assets/voice/num-id-15.mp3',
  './assets/voice/num-id-16.mp3',
  './assets/voice/num-id-17.mp3',
  './assets/voice/num-id-18.mp3',
  './assets/voice/num-id-19.mp3',
  './assets/voice/num-id-2.mp3',
  './assets/voice/num-id-20.mp3',
  './assets/voice/num-id-3.mp3',
  './assets/voice/num-id-4.mp3',
  './assets/voice/num-id-5.mp3',
  './assets/voice/num-id-6.mp3',
  './assets/voice/num-id-7.mp3',
  './assets/voice/num-id-8.mp3',
  './assets/voice/num-id-9.mp3',
  './assets/voice/topic-addition-en.mp3',
  './assets/voice/topic-addition-id.mp3',
  './assets/voice/topic-barmodel-en.mp3',
  './assets/voice/topic-barmodel-id.mp3',
  './assets/voice/topic-counting-en.mp3',
  './assets/voice/topic-counting-id.mp3',
  './assets/voice/topic-living-en.mp3',
  './assets/voice/topic-living-id.mp3',
  './assets/voice/topic-materials-en.mp3',
  './assets/voice/topic-materials-id.mp3',
  './assets/voice/topic-measure-en.mp3',
  './assets/voice/topic-measure-id.mp3',
  './assets/voice/topic-phonics-en.mp3',
  './assets/voice/topic-phonics-id.mp3',
  './assets/voice/topic-placevalue-en.mp3',
  './assets/voice/topic-placevalue-id.mp3',
  './assets/voice/topic-senses-en.mp3',
  './assets/voice/topic-senses-id.mp3',
  './assets/voice/topic-sentences-en.mp3',
  './assets/voice/topic-sentences-id.mp3',
  './assets/voice/topic-shapes-en.mp3',
  './assets/voice/topic-shapes-id.mp3',
  './assets/voice/topic-subtraction-en.mp3',
  './assets/voice/topic-subtraction-id.mp3',
  './assets/voice/topic-vocab-en.mp3',
  './assets/voice/topic-vocab-id.mp3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(ASSETS.map(url => new Request(url, {cache:'reload'})));
      await Promise.allSettled(extraVoice.map(key => cache.add(new Request(`./assets/voice/${key}.mp3`, {cache:'reload'}))));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('sunnymath-stage1-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const sameOrigin = url.origin === self.location.origin;
  // Dokumen & kode: network-first supaya perbaikan benar-benar sampai ke HP
  // yang sudah punya cache lama; cache hanya cadangan saat offline.
  const networkFirst = sameOrigin && (
    event.request.mode === 'navigate' ||
    ['document', 'script', 'style', 'worker'].includes(event.request.destination) ||
    /\.(?:html|js|css|json)$/.test(url.pathname)
  );
  if (networkFirst) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(async () =>
          (await caches.match(event.request)) ||
          (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())
        )
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => Response.error());
    })
  );
});
