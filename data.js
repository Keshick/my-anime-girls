/* =========================================================================
   Звёздные девушки — конфигурация контента
   -------------------------------------------------------------------------
   Чтобы добавить новую девушку, достаточно добавить один объект в CHARACTERS.
   Чтобы добавить новый фон — один объект в BACKGROUNDS.
   Остальной код (галерея, бонусы, престиж, магазин фонов) обновится сам.
   ========================================================================= */

window.GAME_DATA = {
  /* Переключатель донат-магазина. При false кнопка отключения рекламы,
     вкладка «Донат» и связанные покупки скрыты. */
  ENABLE_DONATE: false,

  /* ---------------------------------------------------------------------
     Девушки
     Поля: id, file, name, title, unlockLevel, unlockPrice, bonusType,
     bonusValue, bonusText, color, glow.
     Необязательное поле customSound — свой голос девушки вместо случайного
     файла из assets/girl_sounds/.
     unlockPrice — цена открытия в искрах.
     unlockAds — сколько рекламных роликов нужно посмотреть для открытия.
     Если у девушки есть и уровень, и реклама, и цена — требования
     выполняются по порядку: уровень → реклама → покупка.
     bonusType:
       'click' — множитель силы клика
       'auto'  — множитель автодохода
       'crit'  — прибавка к шансу крита (крит-мощь задаётся в critPower)
       'all'   — множитель всего дохода
     --------------------------------------------------------------------- */
  CHARACTERS: [
    {
      id: 'midoria',
      file: 'assets/chars/Midoria.webp',
      name: 'Мидория',
      title: 'Тёплый вайб',
      unlockLevel: 1,
      unlockPrice: 0,
      bonusType: 'click',
      bonusValue: 0.15,
      bonusText: '+15% к силе клика',
      color: '#8ff0c5',
      glow: 'rgba(143, 240, 197, 0.42)'
    },
    {
      id: 'saki',
      file: 'assets/chars/Saki.webp',
      name: 'Саки',
      title: 'Кошачья удача',
      unlockAds: 2, // только 2 рекламных ролика, без уровня и искр
      bonusType: 'crit',
      bonusValue: 0.10,
      critPower: 0.5,
      bonusText: '+10% к шансу крита и +0,5× к мощи',
      color: '#ff9ecb',
      glow: 'rgba(255, 143, 199, 0.45)'
    },
    {
      id: 'funky',
      file: 'assets/chars/Funky.webp',
      name: 'Фанки',
      title: 'Скейтерский приём',
      unlockLevel: 5,
      unlockPrice: 1000,
      bonusType: 'click',
      bonusValue: 0.35,
      bonusText: '+35% к силе клика',
      color: '#fabd8b',
      glow: 'rgba(250, 180, 139, 0.45)'
    },
    {
      id: 'kristie',
      file: 'assets/chars/Kristie.webp',
      name: 'Кристи',
      title: 'Гаечный ключ',
      unlockLevel: 15,
      unlockPrice: 6000,
      bonusType: 'all',
      bonusValue: 0.30,
      bonusText: '+30% ко всему доходу',
      color: '#fc7777',
      glow: 'rgba(250, 139, 139, 0.45)'
    },
    {
      id: 'mavis',
      file: 'assets/chars/Mavis.webp',
      name: 'Мэвис',
      title: 'Секретная лаборатория',
      unlockLevel: 25,
      unlockPrice: 25000,
      bonusType: 'auto',
      bonusValue: 0.40,
      bonusText: '+40% к автоклику',
      color: '#4cffd2',
      glow: 'rgba(98, 255, 208, 0.45)'
    },
    {
      id: 'selesta',
      file: 'assets/chars/Selesta.webp',
      name: 'Селеста',
      title: 'Маг высшего уровня',
      unlockLevel: 35,
      unlockPrice: 60000,
      bonusType: 'all',
      bonusValue: 0.45,
      bonusText: '+45% ко всему доходу',
      color: '#c64cff',
      glow: 'rgba(250, 98, 255, 0.45)'
    },
    {
      id: 'neon',
      file: 'assets/chars/Neon.webp',
      name: 'Неон',
      title: 'Кибер-поток',
      unlockLevel: 45,
      unlockPrice: 150000,
      bonusType: 'auto',
      bonusValue: 0.60,
      bonusText: '+60% к автоклику',
      color: '#7ff5ff',
      glow: 'rgba(124, 231, 255, 0.45)'
    },
    {
      id: 'pompom',
      file: 'assets/chars/Pompom.webp',
      name: 'Помпом',
      title: 'На страже порядка',
      unlockLevel: 55,
      unlockPrice: 350000,
      bonusType: 'all',
      bonusValue: 0.60,
      bonusText: '+60% ко всему доходу',
      color: '#4264fa',
      glow: 'rgba(124, 159, 255, 0.45)'
    },
    {
      id: 'kira',
      file: 'assets/chars/Kira.webp',
      name: 'Кира',
      title: 'Солдат высшего класса',
      unlockLevel: 65,
      unlockPrice: 250000,
      unlockAds: 2,
      bonusType: 'click',
      bonusValue: 0.67,
      bonusText: '+67% к силе клика',
      color: '#5cff6a',
      glow: 'rgba(100, 255, 134, 0.49)'
    },
    {
      id: 'aurora',
      file: 'assets/chars/Aurora.webp',
      name: 'Аврора',
      title: 'Элитная знать',
      unlockLevel: 80,
      unlockPrice: 800000,
      bonusType: 'all',
      bonusValue: 0.75,
      bonusText: '+75% ко всему доходу',
      color: '#ffd77a',
      glow: 'rgba(255, 211, 110, 0.48)'
    },
    {
      id: 'akane',
      file: 'assets/chars/Akane.webp',
      name: 'Акане',
      title: 'Президентское слово',
      unlockLevel: 100,
      unlockPrice: 1500000,
      bonusType: 'all',
      bonusValue: 0.90,
      bonusText: '+90% ко всему доходу',
      color: '#ff7a7a',
      glow: 'rgba(255, 110, 110, 0.48)'
    },
    {
      id: 'lumi',
      file: 'assets/chars/vip_girl.webp',
      name: 'Люми',
      title: 'Звёздная привилегия',
      unlockAds: 5, // открывается за 5 просмотров рекламы, как и другие рекламные девушки
      bonusType: 'all',
      bonusValue: 0.40,
      bonusText: '+40% ко всему доходу',
      color: '#ffd36e',
      glow: 'rgba(255, 211, 110, 0.52)'
    },
  ],

  /* ---------------------------------------------------------------------
     Фоны. Первый — бесплатный базовый.
     bonus — прибавка к общему доходу от открытого фона.
     requiredChar — id девушки, которая должна быть открыта для покупки.
     unlockAds — сколько рекламных роликов нужно посмотреть для открытия.
     --------------------------------------------------------------------- */
  BACKGROUNDS: [
    {
      id: 'town',
      name: 'Уютный город',
      desc: 'Тёплые окна, тихие улочки и вечерний свет.',
      file: 'assets/backgrounds/town.webp',
      price: 0,
      bonus: 0,
      accent: '#ffb347'
    },
    {
      id: 'streamer_room',
      name: 'Комната стримера',
      desc: 'Неоновые огни, чат и любимая музыка.',
      file: 'assets/backgrounds/streamer_room.webp',
      price: 0,
      bonus: 0.05,
      accent: '#ff8fc7',
      requiredChar: 'saki'
    },
    {
      id: 'skatepark',
      name: 'Скейт-парк',
      desc: 'Скорость, адреналин и солнечные блики.',
      file: 'assets/backgrounds/skatepark.webp',
      price: 0,
      bonus: 0.05,
      accent: '#7ce7ff',
      requiredChar: 'funky'
    },    
    {
      id: 'workshop',
      name: 'Мастерская',
      desc: 'Место, где рождаются звёздные идеи.',
      file: 'assets/backgrounds/workshop.webp',
      price: 0,
      bonus: 0.05,
      accent: '#ffd36e',
      requiredChar: 'kristie'
    },
    {
      id: 'lab',
      name: 'Научная лаборатория',
      desc: 'Голограммы, пробирки и звёздные формулы.',
      file: 'assets/backgrounds/lab.webp',
      price: 0,
      bonus: 0.05,
      accent: '#9ec8ff',
      requiredChar: 'mavis'
    },
    {
      id: 'alchimic',
      name: 'Алхимическая лаборатория',
      desc: 'Колбы, свитки и немного волшебства.',
      file: 'assets/backgrounds/alchimic.webp',
      price: 0,
      bonus: 0.05,
      accent: '#8ff0c5',
      requiredChar: 'selesta'
    },
    {
      id: 'cyberpunk',
      name: 'Комната будущего',
      desc: 'Синий неон, футуристичный вид',
      file: 'assets/backgrounds/cyberpunk.webp',
      price: 0,
      bonus: 0.05,
      accent: '#418dff',
      requiredChar: 'neon'
    },
    {
      id: 'police',
      name: 'Полицейский участок',
      desc: 'Порядок, дисциплина и милые патрули.',
      file: 'assets/backgrounds/police.webp',
      price: 0,
      bonus: 0.05,
      accent: '#7ca8ff',
      requiredChar: 'pompom'
    },
    {
      id: 'militarybase',
      name: 'Военная база',
      desc: 'Строгий режим и звёздные защитницы.',
      file: 'assets/backgrounds/militarybase.webp',
      price: 0,
      bonus: 0.05,
      accent: '#a8c48f',
      requiredChar: 'kira'
    },
    {
      id: 'royal_entrance',
      name: 'Королевский вход',
      desc: 'Мрамор, золото и королевский размах.',
      file: 'assets/backgrounds/royal_entrance.webp',
      price: 0,
      bonus: 0.05,
      accent: '#ffe7a3',
      requiredChar: 'aurora'
    },
    {
      id: 'president_room',
      name: 'Кабинет президента',
      desc: 'Самый статусный вид для настоящей звезды.',
      file: 'assets/backgrounds/president_room.webp',
      price: 0,
      bonus: 0.05,
      accent: '#ffd36e',
      requiredChar: 'akane'
    },
    {
      id: 'vip_bg',
      name: 'Милая кафетерия',
      desc: 'Ароматный кофе, десерты и тёплая уютная атмосфера.',
      file: 'assets/backgrounds/vip_bg.webp',
      price: 0,
      bonus: 0.20,
      accent: '#ffd36e',
      unlockAds: 2 // открывается за 2 просмотра рекламы
    }
  ],

  /* ---------------------------------------------------------------------
     Донат-магазин за VK.
     Товары покупаются через ВКонтакте и навсегда остаются у игрока,
     даже после перерождения. localPrice используется без SDK.
     --------------------------------------------------------------------- */
  DONATE: [
    {
      id: 'no_ads',
      title: 'Отключение рекламы',
      tag: 'Навсегда',
      desc: 'Больше никаких рекламных роликов — вся игра без рекламы.',
      perks: [
        'Убирает всю рекламу в игре',
        'Засчитывает рекламные этапы Саки и Киры',
        'Остаётся после перерождения'
      ],
      localPrice: '49 VK',
      icon: 'shield',
      accent: '#8ff0c5'
    }
  ],

  /* ---------------------------------------------------------------------
     Аудио. Пути к реальным файлам из assets/.
     --------------------------------------------------------------------- */
  AUDIO: {
    click: 'assets/POPSOUND.mp3',
    crit: 'assets/CRITICALSOUND.mp3',
    levelUp: 'assets/LEVELUPSOUND.mp3',
    music: 'assets/music/welcome-to-the-item-shop-1796236515933-txqe2-compressed.mp3',
    girlSounds: [
      'assets/girl_sounds/sound1.mp3',
      'assets/girl_sounds/sound2.mp3',
      'assets/girl_sounds/sound3.mp3',
      'assets/girl_sounds/sound4.mp3',
      'assets/girl_sounds/sound5.mp3',
      'assets/girl_sounds/sound6.mp3',
      'assets/girl_sounds/sound7.mp3'
    ],
    clickPoolSize: 4,
    clickRateMin: 0.96,
    clickRateMax: 1.04,
    musicVolume: 0.25,
    voiceChance: 0.20,
    voiceCooldownMs: 4000
  },

  /* ---------------------------------------------------------------------
     Офлайн-доход
     --------------------------------------------------------------------- */
  OFFLINE: {
    maxHours: 4,
    minSeconds: 60
  }
};
