(() => {
  'use strict';

  /* ===== Конфигурация ===== */
  const DATA = window.GAME_DATA || {};
  const I18N_DATA = window.GAME_I18N || {};
  const ENABLE_DONATE = DATA.ENABLE_DONATE !== false;
  const CHARACTERS = Array.isArray(DATA.CHARACTERS) ? DATA.CHARACTERS : [];
  const BACKGROUNDS = Array.isArray(DATA.BACKGROUNDS) ? DATA.BACKGROUNDS : [];
  const DONATE_PRODUCTS = Array.isArray(DATA.DONATE) ? DATA.DONATE : [];
  const AUDIO_FILES = DATA.AUDIO || {};
  const OFFLINE_RULES = DATA.OFFLINE || { maxHours: 4, minSeconds: 60 };

  const SUPPORTED_LANGS = ['ru', 'en', 'tr', 'de', 'fr', 'es', 'pt'];
  const LANGUAGE_NAMES = {
    ru: 'Русский',
    en: 'English',
    tr: 'Türkçe',
    de: 'Deutsch',
    fr: 'Français',
    es: 'Español',
    pt: 'Português'
  };
  let currentLang = 'en';
  const sdk = window.PlatformSDK || null;

  function isLocalPlatform() {
    return !sdk || typeof sdk.getPlatform !== 'function' || sdk.getPlatform() === 'local';
  }

  function isVkPlatform() {
    if (!sdk) return false;
    const runtime = typeof sdk.getPlatform === 'function' ? sdk.getPlatform() : '';
    const configured = typeof sdk.getConfiguredPlatform === 'function' ? sdk.getConfiguredPlatform() : '';
    return runtime === 'vk' || configured === 'vk';
  }

  function platformLabel() {
    if (!sdk) return '';
    if (sdk.getPlatform() === 'yandex') return t('donate.vk');
    const label = typeof sdk.getPlatformLabel === 'function' ? sdk.getPlatformLabel() : '';
    return label && label !== 'Local' ? label : '';
  }

  function normalizeLang(code) {
    if (!code) return '';
    const base = String(code).toLowerCase().replace('_', '-').split('-')[0];
    if (SUPPORTED_LANGS.includes(base)) return base;
    if (base === 'uk' || base === 'be' || base === 'kk') return 'ru';
    return '';
  }

  function browserLanguage() {
    const candidates = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || 'en'];
    for (const candidate of candidates) {
      const lang = normalizeLang(candidate);
      if (lang) return lang;
    }
    return 'en';
  }

  function langDict(lang) {
    return I18N_DATA[lang] || I18N_DATA.en || I18N_DATA.ru || {};
  }

  function lookupPath(source, key) {
    if (!source) return undefined;
    return String(key).split('.').reduce((value, part) => (value == null ? undefined : value[part]), source);
  }

  function interpolate(value, params) {
    if (typeof value !== 'string' || !params) return value;
    return value.replace(/\{(\w+)\}/g, (match, name) => (
      params[name] !== undefined ? String(params[name]) : match
    ));
  }

  function t(key, params) {
    let value = lookupPath(langDict(currentLang), key);
    if (value === undefined) value = lookupPath(I18N_DATA.en || {}, key);
    if (value === undefined) value = lookupPath(I18N_DATA.ru || {}, key);
    if (value === undefined) return key;
    return interpolate(value, params);
  }

  function contentEntry(group, id) {
    const local = langDict(currentLang)[group];
    if (local && local[id]) return local[id];
    const en = I18N_DATA.en && I18N_DATA.en[group];
    if (en && en[id]) return en[id];
    const ru = I18N_DATA.ru && I18N_DATA.ru[group];
    return ru && ru[id] ? ru[id] : null;
  }

  function charName(char) {
    const entry = char && contentEntry('chars', char.id);
    return entry ? entry[0] : (char ? char.name : '');
  }

  function charTitle(char) {
    const entry = char && contentEntry('chars', char.id);
    return entry ? entry[1] : (char ? char.title : '');
  }

  function charBonusText(char) {
    const entry = char && contentEntry('chars', char.id);
    return entry ? entry[2] : (char ? char.bonusText : '');
  }

  function bgName(bg) {
    const entry = bg && contentEntry('bgs', bg.id);
    return entry ? entry[0] : (bg ? bg.name : '');
  }

  function bgDesc(bg) {
    const entry = bg && contentEntry('bgs', bg.id);
    return entry ? entry[1] : (bg ? bg.desc : '');
  }

  function productEntry(product) {
    return product ? contentEntry('products', product.id) || {} : {};
  }

  function upgradeEntry(id) {
    return contentEntry('upgrades', id) || [];
  }

  function achievementEntry(id) {
    return contentEntry('achList', id) || null;
  }

  function achievementTitle(achievement) {
    if (achievement.id.indexOf('unlock-') === 0) return t('ach.unlockTitle');
    const entry = achievementEntry(achievement.id);
    return entry ? entry[0] : achievement.title;
  }

  function achievementDesc(achievement) {
    if (achievement.id.indexOf('unlock-') === 0) {
      const char = charById(achievement.id.slice(7));
      return t('ach.unlockDesc', { name: char ? charName(char) : '' });
    }
    const entry = achievementEntry(achievement.id);
    return entry ? entry[1] : achievement.desc;
  }

  function leaderboardBots() {
    const bots = langDict(currentLang).bots;
    return Array.isArray(bots) && bots.length ? bots : (I18N_DATA.ru.bots || []);
  }

  function numberUnits() {
    const units = langDict(currentLang).numberUnits;
    return Array.isArray(units) && units.length ? units : ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
  }

  function decimalSeparator() {
    return currentLang === 'en' ? '.' : ',';
  }

  const FLAG_SVGS = {
    ru: '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#fff"/><rect y="5.34" width="24" height="5.33" fill="#0039a6"/><rect y="10.67" width="24" height="5.33" fill="#d52b1e"/></svg>',
    en: '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#012169"/><path d="M0 0l24 16M24 0L0 16" stroke="#fff" stroke-width="3.2"/><path d="M0 0l24 16M24 0L0 16" stroke="#c8102e" stroke-width="1.5"/><path d="M12 0v16M0 8h24" stroke="#fff" stroke-width="4.6"/><path d="M12 0v16M0 8h24" stroke="#c8102e" stroke-width="2.2"/></svg>',
    tr: '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#e30a17"/><circle cx="9.2" cy="8" r="4.1" fill="#fff"/><circle cx="10.9" cy="8" r="3.3" fill="#e30a17"/><path d="M14.6 5.4l.85 1.75 1.93.27-1.4 1.35.34 1.91-1.72-.92-1.72.92.34-1.91-1.4-1.35 1.93-.27z" fill="#fff"/></svg>',
    de: '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#000"/><rect y="5.34" width="24" height="5.33" fill="#dd0000"/><rect y="10.67" width="24" height="5.33" fill="#ffce00"/></svg>',
    fr: '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#fff"/><rect width="8" height="16" fill="#0055a4"/><rect x="16" width="8" height="16" fill="#ef4135"/></svg>',
    es: '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#aa151b"/><rect y="4" width="24" height="8" fill="#f1bf00"/><rect x="7.2" y="5.6" width="2.2" height="4.8" rx="0.5" fill="#aa151b"/><rect x="7.7" y="5" width="1.2" height="1.1" rx="0.4" fill="#f1bf00"/></svg>',
    pt: '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#da291c"/><rect width="9.6" height="16" fill="#046a38"/><circle cx="9.6" cy="8" r="2.9" fill="#ffd100"/><circle cx="9.6" cy="8" r="1.5" fill="#da291c"/></svg>'
  };

  function flagSvg(lang) {
    return FLAG_SVGS[lang] || FLAG_SVGS.en;
  }

  function applyStaticTranslations() {
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((node) => {
      node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria')));
    });
    document.querySelectorAll('[data-i18n-title]').forEach((node) => {
      node.setAttribute('title', t(node.getAttribute('data-i18n-title')));
    });
    document.querySelectorAll('[data-i18n-alt]').forEach((node) => {
      node.setAttribute('alt', t(node.getAttribute('data-i18n-alt')));
    });
    applyDonateTexts();
  }

  // Без включённого донат-магазина убираем упоминания платежей и покупок
  // за VK из текстов перерождения (требование модерации ВКонтакте).
  function applyDonateTexts() {
    if (ENABLE_DONATE) return;
    const lead = document.querySelector('[data-i18n="prestige.lead"]');
    if (lead) lead.textContent = t('prestige.leadNoDonate');
    const note = document.querySelector('[data-i18n="prestige.note"]');
    if (note) note.textContent = t('prestige.noteNoDonate');
  }

  function updateLanguageButton() {
    if (!el.langBtn) return;
    const label = t('language.current', { name: LANGUAGE_NAMES[currentLang] || currentLang });
    if (el.langFlag) el.langFlag.innerHTML = flagSvg(currentLang);
    el.langBtn.title = label;
    el.langBtn.setAttribute('aria-label', label);
  }

  function setLanguage(lang, manual = true) {
    const next = normalizeLang(lang) || 'en';
    currentLang = next;
    state.lang = next;
    if (manual) state.langManual = true;

    document.documentElement.lang = next;
    document.title = t('app.title') + ' — ' + t('app.subtitle');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = t('app.description');

    applyStaticTranslations();
    buildShop();
    buildAchievementsList();
    renderHeroes();
    buildBackgrounds();
    updateBackgrounds();
    renderDonate();
    updateAdsOffButton();
    renderPrestige();
    applyCharacter(true);
    updateTop(true);
    updateStats();
    updateFeverButton(true);
    renderQuests();
    updateGiftUI();
    updateAudioButtons();
    updateCombo();
    updateProfileStats();
    renderLeaderboardPanel();

    const vkGuest = isVkPlatform() && profileIsGuest;
    if (el.profileTitle && profileIsGuest) {
      el.profileTitle.textContent = vkGuest ? t('profile.player') : t('profile.guest');
    }
    if (el.profileStatus) {
      el.profileStatus.textContent = profileIsGuest
        ? (vkGuest ? t('profile.statusVkGuest') : t('profile.statusGuest'))
        : t('profile.statusLogged');
    }
    if (el.profileLogin) {
      // Во ВКонтакте игрок уже авторизован платформой — кнопка входа не нужна.
      if (isVkPlatform()) el.profileLogin.hidden = true;
      else if (profileIsGuest) el.profileLogin.textContent = t('profile.login');
    }
    if (el.accountBtn) {
      const profileName = el.profileTitle ? el.profileTitle.textContent : t('profile.guest');
      if (profileIsGuest) {
        el.accountBtn.title = vkGuest ? t('header.profileNamed', { name: profileName }) : t('header.profileGuest');
        el.accountBtn.setAttribute('aria-label', vkGuest ? t('header.accountNamedAria', { name: profileName }) : t('header.accountGuestAria'));
      } else {
        el.accountBtn.title = t('header.profileNamed', { name: profileName });
        el.accountBtn.setAttribute('aria-label', t('header.accountNamedAria', { name: profileName }));
      }
    }

    updateLanguageButton();
    saveState(true, true);
    if (currentTab === 'leaderboard') loadLeaderboard(lbMetric);
  }

  function cycleLanguage() {
    const index = SUPPORTED_LANGS.indexOf(currentLang);
    setLanguage(SUPPORTED_LANGS[(index + 1) % SUPPORTED_LANGS.length], true);
  }



  const SAVE_KEY = 'zvezdnye-podrugi-save-v2';
  const LEGACY_SAVE_KEY = 'zvezdnye-podrugi-save-v1';
  const TAB_IDS = ['shop', 'heroes', 'backgrounds', 'achievements', 'quests', 'leaderboard', 'prestige'];

  const AFFECTION_MAX_LEVEL = 10;
  const AFFECTION_BONUS_PER_LEVEL = 0.02;

  const GIFTS = {
    coffee: { id: 'coffee', costBase: 300, affection: 25 },
    flowers: { id: 'flowers', costBase: 1200, affection: 120 },
    crystal: { id: 'crystal', costBase: 4000, affection: 450 }
  };
  const GIFT_IDS = Object.keys(GIFTS);

  const DAILY_QUESTS = {
    clicks: { id: 'clicks', target: 150, rewardBase: 200 },
    comets: { id: 'comets', target: 2, rewardBase: 450 },
    gifts: { id: 'gifts', target: 2, rewardBase: 600 }
  };
  const DAILY_QUEST_IDS = Object.keys(DAILY_QUESTS);
  function isTabAllowed(tab) {
    return tab === 'donate' ? ENABLE_DONATE : TAB_IDS.includes(tab);
  }
  const LAST_CHAR_INDEX = (() => {
    for (let i = CHARACTERS.length - 1; i >= 0; i--) {
      // Рекламные девушки (включая Люми) сбрасываются при перерождении,
      // поэтому для престижа ищем последнюю обычную девушку по уровню.
      if (!CHARACTERS[i].donate && !CHARACTERS[i].purchase && !CHARACTERS[i].unlockAds) return i;
    }
    return Math.max(0, CHARACTERS.length - 1);
  })();
  const LAST_CHAR = CHARACTERS[LAST_CHAR_INDEX] || { name: 'девушка', unlockLevel: 15 };

  const UPGRADES = {
    click: {
      name: 'Сила клика',
      icon: '✦',
      color: '#8ff0c5',
      baseCost: 40,
      max: 50,
      desc: () => '+1 к клику · сейчас +' + (2 + 1 * state.shop.click) + upgradeMaxSuffix('click')
    },
    auto: {
      name: 'Автоклик',
      icon: '⟳',
      color: '#7ce7ff',
      baseCost: 200,
      max: 20,
      desc: () => '+1 искра в секунду · сейчас ' + formatRate(autoPerSecond()) + '/с' + upgradeMaxSuffix('auto')
    },
    critChance: {
      name: 'Шанс крита',
      icon: '✧',
      color: '#ff9ecb',
      baseCost: 500,
      max: 20,
      desc: () => '+1,5% к шансу · сейчас ' + formatPercent(critChance()) + upgradeMaxSuffix('critChance')
    },
    critPower: {
      name: 'Мощь крита',
      icon: '✹',
      color: '#ffb347',
      baseCost: 850,
      max: 20,
      desc: () => '+0,25× к мощи · сейчас ' + formatMult(critMultiplier()) + upgradeMaxSuffix('critPower')
    },
    fever: {
      name: 'Лихорадка',
      icon: '⚡',
      color: '#ffd36e',
      baseCost: 15000,
      max: 5,
      desc: () => (state.shop.fever === 0
        ? 'Открывает бустер ×2 на 15 секунд'
        : '+0,5× и +2 с · сейчас ' + formatMult(feverMultiplier()) + ' / ' + feverDuration() + ' с') + upgradeMaxSuffix('fever')
    },
    wisdom: {
      name: 'Опыт',
      icon: '✿',
      color: '#ffc3e3',
      baseCost: 4000,
      max: 20,
      desc: () => '+8% к опыту · сейчас +' + (8 * state.shop.wisdom) + '%' + upgradeMaxSuffix('wisdom')
    }
  };

  function upgradeMaxSuffix(id) {
    const def = UPGRADES[id];
    const level = Number(state.shop[id]) || 0;
    return def && Number.isFinite(def.max) && level >= def.max ? t('shop.maximum') : '';
  }

  function upgradeName(id) {
    const entry = upgradeEntry(id);
    return entry[0] || (UPGRADES[id] ? UPGRADES[id].name : id);
  }

  function upgradeDescription(id) {
    const level = Number(state.shop[id]) || 0;
    const suffix = upgradeMaxSuffix(id);
    const entry = upgradeEntry(id);
    if (id === 'click') {
      return interpolate(entry[1] || '', { value: 2 + 1 * level }) + suffix;
    }
    if (id === 'auto') {
      return interpolate(entry[1] || '', { rate: formatRate(autoPerSecond()) }) + suffix;
    }
    if (id === 'critChance') {
      return interpolate(entry[1] || '', { chance: formatPercent(critChance()) }) + suffix;
    }
    if (id === 'critPower') {
      return interpolate(entry[1] || '', { mult: formatMult(critMultiplier()) }) + suffix;
    }
    if (id === 'fever') {
      if (level === 0) return entry[1] || '';
      return interpolate(entry[2] || '', {
        mult: formatMult(feverMultiplier()),
        time: feverDuration()
      }) + suffix;
    }
    if (id === 'wisdom') {
      return interpolate(entry[1] || '', { percent: 8 * level }) + suffix;
    }
    return entry[1] || (UPGRADES[id] && typeof UPGRADES[id].desc === 'function' ? UPGRADES[id].desc() : '');
  }

  function buildAchievements() {
    const list = [
      { id: 'first', icon: '✦', title: 'Первый шаг', desc: 'Сделай первый клик по девушке.', target: 1, reward: 50, progress: (s) => s.clicks },
      { id: 'clicks100', icon: '✧', title: 'Разминка', desc: 'Сделай 100 кликов.', target: 100, reward: 250, progress: (s) => s.clicks },
      { id: 'clicks1000', icon: '✹', title: 'Тысяча прикосновений', desc: 'Сделай 1 000 кликов.', target: 1000, reward: 9500, progress: (s) => s.clicks },
      { id: 'crit10', icon: '★', title: 'Меткий удар', desc: 'Нанеси 10 критических ударов.', target: 10, reward: 400, progress: (s) => s.crits },
      { id: 'crit100', icon: '✦', title: 'Золотая серия', desc: 'Нанеси 100 критических ударов.', target: 100, reward: 4000, progress: (s) => s.crits },
      { id: 'buy10', icon: '✿', title: 'Шопоголик', desc: 'Купи 10 улучшений.', target: 10, reward: 600, progress: (s) => s.purchases },
      { id: 'buy30', icon: '❈', title: 'Коллекционер', desc: 'Купи 30 улучшений.', target: 30, reward: 6000, progress: (s) => s.purchases },
      { id: 'fever10', icon: '⚡', title: 'Лихорадочный ритм', desc: 'Активируй Лихорадку 10 раз.', target: 10, reward: 8000, progress: (s) => s.feverUses },
      { id: 'million', icon: '✦', title: 'Миллионер', desc: 'Заработай 1 000 000 искр за всё время.', target: 1000000, reward: 100000, progress: (s) => s.totalEarned },
      { id: 'rebirth', icon: '☀', title: 'Новая жизнь', desc: 'Соверши первое перерождение.', target: 1, reward: 25000, progress: (s) => s.prestige }
    ];

    for (let index = 1; index < CHARACTERS.length; index++) {
      const char = CHARACTERS[index];
      if (char.donate || char.purchase) continue;
      list.push({
        id: 'unlock-' + char.id,
        icon: index % 2 === 0 ? '★' : '✧',
        title: 'Новая девушка',
        desc: 'Открой ' + char.name + '.',
        target: 1,
        reward: 500 * index,
        progress: (s) => (s.unlocked[index] ? 1 : 0)
      });
    }

    return list;
  }

  const ACHIEVEMENTS = buildAchievements();

  /* ===== Состояние ===== */
  function createShopState() {
    const shop = {};
    for (const id of Object.keys(UPGRADES)) shop[id] = 0;
    return shop;
  }

  function createUnlockedState() {
    return CHARACTERS.map((_, index) => index === 0);
  }

  function createAffectionState() {
    const affection = {};
    for (const char of CHARACTERS) affection[char.id] = { level: 1, xp: 0 };
    return affection;
  }

  function affectionThreshold(level) {
    return 50 * Math.max(1, Math.min(AFFECTION_MAX_LEVEL - 1, Math.floor(Number(level) || 1)));
  }

  function todayKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  function createDailyState(date = todayKey()) {
    const quests = {};
    for (const id of DAILY_QUEST_IDS) quests[id] = { progress: 0, claimed: false };
    return { date, quests };
  }

  function sanitizeAffection(raw) {
    const result = createAffectionState();
    if (!raw || typeof raw !== 'object') return result;

    for (const char of CHARACTERS) {
      const saved = raw[char.id];
      if (!saved || typeof saved !== 'object') continue;
      let level = Math.max(1, Math.min(AFFECTION_MAX_LEVEL, Math.floor(Number(saved.level) || 1)));
      let xp = Math.max(0, Math.floor(Number(saved.xp) || 0));

      while (level < AFFECTION_MAX_LEVEL && xp >= affectionThreshold(level)) {
        xp -= affectionThreshold(level);
        level += 1;
      }
      if (level >= AFFECTION_MAX_LEVEL) {
        level = AFFECTION_MAX_LEVEL;
        xp = 0;
      }
      result[char.id] = { level, xp };
    }
    return result;
  }

  function sanitizeDaily(raw) {
    const result = createDailyState();
    if (!raw || typeof raw !== 'object' || raw.date !== todayKey()) return result;
    if (!raw.quests || typeof raw.quests !== 'object') return result;

    for (const id of DAILY_QUEST_IDS) {
      const saved = raw.quests[id];
      if (!saved || typeof saved !== 'object') continue;
      const def = DAILY_QUESTS[id];
      result.quests[id].progress = Math.max(0, Math.min(def.target, Math.floor(Number(saved.progress) || 0)));
      result.quests[id].claimed = Boolean(saved.claimed);
    }
    return result;
  }

  function createAdsState() {
    const ads = {};
    for (const char of CHARACTERS) {
      if (char.unlockAds) ads[char.id] = 0;
    }
    return ads;
  }

  function createBgAdsState() {
    const ads = {};
    for (const bg of BACKGROUNDS) {
      if (bg.unlockAds) ads[bg.id] = 0;
    }
    return ads;
  }

  function createBackgroundState() {
    const owned = {};
    BACKGROUNDS.forEach((bg, index) => {
      // Стартовый фон — только первый, у него нет привязки к девушке.
      owned[bg.id] = index === 0 && !bg.requiredChar;
    });
    return { owned, active: BACKGROUNDS[0] ? BACKGROUNDS[0].id : 'default' };
  }

  function donateProductById(id) {
    return DONATE_PRODUCTS.find((product) => product.id === id) || null;
  }

  function createPaidState() {
    const paid = {};
    for (const product of DONATE_PRODUCTS) paid[product.id] = false;
    return paid;
  }

  function isPurchased(id) {
    return Boolean(state && state.paid && state.paid[id]);
  }

  // Возвращает купленный контент после сброса/перерождения или загрузки сейва.
  function applyPurchasedContent(target) {
    if (!target || typeof target !== 'object') return;
    if (!target.paid || typeof target.paid !== 'object') target.paid = createPaidState();

    for (const product of DONATE_PRODUCTS) {
      if (!target.paid[product.id]) continue;

      if (product.girlId && Array.isArray(target.unlocked)) {
        const index = CHARACTERS.findIndex((char) => char.id === product.girlId);
        if (index > -1) target.unlocked[index] = true;
      }

      if (product.bgId && target.backgrounds && target.backgrounds.owned) {
        const bg = BACKGROUNDS.find((item) => item.id === product.bgId);
        if (bg) target.backgrounds.owned[bg.id] = true;
      }
    }
  }

  function defaultState() {
    return {
      v: 4,
      sparks: 0,
      totalEarned: 0,
      level: 1,
      xp: 0,
      bestLevel: 1,
      clicks: 0,
      crits: 0,
      cometsCaught: 0,
      purchases: 0,
      feverUses: 0,
      prestige: 0,
      playTime: 0,
      shop: createShopState(),
      affection: createAffectionState(),
      daily: createDailyState(),
      unlocked: createUnlockedState(),
      ads: createAdsState(),
      bgAds: createBgAdsState(),
      active: 0,
      achievements: {},
      soundOn: true,
      musicOn: true,
      backgrounds: createBackgroundState(),
      paid: createPaidState(),
      tab: 'shop',
      lang: browserLanguage(),
      langManual: false,
      lastInviteRewardAt: 0,
      savedAt: 0
    };
  }

  function readSaveRaw() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return raw;
      return localStorage.getItem(LEGACY_SAVE_KEY);
    } catch (error) {
      return null;
    }
  }

  function loadState(rawOverride) {
    const base = defaultState();
    try {
      const raw = rawOverride !== undefined ? rawOverride : readSaveRaw();
      if (!raw) return base;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return base;

      const num = (value, fallback = 0, min = 0) => {
        const n = Number(value);
        return Number.isFinite(n) && n >= min ? n : fallback;
      };

      base.sparks = num(data.sparks);
      base.totalEarned = num(data.totalEarned);
      base.level = Math.max(1, Math.floor(num(data.level, 1, 1)));
      base.xp = num(data.xp);
      base.bestLevel = Math.max(base.level, Math.floor(num(data.bestLevel, 1, 1)));
      base.clicks = Math.floor(num(data.clicks));
      base.crits = Math.floor(num(data.crits));
      base.cometsCaught = Math.floor(num(data.cometsCaught));
      base.purchases = Math.floor(num(data.purchases));
      base.feverUses = Math.floor(num(data.feverUses));
      base.prestige = Math.floor(num(data.prestige));
      base.playTime = num(data.playTime);
      base.affection = sanitizeAffection(data.affection);
      base.daily = sanitizeDaily(data.daily);

      if (data.paid && typeof data.paid === 'object') {
        for (const product of DONATE_PRODUCTS) {
          if (data.paid[product.id]) base.paid[product.id] = true;
        }
      }
      // Донат-покупки восстанавливают девушку и фон даже из старого сейва.
      applyPurchasedContent(base);

      if (data.shop && typeof data.shop === 'object') {
        for (const id of Object.keys(base.shop)) {
          const def = UPGRADES[id];
          const level = Math.floor(num(data.shop[id]));
          base.shop[id] = def && Number.isFinite(def.max) ? Math.min(level, def.max) : level;
        }
      }

      if (Array.isArray(data.unlocked)) {
        for (let i = 0; i < base.unlocked.length; i++) {
          base.unlocked[i] = i === 0 ? true : Boolean(data.unlocked[i]);
        }
      }

      if (data.ads && typeof data.ads === 'object') {
        for (const char of CHARACTERS) {
          if (!char.unlockAds) continue;
          const views = Math.floor(num(data.ads[char.id]));
          base.ads[char.id] = Math.max(0, Math.min(char.unlockAds, views));
        }
      }

      if (data.bgAds && typeof data.bgAds === 'object') {
        for (const bg of BACKGROUNDS) {
          if (!bg.unlockAds) continue;
          const views = Math.floor(num(data.bgAds[bg.id]));
          base.bgAds[bg.id] = Math.max(0, Math.min(bg.unlockAds, views));
        }
      }

      // Персонажи за рекламу считаются открытыми только при полном прогрессе просмотров.
      syncAdUnlocksFor(base);

      base.active = Math.floor(num(data.active));
      if (base.active < 0 || base.active >= base.unlocked.length || !base.unlocked[base.active]) {
        base.active = 0;
      }

      if (data.achievements && typeof data.achievements === 'object') {
        for (const achievement of ACHIEVEMENTS) {
          if (data.achievements[achievement.id]) base.achievements[achievement.id] = true;
        }
      }

      base.soundOn = data.soundOn !== undefined ? data.soundOn !== false : data.sound !== false;
      base.musicOn = data.musicOn !== false;

      if (data.backgrounds && data.backgrounds.owned && typeof data.backgrounds.owned === 'object') {
        for (const bg of BACKGROUNDS) {
          if (data.backgrounds.owned[bg.id]) {
            base.backgrounds.owned[bg.id] = true;
          }
        }
      }

      // Старое сохранение не должно оставлять открытыми фоны закрытых девушек.
      for (const bg of BACKGROUNDS) {
        if (backgroundCharLocked(bg, base)) {
          base.backgrounds.owned[bg.id] = false;
        }
      }

      const starterBg = BACKGROUNDS[0] || null;
      if (starterBg) base.backgrounds.owned[starterBg.id] = true;
      syncFreeBackgroundUnlocks(base);
      syncBgAdUnlocksFor(base);

      if (data.backgrounds && typeof data.backgrounds.active === 'string') {
        const requested = data.backgrounds.active;
        if (base.backgrounds.owned[requested]) base.backgrounds.active = requested;
      }
      if (!base.backgrounds.owned[base.backgrounds.active]) {
        base.backgrounds.active = starterBg ? starterBg.id : 'default';
      }

      base.tab = isTabAllowed(data.tab) ? data.tab : 'shop';
      base.lang = normalizeLang(data.lang) || base.lang;
      base.langManual = Boolean(data.langManual);
      base.lastInviteRewardAt = num(data.lastInviteRewardAt);
      base.savedAt = num(data.savedAt);
      return base;
    } catch (error) {
      return base;
    }
  }

  let state = loadState();
  currentLang = normalizeLang(state.lang) || browserLanguage();
  state.lang = currentLang;
  document.documentElement.lang = currentLang;
  const initialLocalSavedAt = Math.max(0, Number(state.savedAt) || 0);
  let paused = document.hidden;
  let lastFrame = performance.now();
  let shownSparks = state.sparks;
  let comboCount = 0;
  let comboTimer = 0;
  let feverRemaining = 0;
  let feverCooldown = 0;
  let currentTab = state.tab || 'shop';
  let lastShopUpdate = 0;
  let lastAchUpdate = 0;
  let lastTopUpdate = 0;
  let lastAchCheck = 0;
  let lastDailyCheck = 0;
  let lastProfileUpdate = 0;
  let lastClickSave = 0;
  let lastToastText = '';
  let lastToastAt = 0;
  let modalAction = null;
  let hasInteracted = false;
  let adBusy = false;
  let adBusyChar = '';
  let adBusyBg = '';

  // Звёздная комета: таймер идёт только в активной игре, полёт — 5,5 секунды.
  const COMET_MIN_DELAY = 20;
  const COMET_MAX_DELAY = 30;
  const COMET_FLIGHT_TIME = 5.5;
  const COMET_CLICK_REWARD = 12;
  const COMET_AUTO_REWARD_SECONDS = 10;
  const COMET_MIN_REWARD = 40;
  const COMET_FEVER_CUT = 25;
  const cometState = {
    active: false,
    elapsed: 0,
    duration: COMET_FLIGHT_TIME,
    points: null,
    size: 60
  };
  let cometTimer = randomCometDelay();

  // Облачко реплик: показывается на 3,2 с, затем пауза 5,5 с.
  const speechState = {
    visible: false,
    hideTimer: 0,
    token: 0,
    cooldownUntil: 0,
    currentNode: null,
    nodes: new Set()
  };
  // Реклама ВК технически недоступна (ПК/AdBlock/нет инвентаря):
  // в этом режиме рекламные этапы можно заменить искрами.
  let rewardedAdUnavailable = false;
  const REWARDED_SKIP_PRICE = 500;
  const INVITE_REWARD_BASE = 250;
  const INVITE_REWARD_COOLDOWN_MS = 60 * 60 * 1000;
  // Межстраничная реклама: первый показ — не раньше 60 секунд после старта,
  // далее не чаще одного раза в 180 секунд. После rewarded-ролика держим
  // паузу 45 секунд, чтобы два ролика не шли подряд.
  const FIRST_INTERSTITIAL_DELAY_MS = 60000;
  const INTERSTITIAL_COOLDOWN_MS = 180000;
  const POST_REWARDED_COOLDOWN_MS = 45000;
  const GAME_SESSION_STARTED_AT = Date.now();
  let lastInterstitialAt = 0;
  let lastRewardedAt = 0;
  let lbMetric = 'sparks';
  let lbRequest = 0;
  let paymentsReady = false;
  let paymentsLoading = false;
  let paymentCatalog = {};
  const verifiedPurchaseIds = new Set();

  /* ===== Справочники и условия открытия ===== */
  const LOCK_ICON = '<svg class="lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="5" y="10" width="14" height="10" rx="3"/>' +
    '<path d="M8 10V7a4 4 0 0 1 8 0v3"/>' +
  '</svg>';

  function charById(id) {
    return CHARACTERS.find((char) => char.id === id) || null;
  }

  function charIndexById(id) {
    return CHARACTERS.findIndex((char) => char.id === id);
  }

  function isCharUnlockedIn(target, id) {
    const index = charIndexById(id);
    return index > -1 && Boolean(target && Array.isArray(target.unlocked) && target.unlocked[index]);
  }

  function isCharUnlockedById(id) {
    return isCharUnlockedIn(state, id);
  }

  function backgroundCharLocked(bg, target = state) {
    return Boolean(bg && bg.requiredChar && !isCharUnlockedIn(target, bg.requiredChar));
  }

  function syncFreeBackgroundUnlocks(target) {
    if (!target || !target.backgrounds || typeof target.backgrounds.owned !== 'object') return;
    for (const bg of BACKGROUNDS) {
      if (!bg.requiredChar || Number(bg.price) > 0) continue;
      const index = charIndexById(bg.requiredChar);
      if (index > -1 && Array.isArray(target.unlocked) && target.unlocked[index]) {
        target.backgrounds.owned[bg.id] = true;
      }
    }
  }

  function adViewsFor(char) {
    if (!char || !char.unlockAds) return 0;
    const views = Math.floor(Number(state.ads && state.ads[char.id]) || 0);
    return Math.max(0, Math.min(char.unlockAds, views));
  }

  function bgAdViewsFor(bg) {
    if (!bg || !bg.unlockAds) return 0;
    const views = Math.floor(Number(state.bgAds && state.bgAds[bg.id]) || 0);
    return Math.max(0, Math.min(bg.unlockAds, views));
  }

  function isBgAdReady(bg) {
    if (!bg || !bg.unlockAds) return true;
    return bgAdViewsFor(bg) >= bg.unlockAds;
  }

  // Фон открывается только за рекламу, без привязки к девушке и цене.
  function isAdOnlyBackground(bg) {
    return Boolean(bg && bg.unlockAds && !bg.requiredChar && (Number(bg.price) || 0) <= 0);
  }

  function syncBgAdUnlocksFor(target) {
    if (!target || !target.backgrounds || !target.backgrounds.owned) return;
    if (!target.bgAds || typeof target.bgAds !== 'object') target.bgAds = createBgAdsState();

    for (const bg of BACKGROUNDS) {
      if (!bg.unlockAds) continue;
      const views = Math.max(0, Math.min(bg.unlockAds, Math.floor(Number(target.bgAds[bg.id]) || 0)));
      target.bgAds[bg.id] = views;
      // Уже открытые фоны не закрываем, но полностью просмотренные — открываем.
      if (isAdOnlyBackground(bg) && views >= bg.unlockAds) {
        target.backgrounds.owned[bg.id] = true;
      }
    }
  }

  function charUnlockPrice(char) {
    return Math.max(0, Number(char && char.unlockPrice) || 0);
  }

  function isCharLevelReady(char) {
    if (!char) return false;
    if (char.donate || char.purchase) return false;
    const level = Math.max(1, Math.floor(Number(char.unlockLevel) || 1));
    return state.level >= level;
  }

  function isCharAdReady(char) {
    if (!char || !char.unlockAds) return true;
    if (isPurchased('no_ads')) return true;
    return adViewsFor(char) >= char.unlockAds;
  }

  // Девушка открывается только за рекламу, без уровня и покупки.
  function isAdOnlyChar(char) {
    return Boolean(char && char.unlockAds && !char.unlockLevel && charUnlockPrice(char) <= 0);
  }

  function isCharReadyToBuy(char) {
    return Boolean(char) && !char.donate && !char.purchase &&
      isCharLevelReady(char) && isCharAdReady(char);
  }

  function syncAdUnlocksFor(target) {
    if (!target || !Array.isArray(target.unlocked)) return;
    if (!target.ads || typeof target.ads !== 'object') target.ads = createAdsState();
    const noAds = Boolean(target.paid && target.paid.no_ads);

    for (let i = 0; i < CHARACTERS.length; i++) {
      const char = CHARACTERS[i];
      if (!char.unlockAds || char.donate || char.purchase) continue;
      const views = Math.max(0, Math.min(char.unlockAds, Math.floor(Number(target.ads[char.id]) || 0)));
      target.ads[char.id] = views;
      // Комбинированные требования (уровень + реклама + цена) не открываются сами.
      if (isAdOnlyChar(char)) {
        // С отключённой рекламой уже открытая девушка не должна снова закрываться.
        target.unlocked[i] = noAds
          ? Boolean(target.unlocked[i]) || views >= char.unlockAds
          : views >= char.unlockAds;
      }
    }
  }

  function pluralize(count, one, few, many) {
    const n = Math.abs(count) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  }

  function adPhrase(count) {
    const word = pluralize(count, t('ads.one'), t('ads.few'), t('ads.many'));
    return t('ads.phrase', { count, word });
  }

  function unlockHint(char) {
    if (!char) return '';
    if (char.donate || char.purchase) {
      return t('heroes.donateOnly');
    }
    if (!isCharLevelReady(char)) {
      return t('heroes.needLevel', { lvl: char.unlockLevel });
    }
    if (char.unlockAds && !isCharAdReady(char)) {
      if (rewardedAdUnavailable) {
        return t('heroes.adFallbackHint', { price: formatNumber(REWARDED_SKIP_PRICE) });
      }
      return t('heroes.watchFirst', { ads: adPhrase(char.unlockAds - adViewsFor(char)) });
    }
    const price = charUnlockPrice(char);
    return price > 0
      ? t('heroes.buyFor', { price: formatNumber(price) })
      : t('heroes.free');
  }

  function unlockRequirementText(char) {
    if (!char) return '';
    if (char.donate || char.purchase) return t('bg.donate');
    if (!isCharLevelReady(char)) return t('heroes.level', { lvl: char.unlockLevel });
    if (char.unlockAds && !isCharAdReady(char)) {
      return t('heroes.ads', { done: adViewsFor(char), total: char.unlockAds });
    }
    return '✦ ' + formatNumber(charUnlockPrice(char));
  }

  /* ===== Ссылки на элементы ===== */
  const el = {
    bgLayerA: document.getElementById('bg-layer-a'),
    bgLayerB: document.getElementById('bg-layer-b'),
    canvas: document.getElementById('bg-canvas'),
    sparksValue: document.getElementById('sparks-value'),
    multValue: document.getElementById('mult-value'),
    musicToggle: document.getElementById('music-toggle'),
    soundToggle: document.getElementById('sound-toggle'),
    levelValue: document.getElementById('level-value'),
    xpLabel: document.getElementById('xp-label'),
    xpValues: document.getElementById('xp-values'),
    xpFill: document.getElementById('xp-fill'),
    xpNext: document.getElementById('xp-next'),
    stage: document.getElementById('stage'),
    stageTop: document.querySelector('.stage-top'),
    stageBottom: document.querySelector('.stage-bottom'),
    cometLayer: document.getElementById('comet-layer'),
    cometNode: document.getElementById('star-comet'),
    speechBubble: document.getElementById('speech-bubble'),
    speechText: document.getElementById('speech-text'),
    characterArea: document.getElementById('character-area'),
    characterWrap: document.getElementById('character-wrap'),
    characterImg: document.getElementById('character-img'),
    combo: document.getElementById('combo-chip'),
    clickHint: document.getElementById('click-hint'),
    charName: document.getElementById('char-name'),
    charBonus: document.getElementById('char-bonus'),
    nameplate: document.getElementById('nameplate'),
    charAffection: document.getElementById('char-affection'),
    affectionFill: document.getElementById('affection-fill'),
    giftBtn: document.getElementById('gift-btn'),
    giftPopover: document.getElementById('gift-popover'),
    giftClose: document.getElementById('gift-close'),
    giftTitle: document.getElementById('gift-title'),
    questList: document.getElementById('quest-list'),
    questSummary: document.getElementById('quest-summary'),
    questTabCount: document.getElementById('quest-tab-count'),
    clickStat: document.getElementById('click-stat'),
    autoStat: document.getElementById('auto-stat'),
    bgStat: document.getElementById('bg-stat'),
    collectionStat: document.getElementById('collection-stat'),
    langBtn: document.getElementById('lang-btn'),
    langFlag: document.getElementById('lang-flag'),
    feverBtn: document.getElementById('fever-btn'),
    feverSub: document.getElementById('fever-sub'),
    tabButtons: Array.from(document.querySelectorAll('.tab')),
    panels: Array.from(document.querySelectorAll('.tab-panel')),
    panelScroll: document.getElementById('panel-scroll'),
    shopList: document.getElementById('shop-list'),
    heroGrid: document.getElementById('hero-grid'),
    heroSummary: document.getElementById('hero-summary'),
    achList: document.getElementById('ach-list'),
    achSummary: document.getElementById('ach-summary'),
    achTabCount: document.getElementById('ach-tab-count'),
    bgGrid: document.getElementById('bg-grid'),
    bgSummary: document.getElementById('bg-summary'),
    prestigeMult: document.getElementById('prestige-mult'),
    prestigeCount: document.getElementById('prestige-count'),
    prestigeNext: document.getElementById('prestige-next'),
    bestLevel: document.getElementById('best-level'),
    totalEarned: document.getElementById('total-earned'),
    prestigeReq: document.getElementById('prestige-req'),
    prestigeBtn: document.getElementById('prestige-btn'),
    adsOffBtn: document.getElementById('ads-off-btn'),
    adsOffText: document.getElementById('ads-off-btn') ? document.getElementById('ads-off-btn').querySelector('.ads-off-text') : null,
    donateList: document.getElementById('donate-list'),
    donateNote: document.getElementById('donate-note'),
    leaderboardRoot: document.getElementById('leaderboard-root'),
    leaderboardTabs: document.getElementById('leaderboard-tabs'),
    lbBody: document.getElementById('lb-body'),
    lbFoot: document.getElementById('lb-foot'),
    adOverlay: document.getElementById('ad-overlay'),
    adTitle: document.getElementById('ad-title'),
    adText: document.getElementById('ad-text'),
    adNote: document.getElementById('ad-note'),
    adProgressFill: document.getElementById('ad-progress-fill'),
    fxLayer: document.getElementById('fx-layer'),
    critFlash: document.getElementById('crit-flash'),
    toasts: document.getElementById('toasts'),
    modal: document.getElementById('modal'),
    modalIcon: document.getElementById('modal-icon'),
    modalTitle: document.getElementById('modal-title'),
    modalText: document.getElementById('modal-text'),
    modalActions: document.querySelector('.modal-actions'),
    modalCancel: document.getElementById('modal-cancel'),
    modalConfirm: document.getElementById('modal-confirm'),
    accountBtn: document.getElementById('account-btn'),
    accountBtnImg: document.getElementById('account-btn-img'),
    accountBtnIcon: document.getElementById('account-btn-icon'),
    profileModal: document.getElementById('profile-modal'),
    profileClose: document.getElementById('profile-close'),
    profileAvatarImg: document.getElementById('profile-avatar-img'),
    profileAvatarFallback: document.getElementById('profile-avatar-fallback'),
    profileTitle: document.getElementById('profile-title'),
    profileStatus: document.getElementById('profile-status'),
    profileLogin: document.getElementById('profile-login'),
    profileShare: document.getElementById('profile-share'),
    profileInvite: document.getElementById('profile-invite'),
    profileTotalEarned: document.getElementById('profile-total-earned'),
    profileClicks: document.getElementById('profile-clicks'),
    profileCrits: document.getElementById('profile-crits'),
    profileGirls: document.getElementById('profile-girls'),
    profileBackgrounds: document.getElementById('profile-backgrounds'),
    profilePrestige: document.getElementById('profile-prestige'),
    profileBestLevel: document.getElementById('profile-best-level'),
    profilePlayTime: document.getElementById('profile-play-time')
  };

  /* ===== Форматирование ===== */
  function formatNumber(value) {
    if (!Number.isFinite(value)) return '0';
    const negative = value < 0;
    const n = Math.abs(value);
    if (n < 1000) return (negative ? '−' : '') + String(Math.floor(n));

    const units = numberUnits();
    let tier = Math.min(Math.floor(Math.log10(n) / 3), units.length - 1);
    let scaled = n / Math.pow(1000, tier);
    if (scaled >= 999.5 && tier < units.length - 1) {
      tier += 1;
      scaled /= 1000;
    }

    let text = scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1);
    text = text.replace(/\.0$/, '').replace('.', decimalSeparator());
    return (negative ? '−' : '') + text + units[tier];
  }

  function formatRate(value) {
    if (!Number.isFinite(value) || value <= 0) return '0';
    if (value < 10) {
      return value.toFixed(1).replace(/\.0$/, '').replace('.', decimalSeparator());
    }
    return formatNumber(value);
  }

  function formatPercent(fraction) {
    const percent = Math.round(fraction * 1000) / 10;
    return String(percent).replace('.', decimalSeparator()) + '%';
  }

  function formatMult(multiplier) {
    let text = (Math.round(multiplier * 100) / 100).toFixed(2);
    text = text.replace(/0+$/, '').replace(/\.$/, '').replace('.', decimalSeparator());
    return '×' + text;
  }

  function formatTime(seconds) {
    return String(Math.max(0, Math.ceil(seconds)));
  }

  function formatDuration(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    if (hours > 0 && minutes > 0) return t('time.hoursMinutes', { h: hours, m: minutes });
    if (hours > 0) return t('time.hours', { h: hours });
    if (minutes > 0) return t('time.minutes', { m: minutes });
    return t('time.seconds', { s: Math.max(1, total) });
  }

  /* ===== Экономика ===== */
  function activeCharacter() {
    return CHARACTERS[state.active] || CHARACTERS[0] || null;
  }

  function charBonus(type) {
    const char = activeCharacter();
    if (!char || char.bonusType !== type) return 0;
    const value = Number(char.bonusValue);
    return Number.isFinite(value) ? value : 0;
  }

  function charCritPower() {
    const char = activeCharacter();
    if (!char || char.bonusType !== 'crit') return 0;
    const value = Number(char.critPower);
    return Number.isFinite(value) ? value : 0;
  }

  function ownedBackgroundCount() {
    let count = 0;
    for (const bg of BACKGROUNDS) {
      if ((bg.requiredChar || bg.donate || bg.purchase || bg.unlockAds) && state.backgrounds.owned[bg.id]) count += 1;
    }
    return count;
  }

  function backgroundBonus() {
    let bonus = 0;
    for (const bg of BACKGROUNDS) {
      if (state.backgrounds.owned[bg.id]) bonus += Number(bg.bonus) || 0;
    }
    return bonus;
  }

  // Каждая открытая девушка, кроме стартовой Мидории, даёт +5% к общему доходу.
  const COLLECTION_BONUS_PER_GIRL = 0.05;

  function collectionUnlockedCount() {
    let count = 0;
    for (let i = 1; i < CHARACTERS.length; i++) {
      if (state.unlocked[i]) count += 1;
    }
    return count;
  }

  function collectionBonus() {
    return collectionUnlockedCount() * COLLECTION_BONUS_PER_GIRL;
  }

  function xpNeeded(level) {
    return Math.round(100 * Math.pow(level, 1.95));
  }

  function upgradeCost(def, level) {
    return Math.floor(def.baseCost * Math.pow(1.32, level));
  }

  function affectionEntry(charId) {
    if (!state.affection || typeof state.affection !== 'object') state.affection = createAffectionState();
    let entry = state.affection[charId];
    if (!entry || typeof entry !== 'object') {
      entry = { level: 1, xp: 0 };
      state.affection[charId] = entry;
    }
    entry.level = Math.max(1, Math.min(AFFECTION_MAX_LEVEL, Math.floor(Number(entry.level) || 1)));
    entry.xp = Math.max(0, Math.floor(Number(entry.xp) || 0));
    if (entry.level >= AFFECTION_MAX_LEVEL) entry.xp = 0;
    return entry;
  }

  function affectionInfo(charId) {
    const entry = affectionEntry(charId);
    const maxed = entry.level >= AFFECTION_MAX_LEVEL;
    const need = maxed ? 0 : affectionThreshold(entry.level);
    const percent = maxed ? 1 : Math.max(0, Math.min(1, entry.xp / need));
    return { level: entry.level, xp: entry.xp, need, percent, maxed };
  }

  function affectionBonus() {
    if (!state || !state.affection) return 0;
    let total = 0;
    for (const char of CHARACTERS) {
      const entry = state.affection[char.id];
      if (!entry) continue;
      const level = Math.max(1, Math.min(AFFECTION_MAX_LEVEL, Math.floor(Number(entry.level) || 1)));
      total += (level - 1) * AFFECTION_BONUS_PER_LEVEL;
    }
    return total;
  }

  function globalMultiplier() {
    return (1 + 0.5 * state.prestige) * (1 + charBonus('all') + backgroundBonus() + collectionBonus() + affectionBonus());
  }

  function clickPower() {
    return (2 + 1 * state.shop.click) * (1 + charBonus('click'));
  }

  function clickGain() {
    return Math.max(1, Math.round(clickPower() * globalMultiplier()));
  }

  function autoPerSecond() {
    const base = state.shop.auto * 1;
    return base * globalMultiplier() * (1 + charBonus('auto'));
  }

  function critChance() {
    return Math.min(0.75, 0.05 + 0.015 * state.shop.critChance + charBonus('crit'));
  }

  function critMultiplier() {
    return 2 + 0.25 * state.shop.critPower + charCritPower();
  }

  function feverDuration() {
    return state.shop.fever > 0 ? 15 + 2 * (state.shop.fever - 1) : 15;
  }

  function feverMultiplier() {
    return state.shop.fever > 0 ? 2 + 0.5 * (state.shop.fever - 1) : 1;
  }

  function feverActive() {
    return feverRemaining > 0;
  }

  function maxCombo() {
    return 10;
  }

  function comboBonus() {
    return 1 + Math.min(comboCount, maxCombo()) * 0.02;
  }

  function wisdomMultiplier() {
    return 1 + 0.08 * state.shop.wisdom;
  }

  function addAffectionXp(charId, amount) {
    const entry = affectionEntry(charId);
    let remaining = Math.max(0, Math.floor(Number(amount) || 0));
    let levels = 0;

    if (entry.level >= AFFECTION_MAX_LEVEL) {
      return { levels: 0, level: entry.level };
    }

    while (remaining > 0 && entry.level < AFFECTION_MAX_LEVEL) {
      const room = Math.max(1, affectionThreshold(entry.level) - entry.xp);
      if (remaining >= room) {
        remaining -= room;
        entry.level += 1;
        entry.xp = 0;
        levels += 1;
      } else {
        entry.xp += remaining;
        remaining = 0;
      }
    }

    if (entry.level >= AFFECTION_MAX_LEVEL) entry.xp = 0;
    return { levels, level: entry.level };
  }

  function giftCost(gift) {
    const level = Math.max(1, Math.floor(Number(state.level) || 1));
    return Math.max(1, Math.floor(gift.costBase * level));
  }

  function questReward(id) {
    const def = DAILY_QUESTS[id];
    if (!def) return 0;
    return Math.max(1, Math.floor(def.rewardBase * Math.max(1, Math.floor(Number(state.level) || 1))));
  }

  function refreshDailyIfNeeded() {
    const today = todayKey();
    if (!state.daily || typeof state.daily !== 'object' || state.daily.date !== today) {
      state.daily = createDailyState(today);
      return true;
    }
    return false;
  }

  /* ===== Сохранение ===== */
  const CLOUD_SAVE_INTERVAL_MS = 12000;
  let cloudAuthorized = false;
  let cloudSaving = false;
  let cloudSavePending = false;
  let cloudSavePendingForce = false;
  let cloudSaveTimer = 0;
  let lastCloudSaveAt = 0;
  let lastCloudSentSavedAt = 0;

  function isCloudSaveAvailable() {
    return Boolean(sdk && cloudAuthorized && typeof sdk.saveData === 'function');
  }

  async function performCloudSave() {
    if (!isCloudSaveAvailable()) return;
    if (cloudSaving) {
      cloudSavePending = true;
      return;
    }

    const savedAt = Number(state.savedAt) || 0;
    if (savedAt > 0 && savedAt === lastCloudSentSavedAt) return;

    cloudSaving = true;
    try {
      const saved = await sdk.saveData(state);
      if (!saved) return;
      lastCloudSaveAt = Date.now();
      lastCloudSentSavedAt = savedAt;
    } catch (error) {
      /* Облако может быть временно недоступно — игра продолжает работать. */
    } finally {
      cloudSaving = false;
      if (cloudSavePending) {
        const force = cloudSavePendingForce;
        cloudSavePending = false;
        cloudSavePendingForce = false;
        scheduleCloudSave(force);
      }
    }
  }

  function scheduleCloudSave(force = false) {
    if (!isCloudSaveAvailable()) return;

    if (cloudSaving) {
      cloudSavePending = true;
      cloudSavePendingForce = cloudSavePendingForce || force;
      return;
    }

    if (force) {
      if (cloudSaveTimer) {
        window.clearTimeout(cloudSaveTimer);
        cloudSaveTimer = 0;
      }
      void performCloudSave();
      return;
    }

    const elapsed = Date.now() - lastCloudSaveAt;
    if (elapsed >= CLOUD_SAVE_INTERVAL_MS) {
      void performCloudSave();
      return;
    }

    if (cloudSaveTimer) return;
    cloudSaveTimer = window.setTimeout(() => {
      cloudSaveTimer = 0;
      void performCloudSave();
    }, CLOUD_SAVE_INTERVAL_MS - elapsed);
  }

  function applyCloudState(cloudSave) {
    if (!cloudSave || typeof cloudSave !== 'object') return false;

    // Новое устройство/чистый кэш: локальный прогресс пуст, а в облаке есть
    // достижения игрока — принимаем облако безусловно, игнорируя метку времени.
    const localIsEmpty = state.clicks === 0 && state.totalEarned === 0 &&
      state.prestige === 0 && state.level === 1;
    const cloudHasProgress = Number(cloudSave.clicks) > 0 || Number(cloudSave.totalEarned) > 0 ||
      Number(cloudSave.prestige) > 0 || Number(cloudSave.level) > 1;

    if (!(localIsEmpty && cloudHasProgress)) {
      const cloudSavedAt = Number(cloudSave.savedAt);
      if (!Number.isFinite(cloudSavedAt) || cloudSavedAt <= initialLocalSavedAt) return false;
    }

    state = loadState(JSON.stringify(cloudSave));
    const nextLang = normalizeLang(state.lang) || currentLang;
    const langChanged = nextLang !== currentLang;
    currentLang = nextLang;
    state.lang = nextLang;
    document.documentElement.lang = nextLang;
    // Подтверждённые платформой покупки важнее облачного сейва.
    for (const id of verifiedPurchaseIds) {
      if (state.paid && state.paid[id] !== undefined) state.paid[id] = true;
    }
    applyPurchasedContent(state);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (error) {
      /* Локальное сохранение необязательно. */
    }

    if (langChanged) {
      document.title = t('app.title') + ' — ' + t('app.subtitle');
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.content = t('app.description');
      applyStaticTranslations();
      buildShop();
      buildAchievementsList();
      buildBackgrounds();
      renderDonate();
    }
    updateLanguageButton();

    announcedAvailable.clear();
    shownSparks = state.sparks;
    comboCount = 0;
    comboTimer = 0;
    feverRemaining = 0;
    feverCooldown = 0;
    document.body.classList.remove('fever');
    el.sparksValue.textContent = formatNumber(state.sparks);
    el.combo.classList.remove('show');

    applyCharacter(true);
    applyBackground(true);
    renderHeroes();
    renderQuests();
    updateGiftUI();
    updateAffectionUI();
    updateShop();
    updateStats();
    updateTop(true);
    renderPrestige();
    updateAchievements();
    updateBackgrounds();
    updateFeverButton(true);
    updateAudioButtons();
    renderDonate();
    updateAdsOffButton();
    switchTab(state.tab || 'shop');

    if (state.clicks > 0) el.clickHint.classList.add('is-hidden');
    lastFrame = performance.now();
    return true;
  }

  async function initCloudPlayer() {
    cloudAuthorized = false;
    if (!sdk || typeof sdk.getPlayer !== 'function' || typeof sdk.loadData !== 'function') return false;
    if (typeof sdk.isCloudAvailable === 'function' && !sdk.isCloudAvailable()) return false;

    try {
      const player = await sdk.getPlayer();
      if (!player || !player.isAuth) return false;

      const cloudSave = await sdk.loadData();
      if (cloudSave) applyCloudState(cloudSave);

      cloudAuthorized = true;
      return true;
    } catch (error) {
      cloudAuthorized = false;
      return false;
    }
  }

  function saveState(touchTimestamp = true, forceCloud = false) {
    try {
      if (touchTimestamp) state.savedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (error) {
      /* Хранилище может быть недоступно — игра продолжает работать. */
    }
    scheduleCloudSave(forceCloud);
  }

  /* ===== Фоновое изображение ===== */
  let bgFrontIndex = 0;
  let bgInitialized = false;

  function backgroundById(id) {
    return BACKGROUNDS.find((bg) => bg.id === id) || BACKGROUNDS[0] || null;
  }

  function backgroundCss(bg) {
    if (!bg) return 'none';
    if (bg.file) return 'url("' + bg.file + '")';
    return bg.css || 'none';
  }

  function applyBackground(instant = false) {
    const bg = backgroundById(state.backgrounds.active);
    if (!bg || !el.bgLayerA || !el.bgLayerB) return;

    const layers = [el.bgLayerA, el.bgLayerB];

    if (!bgInitialized) {
      const first = layers[0];
      first.style.backgroundImage = backgroundCss(bg);
      first.style.backgroundColor = bg.accent || '#0c081d';
      first.classList.add('is-visible');
      layers[1].classList.remove('is-visible');
      bgInitialized = true;
      bgFrontIndex = 0;
      return;
    }

    const current = layers[bgFrontIndex];
    const next = layers[1 - bgFrontIndex];
    next.style.backgroundImage = backgroundCss(bg);
    next.style.backgroundColor = bg.accent || '#0c081d';

    if (instant) {
      next.style.transition = 'none';
      next.classList.add('is-visible');
      current.classList.remove('is-visible');
      void next.offsetWidth;
      next.style.transition = '';
    } else {
      next.classList.add('is-visible');
      current.classList.remove('is-visible');
    }

    bgFrontIndex = 1 - bgFrontIndex;
  }

  /* ===== Звук ===== */
  let audioCtx = null;
  let masterGain = null;

  const sound = {
    clickPool: [],
    clickIndex: 0,
    crit: null,
    levelUp: null,
    music: null,
    voice: null,
    voicePlaying: false,
    voiceCooldownUntil: 0,
    musicStarted: false,
    musicStarting: false,
    pendingMusic: false,
    musicFadeTimer: 0
  };

  function ensureAudio() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = state.soundOn ? 0.9 : 0.0001;
        masterGain.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch (error) {
      return null;
    }
  }

  function tone(freq, duration = 0.08, type = 'sine', volume = 0.05, delay = 0, slideTo = null) {
    if (!state.soundOn || paused) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), start);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    } catch (error) {
      /* Не мешаем игре, если звук недоступен. */
    }
  }

  function initAudio() {
    try {
      if (!window.Audio) return;

      if (AUDIO_FILES.music) {
        sound.music = new Audio(AUDIO_FILES.music);
        sound.music.loop = true;
        sound.music.preload = 'auto';
        sound.music.volume = 0;
      }

      if (AUDIO_FILES.click) {
        const poolSize = Math.max(1, Number(AUDIO_FILES.clickPoolSize) || 4);
        for (let i = 0; i < poolSize; i++) {
          const audio = new Audio(AUDIO_FILES.click);
          audio.preload = 'auto';
          audio.volume = 0.42;
          sound.clickPool.push(audio);
        }
      }

      if (AUDIO_FILES.crit) {
        sound.crit = new Audio(AUDIO_FILES.crit);
        sound.crit.preload = 'auto';
        sound.crit.volume = 0.55;
      }

      if (AUDIO_FILES.levelUp) {
        sound.levelUp = new Audio(AUDIO_FILES.levelUp);
        sound.levelUp.preload = 'auto';
        sound.levelUp.volume = 0.5;
      }
    } catch (error) {
      /* Аудио не критично для игры. */
    }
  }

  function playClickSound(isCrit) {
    if (!state.soundOn || paused) return;

    try {
      let node;
      if (isCrit) {
        node = sound.crit;
      } else if (sound.clickPool.length > 0) {
        node = sound.clickPool[sound.clickIndex % sound.clickPool.length];
        sound.clickIndex += 1;
      }
      if (!node) return;
      node.pause();
      node.currentTime = 0;
      if (!isCrit) {
        const min = Number(AUDIO_FILES.clickRateMin) || 0.96;
        const max = Number(AUDIO_FILES.clickRateMax) || 1.04;
        node.playbackRate = Math.min(4, Math.max(0.5, min + Math.random() * (max - min)));
      } else {
        node.playbackRate = 1;
      }
      const promise = node.play();
      if (promise && typeof promise.catch === 'function') promise.catch(() => {});
    } catch (error) {
      /* Без звука. */
    }
  }

  function playLevelSound() {
    if (!state.soundOn || paused || !sound.levelUp) return;
    try {
      sound.levelUp.pause();
      sound.levelUp.currentTime = 0;
      const promise = sound.levelUp.play();
      if (promise && typeof promise.catch === 'function') promise.catch(() => {});
    } catch (error) {
      /* Без звука. */
    }
  }

  function fadeMusic(target, duration = 900, pauseAtEnd = false) {
    if (!sound.music) return;
    if (sound.musicFadeTimer) {
      window.clearInterval(sound.musicFadeTimer);
      sound.musicFadeTimer = 0;
    }

    const startVolume = sound.music.volume;
    const startTime = performance.now();
    const safeDuration = Math.max(60, duration);

    sound.musicFadeTimer = window.setInterval(() => {
      if (!sound.music) return;
      const progress = Math.min(1, (performance.now() - startTime) / safeDuration);
      sound.music.volume = Math.max(0, Math.min(1, startVolume + (target - startVolume) * progress));
      if (progress >= 1) {
        window.clearInterval(sound.musicFadeTimer);
        sound.musicFadeTimer = 0;
        if (pauseAtEnd) {
          try {
            sound.music.pause();
          } catch (error) {
            /* Без звука. */
          }
        }
      }
    }, 40);
  }

  function startMusic() {
    if (!state.musicOn || paused || !sound.music || sound.musicStarting) return;
    if (sound.musicStarted && !sound.music.paused) return;

    sound.musicStarting = true;
    try {
      sound.music.volume = 0;
      const promise = sound.music.play();
      if (promise && typeof promise.then === 'function') {
        promise.then(() => {
          sound.musicStarting = false;
          sound.musicStarted = true;
          sound.pendingMusic = false;
          fadeMusic(Number(AUDIO_FILES.musicVolume) || 0.25, 1100);
        }).catch(() => {
          sound.musicStarting = false;
          sound.pendingMusic = true;
        });
      } else {
        sound.musicStarting = false;
        sound.musicStarted = true;
        fadeMusic(Number(AUDIO_FILES.musicVolume) || 0.25, 1100);
      }
    } catch (error) {
      sound.musicStarting = false;
      sound.pendingMusic = true;
    }
  }

  function resumeMusic() {
    if (!state.musicOn || paused || !sound.music || !sound.musicStarted) return;
    if (!sound.music.paused) return;
    try {
      const promise = sound.music.play();
      if (promise && typeof promise.then === 'function') {
        promise.then(() => {
          sound.pendingMusic = false;
          fadeMusic(Number(AUDIO_FILES.musicVolume) || 0.25, 700);
        }).catch(() => {
          sound.pendingMusic = true;
        });
      }
    } catch (error) {
      sound.pendingMusic = true;
    }
  }

  function stopVoice(applyCooldown = true) {
    if (sound.voice) {
      try {
        sound.voice.pause();
        sound.voice.currentTime = 0;
      } catch (error) {
        /* Без звука. */
      }
      sound.voice = null;
    }
    sound.voicePlaying = false;
    if (applyCooldown) {
      sound.voiceCooldownUntil = performance.now() + (Number(AUDIO_FILES.voiceCooldownMs) || 4000);
    }
  }

  function stopOneShotSounds() {
    try {
      for (const node of sound.clickPool) {
        node.pause();
        node.currentTime = 0;
      }
      if (sound.crit) {
        sound.crit.pause();
        sound.crit.currentTime = 0;
      }
      if (sound.levelUp) {
        sound.levelUp.pause();
        sound.levelUp.currentTime = 0;
      }
    } catch (error) {
      /* Без звука. */
    }
    stopVoice(true);
  }

  function maybePlayGirlVoice() {
    if (!state.soundOn || paused || sound.voicePlaying) return false;
    if (performance.now() < sound.voiceCooldownUntil) return false;

    const baseList = Array.isArray(AUDIO_FILES.girlSounds) ? AUDIO_FILES.girlSounds : [];
    const char = activeCharacter();
    const list = char && char.customSound ? [char.customSound] : baseList;
    if (list.length === 0 || !window.Audio) return false;

    const chance = Number(AUDIO_FILES.voiceChance);
    if (Math.random() >= (Number.isFinite(chance) ? chance : 0.2)) return false;

    try {
      const voice = new Audio(list[Math.floor(Math.random() * list.length)]);
      sound.voice = voice;
      sound.voicePlaying = true;
      voice.volume = 0.75;

      const finish = () => {
        if (sound.voice !== voice) return;
        sound.voice = null;
        sound.voicePlaying = false;
        sound.voiceCooldownUntil = performance.now() + (Number(AUDIO_FILES.voiceCooldownMs) || 4000);
      };

      voice.addEventListener('ended', finish, { once: true });
      voice.addEventListener('error', finish, { once: true });

      const promise = voice.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => finish());
      }
      return true;
    } catch (error) {
      sound.voice = null;
      sound.voicePlaying = false;
      sound.voiceCooldownUntil = performance.now() + (Number(AUDIO_FILES.voiceCooldownMs) || 4000);
      return false;
    }
  }

  function updateAudioButtons() {
    if (el.musicToggle) {
      el.musicToggle.classList.toggle('is-off', !state.musicOn);
      el.musicToggle.setAttribute('aria-label', state.musicOn ? t('audio.musicOffAria') : t('audio.musicOnAria'));
      el.musicToggle.setAttribute('title', state.musicOn ? t('audio.musicOnTitle') : t('audio.musicOffTitle'));
    }
    if (el.soundToggle) {
      el.soundToggle.classList.toggle('is-off', !state.soundOn);
      el.soundToggle.setAttribute('aria-label', state.soundOn ? t('audio.soundOffAria') : t('audio.soundOnAria'));
      el.soundToggle.setAttribute('title', state.soundOn ? t('audio.soundOnTitle') : t('audio.soundOffTitle'));
    }
  }

  function toggleMusic() {
    state.musicOn = !state.musicOn;
    updateAudioButtons();

    if (state.musicOn) {
      hasInteracted = true;
      if (sound.musicFadeTimer) {
        window.clearInterval(sound.musicFadeTimer);
        sound.musicFadeTimer = 0;
      }
      if (sound.music && !sound.music.paused && sound.musicStarted) {
        fadeMusic(Number(AUDIO_FILES.musicVolume) || 0.25, 300);
      } else {
        startMusic();
      }
    } else {
      fadeMusic(0, 350, true);
      sound.pendingMusic = false;
    }

    saveState();
  }

  function toggleSounds() {
    state.soundOn = !state.soundOn;
    updateAudioButtons();

    if (masterGain && audioCtx) {
      try {
        masterGain.gain.setTargetAtTime(state.soundOn ? 0.9 : 0.0001, audioCtx.currentTime, 0.02);
      } catch (error) {
        /* Без звука. */
      }
    }

    if (!state.soundOn) {
      stopOneShotSounds();
    } else {
      ensureAudio();
      tone(660, 0.08, 'triangle', 0.04);
    }

    saveState();
  }

  function suspendAudio() {
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend().catch(() => {});
    }
  }

  function resumeAudio() {
    if (audioCtx && state.soundOn && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function pauseForVisibility() {
    hideSpeech();
    closeGiftPopover();
    if (sound.musicFadeTimer) {
      window.clearInterval(sound.musicFadeTimer);
      sound.musicFadeTimer = 0;
    }
    if (sound.music && !sound.music.paused) {
      try {
        sound.music.pause();
      } catch (error) {
        /* Без звука. */
      }
    }
    stopOneShotSounds();
  }

  let externalPauseCount = 0;
  let gameplayActive = false;

  function isAnyModalOpen() {
    return Boolean(
      (el.modal && !el.modal.hidden) ||
      (el.profileModal && !el.profileModal.hidden)
    );
  }

  function isAdOverlayOpen() {
    return Boolean(el.adOverlay && !el.adOverlay.hidden);
  }

  // Комета и облачко живут только в активной игре без модальных окон.
  function canShowSceneOverlays() {
    return !paused && !document.hidden && !isAnyModalOpen() && !isAdOverlayOpen();
  }

  function startGameplay() {
    if (gameplayActive || !sdk || typeof sdk.gameplayStart !== 'function') return;
    gameplayActive = true;
    void sdk.gameplayStart();
  }

  function stopGameplay() {
    if (!gameplayActive) return;
    gameplayActive = false;
    if (sdk && typeof sdk.gameplayStop === 'function') void sdk.gameplayStop();
  }

  function syncGameplayState() {
    const shouldRun = Boolean(sdk) &&
      !document.hidden &&
      externalPauseCount === 0 &&
      !isAnyModalOpen();
    if (shouldRun) startGameplay();
    else stopGameplay();
  }

  function beginExternalPause() {
    externalPauseCount += 1;
    if (externalPauseCount !== 1) return;
    paused = true;
    pauseForVisibility();
    suspendAudio();
    syncGameplayState();
  }

  function endExternalPause() {
    if (externalPauseCount === 0) return;
    externalPauseCount -= 1;
    if (externalPauseCount > 0) return;

    if (!document.hidden) {
      paused = false;
      lastFrame = performance.now();
      resumeAudio();
      resumeMusic();
    }
    syncGameplayState();
  }

  /* ===== Фоновые частицы ===== */
  const bg = {
    ctx: null,
    width: 0,
    height: 0,
    dpr: 1,
    particles: [],
    stars: []
  };

  function initCanvas() {
    if (!el.canvas) return;
    bg.ctx = el.canvas.getContext('2d');
    if (!bg.ctx) return;
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  function resizeCanvas() {
    if (!bg.ctx) return;
    bg.dpr = Math.min(2, window.devicePixelRatio || 1);
    bg.width = window.innerWidth;
    bg.height = window.innerHeight;
    el.canvas.width = Math.floor(bg.width * bg.dpr);
    el.canvas.height = Math.floor(bg.height * bg.dpr);
    el.canvas.style.width = bg.width + 'px';
    el.canvas.style.height = bg.height + 'px';
    bg.ctx.setTransform(bg.dpr, 0, 0, bg.dpr, 0, 0);
    createBgParticles();
  }

  function createBgParticles() {
    const count = Math.round(Math.min(44, Math.max(20, bg.width / 34)));
    bg.particles = [];
    const colors = ['255, 143, 199', '167, 139, 250', '124, 231, 255', '255, 211, 110', '143, 240, 197'];
    for (let i = 0; i < count; i++) {
      bg.particles.push({
        x: Math.random() * bg.width,
        y: Math.random() * bg.height,
        radius: 1.4 + Math.random() * 3.6,
        speed: 6 + Math.random() * 16,
        drift: -8 + Math.random() * 16,
        alpha: 0.1 + Math.random() * 0.26,
        phase: Math.random() * Math.PI * 2,
        wobble: 0.4 + Math.random() * 1.1,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
    bg.stars = [];
    const starCount = Math.round(Math.min(34, bg.width / 40));
    for (let i = 0; i < starCount; i++) {
      bg.stars.push({
        x: Math.random() * bg.width,
        y: Math.random() * bg.height,
        radius: 0.5 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.9,
        alpha: 0.2 + Math.random() * 0.55
      });
    }
  }

  function drawBackground(dt, time) {
    if (!bg.ctx) return;
    const ctx = bg.ctx;
    ctx.clearRect(0, 0, bg.width, bg.height);

    for (const star of bg.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * star.speed + star.phase));
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (star.alpha * twinkle).toFixed(3) + ')';
      ctx.fill();
    }

    for (const particle of bg.particles) {
      particle.y -= particle.speed * dt;
      particle.x += Math.sin(time * particle.wobble + particle.phase) * particle.drift * dt;
      if (particle.y < -20) {
        particle.y = bg.height + 20;
        particle.x = Math.random() * bg.width;
      }
      if (particle.x < -20) particle.x = bg.width + 20;
      if (particle.x > bg.width + 20) particle.x = -20;

      const pulse = 0.7 + 0.3 * Math.sin(time * 1.4 + particle.phase);
      const radius = particle.radius * pulse;
      const gradient = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, radius * 5);
      gradient.addColorStop(0, 'rgba(' + particle.color + ', ' + (particle.alpha * pulse).toFixed(3) + ')');
      gradient.addColorStop(1, 'rgba(' + particle.color + ', 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, radius * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ===== Визуальные эффекты ===== */
  const SPARK_COLORS = ['#ffb3dd', '#c9b6ff', '#9ff5ff', '#fff6c9', '#8ff0c5'];
  const EMOTIONS = ['💖', '✨', '⭐', '💕', '🌟', '💗'];

  function spawnFloatNumber(x, y, amount, isCrit) {
    const node = document.createElement('div');
    node.className = 'float-num' + (isCrit ? ' crit' : '');

    if (isCrit) {
      const label = document.createElement('span');
      label.className = 'crit-label';
      label.textContent = t('stage.crit');
      node.appendChild(label);
    }

    const value = document.createElement('span');
    value.textContent = '+' + formatNumber(amount);
    node.appendChild(value);
    node.style.left = Math.round(x) + 'px';
    node.style.top = Math.round(y) + 'px';
    el.fxLayer.appendChild(node);
    window.setTimeout(() => node.remove(), 1050);
  }

  function spawnFloatText(x, y, text, isCrit = false) {
    const node = document.createElement('div');
    node.className = 'float-num' + (isCrit ? ' crit' : '');

    const value = document.createElement('span');
    value.textContent = text;
    node.appendChild(value);
    node.style.left = Math.round(x) + 'px';
    node.style.top = Math.round(y) + 'px';
    el.fxLayer.appendChild(node);
    window.setTimeout(() => node.remove(), 1050);
  }

  function spawnSparks(x, y, isCrit, count) {
    const total = count || (isCrit ? 14 : 8);
    for (let i = 0; i < total; i++) {
      const spark = document.createElement('span');
      spark.className = 'click-spark';
      spark.textContent = '✦';
      const angle = Math.random() * Math.PI * 2;
      const distance = (isCrit ? 55 : 30) + Math.random() * (isCrit ? 85 : 48);
      spark.style.setProperty('--dx', Math.cos(angle) * distance + 'px');
      spark.style.setProperty('--dy', (Math.sin(angle) * distance - 18) + 'px');
      spark.style.left = Math.round(x) + 'px';
      spark.style.top = Math.round(y) + 'px';
      spark.style.color = isCrit
        ? (Math.random() < 0.6 ? '#ffd36e' : '#fff3c4')
        : SPARK_COLORS[i % SPARK_COLORS.length];
      spark.style.fontSize = (8 + Math.random() * (isCrit ? 12 : 8)) + 'px';
      spark.style.animationDelay = Math.round(Math.random() * 45) + 'ms';
      el.fxLayer.appendChild(spark);
      window.setTimeout(() => spark.remove(), 900);
    }
  }

  let lastCritFlash = 0;

  function flashCrit() {
    const now = performance.now();
    if (now - lastCritFlash < 220) return;
    lastCritFlash = now;
    el.critFlash.classList.remove('active');
    void el.critFlash.offsetWidth;
    el.critFlash.classList.add('active');
  }

  function animateCharacterHit() {
    el.characterWrap.classList.remove('is-hit');
    void el.characterWrap.offsetWidth;
    el.characterWrap.classList.add('is-hit');
  }

  function celebrateVoice() {
    if (!el.characterWrap) return;
    el.characterWrap.classList.remove('is-hit');
    el.characterWrap.classList.remove('is-joy');
    void el.characterWrap.offsetWidth;
    el.characterWrap.classList.add('is-joy');

    const rect = el.characterArea.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height * 0.38;

    for (let i = 0; i < 5; i++) {
      const sticker = document.createElement('span');
      sticker.className = 'emotion-sticker';
      sticker.textContent = EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)];
      sticker.style.left = Math.round(centerX + (Math.random() - 0.5) * rect.width * 0.55) + 'px';
      sticker.style.top = Math.round(centerY + (Math.random() - 0.5) * rect.height * 0.35) + 'px';
      sticker.style.fontSize = (18 + Math.random() * 16) + 'px';
      sticker.style.animationDelay = Math.round(Math.random() * 160) + 'ms';
      el.fxLayer.appendChild(sticker);
      window.setTimeout(() => sticker.remove(), 1500);
    }
  }

  function burstAtStageCenter(isCrit) {
    const rect = el.characterArea.getBoundingClientRect();
    spawnSparks(rect.left + rect.width / 2, rect.top + rect.height * 0.45, isCrit, isCrit ? 18 : 12);
  }

  /* ===== Звёздная комета ===== */
  function randomCometDelay() {
    return COMET_MIN_DELAY + Math.random() * (COMET_MAX_DELAY - COMET_MIN_DELAY);
  }

  function buildCometPath(width, height) {
    const pad = 70;
    const roll = Math.random();
    let start;
    let end;

    if (roll < 0.42) {
      start = { x: -pad, y: height * (0.1 + Math.random() * 0.62) };
      end = { x: width + pad, y: height * (0.08 + Math.random() * 0.7) };
    } else if (roll < 0.76) {
      start = { x: width + pad, y: height * (0.1 + Math.random() * 0.6) };
      end = { x: -pad, y: height * (0.1 + Math.random() * 0.68) };
    } else {
      start = { x: width * (0.12 + Math.random() * 0.76), y: -pad };
      end = { x: width * (0.08 + Math.random() * 0.84), y: height + pad };
    }

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const bend = (Math.random() * 2 - 1) * Math.min(width, height) * 0.16;

    return [
      start,
      { x: start.x + dx * 0.3 + nx * bend, y: start.y + dy * 0.3 + ny * bend },
      { x: start.x + dx * 0.7 + nx * bend * 0.55, y: start.y + dy * 0.7 + ny * bend * 0.55 },
      end
    ];
  }

  function cometPointAt(points, progress) {
    const t = Math.max(0, Math.min(1, progress));
    const mt = 1 - t;
    const a = mt * mt * mt;
    const b = 3 * mt * mt * t;
    const c = 3 * mt * t * t;
    const d = t * t * t;
    const p0 = points[0];
    const p1 = points[1];
    const p2 = points[2];
    const p3 = points[3];

    const x = a * p0.x + b * p1.x + c * p2.x + d * p3.x;
    const y = a * p0.y + b * p1.y + c * p2.y + d * p3.y;
    const dx = 3 * mt * mt * (p1.x - p0.x) + 6 * mt * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
    const dy = 3 * mt * mt * (p1.y - p0.y) + 6 * mt * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);

    return { x, y, angle: Math.atan2(dy, dx) * 180 / Math.PI };
  }

  function positionCometAt(progress) {
    if (!el.cometNode || !cometState.points) return;
    const point = cometPointAt(cometState.points, progress);
    const half = (cometState.size || 60) / 2;
    el.cometNode.style.transform = 'translate3d(' +
      (point.x - half).toFixed(2) + 'px, ' +
      (point.y - half).toFixed(2) + 'px, 0) rotate(' +
      point.angle.toFixed(2) + 'deg)';
  }

  function spawnComet() {
    if (!el.stage || !el.cometNode || cometState.active) return;
    const width = el.stage.clientWidth;
    const height = el.stage.clientHeight;
    if (width < 140 || height < 140) {
      cometTimer = 5;
      return;
    }

    el.cometNode.hidden = false;
    cometState.size = el.cometNode.offsetWidth || 60;
    cometState.points = buildCometPath(width, height);
    cometState.elapsed = 0;
    cometState.duration = COMET_FLIGHT_TIME;
    cometState.active = true;
    cometTimer = randomCometDelay();

    el.cometNode.classList.remove('is-visible');
    positionCometAt(0);
    void el.cometNode.offsetWidth;
    el.cometNode.classList.add('is-visible');
  }

  function endComet() {
    cometState.active = false;
    cometState.points = null;
    if (el.cometNode) {
      el.cometNode.classList.remove('is-visible');
      el.cometNode.hidden = true;
    }
  }

  function updateComet(dt) {
    if (!canShowSceneOverlays()) return;

    cometTimer -= dt;
    if (!cometState.active) {
      if (cometTimer <= 0) spawnComet();
      return;
    }

    cometState.elapsed += dt;
    const progress = Math.min(1, cometState.elapsed / cometState.duration);
    positionCometAt(progress);

    if (progress > 0.9 && el.cometNode) {
      el.cometNode.classList.remove('is-visible');
    }

    if (progress >= 1) endComet();
  }

  function grantCometReward(x, y) {
    // Лихорадка открыта и перезаряжается — ускоряем её вместо искр.
    if (state.shop.fever > 0 && feverCooldown >= 1) {
      const cut = Math.min(COMET_FEVER_CUT, feverCooldown);
      feverCooldown = Math.max(0, feverCooldown - cut);
      const seconds = Math.max(1, Math.round(cut));
      updateFeverButton(true);
      spawnFloatText(x, y, t('comet.floatCooldown', { time: seconds }), false);
      toast(t('comet.toastCooldown', { time: seconds }), 'comet');
      return;
    }

    const reward = Math.max(
      clickGain() * COMET_CLICK_REWARD,
      autoPerSecond() * COMET_AUTO_REWARD_SECONDS,
      COMET_MIN_REWARD * globalMultiplier()
    );
    const amount = Math.max(1, Math.round(reward));

    addSparks(amount, true);
    bumpCurrency();
    spawnFloatText(x, y, '+' + formatNumber(amount), true);
    toast(t('comet.toastSparks', { value: formatNumber(amount) }), 'comet');
  }

  function catchComet(event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!cometState.active || !el.cometNode) return;

    const rect = el.cometNode.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    endComet();
    state.cometsCaught = (Number(state.cometsCaught) || 0) + 1;
    recordQuestProgress('comets', 1);
    hasInteracted = true;

    spawnSparks(centerX, centerY, true, 26);
    flashCrit();

    const burst = document.createElement('span');
    burst.className = 'comet-burst';
    burst.style.left = Math.round(centerX) + 'px';
    burst.style.top = Math.round(centerY) + 'px';
    el.fxLayer.appendChild(burst);
    window.setTimeout(() => burst.remove(), 720);

    playLevelSound();
    tone(1320, 0.1, 'sine', 0.05);
    tone(1760, 0.14, 'triangle', 0.04, 0.06);
    tone(2200, 0.18, 'sine', 0.03, 0.12);

    grantCometReward(centerX, centerY);
    showSpeech('comet', { force: true });
    updateTop(true);
    saveState();
  }

  /* ===== Облачко девушки ===== */
  function pickSpeechLine(key) {
    const dictionaries = [langDict(currentLang), I18N_DATA.en, I18N_DATA.ru];
    for (const dictionary of dictionaries) {
      const list = dictionary && dictionary.speech && dictionary.speech[key];
      if (Array.isArray(list) && list.length > 0) {
        return list[Math.floor(Math.random() * list.length)];
      }
    }
    return '';
  }

  function girlSpeechKey() {
    const char = activeCharacter();
    return char && char.id ? char.id : 'midoria';
  }

  function positionSpeechBubble(node) {
    if (!node || !el.stage) return;
    const stageRect = el.stage.getBoundingClientRect();
    const width = node.offsetWidth;
    const height = node.offsetHeight;
    if (!width || !height) return;

    const stageWidth = stageRect.width;
    const stageHeight = stageRect.height;
    const pad = 8;
    const statsBottom = el.stageTop
      ? el.stageTop.getBoundingClientRect().bottom - stageRect.top
      : 52;
    const bottomTop = el.stageBottom
      ? el.stageBottom.getBoundingClientRect().top - stageRect.top
      : stageHeight - 60;

    const charRect = el.characterImg ? el.characterImg.getBoundingClientRect() : null;
    const charTop = charRect && charRect.height > 0 ? charRect.top - stageRect.top : stageHeight * 0.2;
    const charHeight = charRect && charRect.height > 0 ? charRect.height : stageHeight * 0.6;
    const charLeft = charRect && charRect.width > 0 ? charRect.left - stageRect.left : stageWidth * 0.2;
    const charWidth = charRect && charRect.width > 0 ? charRect.width : stageWidth * 0.55;

    // Держим облачко на уровне головы/верхнего плеча, справа от девушки.
    const rightAligned = Math.max(pad, stageWidth - width - pad);
    const charRight = charLeft + charWidth;
    const besideCharacter = charRight + 14 + width <= stageWidth - pad;
    const left = besideCharacter ? charRight + 14 : rightAligned;
    const topLimit = Math.max(pad, statsBottom + 6);
    const bottomLimit = Math.min(stageHeight - pad, bottomTop - 8);

    const faceLeft = charLeft + charWidth * 0.28;
    const faceRight = charLeft + charWidth * 0.72;
    const faceBottom = charTop + charHeight * 0.34;

    let top = charTop + charHeight * 0.24;
    const overlapsFaceX = left < faceRight && left + width > faceLeft;
    if (overlapsFaceX) top = Math.max(top, faceBottom + 6);
    if (top < topLimit) top = topLimit;

    // Хвостик уходит вниз ещё примерно на 24 px — не задеваем нижнюю панель.
    const tailAllowance = 24;
    if (top + height + tailAllowance > bottomLimit) {
      top = Math.max(pad, bottomLimit - height - tailAllowance);
    }
    if (top < topLimit) top = topLimit;

    node.style.left = Math.round(left) + 'px';
    node.style.top = Math.round(top) + 'px';
  }

  function createSpeechClone(text) {
    if (!el.speechBubble || !el.stage) return null;
    const clone = el.speechBubble.cloneNode(true);
    clone.removeAttribute('id');
    const identified = clone.querySelectorAll('[id]');
    for (const node of identified) node.removeAttribute('id');
    clone.removeAttribute('hidden');
    clone.classList.remove('is-visible', 'is-leaving');
    clone.classList.add('is-clone');
    clone.setAttribute('aria-hidden', 'false');
    const textNode = clone.querySelector('.speech-text');
    if (textNode) textNode.textContent = text;
    el.stage.appendChild(clone);
    return clone;
  }

  function leaveSpeechNode(node) {
    if (!node || node.dataset.leaving === 'true') return;
    node.dataset.leaving = 'true';
    node.classList.remove('is-visible');
    node.classList.add('is-leaving');
    node.setAttribute('aria-hidden', 'true');
    if (speechState.currentNode === node) speechState.currentNode = null;
    window.setTimeout(() => {
      speechState.nodes.delete(node);
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 260);
  }

  function showSpeech(key, options = {}) {
    if (!el.speechBubble || !el.stage) return false;
    if (!canShowSceneOverlays()) return false;

    const now = performance.now();
    if (!speechState.visible && now < speechState.cooldownUntil && !options.force) return false;

    const text = pickSpeechLine(key);
    if (!text) return false;

    speechState.token += 1;
    const token = speechState.token;
    window.clearTimeout(speechState.hideTimer);
    speechState.hideTimer = 0;

    // Все предыдущие облачка мягко улетают вверх, новое рисуется поверх.
    for (const node of Array.from(speechState.nodes)) leaveSpeechNode(node);

    const node = createSpeechClone(text);
    if (!node) return false;

    speechState.nodes.add(node);
    speechState.currentNode = node;
    speechState.visible = true;
    positionSpeechBubble(node);
    void node.offsetWidth;
    node.classList.add('is-visible');

    speechState.hideTimer = window.setTimeout(() => {
      if (token !== speechState.token) return;
      leaveSpeechNode(node);
      speechState.visible = false;
      speechState.cooldownUntil = performance.now() + 5500;
    }, 3200);

    return true;
  }

  function hideSpeech() {
    window.clearTimeout(speechState.hideTimer);
    speechState.hideTimer = 0;
    speechState.token += 1;
    speechState.visible = false;
    speechState.currentNode = null;
    if (!speechState.nodes || speechState.nodes.size === 0) return;

    speechState.cooldownUntil = performance.now() + 5500;
    for (const node of Array.from(speechState.nodes)) leaveSpeechNode(node);
  }

  /* ===== Уведомления ===== */
  const toastQueue = [];
  let toastBusy = false;

  function toast(text, type = 'info') {
    const now = performance.now();
    if (text === lastToastText && now - lastToastAt < 1100) return;
    lastToastText = text;
    lastToastAt = now;

    toastQueue.push({ text, type });
    if (toastQueue.length > 6) toastQueue.shift();
    if (!toastBusy) showNextToast();
  }

  function showNextToast() {
    const item = toastQueue.shift();
    if (!item) {
      toastBusy = false;
      return;
    }

    toastBusy = true;
    const icons = {
      info: '✦',
      level: '↑',
      unlock: '✧',
      achievement: '★',
      fever: '⚡',
      comet: '☄'
    };

    const node = document.createElement('div');
    node.className = 'toast toast--' + item.type;

    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = icons[item.type] || icons.info;

    const textNode = document.createElement('span');
    textNode.textContent = item.text;

    node.appendChild(icon);
    node.appendChild(textNode);
    el.toasts.appendChild(node);

    window.setTimeout(() => {
      node.classList.add('is-out');
      window.setTimeout(() => {
        node.remove();
        toastBusy = false;
        showNextToast();
      }, 250);
    }, 2300);
  }

  /* ===== Окно подтверждения ===== */
  function openModal(options) {
    closeGiftPopover();
    el.modalTitle.textContent = options.title || '';
    el.modalText.textContent = options.text || '';
    el.modalIcon.textContent = options.icon || '✦';
    el.modalConfirm.textContent = options.confirmText || t('common.confirm');
    el.modalCancel.textContent = options.cancelText || t('common.cancel');
    modalAction = typeof options.onConfirm === 'function' ? options.onConfirm : null;

    if (options.hideCancel && el.modalCancel) {
      el.modalCancel.style.display = 'none';
      if (el.modalActions) el.modalActions.classList.add('is-single');
    } else if (el.modalCancel) {
      el.modalCancel.style.display = '';
      if (el.modalActions) el.modalActions.classList.remove('is-single');
    }

    el.modal.hidden = false;
    syncGameplayState();
    window.setTimeout(() => el.modalConfirm.focus(), 30);
  }

  function closeModal() {
    el.modal.hidden = true;
    modalAction = null;
    if (el.modalCancel) el.modalCancel.style.display = '';
    if (el.modalActions) el.modalActions.classList.remove('is-single');
    syncGameplayState();
  }

  /* ===== Профиль и статистика ===== */
  let profileDataLoaded = false;
  let profileIsGuest = true;
  let profileLoading = false;

  function formatPlayTime(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    return t('time.hoursMinutes', { h: hours, m: minutes });
  }

  function updateProfileStats() {
    const girls = state.unlocked.reduce((count, unlocked) => count + (unlocked ? 1 : 0), 0);
    const collectibleBackgrounds = BACKGROUNDS.filter((bg) => Boolean(bg.requiredChar || bg.unlockAds)).length;

    if (el.profileTotalEarned) el.profileTotalEarned.textContent = formatNumber(state.totalEarned);
    if (el.profileClicks) el.profileClicks.textContent = formatNumber(state.clicks);
    if (el.profileCrits) el.profileCrits.textContent = formatNumber(state.crits);
    if (el.profileGirls) el.profileGirls.textContent = girls + ' / ' + CHARACTERS.length;
    if (el.profileBackgrounds) el.profileBackgrounds.textContent = ownedBackgroundCount() + ' / ' + collectibleBackgrounds;
    if (el.profilePrestige) el.profilePrestige.textContent = String(state.prestige);
    if (el.profileBestLevel) el.profileBestLevel.textContent = String(state.bestLevel);
    if (el.profilePlayTime) el.profilePlayTime.textContent = formatPlayTime(state.playTime);
  }

  function applyProfileVisual(name, photo, guest) {
    const vkGuest = isVkPlatform() && Boolean(guest);
    // В ВК гость — это авторизованный платформой игрок, который просто
    // запретил доступ к имени/аватару. Не показываем «Гость» и вход.
    const displayName = vkGuest ? t('profile.player') : (name || t('profile.guest'));
    profileIsGuest = Boolean(guest);

    if (el.profileTitle) el.profileTitle.textContent = displayName;
    if (el.profileStatus) {
      if (guest) {
        el.profileStatus.textContent = vkGuest ? t('profile.statusVkGuest') : t('profile.statusGuest');
      } else {
        el.profileStatus.textContent = t('profile.statusLogged');
      }
    }
    if (el.profileLogin) {
      el.profileLogin.hidden = !guest || isVkPlatform();
      el.profileLogin.disabled = false;
      el.profileLogin.textContent = t('profile.login');
    }

    const hasPhoto = Boolean(!guest && photo);
    if (el.profileAvatarImg) {
      if (hasPhoto) {
        el.profileAvatarImg.src = photo;
        el.profileAvatarImg.hidden = false;
      } else {
        el.profileAvatarImg.hidden = true;
        el.profileAvatarImg.removeAttribute('src');
      }
    }
    if (el.profileAvatarFallback) {
      el.profileAvatarFallback.hidden = hasPhoto;
      el.profileAvatarFallback.textContent = vkGuest
        ? (displayName.charAt(0).toUpperCase() || '✦')
        : (guest ? '✦' : (displayName.charAt(0).toUpperCase() || '✦'));
    }

    if (el.accountBtnImg) {
      if (hasPhoto) {
        el.accountBtnImg.src = photo;
        el.accountBtnImg.hidden = false;
      } else {
        el.accountBtnImg.hidden = true;
        el.accountBtnImg.removeAttribute('src');
      }
    }
    if (el.accountBtnIcon) el.accountBtnIcon.hidden = hasPhoto;
    if (el.accountBtn) {
      if (guest && !vkGuest) {
        el.accountBtn.title = t('header.profileGuest');
        el.accountBtn.setAttribute('aria-label', t('header.accountGuestAria'));
      } else {
        el.accountBtn.title = t('header.profileNamed', { name: displayName });
        el.accountBtn.setAttribute('aria-label', t('header.accountNamedAria', { name: displayName }));
      }
    }
  }

  function setGuestProfile() {
    // Во ВКонтакте гость — это игрок без доступа к имени/аватару:
    // показываем нейтральное имя и не предлагаем вход.
    applyProfileVisual(isVkPlatform() ? t('profile.player') : t('profile.guest'), '', true);
  }

  async function loadPlayerProfile(force = false) {
    if (profileLoading) return;
    if (profileDataLoaded && !force) return;

    profileLoading = true;
    try {
      if (!sdk || typeof sdk.getPlayer !== 'function') {
        setGuestProfile();
        return;
      }

      const player = await sdk.getPlayer();
      if (!player || !player.isAuth) {
        setGuestProfile();
        return;
      }

      const name = player.name && player.name.trim() ? player.name : t('profile.player');
      const photo = player.avatar || '';
      applyProfileVisual(name, photo, false);
    } catch (error) {
      setGuestProfile();
    } finally {
      profileLoading = false;
      profileDataLoaded = true;
    }
  }

  async function loginToAccount() {
    if (!sdk || typeof sdk.login !== 'function' || isLocalPlatform()) {
      toast(t('profile.loginOnly'), 'info');
      return;
    }

    try {
      if (el.profileLogin) {
        el.profileLogin.disabled = true;
        el.profileLogin.textContent = t('profile.loggingIn');
      }

      const player = await sdk.login();
      await initCloudPlayer();
      await loadPlayerProfile(true);
      await initPayments();
      if (!player || !player.isAuth) {
        toast(t('profile.loginFailed'), 'info');
      } else {
        toast(t('profile.loginSuccess'), 'unlock');
        sfxUnlock();
        if (cloudAuthorized) saveState(true, true);
      }
    } catch (error) {
      toast(t('profile.loginError'), 'info');
      if (el.profileLogin) {
        el.profileLogin.disabled = false;
        el.profileLogin.textContent = t('profile.login');
      }
    }
  }

  function openProfileModal() {
    if (!el.profileModal) return;
    closeGiftPopover();
    updateProfileStats();
    el.profileModal.hidden = false;
    syncGameplayState();
    loadPlayerProfile();
    if (el.profileClose) window.setTimeout(() => el.profileClose.focus(), 30);
  }

  function closeProfileModal() {
    if (el.profileModal) el.profileModal.hidden = true;
    syncGameplayState();
  }

  async function handleProfileShare() {
    const button = el.profileShare;
    if (!button || button.disabled) return;

    if (!sdk || typeof sdk.share !== 'function') {
      toast(t('profile.shareFailed'), 'info');
      return;
    }

    const char = activeCharacter();
    const text = t('profile.shareText', {
      level: state.level,
      girl: char ? charName(char) : ''
    });
    const link = window.location && window.location.href ? window.location.href : '';

    button.disabled = true;
    try {
      const shared = await sdk.share(text, link);
      if (shared) {
        sfxUnlock();
        toast(t('profile.shareSuccess'), 'unlock');
      } else {
        toast(t('profile.shareFailed'), 'info');
      }
    } catch (error) {
      toast(t('profile.shareFailed'), 'info');
    } finally {
      button.disabled = false;
    }
  }

  async function handleProfileInvite() {
    const button = el.profileInvite;
    if (!button || button.disabled) return;

    const now = Date.now();
    const lastReward = Math.max(0, Number(state.lastInviteRewardAt) || 0);
    if (lastReward > 0 && now - lastReward < INVITE_REWARD_COOLDOWN_MS) {
      toast(t('profile.inviteCooldown'), 'info');
      return;
    }

    if (!sdk || typeof sdk.inviteFriends !== 'function') {
      toast(t('profile.inviteFailed'), 'info');
      return;
    }

    button.disabled = true;
    try {
      const invited = await sdk.inviteFriends();
      if (!invited) {
        toast(t('profile.inviteFailed'), 'info');
        return;
      }

      const bonus = Math.max(1, Math.floor(INVITE_REWARD_BASE * Math.max(1, state.level)));
      state.lastInviteRewardAt = Date.now();
      addSparks(bonus, true);
      bumpCurrency();
      updateTop(true);
      updateShop();
      sfxUnlock();
      toast(t('profile.inviteSuccess', { value: formatNumber(bonus) }), 'unlock');
      saveState(true, true);
    } catch (error) {
      toast(t('profile.inviteFailed'), 'info');
    } finally {
      button.disabled = false;
    }
  }

  /* ===== Прогресс ===== */
  function addXp(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    state.xp += amount;
    let levelsGained = 0;

    while (state.xp >= xpNeeded(state.level) && state.level < 9999) {
      state.xp -= xpNeeded(state.level);
      state.level += 1;
      levelsGained += 1;
    }

    if (levelsGained > 0) {
      state.bestLevel = Math.max(state.bestLevel, state.level);
      updateTop(true);
      renderPrestige();
      updateQuestsUI();
      updateGiftUI();
      playLevelSound();
      burstAtStageCenter(false);
      toast(t('level.gain', { lvl: state.level }), 'level');
      checkUnlocks();
      saveState();
      void syncLeaderboards(true);
    }
  }

  function addSparks(amount, withXp = true) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    state.sparks += amount;
    state.totalEarned += amount;
    if (withXp) addXp(amount * 0.55 * wisdomMultiplier());
  }

  function unlockCharacter(index, silent = false) {
    if (index < 0 || index >= CHARACTERS.length || state.unlocked[index]) return false;
    state.unlocked[index] = true;
    syncFreeBackgroundUnlocks(state);
    if (!silent) {
      toast(t('heroes.unlockedToast', { name: charName(CHARACTERS[index]) }), 'unlock');
      sfxUnlock();
      burstAtStageCenter(true);
    }
    checkAchievements(silent);
    void syncLeaderboards(true);
    return true;
  }

  const announcedAvailable = new Set();

  function buyCharacter(charId) {
    const index = charIndexById(charId);
    const char = CHARACTERS[index];
    if (!char || state.unlocked[index]) return;

    if (char.donate || char.purchase) {
      focusDonateProduct(char.purchase);
      return;
    }

    if (!isCharLevelReady(char)) {
      sfxError();
      toast(t('heroes.needLevel', { lvl: char.unlockLevel }), 'info');
      return;
    }

    if (char.unlockAds && !isCharAdReady(char)) {
      sfxError();
      toast(t('heroes.watchFirst', { ads: adPhrase(char.unlockAds - adViewsFor(char)) }), 'info');
      return;
    }

    const price = charUnlockPrice(char);
    if (state.sparks + 0.0001 < price) {
      sfxError();
      toast(t('heroes.notEnough'), 'info');
      return;
    }

    state.sparks -= price;
    if (!unlockCharacter(index)) return;

    updateShop();
    updateTop(true);
    updateStats();
    updateBackgrounds();
    renderHeroes();
    renderPrestige();
    saveState(true, true);
  }

  function checkUnlocks(silent = false) {
    let changed = false;

    for (let i = 1; i < CHARACTERS.length; i++) {
      const char = CHARACTERS[i];
      if (char.donate || char.purchase) continue;
      if (state.unlocked[i] || !isCharLevelReady(char)) continue;
      // Девушки, открываемые только за рекламу, доступны сразу и не ждут уровня.
      if (isAdOnlyChar(char)) continue;
      if (announcedAvailable.has(char.id)) continue;

      announcedAvailable.add(char.id);
      if (silent) continue;

      const price = charUnlockPrice(char);
      let text = t('heroes.available', { name: charName(char) });
      if (char.unlockAds && !isCharAdReady(char)) {
        text = t('heroes.availableAds', { name: charName(char), ads: adPhrase(char.unlockAds) }) +
          (price > 0 ? t('heroes.buyAndSuffix', { price: formatNumber(price) }) : '');
      } else if (price > 0) {
        text += t('heroes.buySuffix', { price: formatNumber(price) });
      }
      toast(text, 'unlock');
      changed = true;
    }

    if (changed) {
      renderHeroes();
      updateTop(true);
      renderPrestige();
      updateBackgrounds();
      saveState();
    }
  }

  function sfxUnlock() {
    [784, 988, 1175, 1568].forEach((freq, index) => {
      tone(freq, 0.16, 'sine', 0.045, index * 0.08);
    });
  }

  function sfxPurchase() {
    tone(523, 0.08, 'triangle', 0.045);
    tone(784, 0.09, 'triangle', 0.04, 0.06);
    tone(1046, 0.12, 'sine', 0.035, 0.12);
  }

  function sfxAchievement() {
    tone(1318, 0.1, 'sine', 0.04);
    tone(1760, 0.14, 'sine', 0.035, 0.07);
  }

  function sfxFever() {
    tone(220, 0.55, 'sawtooth', 0.035, 0, 880);
    tone(440, 0.5, 'triangle', 0.04, 0.08, 1320);
    tone(1320, 0.2, 'sine', 0.03, 0.38);
  }

  function sfxPrestige() {
    [262, 330, 392, 523, 659, 784].forEach((freq, index) => {
      tone(freq, 0.5, 'sine', 0.04, index * 0.06);
    });
  }

  function sfxError() {
    tone(180, 0.09, 'square', 0.022);
    tone(140, 0.11, 'square', 0.018, 0.07);
  }

  /* ===== Реклама за награду ===== */
  function showLocalAd() {
    return new Promise((resolve) => {
      if (el.adTitle) el.adTitle.textContent = t('ad.title');
      if (el.adText) el.adText.textContent = t('ad.text');
      if (el.adNote) el.adNote.textContent = t('ad.note');

      if (el.adOverlay) el.adOverlay.hidden = false;
      if (el.adProgressFill) {
        el.adProgressFill.classList.remove('is-running');
        void el.adProgressFill.offsetWidth;
        el.adProgressFill.classList.add('is-running');
      }

      window.setTimeout(() => {
        if (el.adOverlay) el.adOverlay.hidden = true;
        resolve();
      }, 1500);
    });
  }

  function grantAdView(index) {
    const char = CHARACTERS[index];
    if (!char || !char.unlockAds || state.unlocked[index]) return;
    if (!isCharLevelReady(char)) {
      toast(t('heroes.needLevel', { lvl: char.unlockLevel }), 'info');
      return;
    }

    if (!state.ads || typeof state.ads !== 'object') state.ads = createAdsState();
    const views = Math.min(char.unlockAds, adViewsFor(char) + 1);
    state.ads[char.id] = views;
    // Успешный rewarded-просмотр: выдерживаем паузу перед interstitial.
    lastRewardedAt = Date.now();
    finishCharAdProgress(index, views);
  }

  function finishCharAdProgress(index, views) {
    const char = CHARACTERS[index];
    if (!char) return;
    const adsComplete = views >= char.unlockAds;

    if (adsComplete && isAdOnlyChar(char)) {
      unlockCharacter(index);
      updateBackgrounds();
      updateTop(true);
      renderPrestige();
    } else if (adsComplete) {
      const price = charUnlockPrice(char);
      toast(t('heroes.adViewed', { name: charName(char) }) + (price > 0
        ? t('heroes.adCanBuy', { price: formatNumber(price) })
        : t('heroes.adCanOpen')), 'unlock');
      sfxUnlock();
      tone(660, 0.09, 'triangle', 0.04);
      tone(880, 0.12, 'sine', 0.035, 0.07);
    } else {
      toast(t('heroes.adCounted', { done: views, total: char.unlockAds }), 'info');
      tone(660, 0.09, 'triangle', 0.04);
      tone(880, 0.12, 'sine', 0.035, 0.07);
    }

    renderHeroes();
    updateShop();
    updateStats();
    saveState(true, true);
  }

  function isTechnicalAdFailure(reason) {
    return reason === 'unavailable' || reason === 'error' || reason === 'timeout';
  }

  async function requestRewardedAd() {
    if (!sdk || typeof sdk.showRewarded !== 'function') {
      await showLocalAd();
      return { rewarded: true, reason: 'ok' };
    }

    let rewarded = false;
    try {
      rewarded = Boolean(await sdk.showRewarded());
    } catch (error) {
      rewarded = false;
    }

    let reason = rewarded ? 'ok' : 'closed';
    if (!rewarded && typeof sdk.getLastRewardedOutcome === 'function') {
      try {
        const outcome = sdk.getLastRewardedOutcome();
        if (outcome && outcome.reason) reason = outcome.reason;
      } catch (error) { /* оставляем ручное закрытие */ }
    }
    return { rewarded, reason };
  }

  function setRewardedAdUnavailable(value) {
    const next = Boolean(value);
    if (rewardedAdUnavailable === next) return;
    rewardedAdUnavailable = next;
    renderHeroes();
    updateBackgrounds();
  }

  async function checkRewardedAvailability() {
    if (!sdk || typeof sdk.checkRewarded !== 'function') return;
    try {
      const available = Boolean(await sdk.checkRewarded());
      setRewardedAdUnavailable(!available);
    } catch (error) {
      /* Не смогли проверить — оставляем основной сценарий с рекламой. */
    }
  }

  // Заменяет один недостающий рекламный просмотр за фиксированную цену.
  function buyAdViewForChar(charId) {
    const index = charIndexById(charId);
    const char = CHARACTERS[index];
    if (!char || !char.unlockAds || state.unlocked[index] || adBusy) return;
    if (!rewardedAdUnavailable || !isCharLevelReady(char) || isCharAdReady(char)) return;

    if (state.sparks + 0.0001 < REWARDED_SKIP_PRICE) {
      sfxError();
      toast(t('heroes.notEnoughAdSkip', { price: formatNumber(REWARDED_SKIP_PRICE) }), 'info');
      return;
    }

    state.sparks -= REWARDED_SKIP_PRICE;
    if (!state.ads || typeof state.ads !== 'object') state.ads = createAdsState();
    const views = Math.min(char.unlockAds, adViewsFor(char) + 1);
    state.ads[char.id] = views;
    toast(t('heroes.adSkippedToast', { price: formatNumber(REWARDED_SKIP_PRICE) }), 'info');
    sfxPurchase();
    finishCharAdProgress(index, views);
  }

  async function watchRewardedAd(charId) {
    const index = charIndexById(charId);
    const char = CHARACTERS[index];
    if (!char || !char.unlockAds || state.unlocked[index] || adBusy) return;
    if (!isCharLevelReady(char) || isCharAdReady(char)) return;

    if (rewardedAdUnavailable) {
      buyAdViewForChar(charId);
      return;
    }

    adBusy = true;
    adBusyChar = char.id;
    renderHeroes();

    const outcome = await requestRewardedAd();

    adBusy = false;
    adBusyChar = '';

    if (outcome.rewarded) {
      grantAdView(index);
    } else if (isTechnicalAdFailure(outcome.reason)) {
      setRewardedAdUnavailable(true);
      toast(t('heroes.adUnavailableToast'), 'info');
    } else {
      toast(t('heroes.adFailed'), 'info');
      renderHeroes();
    }
  }

  function grantBgAdView(id) {
    const bg = backgroundById(id);
    if (!bg || !bg.unlockAds || state.backgrounds.owned[bg.id]) return;

    if (!state.bgAds || typeof state.bgAds !== 'object') state.bgAds = createBgAdsState();
    const views = Math.min(bg.unlockAds, bgAdViewsFor(bg) + 1);
    state.bgAds[bg.id] = views;
    // Успешный rewarded-просмотр: выдерживаем паузу перед interstitial.
    lastRewardedAt = Date.now();
    finishBgAdProgress(bg, views);
  }

  function finishBgAdProgress(bg, views) {
    if (!bg) return;
    const adsComplete = views >= bg.unlockAds;

    if (adsComplete) {
      state.backgrounds.owned[bg.id] = true;
      state.backgrounds.active = bg.id;
      applyBackground();
      const bonusText = (Number(bg.bonus) || 0) > 0
        ? t('bg.bonusSuffix', { value: Math.round((Number(bg.bonus) || 0) * 100) })
        : '';
      toast(t('bg.openedToast', { name: bgName(bg) }) + bonusText, 'unlock');
      sfxUnlock();
      tone(660, 0.09, 'triangle', 0.04);
      tone(880, 0.12, 'sine', 0.035, 0.07);
    } else {
      toast(t('heroes.adCounted', { done: views, total: bg.unlockAds }), 'info');
      tone(660, 0.09, 'triangle', 0.04);
      tone(880, 0.12, 'sine', 0.035, 0.07);
    }

    updateBackgrounds();
    updateTop(true);
    updateStats();
    checkAchievements();
    saveState(true, true);
  }

  function buyBgAdViewForSparks(bgId) {
    const bg = backgroundById(bgId);
    if (!bg || !bg.unlockAds || state.backgrounds.owned[bg.id] || adBusy) return;
    if (!rewardedAdUnavailable || isBgAdReady(bg)) return;

    if (state.sparks + 0.0001 < REWARDED_SKIP_PRICE) {
      sfxError();
      toast(t('heroes.notEnoughAdSkip', { price: formatNumber(REWARDED_SKIP_PRICE) }), 'info');
      return;
    }

    state.sparks -= REWARDED_SKIP_PRICE;
    if (!state.bgAds || typeof state.bgAds !== 'object') state.bgAds = createBgAdsState();
    const views = Math.min(bg.unlockAds, bgAdViewsFor(bg) + 1);
    state.bgAds[bg.id] = views;
    toast(t('heroes.adSkippedToast', { price: formatNumber(REWARDED_SKIP_PRICE) }), 'info');
    sfxPurchase();
    finishBgAdProgress(bg, views);
  }

  async function watchBackgroundAd(bgId) {
    const bg = backgroundById(bgId);
    if (!bg || !bg.unlockAds || state.backgrounds.owned[bg.id] || adBusy) return;
    if (isBgAdReady(bg)) return;

    if (rewardedAdUnavailable) {
      buyBgAdViewForSparks(bg.id);
      return;
    }

    adBusy = true;
    adBusyBg = bg.id;
    updateBackgrounds();

    const outcome = await requestRewardedAd();

    adBusy = false;
    adBusyBg = '';

    if (outcome.rewarded) {
      grantBgAdView(bg.id);
    } else if (isTechnicalAdFailure(outcome.reason)) {
      setRewardedAdUnavailable(true);
      toast(t('heroes.adUnavailableToast'), 'info');
    } else {
      toast(t('heroes.adFailed'), 'info');
      updateBackgrounds();
    }
  }

  /* ===== Отрисовка ===== */
  function updateTop(force = false) {
    const now = performance.now();
    if (!force && now - lastTopUpdate < 90) return;
    lastTopUpdate = now;

    el.levelValue.textContent = state.level;
    el.multValue.textContent = formatMult(globalMultiplier());

    const nextChar = CHARACTERS
      .filter((char, index) => !state.unlocked[index] && !char.donate && !char.purchase && Number(char.unlockLevel) > 1)
      .sort((a, b) => Number(a.unlockLevel) - Number(b.unlockLevel))[0] || null;

    const levelNeed = Math.max(1, xpNeeded(state.level));
    const progress = Math.max(0, Math.min(1, state.xp / levelNeed));

    el.xpValues.textContent = formatNumber(state.xp) + ' / ' + formatNumber(levelNeed);

    if (nextChar) {
      el.xpLabel.textContent = t('level.nextChar', { lvl: nextChar.unlockLevel, name: charName(nextChar) });
      el.xpNext.textContent = state.level >= nextChar.unlockLevel
        ? t('level.available')
        : t('level.remaining', { count: nextChar.unlockLevel - state.level });
    } else {
      el.xpLabel.textContent = t('level.allUnlocked');
      el.xpNext.textContent = '';
    }

    el.xpFill.style.width = (progress * 100).toFixed(2) + '%';
  }

  function updateCollectionUI() {
    const bonusPercent = Math.round(collectionBonus() * 100);
    if (el.collectionStat) {
      el.collectionStat.textContent = t('stage.collection', { value: bonusPercent });
    }
    if (el.heroSummary) {
      const opened = state.unlocked.reduce((count, unlocked) => count + (unlocked ? 1 : 0), 0);
      el.heroSummary.textContent = t('heroes.summary', {
        opened,
        total: CHARACTERS.length,
        bonus: bonusPercent
      });
    }
  }

  function updateStats() {
    el.clickStat.textContent = t('stage.click', { value: formatNumber(clickGain()) });
    el.autoStat.textContent = t('stage.auto', { value: formatRate(autoPerSecond()) });
    el.multValue.textContent = formatMult(globalMultiplier());
    if (el.bgStat) el.bgStat.textContent = t('stage.bg', { value: Math.round(backgroundBonus() * 100) });
    updateCollectionUI();
  }

  function updateCombo(pop = false) {
    const active = comboCount >= 3 && comboTimer > 0;
    el.combo.classList.toggle('show', active);
    if (active) {
      el.combo.innerHTML = t('stage.combo', { count: comboCount }) +
        ' <span>' + t('stage.comboBonus', { value: Math.min(comboCount, maxCombo()) * 2 }) + '</span>';
      if (pop) {
        el.combo.classList.remove('pop');
        void el.combo.offsetWidth;
        el.combo.classList.add('pop');
      }
    }
  }

  function updateFeverButton(force = false) {
    const level = state.shop.fever;
    let classes = 'fever-btn';
    let sub = '';
    let aria = t('stage.fever');

    if (level <= 0) {
      classes += ' is-locked';
      sub = t('stage.feverLocked');
      aria = t('stage.feverLockedAria');
    } else if (feverRemaining > 0) {
      classes += ' is-active';
      sub = t('stage.feverActive', { time: formatTime(feverRemaining) });
      aria = t('stage.feverActiveAria', { time: formatTime(feverRemaining) });
    } else if (feverCooldown > 0) {
      classes += ' is-cooling';
      sub = t('stage.feverCooldown', { time: formatTime(feverCooldown) });
      aria = t('stage.feverCooldownAria', { time: formatTime(feverCooldown) });
    } else {
      classes += ' is-ready';
      sub = t('stage.feverReady', { mult: formatMult(feverMultiplier()), time: feverDuration() });
      aria = t('stage.feverReadyAria', { mult: formatMult(feverMultiplier()), time: feverDuration() });
    }

    if (force || el.feverBtn.className !== classes) {
      el.feverBtn.className = classes;
    }
    el.feverSub.textContent = sub;
    el.feverBtn.setAttribute('aria-label', aria);
  }

  function updateAffectionUI() {
    const char = activeCharacter();
    if (!char) return;
    const info = affectionInfo(char.id);

    if (el.charAffection) {
      el.charAffection.textContent = t('affection.level', { level: info.level });
    }
    if (el.affectionFill) {
      el.affectionFill.style.width = (info.percent * 100).toFixed(1) + '%';
    }
    if (el.nameplate) {
      el.nameplate.classList.toggle('is-max', info.maxed);
      el.nameplate.setAttribute('aria-label', t('affection.aria', { name: charName(char), level: info.level }));
    }

    const badge = el.heroGrid
      ? el.heroGrid.querySelector('[data-affection-hero="' + state.active + '"]')
      : null;
    if (badge) badge.textContent = t('affection.heroLevel', { level: info.level });
  }

  function questIconSvg(id) {
    if (id === 'clicks') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="4.2"/>' +
        '<path d="M12 2.4v2.6M12 19v2.6M2.4 12h2.6M19 12h2.6M5.2 5.2l1.9 1.9M16.9 16.9l1.9 1.9M18.8 5.2l-1.9 1.9M7.1 16.9l-1.9 1.9"/>' +
        '</svg>';
    }
    if (id === 'comets') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M14.6 2.8l1.7 4.7 4.7 1.7-4.7 1.7-1.7 4.7-1.7-4.7-4.7-1.7 4.7-1.7z"/>' +
        '<path d="M4.2 19.8l4.8-4.8M3.3 14.5l2-.7M9.5 20.7l-.7 2M8.3 10.2l-2 .7"/>' +
        '</svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3.8" y="9.5" width="16.4" height="10.7" rx="2.1"/>' +
      '<path d="M12 9.5v10.7M3.8 13.5h16.4"/>' +
      '<path d="M12 9.5C9.6 5 5.3 6.3 5.8 8.7c.4 1.9 3.6 1.1 6.2.8zM12 9.5c2.4-4.5 6.7-3.2 6.2-.8-.4 1.9-3.6 1.1-6.2.8z"/>' +
      '</svg>';
  }

  function renderQuests() {
    if (!el.questList) return;
    refreshDailyIfNeeded();
    if (!state.daily || !state.daily.quests) state.daily = createDailyState();

    el.questList.innerHTML = DAILY_QUEST_IDS.map((id) => {
      const def = DAILY_QUESTS[id];
      return '<article class="quest-card" data-quest-card="' + id + '">' +
        '<span class="quest-icon" aria-hidden="true">' + questIconSvg(id) + '</span>' +
        '<div class="quest-body">' +
          '<div class="quest-head">' +
            '<h3 class="quest-name">' + t('quests.' + id) + '</h3>' +
            '<span class="quest-reward" data-quest-reward="' + id + '"></span>' +
          '</div>' +
          '<p class="quest-desc">' + t('quests.' + id + 'Desc') + '</p>' +
          '<div class="quest-progress">' +
            '<span class="quest-bar"><i data-quest-fill="' + id + '"></i></span>' +
            '<span class="quest-count" data-quest-count="' + id + '"></span>' +
          '</div>' +
        '</div>' +
        '<button class="quest-claim" type="button" data-quest-claim="' + id + '" aria-label="' + t('quests.claim') + ' — ' + t('quests.' + id) + '" disabled>' + t('quests.claim') + '</button>' +
      '</article>';
    }).join('');

    updateQuestsUI();
  }

  function updateQuestsUI() {
    if (refreshDailyIfNeeded()) {
      // После полуночи карточки перерисовываются при следующем открытии вкладки.
    }

    let done = 0;
    let ready = 0;

    for (const id of DAILY_QUEST_IDS) {
      const def = DAILY_QUESTS[id];
      const quest = state.daily && state.daily.quests && state.daily.quests[id]
        ? state.daily.quests[id]
        : { progress: 0, claimed: false };
      const value = Math.max(0, Math.min(def.target, Number(quest.progress) || 0));
      const complete = value >= def.target;
      const claimable = complete && !quest.claimed;

      if (complete) done += 1;
      if (claimable) ready += 1;

      if (!el.questList) continue;
      const card = el.questList.querySelector('[data-quest-card="' + id + '"]');
      if (!card) continue;

      card.classList.toggle('is-complete', complete);
      card.classList.toggle('is-claimed', Boolean(quest.claimed));

      const fill = card.querySelector('[data-quest-fill]');
      if (fill) fill.style.width = ((value / def.target) * 100).toFixed(1) + '%';

      const count = card.querySelector('[data-quest-count]');
      if (count) {
        count.textContent = t('quests.progress', {
          current: formatNumber(value),
          target: formatNumber(def.target)
        });
      }

      const reward = card.querySelector('[data-quest-reward]');
      if (reward) reward.textContent = t('quests.reward', { value: formatNumber(questReward(id)) });

      const button = card.querySelector('[data-quest-claim]');
      if (button) {
        button.disabled = !claimable;
        button.classList.toggle('is-ready', claimable);
        button.textContent = quest.claimed ? t('quests.claimed') : t('quests.claim');
        button.setAttribute('aria-label', (quest.claimed ? t('quests.claimed') : t('quests.claim')) + ' — ' + t('quests.' + id));
      }
    }

    if (el.questSummary) {
      el.questSummary.textContent = t('quests.summary', {
        done,
        total: DAILY_QUEST_IDS.length,
        ready
      });
    }
    if (el.questTabCount) {
      el.questTabCount.textContent = ready + '/' + DAILY_QUEST_IDS.length;
      el.questTabCount.classList.toggle('is-ready', ready > 0);
    }
  }

  function placeGiftPopover() {
    if (!el.stage || !el.stageBottom) return;
    const height = el.stageBottom.getBoundingClientRect().height;
    if (height > 0) el.stage.style.setProperty('--stage-bottom-h', Math.round(height) + 'px');
  }

  function updateGiftUI() {
    const char = activeCharacter();
    const maxed = char ? affectionInfo(char.id).maxed : false;

    if (el.giftTitle) {
      el.giftTitle.textContent = t('gifts.title', { name: char ? charName(char) : '' });
    }
    if (el.giftBtn) el.giftBtn.setAttribute('aria-label', t('gifts.openAria'));
    if (!el.giftPopover) return;

    for (const id of GIFT_IDS) {
      const gift = GIFTS[id];
      const cost = giftCost(gift);
      const priceNode = el.giftPopover.querySelector('[data-gift-price="' + id + '"]');
      if (priceNode) priceNode.textContent = formatNumber(cost);

      const effectNode = el.giftPopover.querySelector('[data-gift-effect="' + id + '"]');
      if (effectNode) effectNode.textContent = t('gifts.effect', { value: gift.affection });

      const option = el.giftPopover.querySelector('[data-gift="' + id + '"]');
      if (!option) continue;
      option.classList.toggle('is-unaffordable', !maxed && state.sparks + 0.0001 < cost);
      option.title = maxed ? t('gifts.maxed') : t('gifts.' + id);
      option.setAttribute('aria-label', t('gifts.priceAria', { price: formatNumber(cost) }) + ' · ' + t('gifts.' + id));
    }
  }

  function buildShop() {
    el.shopList.innerHTML = Object.keys(UPGRADES).map((id) => {
      const def = UPGRADES[id];
      return '<button class="upgrade" type="button" data-upgrade="' + id + '">' +
        '<span class="upgrade-icon" style="--up-color:' + def.color + '" aria-hidden="true">' + def.icon + '</span>' +
        '<span class="upgrade-body">' +
          '<span class="upgrade-head"><span class="upgrade-name">' + upgradeName(id) + '</span><span class="upgrade-lvl" data-lvl="' + id + '">' + t('shop.level', { lvl: 0 }) + '</span></span>' +
          '<span class="upgrade-desc" data-desc="' + id + '"></span>' +
        '</span>' +
        '<span class="upgrade-buy"><span class="price" data-price="' + id + '">✦ 0</span><span class="buy-label" data-buy="' + id + '">' + t('common.buy') + '</span></span>' +
      '</button>';
    }).join('');
    updateShop();
  }

  function updateShop() {
    for (const id of Object.keys(UPGRADES)) {
      const def = UPGRADES[id];
      const level = state.shop[id] || 0;
      const maxed = Number.isFinite(def.max) && level >= def.max;
      const cost = upgradeCost(def, level);
      const row = el.shopList.querySelector('[data-upgrade="' + id + '"]');
      if (!row) continue;

      const levelNode = row.querySelector('[data-lvl]');
      const descNode = row.querySelector('[data-desc]');
      const priceNode = row.querySelector('[data-price]');
      const buyNode = row.querySelector('[data-buy]');

      levelNode.textContent = t('shop.level', { lvl: level });
      descNode.textContent = upgradeDescription(id);
      priceNode.textContent = maxed ? t('common.max') : formatNumber(cost);
      buyNode.textContent = maxed ? t('common.done') : t('common.buy');
      row.classList.toggle('maxed', maxed);
      row.classList.toggle('can-buy', !maxed && state.sparks >= cost);
      row.disabled = maxed;
    }
  }

  function renderHeroes() {
    updateCollectionUI();
    el.heroGrid.innerHTML = CHARACTERS.map((char, index) => {
      const unlocked = Boolean(state.unlocked[index]);
      const active = state.active === index;
      const isDonate = Boolean(char.donate || char.purchase);
      const donateOwned = isDonate && isPurchased(char.purchase);
      const adViews = adViewsFor(char);
      const levelReady = isDonate ? donateOwned : isCharLevelReady(char);
      const adReady = isCharAdReady(char);
      const price = charUnlockPrice(char);
      const purchasable = !unlocked && !isDonate && levelReady && adReady;
      const affordable = purchasable && state.sparks + 0.0001 >= price;
      const adStageOpen = !unlocked && !isDonate && Boolean(char.unlockAds) && levelReady && !adReady;
      const showAdButton = adStageOpen && !rewardedAdUnavailable;
      const showAdSkipButton = adStageOpen && rewardedAdUnavailable;
      const skipAffordable = state.sparks + 0.0001 >= REWARDED_SKIP_PRICE;
      const classes = 'hero-card' +
        (active ? ' is-active' : '') +
        (unlocked ? '' : ' is-locked') +
        (isDonate && !unlocked ? ' is-donate' : '') +
        (!unlocked && levelReady ? ' is-level-ready' : '') +
        (purchasable ? ' is-purchasable' : '') +
        (purchasable && affordable ? ' is-affordable' : '') +
        (adStageOpen ? (rewardedAdUnavailable ? ' is-ad-skip' : ' is-ad-unlock') : '');
      const lockedBadge = !unlocked && !purchasable
        ? '<span class="hero-lock" aria-hidden="true"><span class="hero-lock-mark">' + LOCK_ICON + '</span><span class="hero-lock-lvl">' + unlockRequirementText(char) + '</span></span>'
        : '';

      let bonus = charBonusText(char);
      if (!unlocked) {
        if (isDonate) {
          bonus = t('heroes.donateOnly');
        } else if (!levelReady) {
          bonus = t('heroes.unlockLevel', { lvl: char.unlockLevel });
        } else if (char.unlockAds && !adReady) {
          bonus = rewardedAdUnavailable
            ? t('heroes.adFallbackHint', { price: formatNumber(REWARDED_SKIP_PRICE) })
            : t('heroes.adsLeft', { left: char.unlockAds - adViews, total: char.unlockAds });
        } else {
          bonus = price > 0 ? t('heroes.price', { price: formatNumber(price) }) : t('heroes.free');
        }
      }

      let foot = '';
      if (unlocked) foot = active ? t('heroes.selected') : t('heroes.select');
      else if (isDonate) foot = t('heroes.exclusive');
      else if (!levelReady) foot = t('heroes.level', { lvl: char.unlockLevel });
      else if (char.unlockAds && !adReady) foot = t('heroes.ads', { done: adViews, total: char.unlockAds });
      else foot = affordable ? t('heroes.canBuy') : t('heroes.save');
      const footHtml = foot ? '<span class="hero-foot">' + foot + '</span>' : '';

      let actionButton = '';
      if (isDonate && !unlocked) {
        actionButton = '<button class="hero-buy-btn hero-donate-btn" type="button" data-donate-hero="' + char.purchase + '">' +
          t('heroes.toDonate') +
        '</button>';
      } else if (showAdButton) {
        actionButton = '<button class="hero-ad-btn" type="button" data-ad-hero="' + char.id + '"' +
          (adBusy && adBusyChar === char.id ? ' disabled' : '') + '>' +
          (adBusy && adBusyChar === char.id ? t('heroes.loading') : t('heroes.watchAd', { done: adViews, total: char.unlockAds })) +
          '</button>';
      } else if (showAdSkipButton) {
        actionButton = '<button class="hero-buy-btn hero-ad-skip-btn' + (skipAffordable ? ' is-affordable' : '') + '" type="button" data-ad-skip-hero="' + char.id + '">' +
          t('heroes.skipAdFor', { price: formatNumber(REWARDED_SKIP_PRICE) }) +
        '</button>';
      } else if (purchasable) {
        const label = price > 0 ? t('heroes.buyFor', { price: formatNumber(price) }) : t('heroes.unlockFree');
        actionButton = '<button class="hero-buy-btn' + (affordable ? ' is-affordable' : '') + '" type="button" data-buy-hero="' + char.id + '">' +
          label +
        '</button>';
      }

      return '<div class="' + classes + '" role="button" tabindex="0" aria-pressed="' + (active ? 'true' : 'false') + '" data-hero="' + index + '" aria-label="' + (unlocked ? t('heroes.unlockedAria', { name: charName(char) }) : t('heroes.lockedAria', { name: charName(char) })) + '">' +
        '<span class="hero-thumb" style="--c:' + char.color + '">' +
          '<img src="' + char.file + '" alt="' + t('heroes.imgAlt', { name: charName(char) }) + '" draggable="false" loading="lazy">' +
          lockedBadge +
        '</span>' +
        (active ? '<span class="hero-active-mark" aria-hidden="true">✓</span>' : '') +
        '<span class="hero-name">' + charName(char) + '</span>' +
        '<span class="hero-affection" data-affection-hero="' + index + '">' + t('affection.heroLevel', { level: affectionInfo(char.id).level }) + '</span>' +
        '<span class="hero-bonus">' + bonus + '</span>' +
        footHtml +
        actionButton +
      '</div>';
    }).join('');
  }

  let swapToken = 0;

  function updateHeroAffordability() {
    if (!el.heroGrid) return;
    CHARACTERS.forEach((char, index) => {
      if (char.donate || char.purchase) return;
      if (state.unlocked[index]) return;

      if (rewardedAdUnavailable && char.unlockAds && !isCharAdReady(char)) {
        const adCard = el.heroGrid.querySelector('[data-hero="' + index + '"]');
        if (!adCard) return;
        const canSkip = state.sparks + 0.0001 >= REWARDED_SKIP_PRICE;
        adCard.classList.toggle('is-affordable', canSkip);
        const skipButton = adCard.querySelector('[data-ad-skip-hero]');
        if (skipButton) skipButton.classList.toggle('is-affordable', canSkip);
        return;
      }

      if (!isCharReadyToBuy(char)) return;
      const card = el.heroGrid.querySelector('[data-hero="' + index + '"]');
      if (!card) return;
      const affordable = state.sparks + 0.0001 >= charUnlockPrice(char);
      card.classList.toggle('is-affordable', affordable);
      const button = card.querySelector('[data-buy-hero]');
      if (button) button.classList.toggle('is-affordable', affordable);
      const foot = card.querySelector('.hero-foot');
      if (foot) foot.textContent = affordable ? t('heroes.canBuy') : t('heroes.save');
    });
  }

  function applyCharacter(instant = false) {
    const char = activeCharacter();
    if (!char) return;
    el.stage.style.setProperty('--char-color', char.color || '#8ff0c5');
    el.stage.style.setProperty('--char-glow', char.glow || 'rgba(143, 240, 197, 0.42)');
    el.charName.textContent = charName(char);
    el.charBonus.textContent = '«' + charTitle(char) + '» · ' + charBonusText(char);
    el.characterImg.alt = t('heroes.imgAlt', { name: charName(char) });
    updateAffectionUI();

    const targetSrc = char.file;
    if (instant || el.characterImg.getAttribute('src') === targetSrc) {
      el.characterImg.src = targetSrc;
      el.characterImg.classList.remove('swap');
      return;
    }

    swapToken += 1;
    const token = swapToken;
    el.characterImg.classList.add('swap');
    window.setTimeout(() => {
      if (token !== swapToken) return;
      el.characterImg.src = targetSrc;
      el.characterImg.classList.remove('swap');
    }, 140);
  }

  function setActiveCharacter(index) {
    if (index === state.active) return;
    if (!state.unlocked[index]) {
      toast(unlockHint(CHARACTERS[index]), 'info');
      return;
    }
    state.active = index;
    applyCharacter();
    renderHeroes();
    updateShop();
    updateStats();
    updateTop(true);
    tone(740, 0.08, 'sine', 0.035);
    const chosen = CHARACTERS[index];
    if (chosen) showSpeech(chosen.id, { force: true });
    saveState();
  }

  function buildAchievementsList() {
    el.achList.innerHTML = ACHIEVEMENTS.map((achievement) => {
      return '<div class="ach" data-ach="' + achievement.id + '">' +
        '<span class="ach-icon" data-ach-icon="' + achievement.id + '" aria-hidden="true">' + achievement.icon + '</span>' +
        '<div class="ach-body">' +
          '<div class="ach-head"><span class="ach-name">' + achievementTitle(achievement) + '</span><span class="ach-reward" data-ach-reward="' + achievement.id + '">' + t('ach.reward', { value: formatNumber(achievement.reward) }) + '</span></div>' +
          '<p class="ach-desc">' + achievementDesc(achievement) + '</p>' +
          '<div class="ach-progress"><span class="ach-bar"><i data-ach-bar="' + achievement.id + '"></i></span><span class="ach-count" data-ach-count="' + achievement.id + '"></span></div>' +
        '</div>' +
      '</div>';
    }).join('');
    updateAchievements();
  }

  function updateAchievements() {
    let done = 0;

    for (const achievement of ACHIEVEMENTS) {
      const row = el.achList.querySelector('[data-ach="' + achievement.id + '"]');
      if (!row) continue;
      const complete = Boolean(state.achievements[achievement.id]);
      if (complete) done += 1;

      const raw = Number(achievement.progress(state)) || 0;
      const value = Math.max(0, Math.min(achievement.target, raw));
      const percent = achievement.target > 0 ? Math.min(100, (value / achievement.target) * 100) : 100;

      row.classList.toggle('done', complete);
      row.querySelector('[data-ach-icon]').textContent = complete ? '✓' : achievement.icon;
      row.querySelector('[data-ach-bar]').style.width = percent.toFixed(1) + '%';
      row.querySelector('[data-ach-count]').textContent = complete
        ? t('ach.received')
        : formatNumber(value) + ' / ' + formatNumber(achievement.target);
      row.querySelector('[data-ach-reward]').textContent = complete
        ? t('ach.rewardReceived')
        : t('ach.reward', { value: formatNumber(achievement.reward) });
    }

    el.achSummary.textContent = t('ach.summary', { done, total: ACHIEVEMENTS.length });
    el.achTabCount.textContent = done + '/' + ACHIEVEMENTS.length;
  }

  function buildBackgrounds() {
    el.bgGrid.innerHTML = BACKGROUNDS.map((bg) => {
      const artStyle = bg.file ? '' : ' style="background-image:' + bg.css + '"';
      const artClass = bg.file ? 'bg-art' : 'bg-art bg-art--default';
      return '<div class="bg-card" role="button" tabindex="0" data-bg="' + bg.id + '" aria-label="' + t('bg.cardAria', { name: bgName(bg) }) + '">' +
        '<span class="' + artClass + '"' + artStyle + '>' +
          (bg.file ? '<img src="' + bg.file + '" alt="" draggable="false" loading="lazy">' : '') +
          '<span class="bg-char-lock" data-bg-lock="' + bg.id + '" hidden>' + LOCK_ICON + '<span class="bg-char-lock-text" data-bg-lock-text="' + bg.id + '"></span></span>' +
          '<span class="bg-state" data-bg-state="' + bg.id + '"></span>' +
        '</span>' +
        '<span class="bg-name">' + bgName(bg) + '</span>' +
        '<span class="bg-desc">' + bgDesc(bg) + '</span>' +
        '<span class="bg-foot"><span class="bg-bonus" data-bg-bonus="' + bg.id + '"></span><span class="bg-action" data-bg-action="' + bg.id + '"></span></span>' +
        '<span class="bg-ad-row" data-bg-ad-row="' + bg.id + '" hidden>' +
          '<button class="bg-ad-btn" type="button" data-bg-ad="' + bg.id + '"></button>' +
        '</span>' +
      '</div>';
    }).join('');
    updateBackgrounds();
  }

  function updateBackgrounds() {
    const collectible = BACKGROUNDS.filter((bg) => Boolean(bg.requiredChar || bg.donate || bg.purchase || bg.unlockAds)).length;
    const owned = ownedBackgroundCount();
    const bonusPercent = Math.round(backgroundBonus() * 100);

    if (collectible === 0) {
      el.bgSummary.textContent = t('bg.summaryEmpty');
    } else {
      el.bgSummary.textContent = t('bg.summary', { owned, total: collectible, bonus: bonusPercent });
    }

    for (const bg of BACKGROUNDS) {
      const card = el.bgGrid.querySelector('[data-bg="' + bg.id + '"]');
      if (!card) continue;

      const isOwned = Boolean(state.backgrounds.owned[bg.id]);
      const isActive = state.backgrounds.active === bg.id;
      const isFree = (Number(bg.price) || 0) <= 0;
      const isDonateBg = Boolean(bg.donate || bg.purchase);
      const isAdBg = isAdOnlyBackground(bg);
      const adViews = bgAdViewsFor(bg);
      const adReady = isBgAdReady(bg);
      const showAd = !isOwned && isAdBg && !adReady;
      const adSkipMode = showAd && rewardedAdUnavailable;
      const bonusValue = Number(bg.bonus) || 0;
      const reqChar = bg.requiredChar ? charById(bg.requiredChar) : null;
      const reqLocked = backgroundCharLocked(bg);
      const canBuy = !isOwned && !isDonateBg && !reqLocked && !showAd && state.sparks >= (Number(bg.price) || 0);
      const canSkipAd = adSkipMode && state.sparks + 0.0001 >= REWARDED_SKIP_PRICE;

      card.classList.toggle('is-active', isActive);
      card.classList.toggle('is-locked', !isOwned);
      card.classList.toggle('is-char-locked', reqLocked);
      card.classList.toggle('can-buy', canBuy || canSkipAd);
      card.classList.toggle('is-ad-unlock', showAd);
      card.classList.toggle('is-ad-skip', adSkipMode);

      const stateNode = card.querySelector('[data-bg-state]');
      const bonusNode = card.querySelector('[data-bg-bonus]');
      const actionNode = card.querySelector('[data-bg-action]');
      const lockNode = card.querySelector('[data-bg-lock]');
      const lockTextNode = card.querySelector('[data-bg-lock-text]');
      const adRowNode = card.querySelector('[data-bg-ad-row]');
      const adButtonNode = card.querySelector('[data-bg-ad]');

      if (lockNode && lockTextNode) {
        lockNode.hidden = !reqLocked;
        lockTextNode.textContent = reqLocked ? t('heroes.needChar', { name: reqChar ? charName(reqChar) : t('heroes.charFallback') }) : '';
      }

      if (stateNode) {
        if (isActive) {
          stateNode.textContent = t('bg.active');
          stateNode.className = 'bg-state';
        } else if (isOwned) {
          stateNode.textContent = t('bg.owned');
          stateNode.className = 'bg-state';
        } else if (isDonateBg) {
          stateNode.textContent = t('bg.donate');
          stateNode.className = 'bg-state bg-state--price';
        } else if (showAd) {
          stateNode.textContent = t('heroes.ads', { done: adViews, total: bg.unlockAds });
          stateNode.className = 'bg-state bg-state--price';
        } else if (reqLocked) {
          stateNode.textContent = t('bg.locked');
          stateNode.className = 'bg-state bg-state--price';
        } else if (isFree) {
          stateNode.textContent = t('bg.free');
          stateNode.className = 'bg-state bg-state--buy';
        } else if (canBuy) {
          stateNode.textContent = '✦ ' + formatNumber(bg.price);
          stateNode.className = 'bg-state bg-state--buy';
        } else {
          stateNode.textContent = '✦ ' + formatNumber(bg.price);
          stateNode.className = 'bg-state bg-state--price';
        }
      }

      if (bonusNode) {
        if (bonusValue > 0) {
          bonusNode.textContent = t('bg.bonus', { value: Math.round(bonusValue * 100) });
          bonusNode.className = 'bg-bonus' + (isOwned ? '' : ' bg-bonus--off');
        } else if (isFree) {
          bonusNode.textContent = t('bg.free');
          bonusNode.className = 'bg-bonus bg-bonus--off';
        } else {
          bonusNode.textContent = t('bg.noBonus');
          bonusNode.className = 'bg-bonus bg-bonus--off';
        }
      }

      if (actionNode) {
        if (isActive) actionNode.textContent = t('bg.active');
        else if (isOwned) actionNode.textContent = t('bg.select');
        else if (isDonateBg) actionNode.textContent = t('bg.toDonate');
        else if (showAd) actionNode.textContent = adSkipMode
          ? t('heroes.skipAdFor', { price: formatNumber(REWARDED_SKIP_PRICE) })
          : t('bg.locked');
        else if (reqLocked) actionNode.textContent = t('bg.locked');
        else if (isFree) actionNode.textContent = t('bg.take');
        else if (canBuy) actionNode.textContent = t('bg.buy');
        else actionNode.textContent = t('bg.save');
      }

      if (adRowNode) adRowNode.hidden = !showAd;
      if (adButtonNode) {
        adButtonNode.disabled = adBusy && adBusyBg === bg.id;
        adButtonNode.classList.toggle('is-skip', adSkipMode);
        adButtonNode.textContent = adBusy && adBusyBg === bg.id
          ? t('heroes.loading')
          : (adSkipMode
            ? t('heroes.skipAdFor', { price: formatNumber(REWARDED_SKIP_PRICE) })
            : t('heroes.watchAd', { done: adViews, total: bg.unlockAds }));
      }
    }
  }

  function buyOrSelectBackground(id, card) {
    const bg = backgroundById(id);
    if (!bg) return;

    if (!state.backgrounds.owned[bg.id] && isAdOnlyBackground(bg) && !isBgAdReady(bg)) {
      if (rewardedAdUnavailable) buyBgAdViewForSparks(bg.id);
      else watchBackgroundAd(bg.id);
      return;
    }

    if (!state.backgrounds.owned[bg.id] && (bg.donate || bg.purchase)) {
      if (card) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
      sfxError();
      focusDonateProduct(bg.purchase);
      return;
    }

    const reqChar = bg.requiredChar ? charById(bg.requiredChar) : null;
    if (backgroundCharLocked(bg)) {
      if (card) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
      sfxError();
      toast(t('heroes.needChar', { name: reqChar ? charName(reqChar) : t('heroes.charFallback') }), 'info');
      return;
    }

    if (state.backgrounds.owned[bg.id]) {
      if (state.backgrounds.active === bg.id) return;
      state.backgrounds.active = bg.id;
      applyBackground();
      updateBackgrounds();
      updateTop(true);
      updateStats();
      tone(740, 0.08, 'sine', 0.035);
      toast(t('bg.selectedToast', { name: bgName(bg) }), 'info');
      saveState();
      return;
    }

    const price = Math.max(0, Number(bg.price) || 0);
    if (state.sparks + 0.0001 < price) {
      if (card) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
      sfxError();
      toast(t('bg.notEnough'), 'info');
      return;
    }

    state.sparks -= price;
    state.backgrounds.owned[bg.id] = true;
    state.backgrounds.active = bg.id;
    applyBackground();
    sfxPurchase();
    updateShop();
    updateTop(true);
    updateStats();
    updateBackgrounds();
    const bonusText = (Number(bg.bonus) || 0) > 0
      ? t('bg.bonusSuffix', { value: Math.round((Number(bg.bonus) || 0) * 100) })
      : '';
    toast((price > 0
      ? t('bg.boughtToast', { name: bgName(bg) })
      : t('bg.openedToast', { name: bgName(bg) })) + bonusText, 'unlock');
    checkAchievements();
    saveState();
  }

  function renderPrestige() {
    const multiplier = 1 + 0.5 * state.prestige;
    const nextMultiplier = 1 + 0.5 * (state.prestige + 1);
    const available = Boolean(state.unlocked[LAST_CHAR_INDEX]);

    el.prestigeMult.textContent = formatMult(multiplier);
    el.prestigeNext.textContent = formatMult(nextMultiplier);
    el.prestigeCount.textContent = state.prestige;
    el.bestLevel.textContent = state.bestLevel;
    el.totalEarned.textContent = formatNumber(state.totalEarned);
    el.prestigeReq.textContent = available
      ? t('prestige.reqAvailable', { name: charName(LAST_CHAR) })
      : t('prestige.reqLocked', { name: charName(LAST_CHAR), lvl: LAST_CHAR.unlockLevel });
    el.prestigeBtn.disabled = !available;
    el.prestigeBtn.textContent = available ? t('prestige.btn') : t('prestige.needName', { name: charName(LAST_CHAR) });
  }

  function canShowInterstitialNow() {
    if (!sdk || typeof sdk.showInterstitial !== 'function') return false;
    if (isPurchased('no_ads')) return false;
    if (adBusy) return false;

    const now = Date.now();
    // Не показываем при запуске: первый ролик — только через минуту.
    if (now - GAME_SESSION_STARTED_AT < FIRST_INTERSTITIAL_DELAY_MS) return false;
    if (lastInterstitialAt !== 0 && now - lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) return false;
    // После ролика за вознаграждение выдерживаем отдельную паузу.
    if (lastRewardedAt !== 0 && now - lastRewardedAt < POST_REWARDED_COOLDOWN_MS) return false;
    if (!el.modal.hidden) return false;
    if (el.profileModal && !el.profileModal.hidden) return false;
    if (el.adOverlay && !el.adOverlay.hidden) return false;
    return true;
  }

  // Межстраничная реклама — только в естественных паузах геймплея.
  function maybeShowInterstitial() {
    if (!canShowInterstitialNow()) return false;
    // Кулдаун отсчитываем от попытки, чтобы не показывать два ролика подряд.
    lastInterstitialAt = Date.now();
    void sdk.showInterstitial();
    return true;
  }

  function switchTab(tab, options) {
    if (!isTabAllowed(tab)) return;
    closeGiftPopover();
    currentTab = tab;
    state.tab = tab;

    for (const button of el.tabButtons) {
      const active = button.dataset.tab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    }

    for (const panel of el.panels) {
      panel.hidden = panel.dataset.panel !== tab;
    }

    el.panelScroll.scrollTop = 0;

    if (tab === 'donate') renderDonate();
    if (tab === 'achievements') updateAchievements();
    if (tab === 'quests') renderQuests();
    if (tab === 'backgrounds') updateBackgrounds();
    if (tab === 'prestige') renderPrestige();
    if (tab === 'shop') updateShop();
    if (tab === 'leaderboard') {
      renderLeaderboardPanel();
      loadLeaderboard(lbMetric);
    } else {
      lbRequest += 1;
    }
    saveState();

    const allowInterstitial = !options || options.interstitial !== false;
    if (allowInterstitial) maybeShowInterstitial();
  }

  /* ===== Быстрый доступ и таблица лидеров ===== */
  const LEADERBOARD_METRICS = {
    sparks: {
      labelKey: 'lb.sparksLabel',
      api: 'sparks', // техническое имя таблицы в консоли ВКонтакте
      value: () => Math.floor(state.totalEarned),
      format: (value) => formatNumber(value) + ' ✦',
      fake: [8500000, 4200000, 2150000, 1100000, 640000, 320000, 170000, 88000, 45000, 21000, 9800, 3400]
    },
    level: {
      labelKey: 'lb.levelLabel',
      api: 'level', // техническое имя таблицы в консоли ВКонтакте
      value: () => state.level,
      format: (value) => String(value),
      fake: [82, 67, 58, 49, 43, 37, 31, 26, 21, 17, 13, 9]
    },
    prestige: {
      labelKey: 'lb.prestigeLabel',
      api: 'rebirths', // техническое имя таблицы в консоли ВКонтакте
      value: () => state.prestige,
      format: (value) => String(value),
      fake: [16, 13, 10, 8, 6, 5, 4, 3, 2, 1, 1, 0]
    }
  };

  const LEADERBOARD_SYNC_INTERVAL_MS = 25000;
  const LEADERBOARD_AUTOSYNC_INTERVAL_MS = 28000;
  const lastLeaderboardScores = { sparks: 0, level: 0, prestige: 0 };
  let lastLeaderboardSyncAt = 0;
  let leaderboardSyncing = false;
  let leaderboardSyncQueued = false;

  // Фоновая отправка рекордов: без открытия вкладки, с троттлингом и
  // отправкой только тех таблиц, где значение реально выросло.
  // force = true отправляет сразу: уровень, покупка девушки, перерождение, уход со вкладки.
  async function syncLeaderboards(force = false) {
    if (!sdk || typeof sdk.setLeaderboardScore !== 'function') return false;

    if (leaderboardSyncing) {
      if (force) leaderboardSyncQueued = true;
      return false;
    }

    const now = Date.now();
    if (!force && now - lastLeaderboardSyncAt < LEADERBOARD_SYNC_INTERVAL_MS) return false;

    const pending = [];
    for (const key of Object.keys(LEADERBOARD_METRICS)) {
      const def = LEADERBOARD_METRICS[key];
      const value = Math.max(0, Math.floor(Number(def.value()) || 0));
      if (value > (lastLeaderboardScores[key] || 0)) {
        pending.push({ key, api: def.api, value });
      }
    }
    if (pending.length === 0) return false;

    leaderboardSyncing = true;
    lastLeaderboardSyncAt = now;

    try {
      let sent = false;
      for (const item of pending) {
        const accepted = await sdk.setLeaderboardScore(item.api, item.value);
        if (accepted) {
          lastLeaderboardScores[item.key] = item.value;
          sent = true;
        }
      }
      return sent;
    } catch (error) {
      return false;
    } finally {
      leaderboardSyncing = false;
      if (leaderboardSyncQueued) {
        leaderboardSyncQueued = false;
        window.setTimeout(() => { void syncLeaderboards(true); }, 800);
      }
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildLocalLeaderboard(def, storedEntry) {
    const bots = leaderboardBots();
    const entries = def.fake.map((score, index) => ({
      rank: 0,
      name: bots[index] || t('lb.player') + ' ' + (index + 1),
      score,
      you: false,
      avatar: ''
    }));
    const storedScore = storedEntry ? Math.max(0, Number(storedEntry.score) || 0) : 0;
    entries.push({
      rank: 0,
      name: storedEntry && storedEntry.name ? storedEntry.name : t('lb.you'),
      score: Math.max(storedScore, def.value()),
      you: true,
      avatar: storedEntry && storedEntry.avatar ? storedEntry.avatar : ''
    });
    entries.sort((a, b) => (b.score - a.score) || (a.you ? -1 : 1));
    entries.forEach((entry, index) => {
      entry.rank = index + 1;
    });

    const player = entries.find((entry) => entry.you);
    const rows = entries.slice(0, 5);
    if (player && player.rank > 5) {
      rows.push({ divider: true });
      rows.push(player);
    }

    return {
      rows,
      userRank: player ? player.rank : 0,
      source: 'local'
    };
  }

  async function fetchLeaderboard(def) {
    if (sdk && typeof sdk.getLeaderboard === 'function') {
      try {
        const response = await sdk.getLeaderboard(def.api, {
          quantityTop: 8,
          includeUser: true,
          quantityAround: 3
        });
        const entries = response && Array.isArray(response.entries) ? response.entries : [];
        if (entries.length) {
          if (response.source === 'local') {
            const entry = entries.find((item) => item.you) || entries[0];
            return buildLocalLeaderboard(def, entry ? {
              score: entry.score,
              name: entry.player && entry.player.publicName,
              avatar: entry.player && entry.player.avatar
            } : null);
          }

          const userRank = Number(response.userRank) || 0;
          const rows = entries.map((entry) => ({
            rank: Number(entry.rank) || 0,
            name: (entry.player && entry.player.publicName) || t('lb.player'),
            avatar: (entry.player && entry.player.avatar) || '',
            score: Number(entry.score) || 0,
            you: userRank > 0 && Number(entry.rank) === userRank
          }));

          return { rows, userRank, source: response.source || 'platform' };
        }
      } catch (error) {
        /* Вне платформы показываем локальную таблицу. */
      }
    }

    return buildLocalLeaderboard(def);
  }

  function buildLbRows(result, def) {
    return result.rows.map((row) => {
      if (row.divider) return '<div class="lb-gap" aria-hidden="true">···</div>';

      const rankClass = row.rank === 1 ? ' is-first' : row.rank === 2 ? ' is-second' : row.rank === 3 ? ' is-third' : '';
      const youClass = row.you ? ' is-you' : '';
      const avatar = row.avatar
        ? '<img src="' + escapeHtml(row.avatar) + '" alt="" loading="lazy">'
        : escapeHtml(row.name.slice(0, 1).toUpperCase());

      return '<div class="lb-row' + rankClass + youClass + '">' +
        '<span class="lb-rank">' + row.rank + '</span>' +
        '<span class="lb-avatar">' + avatar + '</span>' +
        '<span class="lb-name">' + escapeHtml(row.name) + (row.you && row.name !== t('lb.you') ? '<em>' + t('lb.you') + '</em>' : '') + '</span>' +
        '<span class="lb-score">' + def.format(row.score) + '</span>' +
      '</div>';
    }).join('');
  }

  function renderLeaderboardPanel() {
    if (!el.leaderboardTabs) return;
    el.leaderboardTabs.innerHTML = Object.keys(LEADERBOARD_METRICS).map((key) => {
      const def = LEADERBOARD_METRICS[key];
      return '<button class="lb-tab' + (key === lbMetric ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (key === lbMetric ? 'true' : 'false') + '" data-lb-metric="' + key + '">' + t(def.labelKey) + '</button>';
    }).join('');
  }

  async function loadLeaderboard(metricKey) {
    const def = LEADERBOARD_METRICS[metricKey];
    if (!def) return;
    lbMetric = metricKey;
    const requestId = ++lbRequest;

    // Перед загрузкой таблицы отправляем подросшие рекорды в фоне.
    void syncLeaderboards();

    if (el.lbBody) {
      el.lbBody.innerHTML = '<div class="lb-loading" aria-label="' + t('common.loading') + '"><i></i><i></i><i></i></div>';
    }
    if (el.lbFoot) {
      el.lbFoot.innerHTML = '<span>' + t('lb.loadingRating') + '</span>';
    }

    const result = await fetchLeaderboard(def);

    if (requestId !== lbRequest || currentTab !== 'leaderboard' || lbMetric !== metricKey) return;

    if (el.lbBody) el.lbBody.innerHTML = buildLbRows(result, def);
    if (el.lbFoot) {
      const sourceLabel = result.source === 'local' ? t('lb.local') : (platformLabel() || t('lb.vk'));
      const rankLabel = result.userRank > 0 ? '#' + result.userRank : '—';
      el.lbFoot.innerHTML = '<span>' + sourceLabel + '</span><span>' + t('lb.yourPlace') + ' <strong>' + rankLabel + '</strong></span>';
    }
  }

  function handleLeaderboardClick(event) {
    const metricButton = event.target.closest('[data-lb-metric]');
    if (!metricButton) return;
    const key = metricButton.dataset.lbMetric;
    if (!LEADERBOARD_METRICS[key] || key === lbMetric) return;
    lbMetric = key;
    renderLeaderboardPanel();
    loadLeaderboard(key);
  }

  /* ===== Донат и платежи ВКонтакте ===== */
  function donateIconSvg(icon) {
    if (icon === 'shield') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 3.5l7 2.6v5.4c0 4.3-2.9 7.4-7 8.9-4.1-1.5-7-4.6-7-8.9V6.1l7-2.6z"/>' +
        '<path d="M8.5 12.2l2.3 2.3 4.7-5"/>' +
      '</svg>';
    }
    if (icon === 'girl') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<circle cx="12" cy="7.5" r="3.2"/>' +
        '<path d="M5.5 20c.6-4 3.2-6 6.5-6s5.9 2 6.5 6"/>' +
        '<path d="M8.6 6.1c.5-1.5 1.8-2.5 3.4-2.5s2.9 1 3.4 2.5"/>' +
      '</svg>';
    }
    if (icon === 'bg') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="3" y="5" width="18" height="14" rx="3"/>' +
        '<circle cx="8.2" cy="9.8" r="1.5"/>' +
        '<path d="M4.5 17.2l4.2-4.1a2 2 0 0 1 2.8 0l1.8 1.8a2 2 0 0 0 2.8 0l1.2-1.2a2 2 0 0 1 2.8 0l1.4 1.4"/>' +
      '</svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M6.5 4h11L22 9l-10 11L2 9l4.5-5z"/>' +
      '<path d="M2 9h20M9 4l3 16M15 4l-3 16"/>' +
    '</svg>';
  }

  function renderDonate() {
    if (!el.donateList || !ENABLE_DONATE) return;

    el.donateList.innerHTML = DONATE_PRODUCTS.map((product) => {
      const loc = productEntry(product);
      const purchased = isPurchased(product.id);
      const catalog = paymentCatalog[product.id] || null;
      const catalogPrice = catalog ? (catalog.price || catalog.priceValue) : '';
      const priceLabel = purchased
        ? t('donate.bought')
        : (catalogPrice || loc.price || product.localPrice || '—');
      const priceSub = purchased
        ? t('donate.forever')
        : (paymentsReady ? (platformLabel() || t('donate.vk')) : t('donate.testPrice'));
      const accent = product.accent || '#ffd36e';
      const mediaClass = 'donate-media' + (product.id === 'vip_bg' ? ' donate-media--bg' : '');
      const media = product.image
        ? '<div class="' + mediaClass + '"><img src="' + product.image + '" alt="' + (loc.title || product.title) + '" loading="lazy" draggable="false"></div>'
        : '<div class="' + mediaClass + '"><span class="donate-media-icon">' + donateIconSvg(product.icon) + '</span></div>';
      const perks = (loc.perks || product.perks || []).map((perk) => '<li>' + perk + '</li>').join('');
      const buttonLabel = purchased ? t('donate.boughtCheck') : (paymentsLoading ? t('donate.loading') : t('donate.buy'));

      return '<article class="donate-card' + (purchased ? ' is-purchased' : '') + '" data-donate-card="' + product.id + '" style="--donate-accent:' + accent + '">' +
        media +
        '<div class="donate-body">' +
          '<div class="donate-head"><h3>' + (loc.title || product.title) + '</h3><span class="donate-tag">' + (loc.tag || product.tag) + '</span></div>' +
          '<p class="donate-desc">' + (loc.desc || product.desc) + '</p>' +
          '<ul class="donate-perks">' + perks + '</ul>' +
          '<div class="donate-foot">' +
            '<span class="donate-price">' + priceLabel + '<small>' + priceSub + '</small></span>' +
            '<button class="donate-buy" type="button" data-donate-buy="' + product.id + '"' +
              (purchased || paymentsLoading ? ' disabled' : '') + '>' + buttonLabel + '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    if (el.donateNote) {
      if (isLocalPlatform()) {
        el.donateNote.textContent = t('donate.noteLocal');
      } else if (paymentsReady) {
        el.donateNote.textContent = t('donate.noteReady');
      } else if (paymentsLoading) {
        el.donateNote.textContent = t('donate.noteLoading');
      } else {
        el.donateNote.textContent = t('donate.noteUnavailable');
      }
    }
  }

  function applyDonateVisibility() {
    const enabled = ENABLE_DONATE;
    const tabs = document.querySelector('.tabs');
    if (tabs) tabs.classList.toggle('tabs--no-donate', !enabled);

    for (const button of el.tabButtons) {
      if (button.dataset.tab === 'donate') button.hidden = !enabled;
    }
    for (const panel of el.panels) {
      if (panel.dataset.panel === 'donate' && !enabled) panel.hidden = true;
    }
    if (el.adsOffBtn) el.adsOffBtn.hidden = !enabled;
  }

  function updateAdsOffButton() {
    if (!el.adsOffBtn) return;
    if (!ENABLE_DONATE) {
      el.adsOffBtn.hidden = true;
      return;
    }
    el.adsOffBtn.hidden = false;
    const done = isPurchased('no_ads');
    el.adsOffBtn.classList.toggle('is-done', done);
    el.adsOffBtn.disabled = done;
    el.adsOffBtn.title = done ? t('stage.adsOffTitleDone') : t('stage.adsOff');
    el.adsOffBtn.setAttribute('aria-label', done ? t('stage.adsOffDone') : t('stage.adsOff'));
    if (el.adsOffText) el.adsOffText.textContent = done ? t('stage.adsOffDoneCheck') : t('stage.adsOff');
  }

  function focusDonateProduct(id) {
    const product = donateProductById(id);
    if (!product) return;
    switchTab('donate');
    window.setTimeout(() => {
      if (!el.donateList) return;
      const card = el.donateList.querySelector('[data-donate-card="' + product.id + '"]');
      if (!card) return;
      card.scrollIntoView({ block: 'center', behavior: 'smooth' });
      card.classList.remove('attention');
      void card.offsetWidth;
      card.classList.add('attention');
      const button = card.querySelector('[data-donate-buy]');
      if (button && !button.disabled) button.focus({ preventScroll: true });
    }, 90);
  }

  function handleDisableAdsClick() {
    if (isPurchased('no_ads')) {
      toast(t('donate.adsAlreadyOff'), 'info');
      return;
    }
    if (paymentsReady) {
      void purchaseProduct('no_ads');
      return;
    }
    focusDonateProduct('no_ads');
  }

  function askPurchase(id) {
    const product = donateProductById(id);
    if (!product || isPurchased(id)) return;

    if (paymentsReady) {
      void purchaseProduct(id);
      return;
    }

    // Тестовая покупка с подтверждением доступна только в локальном режиме.
    if (!isLocalPlatform()) {
      toast(t('donate.purchasesUnavailable'), 'info');
      void initPayments();
      return;
    }

    const loc = productEntry(product);
    openModal({
      title: t('donate.testTitle'),
      icon: '✦',
      text: t('donate.testText', { name: loc.title || product.title }),
      confirmText: t('donate.activate'),
      cancelText: t('donate.cancel'),
      onConfirm: () => { void purchaseProduct(id); }
    });
  }

  function completePurchase(id, isTest = false) {
    const product = donateProductById(id);
    if (!product) return;

    const wasOwned = isPurchased(id);
    if (!state.paid || typeof state.paid !== 'object') state.paid = createPaidState();
    state.paid[id] = true;
    verifiedPurchaseIds.add(id);
    applyPurchasedContent(state);

    renderDonate();
    updateAdsOffButton();
    renderHeroes();
    updateBackgrounds();
    updateShop();
    updateTop(true);
    updateStats();
    saveState(true, true);
    void syncLeaderboards(true);

    if (!wasOwned) {
      sfxPurchase();
      burstAtStageCenter(true);
      const name = productEntry(product).title || product.title;
      toast(isTest ? t('donate.testToast', { name }) : t('donate.boughtToast', { name }), 'unlock');
    }
  }

  async function purchaseProduct(id) {
    const product = donateProductById(id);
    if (!product || isPurchased(id) || paymentsLoading) return;

    if (!paymentsReady && !isLocalPlatform()) {
      askPurchase(id);
      return;
    }
    if (!sdk || typeof sdk.purchase !== 'function') {
      toast(t('donate.failed'), 'info');
      return;
    }

    paymentsLoading = true;
    renderDonate();

    try {
      const result = await sdk.purchase(product.id);
      const success = result === true || Boolean(result && result.success);
      if (success) {
        const purchasedId = result && result.productId && donateProductById(result.productId)
          ? result.productId
          : product.id;
        completePurchase(purchasedId, isLocalPlatform());
        await refreshPaymentData(false);
      } else {
        const code = String(result && result.error || '');
        if ((result && result.canceled) || /cancel/i.test(code)) toast(t('donate.canceled'), 'info');
        else toast(t('donate.failed'), 'info');
      }
    } catch (error) {
      toast(t('donate.failed'), 'info');
    } finally {
      paymentsLoading = false;
      renderDonate();
    }
  }

  function applyPaymentData(purchases, catalog, showToast) {
    const catalogList = Array.isArray(catalog)
      ? catalog
      : (catalog && Array.isArray(catalog.products) ? catalog.products : []);
    const catalogMap = {};
    for (const item of catalogList) {
      if (item && item.id) catalogMap[item.id] = item;
    }
    paymentCatalog = catalogMap;

    let restored = 0;
    const ownedList = Array.isArray(purchases) ? purchases : [];
    for (const entry of ownedList) {
      const id = typeof entry === 'string'
        ? entry
        : (entry && (entry.productID || entry.productId || entry.id));
      if (!id || !donateProductById(id)) continue;
      verifiedPurchaseIds.add(id);
      if (!isPurchased(id)) restored += 1;
      state.paid[id] = true;
    }

    applyPurchasedContent(state);
    paymentsReady = true;
    renderDonate();
    updateAdsOffButton();
    renderHeroes();
    updateBackgrounds();
    updateTop(true);

    if (restored > 0) {
      saveState(true, true);
      if (showToast) toast(t('donate.restored', { count: restored }), 'unlock');
    } else if (showToast) {
      toast(t('donate.paymentsConnected'), 'info');
    }

    return restored;
  }

  async function refreshPaymentData(showToast = false) {
    if (!sdk || isLocalPlatform()) return 0;

    try {
      const results = await Promise.allSettled([
        typeof sdk.getPurchases === 'function' ? sdk.getPurchases() : Promise.resolve([]),
        typeof sdk.getCatalog === 'function' ? sdk.getCatalog() : Promise.resolve([])
      ]);
      const purchases = results[0].status === 'fulfilled' ? results[0].value : [];
      const catalog = results[1].status === 'fulfilled' ? results[1].value : [];
      return applyPaymentData(purchases, catalog, showToast);
    } catch (error) {
      paymentsReady = true;
      renderDonate();
      return 0;
    }
  }

  async function initPayments(showToast = false) {
    if (!sdk || isLocalPlatform() ||
        (typeof sdk.isPaymentsAvailable === 'function' && !sdk.isPaymentsAvailable())) {
      paymentsReady = false;
      renderDonate();
      return false;
    }

    paymentsLoading = true;
    renderDonate();

    try {
      paymentsReady = true;
      await refreshPaymentData(showToast);
      return true;
    } catch (error) {
      paymentsReady = false;
      renderDonate();
      return false;
    } finally {
      paymentsLoading = false;
      renderDonate();
    }
  }

  /* ===== Действия игрока ===== */

  function gainAffection(charId, amount, source = 'click') {
    const entry = affectionEntry(charId);
    if (!entry || entry.level >= AFFECTION_MAX_LEVEL) {
      return { levels: 0, level: entry ? entry.level : 1 };
    }

    const result = addAffectionXp(charId, amount);
    updateAffectionUI();

    if (result.levels > 0) {
      const char = charById(charId);
      celebrateVoice();
      playLevelSound();
      tone(1175, 0.12, 'sine', 0.045, 0.02);
      tone(1568, 0.16, 'triangle', 0.035, 0.1);
      showSpeech('affectionUp', { force: true });
      toast(t('affection.levelUpToast', {
        name: char ? charName(char) : '',
        level: result.level
      }), 'achievement');
      updateStats();
      updateTop(true);
    } else if (source === 'gift') {
      celebrateVoice();
      tone(1046, 0.1, 'sine', 0.04);
      tone(1318, 0.14, 'triangle', 0.03, 0.07);
      showSpeech('giftThanks', { force: true });
    }

    return result;
  }

  function recordQuestProgress(id, amount = 1) {
    if (refreshDailyIfNeeded()) updateQuestsUI();
    const def = DAILY_QUESTS[id];
    if (!def || !state.daily || !state.daily.quests || !state.daily.quests[id]) return;

    const quest = state.daily.quests[id];
    if (quest.claimed) return;

    const before = Math.max(0, Math.min(def.target, Number(quest.progress) || 0));
    const next = Math.min(def.target, before + Math.max(0, Math.floor(amount)));
    if (next === before) return;

    quest.progress = next;
    updateQuestsUI();

    if (before < def.target && next >= def.target) {
      toast(t('quests.readyToast', { name: t('quests.' + id) }), 'achievement');
    }
  }

  function claimQuest(id) {
    refreshDailyIfNeeded();
    const def = DAILY_QUESTS[id];
    const quest = state.daily && state.daily.quests ? state.daily.quests[id] : null;
    if (!def || !quest || quest.claimed || quest.progress < def.target) return;

    quest.claimed = true;
    const reward = questReward(id);

    addSparks(reward, true);
    bumpCurrency();
    sfxAchievement();
    tone(988, 0.1, 'sine', 0.045);
    tone(1318, 0.14, 'triangle', 0.035, 0.06);
    toast(t('quests.claimedToast', { value: formatNumber(reward) }), 'achievement');

    updateQuestsUI();
    updateTop(true);
    updateShop();
    checkAchievements();
    saveState(true, true);
  }

  function buyGift(id) {
    const gift = GIFTS[id];
    const char = activeCharacter();
    if (!gift || !char) return;

    const info = affectionInfo(char.id);
    if (info.maxed) {
      toast(t('gifts.maxed'), 'info');
      return;
    }

    const cost = giftCost(gift);
    if (state.sparks + 0.0001 < cost) {
      sfxError();
      toast(t('gifts.notEnough'), 'info');
      return;
    }

    state.sparks -= cost;
    sfxPurchase();
    gainAffection(char.id, gift.affection, 'gift');
    recordQuestProgress('gifts', 1);
    toast(t('gifts.bought', {
      name: t('gifts.' + id),
      value: gift.affection
    }), 'unlock');

    updateShop();
    updateStats();
    updateTop(true);
    updateGiftUI();
    closeGiftPopover(true);
    saveState();
  }

  function openGiftPopover() {
    if (!el.giftPopover || !el.giftBtn) return;
    updateGiftUI();
    placeGiftPopover();
    el.giftPopover.hidden = false;
    el.giftBtn.setAttribute('aria-expanded', 'true');
    window.setTimeout(() => {
      if (!el.giftPopover || el.giftPopover.hidden) return;
      const first = el.giftPopover.querySelector('.gift-option:not(:disabled)');
      if (first) first.focus({ preventScroll: true });
    }, 30);
  }

  function closeGiftPopover(returnFocus = false) {
    if (!el.giftPopover || el.giftPopover.hidden) return;
    el.giftPopover.hidden = true;
    if (el.giftBtn) el.giftBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus && el.giftBtn) el.giftBtn.focus({ preventScroll: true });
  }

  function toggleGiftPopover() {
    if (!el.giftPopover) return;
    if (el.giftPopover.hidden) openGiftPopover();
    else closeGiftPopover(true);
  }

  function bumpCurrency() {
    el.sparksValue.classList.remove('bump');
    void el.sparksValue.offsetWidth;
    el.sparksValue.classList.add('bump');
  }

  function handleCharacterClick(x, y) {
    if (paused) return;
    ensureAudio();
    hasInteracted = true;
    if (state.musicOn && (!sound.musicStarted || sound.pendingMusic)) startMusic();

    const isCrit = Math.random() < critChance();
    let gain = clickPower() * globalMultiplier() * comboBonus();
    if (isCrit) gain *= critMultiplier();
    if (feverActive()) gain *= feverMultiplier();
    gain = Math.max(1, Math.round(gain));

    addSparks(gain, true);
    state.clicks += 1;
    if (isCrit) state.crits += 1;

    comboTimer = 1.5;
    comboCount += 1;

    animateCharacterHit();
    spawnFloatNumber(x, y, gain, isCrit);
    spawnSparks(x, y, isCrit);
    bumpCurrency();
    playClickSound(isCrit);
    updateCombo(true);

    if (isCrit) {
      flashCrit();
      showSpeech(girlSpeechKey());
    }

    if (state.clicks === 1) {
      el.clickHint.classList.add('is-hidden');
    }

    if (maybePlayGirlVoice()) {
      celebrateVoice();
      showSpeech(girlSpeechKey());
    }

    const affectionChar = activeCharacter();
    if (affectionChar) gainAffection(affectionChar.id, isCrit ? 3 : 1, 'click');
    recordQuestProgress('clicks', 1);

    checkAchievements();
    updateTop(true);

    const now = performance.now();
    if (now - lastClickSave > 1500) {
      lastClickSave = now;
      saveState();
    }
  }

  function buyUpgrade(id, row) {
    const def = UPGRADES[id];
    if (!def) return;

    const level = state.shop[id] || 0;
    if (Number.isFinite(def.max) && level >= def.max) return;

    const cost = upgradeCost(def, level);
    if (state.sparks + 0.0001 < cost) {
      if (row) {
        row.classList.remove('shake');
        void row.offsetWidth;
        row.classList.add('shake');
      }
      sfxError();
      toast(t('shop.notEnough'), 'info');
      return;
    }

    state.sparks -= cost;
    state.shop[id] = level + 1;
    state.purchases += 1;

    sfxPurchase();
    updateShop();
    updateStats();
    updateTop(true);
    updateFeverButton(true);
    renderPrestige();
    checkAchievements();

    if (id === 'fever' && state.shop.fever === 1) {
      toast(t('shop.feverUnlocked'), 'unlock');
    }

    saveState();
  }

  function activateFever() {
    if (state.shop.fever <= 0) {
      switchTab('shop');
      const row = el.shopList.querySelector('[data-upgrade="fever"]');
      if (row) {
        row.classList.remove('attention');
        void row.offsetWidth;
        row.classList.add('attention');
        row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      toast(t('stage.feverLocked'), 'info');
      return;
    }

    if (feverRemaining > 0) {
      toast(t('stage.feverActiveToast', { time: formatTime(feverRemaining) }), 'info');
      return;
    }

    if (feverCooldown > 0) {
      toast(t('stage.feverCooldownToast', { time: formatTime(feverCooldown) }), 'info');
      return;
    }

    feverRemaining = feverDuration();
    feverCooldown = feverDuration() + 180;
    state.feverUses += 1;
    document.body.classList.add('fever');
    updateFeverButton(true);
    updateStats();
    sfxFever();
    burstAtStageCenter(true);
    flashCrit();
    toast(t('stage.feverActivated', { mult: formatMult(feverMultiplier()), time: feverDuration() }), 'fever');
    showSpeech('fever', { force: true });
    checkAchievements();
    saveState();
  }

  function checkAchievements(silent = false) {
    const awarded = [];

    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      for (const achievement of ACHIEVEMENTS) {
        if (state.achievements[achievement.id]) continue;
        if (achievement.progress(state) >= achievement.target) {
          state.achievements[achievement.id] = true;
          state.sparks += achievement.reward;
          state.totalEarned += achievement.reward;
          awarded.push(achievement);
          changed = true;
        }
      }
      if (!changed) break;
    }

    if (awarded.length === 0) return;

    updateAchievements();
    updateShop();
    renderPrestige();
    saveState(true, true);

    if (!silent) {
      awarded.forEach((achievement, index) => {
        window.setTimeout(() => {
          toast(t('ach.toast', { title: achievementTitle(achievement), value: formatNumber(achievement.reward) }), 'achievement');
          sfxAchievement();
          bumpCurrency();
        }, index * 420);
      });
    }
  }

  function askPrestige() {
    if (!state.unlocked[LAST_CHAR_INDEX]) return;
    const next = formatMult(1 + 0.5 * (state.prestige + 1));
    openModal({
      title: t('prestige.modalTitle'),
      icon: '✦',
      text: ENABLE_DONATE
        ? t('prestige.modalText', { next })
        : t('prestige.modalTextNoDonate', { next }),
      confirmText: t('prestige.confirm'),
      cancelText: t('prestige.cancel'),
      onConfirm: doPrestige
    });
  }

  function doPrestige() {
    state.prestige += 1;
    state.sparks = 0;
    state.level = 1;
    state.xp = 0;
    state.shop = createShopState();
    state.unlocked = createUnlockedState();
    state.ads = createAdsState();
    state.bgAds = createBgAdsState();
    state.backgrounds = createBackgroundState();
    syncAdUnlocksFor(state);
    syncBgAdUnlocksFor(state);
    // Постоянные покупки (например, отключение рекламы) не сбрасываются.
    applyPurchasedContent(state);
    state.active = 0;
    announcedAvailable.clear();

    shownSparks = 0;
    comboCount = 0;
    comboTimer = 0;
    feverRemaining = 0;
    feverCooldown = 0;
    document.body.classList.remove('fever');
    el.sparksValue.textContent = '0';
    el.combo.classList.remove('show');

    applyCharacter(true);
    applyBackground(true);
    renderHeroes();
    updateShop();
    updateStats();
    updateTop(true);
    updateFeverButton(true);
    updateGiftUI();
    updateQuestsUI();
    closeGiftPopover();
    renderPrestige();
    updateAchievements();
    updateBackgrounds();
    renderDonate();
    updateAdsOffButton();
    saveState(true, true);
    void syncLeaderboards(true);

    sfxPrestige();
    toast(t('prestige.toast', { mult: formatMult(1 + 0.5 * state.prestige) }), 'achievement');
    checkAchievements();
    switchTab('shop', { interstitial: false });
    // Перерождение — естественная пауза: показываем межстраничную рекламу.
    maybeShowInterstitial();
  }

  function updateFever(dt) {
    const before = Math.ceil(feverRemaining) + ':' + Math.ceil(feverCooldown) + ':' + state.shop.fever;

    if (feverRemaining > 0) {
      feverRemaining = Math.max(0, feverRemaining - dt);
      if (feverRemaining === 0) {
        document.body.classList.remove('fever');
        updateStats();
        toast(t('stage.feverEnded'), 'info');
      }
    }

    if (feverCooldown > 0) {
      feverCooldown = Math.max(0, feverCooldown - dt);
    }

    const after = Math.ceil(feverRemaining) + ':' + Math.ceil(feverCooldown) + ':' + state.shop.fever;
    if (after !== before) {
      updateFeverButton();
    }
  }

  /* ===== Офлайн-доход ===== */
  function offlineSnapshot() {
    if (!state.savedAt) return null;
    const elapsed = Math.floor((Date.now() - state.savedAt) / 1000);
    if (!Number.isFinite(elapsed) || elapsed < (Number(OFFLINE_RULES.minSeconds) || 60)) return null;

    const maxSeconds = (Number(OFFLINE_RULES.maxHours) || 4) * 3600;
    const seconds = Math.min(elapsed, maxSeconds);
    const rate = autoPerSecond();
    const amount = Math.floor(rate * seconds);
    if (amount < 1) return null;

    return { amount, seconds };
  }

  function applyOfflineIncome(info) {
    state.sparks += info.amount;
    state.totalEarned += info.amount;
    addXp(info.amount * wisdomMultiplier());

    updateTop(true);
    updateShop();
    updateStats();
    updateBackgrounds();
    renderPrestige();
    saveState();

    openModal({
      title: t('offline.title'),
      icon: '🌙',
      text: t('offline.text', { amount: formatNumber(info.amount), time: formatDuration(info.seconds) }),
      confirmText: t('offline.confirm'),
      hideCancel: true
    });
  }

  /* ===== Игровой цикл ===== */
  function gameLoop(now) {
    window.requestAnimationFrame(gameLoop);

    const dt = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;

    if (paused || document.hidden) return;

    state.playTime += dt;

    const rate = autoPerSecond() * (feverActive() ? feverMultiplier() : 1);
    if (rate > 0) {
      addSparks(rate * dt, true);
    }

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        comboCount = 0;
        updateCombo();
      }
    }

    updateFever(dt);
    updateComet(dt);

    if (now - lastDailyCheck > 5000) {
      lastDailyCheck = now;
      if (refreshDailyIfNeeded()) {
        updateQuestsUI();
        if (currentTab === 'quests') renderQuests();
        toast(t('quests.resetToast'), 'info');
        saveState();
      }
    }

    const diff = state.sparks - shownSparks;
    if (Math.abs(diff) < 0.5) {
      shownSparks = state.sparks;
    } else {
      shownSparks += diff * Math.min(1, dt * 10);
    }
    el.sparksValue.textContent = formatNumber(shownSparks);

    updateTop();

    if (now - lastShopUpdate > 320) {
      lastShopUpdate = now;
      updateShop();
      updateBackgrounds();
      updateHeroAffordability();
      if (el.giftPopover && !el.giftPopover.hidden) updateGiftUI();
    }

    if (now - lastAchUpdate > 650) {
      lastAchUpdate = now;
      updateAchievements();
    }

    if (now - lastAchCheck > 500) {
      lastAchCheck = now;
      checkAchievements();
    }

    if (el.profileModal && !el.profileModal.hidden && now - lastProfileUpdate > 1000) {
      lastProfileUpdate = now;
      updateProfileStats();
    }

    drawBackground(dt, now / 1000);
  }

  /* ===== События ===== */
  function bindEvents() {
    el.musicToggle.addEventListener('click', toggleMusic);
    el.soundToggle.addEventListener('click', toggleSounds);
    if (el.langBtn) el.langBtn.addEventListener('click', cycleLanguage);

    el.characterArea.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      handleCharacterClick(event.clientX, event.clientY);
    });

    el.characterArea.addEventListener('keydown', (event) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        const rect = el.characterArea.getBoundingClientRect();
        handleCharacterClick(rect.left + rect.width / 2, rect.top + rect.height * 0.45);
      }
    });

    el.characterWrap.addEventListener('animationend', (event) => {
      if (event.animationName === 'charHit') {
        el.characterWrap.classList.remove('is-hit');
      }
      if (event.animationName === 'joyJump') {
        el.characterWrap.classList.remove('is-joy');
      }
    });

    el.shopList.addEventListener('click', (event) => {
      const row = event.target.closest('[data-upgrade]');
      if (!row) return;
      buyUpgrade(row.dataset.upgrade, row);
    });

    el.heroGrid.addEventListener('click', (event) => {
      const donateButton = event.target.closest('[data-donate-hero]');
      if (donateButton) {
        focusDonateProduct(donateButton.dataset.donateHero);
        return;
      }

      const adButton = event.target.closest('[data-ad-hero]');
      if (adButton) {
        watchRewardedAd(adButton.dataset.adHero);
        return;
      }

      const adSkipButton = event.target.closest('[data-ad-skip-hero]');
      if (adSkipButton) {
        buyAdViewForChar(adSkipButton.dataset.adSkipHero);
        return;
      }

      const buyButton = event.target.closest('[data-buy-hero]');
      if (buyButton) {
        buyCharacter(buyButton.dataset.buyHero);
        return;
      }

      const card = event.target.closest('[data-hero]');
      if (!card) return;
      const index = Number(card.dataset.hero);
      if (!Number.isInteger(index)) return;
      if (!state.unlocked[index]) {
        const char = CHARACTERS[index];
        if (char && (char.donate || char.purchase)) {
          focusDonateProduct(char.purchase);
          return;
        }
        toast(unlockHint(char), 'info');
        return;
      }
      setActiveCharacter(index);
    });

    el.heroGrid.addEventListener('keydown', (event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      if (event.target.closest('[data-ad-hero], [data-ad-skip-hero], [data-buy-hero], [data-donate-hero]')) return;
      const card = event.target.closest('[data-hero]');
      if (!card) return;
      event.preventDefault();
      const index = Number(card.dataset.hero);
      if (!Number.isInteger(index)) return;
      if (!state.unlocked[index]) {
        const char = CHARACTERS[index];
        if (char && (char.donate || char.purchase)) {
          focusDonateProduct(char.purchase);
          return;
        }
        toast(unlockHint(char), 'info');
        return;
      }
      setActiveCharacter(index);
    });

    el.bgGrid.addEventListener('click', (event) => {
      const adButton = event.target.closest('[data-bg-ad]');
      if (adButton) {
        watchBackgroundAd(adButton.dataset.bgAd);
        return;
      }
      const card = event.target.closest('[data-bg]');
      if (!card) return;
      buyOrSelectBackground(card.dataset.bg, card);
    });

    el.bgGrid.addEventListener('keydown', (event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      if (event.target.closest('[data-bg-ad]')) return;
      const card = event.target.closest('[data-bg]');
      if (!card) return;
      event.preventDefault();
      buyOrSelectBackground(card.dataset.bg, card);
    });

    if (el.adsOffBtn) el.adsOffBtn.addEventListener('click', handleDisableAdsClick);
    if (el.donateList) {
      el.donateList.addEventListener('click', (event) => {
        const buyButton = event.target.closest('[data-donate-buy]');
        if (!buyButton) return;
        askPurchase(buyButton.dataset.donateBuy);
      });
    }
    if (el.leaderboardRoot) el.leaderboardRoot.addEventListener('click', handleLeaderboardClick);

    for (const button of el.tabButtons) {
      button.addEventListener('click', () => switchTab(button.dataset.tab));
    }

    el.feverBtn.addEventListener('click', activateFever);
    el.prestigeBtn.addEventListener('click', askPrestige);

    if (el.giftBtn) el.giftBtn.addEventListener('click', toggleGiftPopover);
    if (el.giftClose) el.giftClose.addEventListener('click', () => closeGiftPopover(true));
    if (el.giftPopover) {
      el.giftPopover.addEventListener('click', (event) => {
        const option = event.target.closest('[data-gift]');
        if (!option || option.disabled) return;
        buyGift(option.dataset.gift);
      });
    }
    if (el.questList) {
      el.questList.addEventListener('click', (event) => {
        const button = event.target.closest('[data-quest-claim]');
        if (!button || button.disabled) return;
        claimQuest(button.dataset.questClaim);
      });
    }

    if (el.cometNode) {
      el.cometNode.addEventListener('pointerdown', catchComet);
      el.cometNode.addEventListener('click', catchComet);
    }

    window.addEventListener('resize', () => {
      for (const node of speechState.nodes) {
        if (node.dataset.leaving !== 'true') positionSpeechBubble(node);
      }
      if (el.giftPopover && !el.giftPopover.hidden) placeGiftPopover();
      if (cometState.active) {
        positionCometAt(Math.min(1, cometState.elapsed / cometState.duration));
      }
    });

    el.modalCancel.addEventListener('click', closeModal);
    el.modalConfirm.addEventListener('click', () => {
      const action = modalAction;
      closeModal();
      if (action) action();
    });
    el.modal.addEventListener('click', (event) => {
      if (event.target === el.modal) closeModal();
    });

    if (el.accountBtn) el.accountBtn.addEventListener('click', openProfileModal);
    if (el.profileClose) el.profileClose.addEventListener('click', closeProfileModal);
    if (el.profileLogin) el.profileLogin.addEventListener('click', loginToAccount);
    if (el.profileShare) el.profileShare.addEventListener('click', handleProfileShare);
    if (el.profileInvite) el.profileInvite.addEventListener('click', handleProfileInvite);
    if (el.profileModal) {
      el.profileModal.addEventListener('click', (event) => {
        if (event.target === el.profileModal) closeProfileModal();
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (el.giftPopover && !el.giftPopover.hidden) {
        closeGiftPopover(true);
        return;
      }
      if (el.profileModal && !el.profileModal.hidden) closeProfileModal();
      else if (!el.modal.hidden) closeModal();
    });

    document.addEventListener('pointerdown', (event) => {
      if (!el.giftPopover || el.giftPopover.hidden) return;
      const target = event.target;
      if (target instanceof Element && target.closest('#gift-popover, #gift-btn')) return;
      closeGiftPopover();
    }, true);

    document.addEventListener('contextmenu', (event) => event.preventDefault());
    document.addEventListener('dragstart', (event) => event.preventDefault());
    document.addEventListener('selectstart', (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea')) return;
      event.preventDefault();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        paused = true;
        saveState();
        void syncLeaderboards(true);
        pauseForVisibility();
        suspendAudio();
        syncGameplayState();
      } else {
        const awayIncome = offlineSnapshot();
        paused = false;
        lastFrame = performance.now();
        resumeAudio();
        resumeMusic();
        if (awayIncome) {
          applyOfflineIncome(awayIncome);
        } else {
          saveState(true);
        }
        syncGameplayState();
      }
    });

    window.addEventListener('pagehide', () => {
      saveState();
      void syncLeaderboards(true);
      pauseForVisibility();
      suspendAudio();
      stopGameplay();
    });

    window.addEventListener('beforeunload', saveState);

    const unlockAudio = (event) => {
      hasInteracted = true;
      ensureAudio();
      const target = event.target;
      if (target instanceof Element && target.closest('#music-toggle')) return;
      if (state.musicOn && (!sound.musicStarted || sound.pendingMusic)) startMusic();
    };
    document.addEventListener('pointerdown', unlockAudio, true);
  }

  /* ===== Платформенный SDK ===== */
  async function initSdk() {
    setGuestProfile();
    renderDonate();
    updateAdsOffButton();

    if (!sdk) {
      syncGameplayState();
      return;
    }

    try {
      await sdk.init();
      // Проверяем доступность rewarded-рекламы сразу после инициализации,
      // не дожидаясь остальных (необязательных) вызовов SDK.
      void checkRewardedAvailability();
      await initCloudPlayer();
      if (!state.langManual) {
        const platformLang = normalizeLang(await sdk.getLanguage());
        if (platformLang && platformLang !== currentLang) setLanguage(platformLang, false);
      }
      await loadPlayerProfile(true);
      // Покупки проверяем после облака, чтобы восстановить их даже при сбросе кэша.
      if (ENABLE_DONATE) await initPayments(true);
    } catch (error) {
      /* Без SDK игра работает локально. */
      setGuestProfile();
      renderDonate();
      updateAdsOffButton();
    } finally {
      await sdk.gameReady();
      syncGameplayState();
    }

    // После загрузки SDK и облачного сейва отправляем актуальные рекорды.
    window.setTimeout(() => { void syncLeaderboards(true); }, 1500);
  }

  /* ===== Запуск ===== */
  function init() {
    const offline = offlineSnapshot();

    // Во ВКонтакте оставляем безопасную зону под системную капсулу.
    document.body.classList.toggle('platform-vk', isVkPlatform());

    if (sdk) {
      if (typeof sdk.setPauseHandler === 'function') {
        sdk.setPauseHandler(beginExternalPause, endExternalPause);
      }
      if (typeof sdk.setLocalAdPresenter === 'function') {
        sdk.setLocalAdPresenter(showLocalAd);
      }
    }

    document.title = t('app.title') + ' — ' + t('app.subtitle');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = t('app.description');
    applyStaticTranslations();
    applyDonateVisibility();
    updateLanguageButton();

    initAudio();
    updateAudioButtons();
    buildShop();
    buildAchievementsList();
    renderHeroes();
    renderQuests();
    updateGiftUI();
    buildBackgrounds();
    applyCharacter(true);
    applyBackground(true);
    updateTop(true);
    updateStats();
    updateFeverButton(true);
    renderPrestige();
    renderDonate();
    updateAdsOffButton();
    switchTab(currentTab);

    if (state.clicks > 0) {
      el.clickHint.classList.add('is-hidden');
    }

    checkUnlocks(true);
    checkAchievements(true);
    updateTop(true);

    if (offline) {
      applyOfflineIncome(offline);
    }

    for (const character of CHARACTERS) {
      const image = new Image();
      image.src = character.file;
    }

    initCanvas();
    bindEvents();

    window.setInterval(() => saveState(!paused && !document.hidden), 5000);
    window.setInterval(() => {
      if (!document.hidden) void syncLeaderboards();
    }, LEADERBOARD_AUTOSYNC_INTERVAL_MS);

    if (document.readyState === 'complete') {
      initSdk();
    } else {
      window.addEventListener('load', initSdk);
    }

    lastFrame = performance.now();
    window.requestAnimationFrame(gameLoop);
  }

  init();
})();
