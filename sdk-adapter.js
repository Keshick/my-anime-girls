/* =========================================================================
   sdk-adapter.js — единый адаптер платформенных SDK (паттерн «Адаптер / Мост»).

   Игра общается только с window.PlatformSDK и не знает, где запущена.
   Чтобы переключить платформу, измените PLATFORM ниже или откройте игру с
   параметром ?platform=local|vk|yandex|poki|crazygames.

   Все публичные методы возвращают Promise и никогда не бросают исключение:
   при любой ошибке игра продолжает работать в локальном режиме.
   ========================================================================= */
(function (global) {
  'use strict';

  /* ===== Конфигурация ===== */
  // 'local' | 'vk' | 'yandex' | 'poki' | 'crazygames' | 'auto'
  // Пример жёсткого выбора: const PLATFORM = 'vk';
  // 'auto' ищет window.vkBridge / window.YaGames / window.PokiSDK /
  // window.CrazyGames, VK launch-параметры и известный хост,
  // иначе включает 'local'.
  const PLATFORM = 'auto';

  const CONFIG = {
    storageKey: 'save',                 // ключ облачного сохранения
    localAdDurationMs: 1500,            // локальный симулятор рекламы
    adTimeoutMs: 90000,                 // страховка от «зависшей» рекламы
    adCheckTimeoutMs: 8000,             // ожидание ответа о доступности рекламы
    vkAdTimeoutMs: 30000,               // страховка от зависшего показа рекламы VK
    vkInitTimeoutMs: 10000,             // страховка от зависшего VKWebAppInit
    socialTimeoutMs: 30000,              // страховка от зависших окон «Поделиться» и «Пригласить»
    scriptTimeoutMs: 12000,             // ожидание загрузки SDK платформы
    purchasesKey: 'platformsdk_purchases',
    leaderboardPrefix: 'platformsdk_leaderboard_',
    debug: false,
    // Тестовый каталог для local и запасной каталог для площадок без
    // собственного списка товаров. id должны совпадать с data.js → DONATE.
    products: [
      { id: 'no_ads', title: 'No Ads', price: '49', priceValue: 49, currency: 'VK' }
    ],
    urls: {
      vk: 'https://unpkg.com/@vkontakte/vk-bridge/dist/browser.min.js',
      yandex: '/sdk.js',
      poki: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',
      crazygames: 'https://sdk.crazygames.com/crazygames-sdk-v3.js'
    },
    // Если основной CDN не ответил за cdnFallbackMs, пробуем зеркало.
    fallbackUrls: {
      vk: 'https://cdn.jsdelivr.net/npm/@vkontakte/vk-bridge/dist/browser.min.js'
    },
    cdnFallbackMs: 5000
  };

  const PLATFORMS = ['local', 'vk', 'yandex', 'poki', 'crazygames'];
  const GUEST = { isAuth: false, id: '', name: '', avatar: '' };

  /* ===== Внутреннее состояние ===== */
  let runtimePlatform = detectPlatform();
  let configuredPlatform = runtimePlatform;
  let initialized = false;
  let initPromise = null;
  let ysdk = null;
  let yandexPlayerPromise = null;
  let yandexPaymentsPromise = null;
  let yandexLeaderboardsPromise = null;
  let localAdPresenter = null;
  let pauseBegin = null;
  let pauseEnd = null;
  let pauseDepth = 0;
  let vkViewPaused = false;
  const scriptPromises = {};
  // Последний результат показа рекламы: игра отличает ручное закрытие
  // ролика от технической недоступности рекламы на устройстве.
  let lastRewardedOutcome = { rewarded: false, reason: 'idle' };

  /* ===== Утилиты ===== */
  function log() {
    if (!CONFIG.debug || !global.console) return;
    try {
      console.warn.apply(console, ['[PlatformSDK]'].concat(Array.prototype.slice.call(arguments)));
    } catch (error) { /* пусто */ }
  }

  function asObject(value) {
    return value && typeof value === 'object' ? value : {};
  }

  function guestPlayer() {
    return { isAuth: GUEST.isAuth, id: GUEST.id, name: GUEST.name, avatar: GUEST.avatar };
  }

  function normalizePlayer(value) {
    const source = asObject(value);
    return {
      isAuth: Boolean(source.isAuth),
      id: source.id == null ? '' : String(source.id),
      name: source.name == null ? '' : String(source.name),
      avatar: source.avatar == null ? '' : String(source.avatar)
    };
  }

  function normalizeLanguage(code) {
    const raw = String(code == null ? '' : code).trim().toLowerCase().replace('_', '-');
    const base = raw.split('-')[0];
    return /^[a-z]{2}$/.test(base) ? base : '';
  }

  function browserLanguage() {
    try {
      const list = Array.isArray(global.navigator.languages) && global.navigator.languages.length
        ? global.navigator.languages
        : [global.navigator.language || ''];
      for (let i = 0; i < list.length; i += 1) {
        const code = normalizeLanguage(list[i]);
        if (code) return code;
      }
    } catch (error) { /* пусто */ }
    return 'en';
  }

  function readJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function delay(ms) {
    return new Promise((resolve) => global.setTimeout(resolve, ms));
  }

  function safeAsync(fn, fallback) {
    return new Promise((resolve) => {
      let result;
      try {
        result = fn();
      } catch (error) {
        log('safe error', error);
        resolve(fallback);
        return;
      }
      Promise.resolve(result).then(
        (value) => resolve(value === undefined ? fallback : value),
        (error) => {
          log('async error', error);
          resolve(fallback);
        }
      );
    });
  }

  function vkSend(method, params) {
    return new Promise((resolve, reject) => {
      try {
        const bridge = global.vkBridge;
        if (!bridge || typeof bridge.send !== 'function') {
          reject(new Error('VK Bridge is not available'));
          return;
        }
        Promise.resolve(bridge.send(method, params)).then(resolve, reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  // VK Bridge может не ответить (нет рекламного инвентаря, AdBlock,
  // нестандартный клиент) — не позволяем вызову зависнуть навсегда.
  function vkSendWithTimeout(method, params, timeoutMs) {
    return new Promise((resolve, reject) => {
      let settled = false;
      let timer = 0;
      const finish = (handler, value) => {
        if (settled) return;
        settled = true;
        if (timer) global.clearTimeout(timer);
        handler(value);
      };
      timer = global.setTimeout(() => {
        finish(reject, new Error('VK Bridge timeout: ' + method));
      }, Number(timeoutMs) > 0 ? Number(timeoutMs) : CONFIG.adTimeoutMs);
      vkSend(method, params).then(
        (value) => finish(resolve, value),
        (error) => finish(reject, error)
      );
    });
  }

  // VK Bridge сообщает о сворачивании и возврате окна. На время скрытия
  // ставим игру на паузу, а после возврата возобновляем её.
  function subscribeVkLifecycle() {
    const bridge = global.vkBridge;
    if (!bridge || typeof bridge.subscribe !== 'function') return;

    try {
      bridge.subscribe((event) => {
        const detail = event && event.detail ? event.detail : {};
        const type = detail.type;
        if (type === 'VKWebAppViewHide') {
          if (vkViewPaused) return;
          vkViewPaused = true;
          if (typeof pauseBegin === 'function') {
            try { pauseBegin(); } catch (error) { log('vk pause begin', error); }
          }
        } else if (type === 'VKWebAppViewRestore') {
          if (!vkViewPaused) return;
          vkViewPaused = false;
          if (typeof pauseEnd === 'function') {
            try { pauseEnd(); } catch (error) { log('vk pause end', error); }
          }
        }
      });
    } catch (error) {
      log('vk subscribe', error);
    }
  }

  /* ===== Выбор и загрузка платформы ===== */
  function queryPlatform() {
    try {
      const search = String(global.location && global.location.search || '');
      const match = /[?&]platform=([^&]+)/i.exec(search);
      const value = match ? decodeURIComponent(match[1]).toLowerCase() : '';
      return PLATFORMS.indexOf(value) > -1 ? value : '';
    } catch (error) {
      return '';
    }
  }

  function hostPlatform() {
    try {
      const host = String(global.location && global.location.hostname || '').toLowerCase();
      if (!host) return '';
      if (/(^|\.)vk\.(com|ru)$/.test(host) || host.indexOf('vkplay') > -1) return 'vk';
      if (host.indexOf('yandex') > -1) return 'yandex';
      if (host.indexOf('poki') > -1) return 'poki';
      if (host.indexOf('crazygames') > -1) return 'crazygames';
    } catch (error) { /* пусто */ }
    return '';
  }

  function detectPlatform() {
    const forced = queryPlatform();
    if (forced) return forced;

    if (PLATFORM && PLATFORM !== 'auto' && PLATFORMS.indexOf(PLATFORM) > -1) return PLATFORM;
    if (global.PLATFORM_OVERRIDE && PLATFORMS.indexOf(global.PLATFORM_OVERRIDE) > -1) {
      return global.PLATFORM_OVERRIDE;
    }

    if (global.vkBridge && typeof global.vkBridge.send === 'function') return 'vk';
    if (global.YaGames) return 'yandex';
    if (global.PokiSDK) return 'poki';
    if (global.CrazyGames) return 'crazygames';

    // VK Mini Apps добавляет launch-параметры к адресу iframe, даже если
    // игра размещена на собственном домене.
    try {
      const search = String(global.location && global.location.search || '').toLowerCase();
      if (/[?&]vk_(app_id|user_id|platform|is_app_user|are_notifications_enabled)=/.test(search)) {
        return 'vk';
      }
      const referrer = String(global.document && global.document.referrer || '').toLowerCase();
      if (referrer.indexOf('vk.com/') > -1 || referrer.indexOf('vk.ru/') > -1 || referrer.indexOf('vkplay') > -1) return 'vk';
      if (referrer.indexOf('yandex') > -1) return 'yandex';
      if (referrer.indexOf('poki') > -1) return 'poki';
      if (referrer.indexOf('crazygames') > -1) return 'crazygames';
    } catch (error) { /* пусто */ }

    return hostPlatform() || 'local';
  }

  function scriptReady(platform) {
    if (platform === 'vk') return Boolean(global.vkBridge && typeof global.vkBridge.send === 'function');
    if (platform === 'yandex') return Boolean(global.YaGames);
    if (platform === 'poki') return Boolean(global.PokiSDK);
    if (platform === 'crazygames') return Boolean(global.CrazyGames && global.CrazyGames.SDK);
    return true;
  }

  function loadScriptOnce(url, platform, timeoutMs) {
    if (scriptReady(platform)) return Promise.resolve(true);
    if (scriptPromises[url]) return scriptPromises[url];

    scriptPromises[url] = new Promise((resolve) => {
      let settled = false;
      let timer = 0;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (timer) global.clearTimeout(timer);
        resolve(Boolean(ok) && scriptReady(platform));
      };

      try {
        const waitMs = Number(timeoutMs) > 0 ? Number(timeoutMs) : CONFIG.scriptTimeoutMs;
        // Ищем именно этот URL: резервное зеркало не должно ждать
        // зависший основной CDN.
        const selector = 'script[data-sdk-url="' + url + '"]';
        const existing = global.document && global.document.querySelector(selector);
        if (existing) {
          if (existing.dataset.loaded === '1' || scriptReady(platform)) {
            finish(true);
            return;
          }
          existing.addEventListener('load', () => {
            existing.dataset.loaded = '1';
            finish(true);
          });
          existing.addEventListener('error', () => finish(false));
          timer = global.setTimeout(() => finish(scriptReady(platform)), waitMs);
          return;
        }

        const script = global.document.createElement('script');
        script.src = url;
        script.async = true;
        script.dataset.platformSdk = platform;
        script.dataset.sdkUrl = url;
        script.addEventListener('load', () => {
          script.dataset.loaded = '1';
          finish(true);
        });
        script.addEventListener('error', () => finish(false));
        timer = global.setTimeout(() => finish(scriptReady(platform)), waitMs);
        (global.document.head || global.document.documentElement).appendChild(script);
      } catch (error) {
        finish(false);
      }
    });

    return scriptPromises[url];
  }

  async function ensurePlatformLoaded(platform) {
    if (platform === 'local') return true;
    if (scriptReady(platform)) return true;
    const primaryUrl = CONFIG.urls[platform];
    if (!primaryUrl) return false;

    const fallbackUrl = CONFIG.fallbackUrls && CONFIG.fallbackUrls[platform];
    if (!fallbackUrl) return loadScriptOnce(primaryUrl, platform);

    // Основной CDN получает 5 секунд. Если за это время SDK не появился,
    // параллельно подключаем резервное зеркало — игра не должна зависать.
    const primaryLoaded = await loadScriptOnce(primaryUrl, platform, CONFIG.cdnFallbackMs);
    if (primaryLoaded || scriptReady(platform)) return true;

    // Убираем зависший тег основного CDN, чтобы две копии SDK не выполнились.
    try {
      const stale = global.document && global.document.querySelector('script[data-sdk-url="' + primaryUrl + '"]');
      if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
    } catch (error) { /* пусто */ }

    log('primary CDN is unavailable, trying fallback:', fallbackUrl);
    return loadScriptOnce(fallbackUrl, platform);
  }

  /* ===== Пауза игры на время внешних окон ===== */
  function setPauseHandler(begin, end) {
    pauseBegin = typeof begin === 'function' ? begin : null;
    pauseEnd = typeof end === 'function' ? end : null;
  }

  async function withExternalPause(fn) {
    const shouldBegin = pauseDepth === 0 && typeof pauseBegin === 'function';
    pauseDepth += 1;
    if (shouldBegin) {
      try { pauseBegin(); } catch (error) { log('pause begin', error); }
    }
    try {
      return await fn();
    } finally {
      pauseDepth = Math.max(0, pauseDepth - 1);
      if (shouldBegin && pauseDepth === 0 && typeof pauseEnd === 'function') {
        try { pauseEnd(); } catch (error) { log('pause end', error); }
      }
    }
  }

  /* ===== Инициализация ===== */
  async function doInit() {
    if (initialized) return true;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      const target = detectPlatform();
      configuredPlatform = target;
      runtimePlatform = target;

      const loaded = await ensurePlatformLoaded(target);
      if (!loaded) {
        log('SDK is unavailable, switching to local mode:', target);
        runtimePlatform = 'local';
        initialized = true;
        return false;
      }

      try {
        if (runtimePlatform === 'vk') {
          await vkSendWithTimeout('VKWebAppInit', undefined, CONFIG.vkInitTimeoutMs);
          subscribeVkLifecycle();
        } else if (runtimePlatform === 'yandex') {
          if (!global.YaGames || typeof global.YaGames.init !== 'function') throw new Error('YaGames is unavailable');
          ysdk = await global.YaGames.init();
          if (!ysdk) throw new Error('YaGames.init() returned nothing');
        } else if (runtimePlatform === 'poki') {
          if (!global.PokiSDK) throw new Error('PokiSDK is unavailable');
          if (typeof global.PokiSDK.init === 'function') {
            await global.PokiSDK.init();
          }
        } else if (runtimePlatform === 'crazygames') {
          const sdk = global.CrazyGames && global.CrazyGames.SDK;
          if (!sdk) throw new Error('CrazyGames SDK is unavailable');
          if (typeof sdk.init === 'function') await sdk.init();
        }

        initialized = true;
        return true;
      } catch (error) {
        log('init failed, switching to local mode', error);
        runtimePlatform = 'local';
        initialized = true;
        return false;
      }
    })();

    return initPromise;
  }

  function init() {
    return safeAsync(doInit, false);
  }

  /* ===== Игрок и авторизация ===== */
  async function getYandexPlayerObject() {
    if (!ysdk || typeof ysdk.getPlayer !== 'function') return null;
    if (!yandexPlayerPromise) {
      yandexPlayerPromise = Promise.resolve(ysdk.getPlayer({ scopes: false })).catch(() => null);
    }
    const player = await yandexPlayerPromise;
    return player || null;
  }

  async function doGetPlayer() {
    await doInit();

    if (runtimePlatform === 'vk') {
      try {
        const info = await vkSend('VKWebAppGetUserInfo');
        if (!info || info.id === undefined || info.id === null) return guestPlayer();
        const name = [info.first_name, info.last_name].filter(Boolean).join(' ').trim();
        return normalizePlayer({
          isAuth: true,
          id: info.id,
          name: name,
          avatar: info.photo_200 || info.photo_100 || info.photo_50 || ''
        });
      } catch (error) {
        return guestPlayer();
      }
    }

    if (runtimePlatform === 'yandex') {
      try {
        const player = await getYandexPlayerObject();
        if (!player) return guestPlayer();
        let mode = 'lite';
        try {
          mode = typeof player.getMode === 'function' ? player.getMode() : 'lite';
        } catch (error) {
          mode = 'lite';
        }
        if (mode === 'lite') return guestPlayer();

        let name = '';
        let avatar = '';
        let id = '';
        try { name = typeof player.getName === 'function' ? (player.getName() || '') : ''; } catch (error) { name = ''; }
        try {
          avatar = typeof player.getPhoto === 'function' ? (player.getPhoto('small') || '') : '';
          if (!avatar && typeof player.getAvatarSrc === 'function') avatar = player.getAvatarSrc('small') || '';
        } catch (error) { avatar = ''; }
        try {
          id = typeof player.getUniqueID === 'function' ? (player.getUniqueID() || '') : '';
        } catch (error) { id = ''; }

        return normalizePlayer({ isAuth: true, id: id, name: name, avatar: avatar });
      } catch (error) {
        return guestPlayer();
      }
    }

    if (runtimePlatform === 'crazygames') {
      try {
        const sdk = global.CrazyGames && global.CrazyGames.SDK;
        const userApi = sdk && sdk.user;
        if (userApi && typeof userApi.getUser === 'function') {
          const user = await userApi.getUser();
          if (user) {
            return normalizePlayer({
              isAuth: true,
              id: user.id || user.userId || user.username || '',
              name: user.username || user.name || '',
              avatar: user.profilePictureUrl || user.avatar || ''
            });
          }
        }
      } catch (error) { /* гость */ }
    }

    return guestPlayer();
  }

  function getPlayer() {
    return safeAsync(doGetPlayer, guestPlayer());
  }

  async function doLogin() {
    await doInit();

    if (runtimePlatform === 'yandex' && ysdk && ysdk.auth && typeof ysdk.auth.openAuthDialog === 'function') {
      await withExternalPause(() => ysdk.auth.openAuthDialog());
      yandexPlayerPromise = null;
    } else if (runtimePlatform === 'crazygames') {
      const sdk = global.CrazyGames && global.CrazyGames.SDK;
      if (sdk && sdk.user && typeof sdk.user.showAuthPrompt === 'function') {
        await withExternalPause(() => sdk.user.showAuthPrompt());
      }
    }
    // VK Mini Apps не показывает отдельный диалог: игрок уже авторизован
    // во ВКонтакте, поэтому просто обновляем данные через VK Bridge.

    return doGetPlayer();
  }

  function login() {
    return safeAsync(doLogin, guestPlayer());
  }

  /* ===== Язык ===== */
  async function doGetLanguage() {
    await doInit();
    let code = '';

    if (runtimePlatform === 'vk') {
      try {
        const params = await vkSend('VKWebAppGetLaunchParams');
        code = params && (params.vk_language || params.language);
      } catch (error) { code = ''; }
    } else if (runtimePlatform === 'yandex') {
      try {
        code = ysdk && ysdk.environment && ysdk.environment.i18n && ysdk.environment.i18n.lang;
      } catch (error) { code = ''; }
    } else if (runtimePlatform === 'poki') {
      try {
        if (global.PokiSDK && typeof global.PokiSDK.getLanguage === 'function') {
          code = global.PokiSDK.getLanguage();
        }
      } catch (error) { code = ''; }
    } else if (runtimePlatform === 'crazygames') {
      try {
        const sdk = global.CrazyGames && global.CrazyGames.SDK;
        const info = sdk && sdk.user && sdk.user.systemInfo;
        code = info && (info.locale || info.language || info.countryCode);
      } catch (error) { code = ''; }
    }

    return normalizeLanguage(code) || browserLanguage();
  }

  function getLanguage() {
    return safeAsync(doGetLanguage, browserLanguage());
  }

  /* ===== Облачное сохранение ===== */
  function parseStoredJson(value) {
    if (typeof value !== 'string' || !value) return null;
    try {
      return JSON.parse(value);
    } catch (error) {
      return null;
    }
  }

  async function loadVkData() {
    const metaKey = CONFIG.storageKey + '__meta';
    try {
      const metaResponse = await vkSend('VKWebAppStorageGet', { keys: [metaKey] });
      const metaItem = (metaResponse && Array.isArray(metaResponse.keys) ? metaResponse.keys : [])
        .find((item) => item && item.key === metaKey);
      const meta = metaItem ? parseStoredJson(metaItem.value) : null;

      if (meta && Number(meta.chunks) > 0) {
        const keys = [];
        for (let i = 0; i < Number(meta.chunks); i += 1) keys.push(CONFIG.storageKey + '_' + i);
        const response = await vkSend('VKWebAppStorageGet', { keys: keys });
        const items = response && Array.isArray(response.keys) ? response.keys : [];
        const byKey = {};
        for (const item of items) if (item && item.key) byKey[item.key] = item.value;
        let joined = '';
        for (const key of keys) joined += byKey[key] || '';
        return parseStoredJson(joined);
      }

      // Совместимость со старым форматом: один ключ 'save'.
      const response = await vkSend('VKWebAppStorageGet', { keys: [CONFIG.storageKey] });
      const item = (response && Array.isArray(response.keys) ? response.keys : [])
        .find((entry) => entry && entry.key === CONFIG.storageKey);
      return item ? parseStoredJson(item.value) : null;
    } catch (error) {
      return null;
    }
  }

  async function saveVkData(payload) {
    let json;
    try {
      json = JSON.stringify(payload);
    } catch (error) {
      return false;
    }
    if (typeof json !== 'string') return false;

    const chunkSize = 3000; // VK ограничивает значение одного ключа 4096 символами.
    const chunks = [];
    for (let i = 0; i < json.length; i += chunkSize) chunks.push(json.slice(i, i + chunkSize));
    if (chunks.length === 0) chunks.push('');

    try {
      for (let i = 0; i < chunks.length; i += 1) {
        await vkSend('VKWebAppStorageSet', {
          key: CONFIG.storageKey + '_' + i,
          value: chunks[i]
        });
      }
      await vkSend('VKWebAppStorageSet', {
        key: CONFIG.storageKey + '__meta',
        value: JSON.stringify({ chunks: chunks.length, savedAt: Date.now() })
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async function doLoadData() {
    await doInit();
    if (runtimePlatform === 'vk') return loadVkData();

    if (runtimePlatform === 'yandex') {
      try {
        const player = await getYandexPlayerObject();
        if (!player || typeof player.getData !== 'function') return null;
        let mode = 'lite';
        try { mode = typeof player.getMode === 'function' ? player.getMode() : 'lite'; } catch (error) { mode = 'lite'; }
        if (mode === 'lite') return null;
        const data = await player.getData([CONFIG.storageKey]);
        return data && data[CONFIG.storageKey] ? data[CONFIG.storageKey] : null;
      } catch (error) {
        return null;
      }
    }

    return null;
  }

  function loadData() {
    return safeAsync(doLoadData, null);
  }

  async function doSaveData(payload) {
    await doInit();
    if (payload === undefined || payload === null) return false;
    if (runtimePlatform === 'vk') return saveVkData(payload);

    if (runtimePlatform === 'yandex') {
      try {
        const player = await getYandexPlayerObject();
        if (!player || typeof player.setData !== 'function') return false;
        let mode = 'lite';
        try { mode = typeof player.getMode === 'function' ? player.getMode() : 'lite'; } catch (error) { mode = 'lite'; }
        if (mode === 'lite') return false;
        await player.setData({ [CONFIG.storageKey]: payload }, true);
        return true;
      } catch (error) {
        return false;
      }
    }

    return false;
  }

  function saveData(payload) {
    return safeAsync(() => doSaveData(payload), false);
  }

  /* ===== Реклама ===== */
  function setLocalAdPresenter(presenter) {
    localAdPresenter = typeof presenter === 'function' ? presenter : null;
  }

  function setRewardedOutcome(rewarded, reason) {
    const ok = Boolean(rewarded);
    lastRewardedOutcome = {
      rewarded: ok,
      reason: reason || (ok ? 'ok' : 'closed')
    };
    return ok;
  }

  async function showLocalAdOverlay() {
    if (localAdPresenter) {
      try {
        await localAdPresenter();
        return true;
      } catch (error) {
        log('local ad presenter failed', error);
      }
    }

    let overlay = null;
    try { overlay = global.document && global.document.getElementById('ad-overlay'); } catch (error) { overlay = null; }
    if (overlay) overlay.hidden = false;

    await delay(CONFIG.localAdDurationMs);

    if (overlay) overlay.hidden = true;
    return true;
  }

  function showYandexRewarded() {
    const adv = ysdk && ysdk.adv;
    if (!adv || typeof adv.showRewardedVideo !== 'function') {
      return Promise.resolve(setRewardedOutcome(false, 'unavailable'));
    }

    return new Promise((resolve) => {
      let rewarded = false;
      let failed = false;
      let settled = false;
      let timer = 0;
      const finish = (reason) => {
        if (settled) return;
        settled = true;
        global.clearTimeout(timer);
        const finalReason = reason || (rewarded ? 'ok' : (failed ? 'error' : 'closed'));
        resolve(setRewardedOutcome(rewarded, finalReason));
      };

      try {
        adv.showRewardedVideo({
          callbacks: {
            onRewarded: () => { rewarded = true; },
            onClose: () => finish(),
            onError: () => { failed = true; finish('error'); }
          }
        });
      } catch (error) {
        finish('error');
        return;
      }
      timer = global.setTimeout(() => finish('timeout'), CONFIG.adTimeoutMs);
    });
  }

  function showYandexInterstitial() {
    const adv = ysdk && ysdk.adv;
    if (!adv || typeof adv.showFullscreenAdv !== 'function') return Promise.resolve(false);

    return new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        resolve(Boolean(value));
      };

      try {
        adv.showFullscreenAdv({
          callbacks: {
            onClose: () => finish(true),
            onError: () => finish(false)
          }
        });
      } catch (error) {
        finish(false);
        return;
      }
      global.setTimeout(() => finish(false), CONFIG.adTimeoutMs);
    });
  }

  function showCrazyGamesAd(type) {
    const sdk = global.CrazyGames && global.CrazyGames.SDK;
    const isRewarded = type === 'rewarded';
    if (!sdk || !sdk.ad || typeof sdk.ad.requestAd !== 'function') {
      return Promise.resolve(isRewarded ? setRewardedOutcome(false, 'unavailable') : false);
    }

    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok, reason) => {
        if (settled) return;
        settled = true;
        if (isRewarded) resolve(setRewardedOutcome(ok, reason));
        else resolve(Boolean(ok));
      };

      try {
        sdk.ad.requestAd(type, {
          adStarted: () => {},
          adFinished: () => finish(true, 'ok'),
          adError: () => finish(false, 'error'),
          adSkipped: () => finish(false, 'closed')
        });
      } catch (error) {
        finish(false, 'error');
        return;
      }
      global.setTimeout(() => finish(false, 'timeout'), CONFIG.adTimeoutMs);
    });
  }

  async function doShowRewarded() {
    await doInit();

    return withExternalPause(async () => {
      try {
        if (runtimePlatform === 'vk') {
          try {
            const result = await vkSendWithTimeout('VKWebAppShowNativeAds', { ad_format: 'reward' }, CONFIG.vkAdTimeoutMs);
            const rewarded = Boolean(result && (result.result === true || result === true));
            return setRewardedOutcome(rewarded, rewarded ? 'ok' : 'closed');
          } catch (error) {
            // Ошибка/таймаут VK Bridge — это отсутствие инвентаря или
            // технический сбой, а не ручное закрытие ролика.
            return setRewardedOutcome(false, 'unavailable');
          }
        }

        if (runtimePlatform === 'yandex') return showYandexRewarded();

        if (runtimePlatform === 'poki') {
          try {
            if (global.PokiSDK && typeof global.PokiSDK.rewardedBreak === 'function') {
              const ok = Boolean(await global.PokiSDK.rewardedBreak());
              return setRewardedOutcome(ok, ok ? 'ok' : 'closed');
            }
          } catch (error) {
            return setRewardedOutcome(false, 'error');
          }
          return setRewardedOutcome(false, 'unavailable');
        }

        if (runtimePlatform === 'crazygames') return showCrazyGamesAd('rewarded');

        // Демо-реклама допустима только в настоящем локальном режиме.
        // Если игра открыта во ВКонтакте, а рекламный SDK недоступен,
        // показываем недоступность вместо фальшивого ролика.
        if (configuredPlatform !== 'local') return setRewardedOutcome(false, 'unavailable');

        await showLocalAdOverlay();
        return setRewardedOutcome(true, 'ok');
      } catch (error) {
        log('rewarded ad failed', error);
        return setRewardedOutcome(false, 'error');
      }
    });
  }

  function showRewarded() {
    return safeAsync(doShowRewarded, false);
  }

  async function doShowInterstitial() {
    await doInit();

    if (runtimePlatform === 'local') return configuredPlatform === 'local';

    return withExternalPause(async () => {
      try {
        if (runtimePlatform === 'vk') {
          try {
            const result = await vkSendWithTimeout('VKWebAppShowNativeAds', { ad_format: 'interstitial' }, CONFIG.vkAdTimeoutMs);
            return Boolean(result && (result.result === true || result === true));
          } catch (error) {
            return false;
          }
        }

        if (runtimePlatform === 'yandex') return showYandexInterstitial();

        if (runtimePlatform === 'poki') {
          try {
            if (global.PokiSDK && typeof global.PokiSDK.commercialBreak === 'function') {
              return Boolean(await global.PokiSDK.commercialBreak());
            }
          } catch (error) {
            return false;
          }
          return false;
        }

        if (runtimePlatform === 'crazygames') return showCrazyGamesAd('midgame');

        return false;
      } catch (error) {
        return false;
      }
    });
  }

  function showInterstitial() {
    return safeAsync(doShowInterstitial, false);
  }

  // Проверка доступности rewarded-рекламы до показа.
  async function doCheckRewarded() {
    await doInit();

    if (runtimePlatform === 'vk') {
      try {
        const result = await vkSendWithTimeout('VKWebAppCheckNativeAds', { ad_format: 'reward' }, CONFIG.adCheckTimeoutMs);
        if (result === true) return true;
        return Boolean(result && result.result === true);
      } catch (error) {
        return false;
      }
    }

    if (configuredPlatform === 'local') return true;
    if (runtimePlatform === 'local') return false;

    if (runtimePlatform === 'yandex') {
      return Boolean(ysdk && ysdk.adv && typeof ysdk.adv.showRewardedVideo === 'function');
    }
    if (runtimePlatform === 'poki') {
      return Boolean(global.PokiSDK && typeof global.PokiSDK.rewardedBreak === 'function');
    }
    if (runtimePlatform === 'crazygames') {
      const sdk = global.CrazyGames && global.CrazyGames.SDK;
      return Boolean(sdk && sdk.ad && typeof sdk.ad.requestAd === 'function');
    }
    return false;
  }

  function checkRewarded() {
    return safeAsync(doCheckRewarded, false);
  }

  function getLastRewardedOutcome() {
    return { rewarded: lastRewardedOutcome.rewarded, reason: lastRewardedOutcome.reason };
  }

  /* ===== Покупки ===== */
  function storedPurchases() {
    const list = readJson(CONFIG.purchasesKey, []);
    return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
  }

  function rememberPurchase(id) {
    if (!id) return;
    const list = storedPurchases();
    if (list.indexOf(id) === -1) {
      list.push(id);
      writeJson(CONFIG.purchasesKey, list);
    }
  }

  async function getYandexPayments() {
    if (!ysdk || typeof ysdk.getPayments !== 'function') return null;
    if (!yandexPaymentsPromise) {
      yandexPaymentsPromise = Promise.resolve(ysdk.getPayments({ signed: true })).catch(() => null);
    }
    return yandexPaymentsPromise;
  }

  function normalizeCatalog(value) {
    const list = Array.isArray(value)
      ? value
      : (value && Array.isArray(value.products) ? value.products : []);
    return list.map((item) => {
      const source = asObject(item);
      return {
        id: source.id == null ? '' : String(source.id),
        title: source.title || source.name || '',
        price: source.price || source.priceValue || '',
        priceValue: source.priceValue || source.price || '',
        currency: source.currency || source.currencyCode || ''
      };
    });
  }

  async function doGetCatalog() {
    await doInit();
    if (runtimePlatform === 'yandex') {
      try {
        const payments = await getYandexPayments();
        if (payments && typeof payments.getCatalog === 'function') {
          return normalizeCatalog(await payments.getCatalog());
        }
      } catch (error) {
        return [];
      }
    }
    if (runtimePlatform === 'vk' || runtimePlatform === 'local') {
      return CONFIG.products.map((item) => Object.assign({}, item));
    }
    return [];
  }

  function getCatalog() {
    return safeAsync(doGetCatalog, []);
  }

  async function doGetPurchases() {
    await doInit();
    if (runtimePlatform === 'yandex') {
      try {
        const payments = await getYandexPayments();
        if (payments && typeof payments.getPurchases === 'function') {
          const list = await payments.getPurchases();
          return Array.isArray(list) ? list : [];
        }
      } catch (error) {
        return storedPurchases();
      }
    }
    return storedPurchases();
  }

  function getPurchases() {
    return safeAsync(doGetPurchases, []);
  }

  async function doPurchase(productId) {
    await doInit();
    const id = productId == null ? '' : String(productId);
    if (!id) return { success: false, productId: id, error: 'invalid_product' };

    if (runtimePlatform === 'vk') {
      try {
        const result = await withExternalPause(() => vkSend('VKWebAppShowOrderBox', {
          type: 'item',
          item: id
        }));
        const success = Boolean(result && result.success);
        if (success) rememberPurchase(id);
        return { success: success, productId: id, result: result };
      } catch (error) {
        return {
          success: false,
          productId: id,
          error: String(error && (error.error_code || error.message) || 'purchase_error'),
          canceled: /cancel/i.test(String(error && (error.error_code || error.message) || ''))
        };
      }
    }

    if (runtimePlatform === 'yandex') {
      try {
        const payments = await getYandexPayments();
        if (!payments || typeof payments.purchase !== 'function') {
          return { success: false, productId: id, error: 'payments_unavailable' };
        }
        const purchase = await withExternalPause(() => payments.purchase({ id: id }));
        const purchasedId = purchase && (purchase.productID || purchase.productId || purchase.id) || id;
        rememberPurchase(purchasedId);
        return { success: true, productId: purchasedId, purchase: purchase };
      } catch (error) {
        const code = String(error && (error.code || error.errorCode || error.message) || 'purchase_error');
        return {
          success: false,
          productId: id,
          error: code,
          canceled: /cancel/i.test(code)
        };
      }
    }

    if (runtimePlatform === 'local') {
      const exists = CONFIG.products.some((item) => item.id === id);
      if (!exists) return { success: false, productId: id, error: 'unknown_product' };
      rememberPurchase(id);
      return { success: true, productId: id, test: true };
    }

    return { success: false, productId: id, error: 'purchases_unsupported' };
  }

  function purchase(productId) {
    return safeAsync(
      () => doPurchase(productId),
      { success: false, productId: String(productId == null ? '' : productId), error: 'purchase_error' }
    );
  }

  /* ===== Таблица лидеров ===== */
  function leaderboardKey(boardId) {
    return CONFIG.leaderboardPrefix + String(boardId || 'default');
  }

  function readLocalLeaderboard(boardId) {
    const value = readJson(leaderboardKey(boardId), null);
    if (!value || typeof value !== 'object') return null;
    const score = Number(value.score);
    if (!Number.isFinite(score)) return null;
    return {
      score: score,
      name: value.name ? String(value.name) : '',
      avatar: value.avatar ? String(value.avatar) : '',
      updatedAt: Number(value.updatedAt) || 0
    };
  }

  function writeLocalLeaderboard(boardId, score, player) {
    const current = readLocalLeaderboard(boardId);
    if (current && current.score >= score) return current;
    const entry = {
      score: score,
      name: player && player.name || '',
      avatar: player && player.avatar || '',
      updatedAt: Date.now()
    };
    writeJson(leaderboardKey(boardId), entry);
    return entry;
  }

  async function localLeaderboard(boardId) {
    const stored = readLocalLeaderboard(boardId);
    if (!stored) return null;
    const player = await doGetPlayer();
    return {
      source: 'local',
      userRank: 1,
      entries: [{
        rank: 1,
        score: stored.score,
        player: {
          publicName: stored.name || player.name || '',
          avatar: stored.avatar || player.avatar || ''
        },
        you: true
      }]
    };
  }

  async function doSetLeaderboardScore(boardId, score) {
    await doInit();
    const board = boardId == null ? '' : String(boardId);
    const value = Math.max(0, Math.floor(Number(score) || 0));
    if (!board) return false;
    const player = await doGetPlayer();

    if (runtimePlatform === 'yandex') {
      try {
        if (!ysdk || typeof ysdk.getLeaderboards !== 'function') throw new Error('Leaderboards are unavailable');
        if (!yandexLeaderboardsPromise) {
          yandexLeaderboardsPromise = Promise.resolve(ysdk.getLeaderboards()).catch(() => null);
        }
        const leaderboards = await yandexLeaderboardsPromise;
        if (!leaderboards || typeof leaderboards.setLeaderboardScore !== 'function') throw new Error('Leaderboards are unavailable');
        await leaderboards.setLeaderboardScore(board, value);
        return true;
      } catch (error) {
        writeLocalLeaderboard(board, value, player);
        return false;
      }
    }

    writeLocalLeaderboard(board, value, player);
    return true; // локальная таблица — штатный фоллбэк
  }

  function setLeaderboardScore(boardId, score) {
    return safeAsync(() => doSetLeaderboardScore(boardId, score), false);
  }

  async function doGetLeaderboard(boardId, options) {
    await doInit();
    const board = boardId == null ? '' : String(boardId);
    if (!board) return null;

    if (runtimePlatform === 'yandex') {
      try {
        if (!ysdk || typeof ysdk.getLeaderboards !== 'function') throw new Error('Leaderboards are unavailable');
        if (!yandexLeaderboardsPromise) {
          yandexLeaderboardsPromise = Promise.resolve(ysdk.getLeaderboards()).catch(() => null);
        }
        const leaderboards = await yandexLeaderboardsPromise;
        if (!leaderboards || typeof leaderboards.getLeaderboardEntries !== 'function') throw new Error('Leaderboards are unavailable');

        const opts = asObject(options);
        const response = await leaderboards.getLeaderboardEntries(board, {
          quantityTop: Number(opts.quantityTop) || 8,
          includeUser: opts.includeUser !== false,
          quantityAround: Number(opts.quantityAround) || 3
        });
        const entries = response && Array.isArray(response.entries) ? response.entries : [];
        if (!entries.length) return await localLeaderboard(board);
        return {
          source: 'yandex',
          userRank: Number(response.userRank) || 0,
          entries: entries.map((entry) => {
            const source = asObject(entry);
            const entryPlayer = asObject(source.player);
            let avatar = '';
            try {
              if (source.player && typeof source.player.getAvatarSrc === 'function') {
                avatar = source.player.getAvatarSrc('small') || '';
              }
            } catch (error) { avatar = ''; }
            return {
              rank: Number(source.rank) || 0,
              score: Number(source.score) || 0,
              player: {
                publicName: entryPlayer.publicName || '',
                avatar: avatar
              }
            };
          })
        };
      } catch (error) {
        return await localLeaderboard(board);
      }
    }

    return localLeaderboard(board);
  }

  function getLeaderboard(boardId, options) {
    return safeAsync(() => doGetLeaderboard(boardId, options), null);
  }

  /* ===== Жизненный цикл для модерации площадок ===== */
  async function doGameReady() {
    await doInit();
    if (runtimePlatform === 'yandex') {
      try {
        if (ysdk && ysdk.features && ysdk.features.LoadingAPI && typeof ysdk.features.LoadingAPI.ready === 'function') {
          ysdk.features.LoadingAPI.ready();
        }
      } catch (error) { /* необязательно */ }
    } else if (runtimePlatform === 'poki') {
      try {
        if (global.PokiSDK && typeof global.PokiSDK.gameLoadingFinished === 'function') {
          global.PokiSDK.gameLoadingFinished();
        }
      } catch (error) { /* необязательно */ }
    } else if (runtimePlatform === 'crazygames') {
      try {
        const sdk = global.CrazyGames && global.CrazyGames.SDK;
        const game = sdk && sdk.game;
        if (game && typeof game.loadingStop === 'function') game.loadingStop();
        else if (game && typeof game.sdkGameLoadingStop === 'function') game.sdkGameLoadingStop();
      } catch (error) { /* необязательно */ }
    }
    return true;
  }

  function gameReady() {
    return safeAsync(doGameReady, false);
  }

  async function doGameplayStart() {
    await doInit();
    try {
      if (runtimePlatform === 'yandex') {
        if (ysdk && ysdk.features && ysdk.features.GameplayAPI && typeof ysdk.features.GameplayAPI.start === 'function') {
          ysdk.features.GameplayAPI.start();
        }
      } else if (runtimePlatform === 'poki') {
        if (global.PokiSDK && typeof global.PokiSDK.gameplayStart === 'function') global.PokiSDK.gameplayStart();
      } else if (runtimePlatform === 'crazygames') {
        const sdk = global.CrazyGames && global.CrazyGames.SDK;
        if (sdk && sdk.game && typeof sdk.game.gameplayStart === 'function') sdk.game.gameplayStart();
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  function gameplayStart() {
    return safeAsync(doGameplayStart, false);
  }

  async function doGameplayStop() {
    await doInit();
    try {
      if (runtimePlatform === 'yandex') {
        if (ysdk && ysdk.features && ysdk.features.GameplayAPI && typeof ysdk.features.GameplayAPI.stop === 'function') {
          ysdk.features.GameplayAPI.stop();
        }
      } else if (runtimePlatform === 'poki') {
        if (global.PokiSDK && typeof global.PokiSDK.gameplayStop === 'function') global.PokiSDK.gameplayStop();
      } else if (runtimePlatform === 'crazygames') {
        const sdk = global.CrazyGames && global.CrazyGames.SDK;
        if (sdk && sdk.game && typeof sdk.game.gameplayStop === 'function') sdk.game.gameplayStop();
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  function gameplayStop() {
    return safeAsync(doGameplayStop, false);
  }

  /* ===== Социальные методы ===== */
  async function doShare(text, link) {
    try {
      if (runtimePlatform === 'vk') {
        await doInit();
        await withExternalPause(() => vkSendWithTimeout('VKWebAppShare', {
          link: link || ''
        }, CONFIG.socialTimeoutMs));
        return true;
      }

      if (runtimePlatform === 'local') {
        try {
          const clipboard = global.navigator && global.navigator.clipboard;
          if (clipboard && typeof clipboard.writeText === 'function' && text) {
            await clipboard.writeText(String(text));
          }
        } catch (error) {
          log('clipboard copy failed', error);
        }
        return true;
      }

      return false;
    } catch (error) {
      log('share failed', error);
      return false;
    }
  }

  async function doInviteFriends() {
    try {
      if (runtimePlatform === 'vk') {
        await doInit();
        const result = await withExternalPause(() => vkSendWithTimeout('VKWebAppShowInviteBox', undefined, CONFIG.socialTimeoutMs));
        return result === true || Boolean(result && result.result === true);
      }
      if (runtimePlatform === 'local') return true;
      return false;
    } catch (error) {
      log('invite friends failed', error);
      return false;
    }
  }

  function share(text, link) {
    return safeAsync(() => doShare(text, link), false);
  }

  function inviteFriends() {
    return safeAsync(() => doInviteFriends(), false);
  }

  /* ===== Публичный интерфейс ===== */
  global.PlatformSDK = {
    // Служебное
    getPlatform: function () { return runtimePlatform; },
    getConfiguredPlatform: function () { return configuredPlatform; },
    getPlatformLabel: function () {
      return {
        vk: 'VK',
        yandex: 'VK',
        poki: 'Poki',
        crazygames: 'CrazyGames',
        local: 'Local'
      }[runtimePlatform] || 'Local';
    },
    isInitialized: function () { return initialized; },
    isCloudAvailable: function () { return runtimePlatform === 'vk' || runtimePlatform === 'yandex'; },
    isPaymentsAvailable: function () {
      if (runtimePlatform === 'local' || runtimePlatform === 'vk') return true;
      if (runtimePlatform === 'yandex') return Boolean(ysdk && typeof ysdk.getPayments === 'function');
      return false;
    },
    isLeaderboardsAvailable: function () { return runtimePlatform === 'yandex'; },
    setPauseHandler: setPauseHandler,
    setLocalAdPresenter: setLocalAdPresenter,
    config: CONFIG,

    // Единый набор методов
    init: init,
    getLanguage: getLanguage,
    getPlayer: getPlayer,
    login: login,
    loadData: loadData,
    saveData: saveData,
    showRewarded: showRewarded,
    showInterstitial: showInterstitial,
    checkRewarded: checkRewarded,
    getLastRewardedOutcome: getLastRewardedOutcome,
    getCatalog: getCatalog,
    purchase: purchase,
    getPurchases: getPurchases,
    setLeaderboardScore: setLeaderboardScore,
    getLeaderboard: getLeaderboard,
    share: share,
    inviteFriends: inviteFriends,
    gameReady: gameReady,
    gameplayStart: gameplayStart,
    gameplayStop: gameplayStop
  };
})(window);
