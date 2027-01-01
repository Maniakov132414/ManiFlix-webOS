(() => {
  'use strict';

  // Legacy Sony Linux / Opera / VEWD browser compatibility polyfills
  if (typeof Element !== 'undefined') {
    if (!Element.prototype.matches) {
      Element.prototype.matches = Element.prototype.msMatchesSelector || Element.prototype.webkitMatchesSelector || function (s) {
        const list = (this.document || this.ownerDocument).querySelectorAll(s);
        let i = list.length;
        while (--i >= 0 && list.item(i) !== this) {}
        return i > -1;
      };
    }
    if (!Element.prototype.closest) {
      Element.prototype.closest = function (s) {
        let el = this;
        do {
          if (el.matches && el.matches(s)) return el;
          el = el.parentElement || el.parentNode;
        } while (el !== null && el.nodeType === 1);
        return null;
      };
    }
  }
  if (typeof NodeList !== 'undefined' && !NodeList.prototype.forEach) {
    NodeList.prototype.forEach = Array.prototype.forEach;
  }

  const API_BASE = 'https://phim.maniakov.bond';
  const CF_DOWN = 'https://speed.cloudflare.com/__down';
  const CF_UP = 'https://speed.cloudflare.com/__up';
  const APP_VERSION = '3.6.13';
  const APP_BUILD = 379;
  const IS_TIZEN_TV = Boolean(window.tizen || window.webapis || /tizen/i.test(navigator.userAgent || ''));
  const TV_PKG_ID = IS_TIZEN_TV ? 'ManiFlixTV.ManiFlix' : 'bond.maniakov.maniflix';
  const TV_VERSION_ENDPOINT = IS_TIZEN_TV ? '/api/tizen/version' : '/api/webos/version';
  const TV_DOWNLOAD_URL = 'https://phim.maniakov.bond' + (IS_TIZEN_TV ? '/download/tizen' : '/download/webos');

  const THEME_PRESETS = [
    {
      id: 'noir_obsidian',
      name: 'Editorial Noir',
      dark: { accent: '#e5482e', accent2: '#f25a40', bg: '#0a0a0c', surface: '#121216' },
      light: { accent: '#d9381e', accent2: '#b91c1c', bg: '#f5f2eb', surface: '#ffffff' }
    },
    {
      id: 'noir_crimson',
      name: 'Noir Crimson',
      dark: { accent: '#f43f5e', accent2: '#fb7185', bg: '#0b080b', surface: '#151015' },
      light: { accent: '#e11d48', accent2: '#be123c', bg: '#fdf2f4', surface: '#ffffff' }
    },
    {
      id: 'noir_oled',
      name: 'Cinema OLED',
      dark: { accent: '#f97316', accent2: '#fb923c', bg: '#000000', surface: '#0a0a0c' },
      light: { accent: '#ea580c', accent2: '#c2410c', bg: '#fafaf9', surface: '#ffffff' }
    },
    {
      id: 'noir_matcha',
      name: 'Matcha Noir',
      dark: { accent: '#34d399', accent2: '#10b981', bg: '#090e0b', surface: '#111a14' },
      light: { accent: '#059669', accent2: '#047857', bg: '#f0f7f2', surface: '#ffffff' }
    },
    {
      id: 'noir_indigo',
      name: 'Midnight Noir',
      dark: { accent: '#6366f1', accent2: '#818cf8', bg: '#090b12', surface: '#111522' },
      light: { accent: '#4f46e5', accent2: '#4338ca', bg: '#f3f5fc', surface: '#ffffff' }
    },
    {
      id: 'noir_backrooms',
      name: 'Backrooms (Level 0)',
      dark: { accent: '#d4b84a', accent2: '#a1862a', bg: '#15130b', surface: '#1f1c11' },
      light: { accent: '#9e7614', accent2: '#7a5a0d', bg: '#e6dcad', surface: '#efe7c2' }
    }
  ];

  const LEGACY_PRESET_MAP = {
    crimson_violet: { id: 'noir_obsidian', mode: 'dark' },
    'apple-dark': { id: 'noir_obsidian', mode: 'dark' },
    'webos-midnight': { id: 'noir_obsidian', mode: 'dark' },
    'tizen-midnight': { id: 'noir_obsidian', mode: 'dark' },
    netflix_oled: { id: 'noir_oled', mode: 'dark' },
    midnight_indigo: { id: 'noir_indigo', mode: 'dark' },
    emerald_aurora: { id: 'noir_matcha', mode: 'dark' },
    cyber_rose: { id: 'noir_crimson', mode: 'dark' },
    pure_light: { id: 'noir_obsidian', mode: 'light' }
  };

  function resolveNoirPresetPalette(presetId, mode) {
    const mapped = LEGACY_PRESET_MAP[presetId];
    const cleanId = mapped ? mapped.id : (presetId || 'noir_obsidian');
    const cleanMode = mode === 'light' ? 'light' : 'dark';
    const pr = THEME_PRESETS.find((x) => x.id === cleanId) || THEME_PRESETS[0];
    return Object.assign({ id: pr.id, name: pr.name, mode: cleanMode }, pr[cleanMode] || pr.dark);
  }

  const ACCENT_PRESETS = [
    { id: 'noir', name: 'Cam Đỏ', hex: '#e5482e' },
    { id: 'crimson', name: 'Đỏ Crimson', hex: '#f43f5e' },
    { id: 'amber', name: 'Vàng Backrooms', hex: '#d4b84a' },
    { id: 'emerald', name: 'Matcha', hex: '#34d399' },
    { id: 'indigo', name: 'Indigo', hex: '#6366f1' }
  ];

  const CATEGORIES = [
    { id: 'all', label: 'Tất cả' },
    { id: 'cat:phim-bo', label: 'Phim bộ' },
    { id: 'cat:phim-le', label: 'Phim lẻ' },
    { id: 'cat:hoat-hinh', label: 'Hoạt hình' },
    { id: 'cat:tv-shows', label: 'TV Shows' },
    { id: 'genre:hanh-dong', label: 'Hành động' },
    { id: 'genre:co-trang', label: 'Cổ trang' },
    { id: 'genre:tinh-cam', label: 'Tình cảm' },
    { id: 'genre:kinh-di', label: 'Kinh dị' },
    { id: 'genre:vien-tuong', label: 'Viễn tưởng' }
  ];

  const KBD_ROWS = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
    ['SPACE', 'DEL', 'CLEAR', 'SEARCH']
  ];

  const IMG_FALLBACK_SVG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><rect width="200" height="300" fill="#141926"/><rect x="64" y="114" width="72" height="52" rx="8" fill="none" stroke="#3f4659" stroke-width="4"/><polygon points="92,130 116,140 92,150" fill="#525b70"/></svg>'
    );

  function svgIcon(name, size) {
    const s = size || 18;
    const paths = {
      play: '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/>',
      pause: '<rect x="6" y="4" width="4" height="16" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" fill="currentColor" stroke="none"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
      info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
      bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
      eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
      back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
      forward: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
      chevLeft: '<polyline points="15 18 9 12 15 6"/>',
      chevRight: '<polyline points="9 18 15 12 9 6"/>',
      chevUp: '<polyline points="18 15 12 9 6 15"/>',
      chevDown: '<polyline points="6 9 12 15 18 9"/>',
      cloudUp: '<polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>',
      close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
      prev: '<polygon points="19 20 9 12 19 4 19 20" fill="currentColor"/><line x1="5" y1="19" x2="5" y2="5"/>',
      next: '<polygon points="5 4 15 12 5 20 5 4" fill="currentColor"/><line x1="19" y1="5" x2="19" y2="19"/>',
      rew: '<polygon points="11 19 2 12 11 5 11 19" fill="currentColor"/><polygon points="22 19 13 12 22 5 22 19" fill="currentColor"/>',
      ff: '<polygon points="13 19 22 12 13 5 13 19" fill="currentColor"/><polygon points="2 19 11 12 2 5 2 19" fill="currentColor"/>',
      list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
      user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
      wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
      sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>',
      trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
      backspace: '<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/>'
    };
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0">' + (paths[name] || '') + '</svg>';
  }

  function safeJsonParse(str, fallback) {
    try {
      return str ? JSON.parse(str) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  const TV_SUB_COLORS = ['#ffffff', '#f8fafc', '#fef08a', '#ffe066', '#fbbf24', '#fb923c', '#f87171', '#fda4af', '#f472b6', '#e879f9', '#c084fc', '#a78bfa', '#7dd3fc', '#60a5fa', '#34d399', '#a3e635', '#cbd5e1', '#94a3b8'];
  const TV_SUB_COLOR_LABELS = {
    '#ffffff': 'Trắng', '#f8fafc': 'Trắng ngà', '#fef08a': 'Vàng nhạt', '#ffe066': 'Vàng rạp',
    '#fbbf24': 'Vàng hổ phách', '#fb923c': 'Cam dịu', '#f87171': 'Đỏ san hô', '#fda4af': 'Hồng phấn',
    '#f472b6': 'Hồng rực', '#e879f9': 'Tím hồng', '#c084fc': 'Tím lavender', '#a78bfa': 'Tím nhạt',
    '#7dd3fc': 'Cyan', '#60a5fa': 'Xanh dương', '#34d399': 'Xanh ngọc', '#a3e635': 'Xanh chanh',
    '#cbd5e1': 'Xám sáng', '#94a3b8': 'Xám dịu'
  };
  const TV_SUB_FONTS = ['', 'Be Vietnam Pro', 'Inter', 'Roboto', 'Noto Serif', 'Montserrat', 'Nunito', 'JetBrains Mono'];
  const loadedTvSubFonts = new Set();

  function ensureTvSubFontLoaded(family) {
    const cleanFam = String(family || '').replace(/["';{}]/g, '').trim();
    if (!cleanFam || loadedTvSubFonts.has(cleanFam)) return;
    if (TV_SUB_FONTS.indexOf(cleanFam) === -1) return;
    loadedTvSubFonts.add(cleanFam);
    const gfUrl = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(cleanFam).replace(/%20/g, '+') + ':wght@400;700&display=swap';
    const proxyUrl = (API_BASE || 'https://phim.maniakov.bond') + '/api/font-proxy?mode=web&url=' + encodeURIComponent(gfUrl);
    const req = (typeof fetch === 'function')
      ? fetch(proxyUrl).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      : api(proxyUrl);
    req.then((j) => {
      if (j && j.ok && j.kind === 'css' && j.css) {
        if (!document.querySelector('style[data-mf-tv-font="' + cleanFam + '"]')) {
          const st = document.createElement('style');
          st.setAttribute('data-mf-tv-font', cleanFam);
          st.textContent = j.css;
          document.head.appendChild(st);
        }
      } else {
        loadedTvSubFonts.delete(cleanFam);
      }
    }).catch(() => {
      loadedTvSubFonts.delete(cleanFam);
    });
  }

  function buildTvPlaybackUrl(rawUrl, prefSub) {
    const clean = String(rawUrl || '').trim();
    const subVal = encodeURIComponent(prefSub || 'vi');
    if (/\/api\/(?:hls-master\/|ani-master\/|hls-src\/|clean-m3u8)/i.test(clean)) {
      const hashIdx = clean.indexOf('#');
      const noHash = hashIdx >= 0 ? clean.slice(0, hashIdx) : clean;
      const abs = /^https?:\/\//i.test(noHash) ? noHash : (API_BASE + (noHash.charAt(0) === '/' ? noHash : '/' + noHash));
      return /[?&]sub=/i.test(abs)
        ? abs.replace(/([?&])sub=[^&]*/i, '$1sub=' + subVal)
        : abs + (abs.indexOf('?') !== -1 ? '&' : '?') + 'sub=' + subVal;
    }
    return API_BASE + '/api/clean-m3u8?url=' + encodeURIComponent(clean) + '&sub=' + subVal;
  }

  const state = {
    tab: 'discover',
    detailSlug: null,
    detailStack: [],
    detailData: null,
    detailError: null,
    detailReqSeq: 0,
    detailCommunity: { likes: 0, userLiked: false, comments: [] },
    detailFranchise: [],
    detailFranchiseMeta: null,
    detailRelated: [],
    selectedServerIdx: 0,
    franchiseExpanded: true,
    settingsSubPage: 'main',
    librarySeg: 'history',
    upcomingData: null,
    upcomingLoading: false,
    upcomingError: null,
    upcomingSubTab: 'upcoming',
    upcomingTypeFilter: 'all',
    category: 'all',
    heroIdx: 0,
    heroMovies: [],
    discoverPage: 1,
    categoryPage: 1,
    loadingMore: false,
    seriesMovies: [],
    singleMovies: [],
    animeMovies: [],
    filteredMovies: [],
    searchQuery: '',
    searchResults: [],
    searchPage: 1,
    token: localStorage.getItem('mf.token') || '',
    user: null,
    history: safeJsonParse(localStorage.getItem('mf.history'), []),
    favorites: [],
    blocked: safeJsonParse(localStorage.getItem('mf.blocked'), []),
    prefs: Object.assign({
      themeMode: 'dark',
      presetId: 'noir_obsidian',
      accent: '#e5482e',
      accent2: '#f25a40',
      bg: '#0a0a0c',
      surface: '#121216',
      ambient: true,
      ultraSmooth: true,
      seasonalThemeEnabled: localStorage.getItem('mf.seasonalThemeEnabled') !== '0',
      autoCutAds: true,
      introSkip: 'button',
      autoNext: true,
      uiLang: 'vi',
      defaultSubLang: 'vi',
      langOnboarded: false,
      subScale: 100,
      subColor: '#ffffff',
      subFont: '',
      subStyle: 'outline',
      subWeight: 700,
      subPos: 'mid',
      volBoost: 100,
      aspectMode: 'fit',
      aspectZoom: 100,
      aspectScaleX: 100,
      aspectScaleY: 100
    }, safeJsonParse(localStorage.getItem('mf.prefs'), {})),
    monitor: {
      testing: false,
      source: 'Chưa đo',
      dlMbps: 0,
      ulMbps: 0,
      pingMs: 0,
      jitterMs: 0,
      netStats: null,
      dlSeries: [],
      ulSeries: [],
      pingSeries: [],
      serverCpuSeries: []
    },
    player: null,
    seasonalTheme: null,
    seasonalExpanded: false,
    lastFocusKey: 'nav:discover'
  };

  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    const step = img.getAttribute('data-fb-step') || '0';
    const altSrc = img.getAttribute('data-fallback');
    if (step === '0' && altSrc && img.src !== altSrc) {
      img.setAttribute('data-fb-step', '1');
      img.src = altSrc;
    } else if (step !== '2') {
      img.setAttribute('data-fb-step', '2');
      img.src = IMG_FALLBACK_SVG;
    }
  }, true);

  function hexToRgba(hex, alpha) {
    const h = String(hex || '#FA2D48').replace('#', '');
    if (h.length !== 6) return 'rgba(250,45,72,' + alpha + ')';
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function hexLuminance(hex) {
    const h = String(hex || '#0b0f19').replace('#', '');
    if (h.length !== 6) return 0;
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function resolvedPalette() {
    const p = state.prefs;
    if (LEGACY_PRESET_MAP[p.presetId]) {
      const m = LEGACY_PRESET_MAP[p.presetId];
      const pal = resolveNoirPresetPalette(m.id, p.themeMode === 'light' ? 'light' : m.mode);
      p.presetId = pal.id;
      p.themeMode = pal.mode;
      p.accent = pal.accent;
      p.accent2 = pal.accent2;
      p.bg = pal.bg;
      p.surface = pal.surface;
    }
    const bg = p.bg || '#0a0a0c';
    const surface = p.surface || '#121216';
    const accent = p.accent || '#e5482e';
    const isLight = hexLuminance(bg) > 0.55 || p.themeMode === 'light';
    const accentInk = hexLuminance(accent) > 0.52 ? '#14120a' : '#ffffff';
    return { bg, surface, accent, accentInk, isLight };
  }

  function applyTheme() {
    const pal = resolvedPalette();
    const root = document.documentElement.style;
    root.setProperty('--accent', pal.accent);
    root.setProperty('--accent-ink', pal.accentInk);
    root.setProperty('--accent-soft', hexToRgba(pal.accent, 0.22));
    root.setProperty('--accent-border', hexToRgba(pal.accent, 0.6));
    root.setProperty('--bg', pal.bg);
    root.setProperty('--surface', pal.surface);
    root.setProperty('--text-primary', pal.isLight ? '#161410' : '#f3efe6');
    root.setProperty('--text-secondary', pal.isLight ? '#5c584f' : '#a8a49c');
    root.setProperty('--card-fill', pal.isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)');
    root.setProperty('--card-stroke', pal.isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.13)');
    root.setProperty('--sidebar-bg', pal.isLight ? 'rgba(244,240,232,0.95)' : 'rgba(14,14,18,0.95)');
    const amb = document.getElementById('ambientBackdrop');
    if (amb) amb.style.display = state.prefs.ambient ? 'block' : 'none';
    document.body.classList.toggle('ultra-smooth', state.prefs.ultraSmooth !== false);
  }

  function applyUserThemeConfig(tc) {
    if (!tc || typeof tc !== 'object') return;
    if (tc.accent) state.prefs.accent = tc.accent;
    if (tc.accent2) state.prefs.accent2 = tc.accent2;
    if (tc.bg) state.prefs.bg = tc.bg;
    if (tc.surface) state.prefs.surface = tc.surface;
    if (tc.presetId) state.prefs.presetId = tc.presetId;
    state.prefs.themeMode = hexLuminance(state.prefs.bg) > 0.55 ? 'light' : 'dark';
    savePrefs();
  }

  function savePrefs() {
    localStorage.setItem('mf.prefs', JSON.stringify(state.prefs));
    try { localStorage.setItem('mf.seasonalThemeEnabled', state.prefs.seasonalThemeEnabled !== false ? '1' : '0'); } catch (e) {}
    applyTheme();
  }

  const SEASONAL_META = {
    newyear: {
      viGreeting: 'Chúc Mừng Năm Mới — Khởi đầu rực rỡ',
      enGreeting: 'Happy New Year — Seasonal Picks',
      viTitle: 'Tuyển Tập Phim Chào Năm Mới',
      enTitle: 'New Year Picks'
    },
    christmas: {
      viGreeting: 'Giáng Sinh An Lành — Ấm áp mùa lễ hội',
      enGreeting: 'Merry Christmas — Holiday Picks',
      viTitle: 'Tuyển Tập Phim Mùa Giáng Sinh',
      enTitle: 'Christmas Picks'
    },
    tet: {
      viGreeting: 'Chúc Mừng Năm Mới — An Khang Thịnh Vượng',
      enGreeting: 'Lunar New Year — Spring Picks',
      viTitle: 'Tuyển Tập Phim Xuân Sum Vầy',
      enTitle: 'Lunar New Year Picks'
    },
    valentine: {
      viGreeting: 'Valentine Ngọt Ngào — Gửi trọn yêu thương',
      enGreeting: 'Happy Valentine — Romance Picks',
      viTitle: 'Tuyển Tập Phim Lãng Mạn 14/02',
      enTitle: 'Valentine Picks'
    },
    hungkings: {
      viGreeting: 'Giỗ Tổ Hùng Vương — Uống nước nhớ nguồn',
      enGreeting: 'Hung Kings Commemoration',
      viTitle: 'Tuyển Tập Phim Lịch Sử & Văn Hóa Việt',
      enTitle: 'Vietnamese Heritage Picks'
    },
    reunification: {
      viGreeting: 'Chào Mừng Đại Lễ 30/04 - 01/05',
      enGreeting: 'Reunification & Labor Day Picks',
      viTitle: 'Tuyển Tập Phim Lịch Sử & Điện Ảnh Việt',
      enTitle: 'Holiday Cinema Picks'
    },
    nationalday: {
      viGreeting: 'Chào Mừng Quốc Khánh 02/09',
      enGreeting: 'National Day 02/09 Picks',
      viTitle: 'Tuyển Tập Phim Mừng Lễ Quốc Khánh',
      enTitle: 'National Day Picks'
    },
    midautumn: {
      viGreeting: 'Trung Thu Đoàn Viên — Vui tết trông trăng',
      enGreeting: 'Mid-Autumn Festival Picks',
      viTitle: 'Tuyển Tập Phim Đêm Trăng Rằm',
      enTitle: 'Mid-Autumn Picks'
    },
    halloween: {
      viGreeting: 'Happy Halloween — Đêm hội hóa trang',
      enGreeting: 'Happy Halloween — Spooky Picks',
      viTitle: 'Tuyển Tập Phim Kinh Dị & Bí Ẩn',
      enTitle: 'Halloween Picks'
    }
  };

  function isSeasonalEnabled() {
    return state.prefs.seasonalThemeEnabled !== false;
  }

  function isChristmasSeasonalActive() {
    if (!isSeasonalEnabled()) return false;
    const sData = state.seasonalTheme;
    return Boolean(sData && String(sData.activeSeason || '').trim() === 'christmas');
  }

  function applySeasonalBrandIcon() {
    const img = document.getElementById('brandLogoImg') || document.querySelector('.tv-brand .brand-logo');
    if (!img) return;
    const sData = state.seasonalTheme;
    if (!isSeasonalEnabled() || !sData) {
      if (img.dataset.seasonalSrc !== 'icon.png') {
        img.dataset.seasonalSrc = 'icon.png';
        img.onerror = null;
        img.src = 'icon.png';
      }
      return;
    }
    const custom = String(sData.customIconUrl || '').trim();
    const iconPath = String(sData.iconUrl || '').trim();
    let target = 'icon.png';
    if (custom) {
      target = custom.indexOf('http') === 0 ? custom : (API_BASE + (custom.charAt(0) === '/' ? custom : '/' + custom));
    } else if (iconPath) {
      target = iconPath.indexOf('http') === 0 ? iconPath : (API_BASE + (iconPath.charAt(0) === '/' ? iconPath : '/' + iconPath));
    }
    if (img.dataset.seasonalSrc === target) return;
    img.dataset.seasonalSrc = target;
    img.onerror = function () {
      this.onerror = null;
      this.dataset.seasonalSrc = 'icon.png';
      this.src = 'icon.png';
    };
    img.src = target;
  }

  function renderCarouselCtrlsHtml(railKey, count, extraHtml) {
    const arrows = count > 1
      ? '<button class="carousel-arrow tv-focus" data-carousel-prev="' + esc(railKey) + '" data-focus-key="carousel:' + esc(railKey) + ':prev" tabindex="-1" aria-label="' + esc(tr('Cuộn trái', 'Scroll left')) + '">' + svgIcon('chevLeft', 18) + '</button>' +
        '<button class="carousel-arrow tv-focus" data-carousel-next="' + esc(railKey) + '" data-focus-key="carousel:' + esc(railKey) + ':next" tabindex="-1" aria-label="' + esc(tr('Cuộn phải', 'Scroll right')) + '">' + svgIcon('chevRight', 18) + '</button>'
      : '';
    return '<div class="carousel-ctrls">' + arrows + (extraHtml || '') + '</div>';
  }

  function stepCarouselRail(key, dir) {
    const rail = document.querySelector('.rail.carousel-rail[data-carousel-rail="' + key + '"]');
    if (!rail) return;
    const cards = rail.querySelectorAll('.movie-card');
    if (!cards.length) return;
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const stride = cards.length > 1
      ? Math.max(120, cards[1].offsetLeft - cards[0].offsetLeft)
      : (cards[0].offsetWidth + 18);

    if (maxScroll <= 4) {
      const curIdx = parseInt(rail.dataset.carouselIdx || '0', 10) || 0;
      const nextIdx = (curIdx + dir + cards.length) % cards.length;
      rail.dataset.carouselIdx = String(nextIdx);
      return;
    }

    const pageStep = Math.max(stride, Math.floor((rail.clientWidth * 0.72) / stride) * stride);
    const curLeft = rail.scrollLeft;
    if (dir > 0) {
      if (curLeft >= maxScroll - 6) {
        rail.scrollLeft = 0;
        rail.dataset.carouselIdx = '0';
      } else {
        const nextLeft = Math.min(maxScroll, curLeft + pageStep);
        rail.scrollLeft = nextLeft;
        rail.dataset.carouselIdx = String(Math.min(cards.length - 1, Math.round(nextLeft / stride)));
      }
    } else {
      if (curLeft <= 6) {
        rail.scrollLeft = maxScroll;
        rail.dataset.carouselIdx = String(cards.length - 1);
      } else {
        const prevLeft = Math.max(0, curLeft - pageStep);
        rail.scrollLeft = prevLeft;
        rail.dataset.carouselIdx = String(Math.max(0, Math.round(prevLeft / stride)));
      }
    }
  }

  function drawSnowLedgeCanvas(canvas) {
    if (!canvas) return;
    const parent = canvas.parentElement;
    const w = Math.max(320, (parent && parent.clientWidth) ? parent.clientWidth : 1480);
    const target = canvas.dataset.snowTarget || 'hero';
    const h = target === 'hero' ? 66 : 48;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    let seed = target === 'hero' ? 20261225 : 20261231;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const baseH = target === 'hero' ? 14 : 10;
    const amp1 = target === 'hero' ? 4.4 : 3.0;
    const amp2 = target === 'hero' ? 2.3 : 1.6;
    const ph1 = rand() * Math.PI * 2;
    const ph2 = rand() * Math.PI * 2;

    function snowY(x) {
      return baseH + Math.sin(x * 0.011 + ph1) * amp1 + Math.cos(x * 0.026 + ph2) * amp2 + Math.sin(x * 0.062) * 1.05;
    }

    function drawIcicle(cx, halfW, len, tipDrift) {
      const rootY = snowY(cx) - 3;
      const tipY = Math.min(h - 2, rootY + len);
      const actualLen = tipY - rootY;
      if (actualLen < 5) return;

      const grad = ctx.createLinearGradient(cx - halfW, rootY, cx + tipDrift, tipY);
      grad.addColorStop(0, 'rgba(244, 251, 255, 0.72)');
      grad.addColorStop(0.38, 'rgba(195, 232, 255, 0.42)');
      grad.addColorStop(0.80, 'rgba(218, 244, 255, 0.22)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');

      ctx.beginPath();
      ctx.moveTo(cx - halfW, rootY);
      ctx.quadraticCurveTo(cx - halfW * 0.45, rootY + actualLen * 0.48, cx + tipDrift, tipY);
      ctx.quadraticCurveTo(cx + halfW * 0.45, rootY + actualLen * 0.48, cx + halfW, rootY);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - halfW * 0.34, rootY + 3);
      ctx.quadraticCurveTo(cx - halfW * 0.14, rootY + actualLen * 0.42, cx + tipDrift * 0.65, rootY + actualLen * 0.78);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx + tipDrift, tipY - 1.2, 1.05, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fill();
    }

    let ix = 20;
    while (ix < w - 20) {
      if (rand() > 0.14) {
        const hw = (target === 'hero' ? 2.4 : 1.8) + rand() * (target === 'hero' ? 2.7 : 1.7);
        const ilen = (target === 'hero' ? 14 : 9) + rand() * (target === 'hero' ? 22 : 13);
        const drift = (rand() - 0.5) * 2.2;
        drawIcicle(ix, hw, ilen, drift);
        if (rand() > 0.58 && ix + 14 < w - 20) {
          drawIcicle(ix + 6 + rand() * 5, hw * 0.65, ilen * (0.48 + rand() * 0.28), drift * 0.5);
        }
      }
      ix += 22 + rand() * 32;
    }

    const step = 6;
    const pts = [];
    for (let x = 0; x <= w; x += step) {
      pts.push([x, snowY(x)]);
    }
    if (pts[pts.length - 1][0] < w) pts.push([w, snowY(w)]);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, pts[pts.length - 1][1]);
    for (let i = pts.length - 2; i >= 0; i--) {
      const cur = pts[i];
      const next = pts[i + 1];
      const mx = (cur[0] + next[0]) * 0.5;
      const my = (cur[1] + next[1]) * 0.5;
      ctx.quadraticCurveTo(next[0], next[1], mx, my);
    }
    ctx.lineTo(0, pts[0][1]);
    ctx.closePath();

    ctx.shadowColor = 'rgba(135, 185, 235, 0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    const snowGrad = ctx.createLinearGradient(0, 0, 0, baseH + amp1 + amp2 + 2);
    snowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    snowGrad.addColorStop(0.55, 'rgba(242, 248, 255, 0.92)');
    snowGrad.addColorStop(1, 'rgba(205, 228, 248, 0.86)');
    ctx.fillStyle = snowGrad;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(0, pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      ctx.quadraticCurveTo(prev[0], prev[1], (prev[0] + cur[0]) * 0.5, (prev[1] + cur[1]) * 0.5);
    }
    ctx.lineTo(w, pts[pts.length - 1][1]);
    ctx.strokeStyle = 'rgba(180, 220, 252, 0.62)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, Math.max(2, pts[0][1] - 3));
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      ctx.quadraticCurveTo(prev[0], Math.max(2, prev[1] - 3), (prev[0] + cur[0]) * 0.5, Math.max(2, (prev[1] + cur[1]) * 0.5 - 3));
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function renderSeasonalSnowCaps() {
    const xmas = isChristmasSeasonalActive();
    const heroCard = document.getElementById('heroCard');
    if (heroCard) {
      heroCard.classList.toggle('is-christmas', xmas);
      let heroCanvas = heroCard.querySelector('.christmas-snow-ledge-canvas[data-snow-target="hero"]');
      if (xmas) {
        if (!heroCanvas) {
          heroCanvas = document.createElement('canvas');
          heroCanvas.className = 'christmas-snow-ledge-canvas';
          heroCanvas.setAttribute('data-snow-target', 'hero');
          heroCanvas.setAttribute('aria-hidden', 'true');
          const bodyEl = heroCard.querySelector('.hero-body');
          heroCard.insertBefore(heroCanvas, bodyEl || null);
        }
        drawSnowLedgeCanvas(heroCanvas);
      } else if (heroCanvas && heroCanvas.parentNode) {
        heroCanvas.parentNode.removeChild(heroCanvas);
      }
    }
    const sBanner = document.getElementById('seasonalBanner');
    if (sBanner) {
      sBanner.classList.toggle('is-christmas', xmas);
      const sCanvas = sBanner.querySelector('.christmas-snow-ledge-canvas[data-snow-target="seasonal"]');
      if (xmas && sCanvas) {
        drawSnowLedgeCanvas(sCanvas);
      } else if (!xmas && sCanvas && sCanvas.parentNode) {
        sCanvas.parentNode.removeChild(sCanvas);
      }
    }
  }

  let particleRafId = 0;
  let particleLastTs = 0;
  let particleList = [];
  let particleSprites = null;

  function buildParticleSprites(isSnow) {
    const sizes = [8, 12, 16];
    return sizes.map((sz) => {
      const c = document.createElement('canvas');
      c.width = sz;
      c.height = sz;
      const g = c.getContext('2d');
      if (g) {
        const r = sz * 0.5;
        const rg = g.createRadialGradient(r, r, 0, r, r, r);
        if (isSnow) {
          rg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          rg.addColorStop(0.45, 'rgba(225, 244, 255, 0.65)');
          rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          rg.addColorStop(0, 'rgba(255, 232, 175, 0.85)');
          rg.addColorStop(0.5, 'rgba(255, 200, 110, 0.35)');
          rg.addColorStop(1, 'rgba(255, 200, 110, 0)');
        }
        g.fillStyle = rg;
        g.fillRect(0, 0, sz, sz);
      }
      return c;
    });
  }

  function stopSeasonalParticles() {
    if (particleRafId) {
      cancelAnimationFrame(particleRafId);
      particleRafId = 0;
    }
    particleLastTs = 0;
    const canvas = document.getElementById('seasonalParticlesCanvas');
    if (canvas) {
      canvas.classList.add('hidden');
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function resizeSeasonalParticles() {
    const canvas = document.getElementById('seasonalParticlesCanvas');
    if (!canvas) return;
    const w = window.innerWidth || 1920;
    const h = window.innerHeight || 1080;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }

  function syncSeasonalParticles() {
    const sData = state.seasonalTheme;
    const seasonKey = sData ? String(sData.activeSeason || '').trim() : '';
    const shouldRun = Boolean(
      isSeasonalEnabled() &&
      seasonKey &&
      seasonKey !== 'none' &&
      !state.player &&
      !document.body.classList.contains('is-playing') &&
      !document.hidden
    );
    if (!shouldRun) {
      stopSeasonalParticles();
      return;
    }
    const canvas = document.getElementById('seasonalParticlesCanvas');
    if (!canvas) return;
    resizeSeasonalParticles();
    canvas.classList.remove('hidden');

    const isSnow = seasonKey === 'christmas';
    if (!particleSprites || particleSprites.isSnow !== isSnow) {
      particleSprites = buildParticleSprites(isSnow);
      particleSprites.isSnow = isSnow;
    }

    if (!particleList.length) {
      const w = canvas.width || 1920;
      const h = canvas.height || 1080;
      for (let i = 0; i < 34; i++) {
        particleList.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vy: 20 + Math.random() * 26,
          vx: (Math.random() - 0.5) * 10,
          phase: Math.random() * Math.PI * 2,
          sway: 10 + Math.random() * 14,
          alpha: 0.25 + Math.random() * 0.42,
          spriteIdx: i % 3
        });
      }
    }

    if (particleRafId) return;
    const tick = (ts) => {
      if (state.player || document.body.classList.contains('is-playing') || !isSeasonalEnabled() || document.hidden) {
        stopSeasonalParticles();
        return;
      }
      if (!particleLastTs) particleLastTs = ts;
      const dt = Math.min(0.05, Math.max(0.008, (ts - particleLastTs) / 1000));
      particleLastTs = ts;

      const ctx = canvas.getContext('2d');
      const w = canvas.width || 1920;
      const h = canvas.height || 1080;
      if (ctx) {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < particleList.length; i++) {
          const p = particleList[i];
          p.phase += dt * 1.1;
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(p.phase) * p.sway) * dt;
          if (p.y > h + 16) { p.y = -16; p.x = Math.random() * w; }
          if (p.x < -16) p.x = w + 16;
          if (p.x > w + 16) p.x = -16;
          ctx.globalAlpha = p.alpha;
          ctx.drawImage(particleSprites[p.spriteIdx], p.x, p.y);
        }
        ctx.globalAlpha = 1;
      }
      particleRafId = requestAnimationFrame(tick);
    };
    particleRafId = requestAnimationFrame(tick);
  }

  function syncSeasonalEffects() {
    document.body.classList.toggle('christmas-active', isChristmasSeasonalActive());
    renderSeasonalSnowCaps();
    syncSeasonalParticles();
  }

  function renderSeasonalSectionHtml() {
    if (!isSeasonalEnabled()) return '';
    const sData = state.seasonalTheme;
    if (!sData || !sData.activeSeason || sData.activeSeason === 'none') return '';
    const rawMovies = Array.isArray(sData.movies) ? sData.movies : [];
    const vis = rawMovies.filter((m) => m && m.slug && !isBlocked(m.slug)).slice(0, 36);
    if (!vis.length) return '';
    const seasonKey = String(sData.activeSeason || '').trim();
    const isXmas = seasonKey === 'christmas';
    const meta = SEASONAL_META[seasonKey] || {};
    const apiGreeting = String(sData.greeting || '').trim();
    const greetingText = apiGreeting || (state.prefs.uiLang === 'en' ? (meta.enGreeting || 'Seasonal Picks') : (meta.viGreeting || 'Tuyển Tập Theo Mùa'));
    const sectionTitle = String(sData.railTitle || '').trim() || (state.prefs.uiLang === 'en' ? (meta.enTitle || 'Seasonal Recommendations') : (meta.viTitle || 'Đề Xuất Theo Mùa'));
    const expanded = Boolean(state.seasonalExpanded);
    const toggleLabel = expanded ? tr('Thu gọn 1 hàng', 'Collapse to 1 row') : tr('Xem tất cả', 'View all');
    const toggleBtn = '<button class="carousel-toggle-btn tv-focus" id="btnToggleSeasonalExpand" data-focus-key="seasonal:expand" tabindex="-1">' +
      '<span>' + esc(toggleLabel) + '</span>' +
    '</button>';
    return '<div id="seasonalBanner" class="seasonal-banner' + (isXmas ? ' is-christmas' : '') + '">' +
      (isXmas ? '<canvas class="christmas-snow-ledge-canvas" data-snow-target="seasonal" aria-hidden="true"></canvas>' : '') +
      '<div class="seasonal-hdr">' +
        '<div class="seasonal-hdr-left">' +
          '<h3 class="section-title">' + esc(sectionTitle) + '</h3>' +
          '<span class="seasonal-greeting-pill">' + svgIcon('sparkles', 16) + '<span>' + esc(greetingText) + '</span></span>' +
        '</div>' +
        renderCarouselCtrlsHtml('seasonal', expanded ? 0 : vis.length, toggleBtn) +
      '</div>' +
    '</div>' +
    (expanded
      ? '<div id="seasonalGrid" class="movie-grid">' + vis.map((m) => movieCardHtml(m, 'seasonal')).join('') + '</div>'
      : '<div class="rail carousel-rail" data-carousel-rail="seasonal">' + vis.map((m) => movieCardHtml(m, 'seasonal')).join('') + '</div>');
  }

  async function fetchSeasonalTheme() {
    const url = API_BASE + '/api/theme/seasonal?limit=36';
    try {
      let data = null;
      if (typeof fetch === 'function') {
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        let timer = null;
        const fetchOpts = { headers: { Accept: 'application/json' } };
        if (ctrl) {
          fetchOpts.signal = ctrl.signal;
          timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 4500);
        }
        try {
          const fetchPromise = fetch(url, fetchOpts).then((res) => (res && res.ok ? res.json() : null));
          data = ctrl
            ? await fetchPromise
            : await Promise.race([
                fetchPromise,
                new Promise((resolve) => { setTimeout(() => resolve(null), 4500); })
              ]);
        } finally {
          if (timer) clearTimeout(timer);
        }
      } else {
        data = await new Promise((resolve) => {
          try {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.timeout = 4500;
            xhr.setRequestHeader('Accept', 'application/json');
            xhr.onreadystatechange = () => {
              if (xhr.readyState !== 4) return;
              if (xhr.status >= 200 && xhr.status < 300) {
                try { resolve(JSON.parse(xhr.responseText || '{}')); } catch (e) { resolve(null); }
              } else {
                resolve(null);
              }
            };
            xhr.ontimeout = () => resolve(null);
            xhr.onerror = () => resolve(null);
            xhr.send(null);
          } catch (e) { resolve(null); }
        });
      }
      if (!data || !data.ok) return;
      state.seasonalTheme = data;
      applySeasonalBrandIcon();
      const mount = document.getElementById('seasonalMount');
      if (mount && state.tab === 'discover' && state.category === 'all' && !state.detailSlug) {
        mount.innerHTML = renderSeasonalSectionHtml();
      }
      syncSeasonalEffects();
    } catch (e) {}
  }

  function resolveImg(raw) {
    if (!raw) return '';
    let s = String(raw).trim();
    if (!s) return '';
    if (s.indexOf('http://') === 0 || s.indexOf('https://') === 0) return s;
    if (s.indexOf('//') === 0) return 'https:' + s;
    if (s.charAt(0) === '/') s = s.slice(1);
    if (s.indexOf('upload/') === 0 || s.indexOf('uploads/') === 0 || s.indexOf('/') !== -1) {
      return 'https://phimimg.com/' + s;
    }
    return 'https://phimimg.com/upload/vod/' + s;
  }

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m]));
  }

  function toast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  async function api(path, opts) {
    const o = opts || {};
    const timeoutMs = Number(o.timeoutMs) > 0 ? Number(o.timeoutMs) : 16000;
    const headers = Object.assign({ Accept: 'application/json' }, o.headers || {});
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    const fetchOpts = Object.assign({}, o, { headers });
    delete fetchOpts.timeoutMs;
    if (o.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      fetchOpts.body = JSON.stringify(o.json);
    }
    const url = path.indexOf('http') === 0 ? path : API_BASE + path;
    if (typeof fetch !== 'function') {
      return new Promise((resolve, reject) => {
        try {
          const xhr = new XMLHttpRequest();
          xhr.open((fetchOpts.method || 'GET').toUpperCase(), url, true);
          xhr.timeout = timeoutMs;
          Object.keys(headers).forEach((k) => xhr.setRequestHeader(k, headers[k]));
          xhr.onreadystatechange = () => {
            if (xhr.readyState !== 4) return;
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                resolve(JSON.parse(xhr.responseText || '{}'));
              } catch (err) {
                reject(err);
              }
            } else {
              reject(new Error('HTTP ' + xhr.status + ': ' + String(xhr.responseText || '').slice(0, 120)));
            }
          };
          xhr.ontimeout = () => reject(new Error('Hết thời gian kết nối (' + Math.round(timeoutMs / 1000) + 's)'));
          xhr.onerror = () => reject(new Error('Lỗi kết nối mạng'));
          xhr.send(fetchOpts.body || null);
        } catch (err) {
          reject(err);
        }
      });
    }
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    let timer = null;
    let timedOut = false;
    if (ctrl && !fetchOpts.signal) {
      fetchOpts.signal = ctrl.signal;
    } else if (ctrl && fetchOpts.signal && typeof fetchOpts.signal.addEventListener === 'function') {
      if (fetchOpts.signal.aborted) ctrl.abort();
      else fetchOpts.signal.addEventListener('abort', () => { try { ctrl.abort(); } catch (e) {} }, { once: true });
      fetchOpts.signal = ctrl.signal;
    }
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          if (ctrl) {
            try { ctrl.abort(); } catch (e) {}
          }
          reject(new Error('Hết thời gian kết nối (' + Math.round(timeoutMs / 1000) + 's)'));
        }, timeoutMs);
      });
      const res = await Promise.race([fetch(url, fetchOpts), timeoutPromise]);
      if (!res.ok) {
        const txt = await res.text();
        throw new Error('HTTP ' + res.status + ': ' + txt.slice(0, 120));
      }
      return await res.json();
    } catch (err) {
      if (timedOut || (err && err.name === 'AbortError')) {
        throw new Error('Hết thời gian kết nối (' + Math.round(timeoutMs / 1000) + 's)');
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function setAmbientUrl() {
    // Pure CSS radial-gradient backdrop uses zero-blur GPU tinting without bitmap compositing
  }

  function isBlocked(slug) {
    return state.blocked.some((b) => b.slug === slug);
  }

  function isFavorite(slug) {
    return state.favorites.some((f) => f.slug === slug);
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => (n < 10 ? '0' + n : String(n));
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  }

  async function bootstrapAuth() {
    if (!state.token) {
      updateAccountUI();
      return;
    }
    try {
      const me = await api('/api/auth/me');
      state.user = me.user || null;
      if (state.user && state.user.themeConfig) {
        applyUserThemeConfig(state.user.themeConfig);
      }
      await refreshLibrary();
    } catch (e) {
      state.token = '';
      localStorage.removeItem('mf.token');
    }
    updateAccountUI();
  }

  async function refreshLibrary() {
    if (!state.token) return;
    try {
      const pair = await Promise.all([
        api('/api/user/history').catch(() => ({})),
        api('/api/user/favorites').catch(() => ({}))
      ]);
      if (Array.isArray(pair[0].history)) {
        state.history = pair[0].history;
        localStorage.setItem('mf.history', JSON.stringify(state.history));
      }
      if (Array.isArray(pair[1].favorites)) {
        state.favorites = pair[1].favorites;
      }
    } catch (e) {}
  }

  function updateAccountUI() {
    const card = document.getElementById('sidebarUserCard');
    if (!card) return;
    if (state.user) {
      card.innerHTML = '<div class="su-row">' + svgIcon('user', 20) + '<div style="min-width:0;text-align:left"><div class="su-title">' + esc(state.user.displayName || state.user.username) + '</div><div class="su-sub">@' + esc(state.user.username) + '</div></div></div>';
    } else {
      card.innerHTML = '<div class="su-row">' + svgIcon('user', 20) + '<div style="min-width:0;text-align:left"><div class="su-title">Khách</div><div class="su-sub">Đăng nhập đồng bộ</div></div></div>';
    }
  }

  const movieDetailCache = new Map();
  const inflightDetailCache = new Map();
  let focusPrefetchTimer = null;

  function fetchMovieDetailCached(slug) {
    const clean = String(slug || '').trim();
    if (!clean) return Promise.resolve(null);
    const hit = movieDetailCache.get(clean);
    if (hit && (Date.now() - hit.ts < 120000)) return Promise.resolve(hit.data);
    if (inflightDetailCache.has(clean)) return inflightDetailCache.get(clean);
    const p = api('/api/movie/' + encodeURIComponent(clean), { timeoutMs: 16000 }).then((data) => {
      if (data && data.movie) {
        if (movieDetailCache.size >= 60) {
          const oldest = movieDetailCache.keys().next().value;
          if (oldest) movieDetailCache.delete(oldest);
        }
        movieDetailCache.set(clean, { ts: Date.now(), data });
      }
      return data;
    }).finally(() => {
      inflightDetailCache.delete(clean);
    });
    inflightDetailCache.set(clean, p);
    return p;
  }

  function scheduleFocusPrefetch(el) {
    clearTimeout(focusPrefetchTimer);
    if (!el || !el.dataset) return;
    const slug = el.dataset.slug || el.dataset.openSlug;
    if (!slug) return;
    focusPrefetchTimer = setTimeout(() => {
      fetchMovieDetailCached(slug).catch(() => {});
    }, 160);
  }

  function applyDiscoverPayload(data) {
    state.heroMovies = data.heroMovies || [];
    state.discoverPage = 1;
    state.seriesMovies = data.seriesMovies || [];
    state.singleMovies = data.singleMovies || [];
    state.animeMovies = data.animeMovies || [];
    if (state.token) {
      if (data.user) {
        state.user = data.user;
        if (state.user.themeConfig) {
          applyUserThemeConfig(state.user.themeConfig);
        }
        if (Array.isArray(data.history)) {
          state.history = data.history;
          localStorage.setItem('mf.history', JSON.stringify(state.history));
        }
        if (Array.isArray(data.favorites)) state.favorites = data.favorites;
      } else if (data.user === null) {
        state.token = '';
        state.user = null;
        localStorage.removeItem('mf.token');
      }
      updateAccountUI();
    }
    if (state.heroMovies[0]) {
      setAmbientUrl(resolveImg(state.heroMovies[0].poster_url || state.heroMovies[0].thumb_url));
    }
    render();
    focusByKey('hero:play') || focusFirstInMain();
  }

  async function loadDiscover() {
    try {
      const boot = await api('/api/bootstrap/discover');
      if (boot && boot.status && Array.isArray(boot.heroMovies)) {
        applyDiscoverPayload(boot);
        return;
      }
    } catch (e) {}

    try {
      const [res] = await Promise.all([
        Promise.all([
          api('/api/movies?page=1'),
          api('/api/category?type=phim-bo&page=1').catch(() => ({ items: [] })),
          api('/api/category?type=phim-le&page=1').catch(() => ({ items: [] })),
          api('/api/category?type=hoat-hinh&page=1').catch(() => ({ items: [] }))
        ]),
        bootstrapAuth().catch(() => {})
      ]);
      state.heroMovies = res[0].items || [];
      state.discoverPage = 1;
      state.seriesMovies = res[1].items || [];
      state.singleMovies = res[2].items || [];
      state.animeMovies = res[3].items || [];
      if (state.heroMovies[0]) {
        setAmbientUrl(resolveImg(state.heroMovies[0].poster_url || state.heroMovies[0].thumb_url));
      }
      render();
      focusByKey('hero:play') || focusFirstInMain();
    } catch (e) {
      const mc = document.getElementById('mainContent');
      mc.innerHTML = '<div class="glass-box">Không tải được dữ liệu: ' + esc(e.message) + ' <button id="btnRetryDiscover" class="btn-accent tv-focus" data-focus-key="discover:retry" tabindex="-1" style="margin-left:12px">Thử lại</button></div>';
      const btn = document.getElementById('btnRetryDiscover');
      if (btn) btn.onclick = loadDiscover;
      focusByKey('discover:retry');
    }
  }

  async function loadMoreDiscover() {
    if (state.loadingMore) return;
    state.loadingMore = true;
    const moreBtn = document.getElementById('btnLoadMore');
    if (moreBtn) moreBtn.textContent = 'Đang tải...';
    try {
      let added = [];
      if (state.category === 'all') {
        const nextPage = state.discoverPage + 1;
        const r = await api('/api/movies?page=' + nextPage);
        const items = r.items || [];
        if (items.length) {
          const seen = new Set(state.heroMovies.map((x) => x.slug));
          for (let i = 0; i < items.length; i++) {
            if (!seen.has(items[i].slug)) {
              state.heroMovies.push(items[i]);
              if (!isBlocked(items[i].slug)) added.push(items[i]);
            }
          }
          state.discoverPage = nextPage;
        } else {
          toast('Đã tải hết danh sách phim');
        }
      } else {
        const nextPage = state.categoryPage + 1;
        const path = state.category.indexOf('cat:') === 0
          ? '/api/category?type=' + encodeURIComponent(state.category.slice(4)) + '&page=' + nextPage
          : '/api/the-loai?slug=' + encodeURIComponent(state.category.slice(6)) + '&page=' + nextPage;
        const r = await api(path);
        const items = r.items || [];
        if (items.length) {
          const seen = new Set(state.filteredMovies.map((x) => x.slug));
          for (let i = 0; i < items.length; i++) {
            if (!seen.has(items[i].slug)) {
              state.filteredMovies.push(items[i]);
              if (!isBlocked(items[i].slug)) added.push(items[i]);
            }
          }
          state.categoryPage = nextPage;
        } else {
          toast('Đã tải hết danh sách phim');
        }
      }
      const grid = document.getElementById('discoverGrid');
      if (grid && added.length) {
        const prefix = state.category === 'all' ? 'latest' : 'catgrid';
        grid.insertAdjacentHTML('beforeend', added.map((m) => movieCardHtml(m, prefix)).join(''));
      }
    } catch (e) {
      toast('Lỗi tải thêm phim');
    } finally {
      state.loadingMore = false;
      const btn = document.getElementById('btnLoadMore');
      if (btn) btn.textContent = 'Tải thêm phim';
    }
  }

  async function selectCategory(catId) {
    state.category = catId;
    state.categoryPage = 1;
    if (catId === 'all') {
      render();
      return;
    }
    state.filteredMovies = [];
    render();
    try {
      const path = catId.indexOf('cat:') === 0
        ? '/api/category?type=' + encodeURIComponent(catId.slice(4)) + '&page=1'
        : '/api/the-loai?slug=' + encodeURIComponent(catId.slice(6)) + '&page=1';
      const data = await api(path);
      state.filteredMovies = data.items || [];
      render();
    } catch (e) {
      toast('Lỗi tải danh mục');
    }
  }

  async function playMovieDirect(slug) {
    try {
      toast('Đang chuẩn bị phát...');
      const res = await fetchMovieDetailCached(slug);
      if (!res || !res.movie) {
        openDetail(slug);
        return;
      }
      const servers = res.episodes || [];
      const srv = servers[0] || { server_data: [] };
      const hist = state.history.find((h) => h.slug === slug);
      const epIdx = hist && Number.isInteger(hist.episodeIndex) && hist.episodeIndex < srv.server_data.length ? hist.episodeIndex : 0;
      const resumeSec = hist && hist.episodeIndex === epIdx && hist.currentTime > 5 ? hist.currentTime : 0;
      if (srv.server_data && srv.server_data[epIdx]) {
        openPlayer(res.movie, servers, 0, epIdx, resumeSec);
      } else {
        openDetail(slug);
      }
    } catch (e) {
      openDetail(slug);
    }
  }

  const VI_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
  const PURE_CJK_RE = /^[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\s\d:!\-–—·.,'()[\]「」『』！？：、。／/]+$/;
  const HAS_CJK_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
  const ROMAJI_TOKEN_RE = /\b(no|wa|ga|wo|ni|kara|made|tachi|monogatari|kyoukai|kanata|shoujo|shounen|sekai|kimi|boku|ore|mahou|tensei|isekai|kuromukuro|shinonome|gekijou|saiban|kako|mirai|kimetsu|yaiba|shingeki|kyojin|jujutsu|kaisen|sousou|kusuriya|hitorigoto|kaguya|kokoro|hikari|yami|kaze|sora|hoshi|yume|kami|oni|ryuu|ouji|hime|gakuen|sensou|densetsu|bouken|yuusha|maou|seirei|tenshi|akuma|shinigami|kyoushitsu|shigatsu|ansatsu|nanatsu|taizai|shokugeki|yakusoku|fumetsu|nariagari|subarashii|hajimeru|seishun|yarou|ressha|yuukaku|katanakaji|hashira|geiko)\b/i;
  const EN_COMMON_RE = /\b(the|beyond|boundary|of|and|in|for|with|from|into|world|story|movie|season|part|demon|slayer|attack|titan|my|hero|academia|sword|art|online|game|life|way|home|country|old|men|time|die|love|war|star|wars|lord|rings|harry|potter|avengers|spider|batman|superman|iron|captain|deadpool|wolverine|stranger|things|breaking|bad|walking|dead|house|dragon|throne|arcane|cyberpunk|edgerunners|frieren|journey|end|apothecary|diaries|solo|leveling|chainsaw|one|piece|ball|bleach|black|clover|hunter|blue|lock|wind|breaker|classroom|elite|reincarnated|slime|shield|rising|eminence|shadow|jobless|overlord|rascal|dream|bunny|girl|violet|evergarden|silent|voice|your|name|weathering|you|spirited|away|howl|moving|castle|princess|mononoke)\b/i;

  function normCmp(s) {
    return String(s || '').toLowerCase().replace(/[\s\-–—:·.,!?'()[\]"“”]+/g, ' ').trim();
  }
  function stripInlineCjk(s) {
    const raw = String(s || '').trim();
    if (!raw || PURE_CJK_RE.test(raw)) return '';
    const cleaned = raw.replace(/\([\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\s:!\-–—·.,']+\)/g, '').replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]+/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s/|\-–—:•]+|[\s/|\-–—:•]+$/g, '').trim();
    return cleaned.length >= 2 ? cleaned : '';
  }
  function classifyTitleSeg(seg) {
    const s = String(seg || '').trim();
    if (!s) return 'empty';
    if (PURE_CJK_RE.test(s)) return 'cjk';
    if (VI_DIACRITIC_RE.test(s)) return 'vi';
    const latin = HAS_CJK_RE.test(s) ? stripInlineCjk(s) : s;
    if (!latin) return 'cjk';
    if (VI_DIACRITIC_RE.test(latin)) return 'vi';
    if (ROMAJI_TOKEN_RE.test(latin) && !EN_COMMON_RE.test(latin)) return 'romaji';
    return 'en';
  }
  function getDisplayTitles(m) {
    if (!m || typeof m !== 'object') return { primary: '', secondary: '', secondaryWithYear: '' };
    const ui = state.prefs.uiLang === 'en' ? 'en' : 'vi';
    const rawName = String(m.name || m.title || '').trim();
    const rawOrig = String(m.origin_name || m.originName || '').trim();
    const yearStr = (m.year && String(m.year).trim() && String(m.year) !== '0') ? String(m.year).trim() : '';
    let viTitle = String(m.vi_name || '').trim();
    let enTitle = String(m.en_name || '').trim();
    let romajiTitle = String(m.romaji_name || '').trim();
    let otherLatin = '';
    let cjkFallback = '';
    if (enTitle && PURE_CJK_RE.test(enTitle)) enTitle = '';
    if (romajiTitle && PURE_CJK_RE.test(romajiTitle)) romajiTitle = '';
    if (enTitle && HAS_CJK_RE.test(enTitle)) enTitle = stripInlineCjk(enTitle);
    if (romajiTitle && HAS_CJK_RE.test(romajiTitle)) romajiTitle = stripInlineCjk(romajiTitle);
    const segs = rawName.split(/\s+(?:\/|\||•|;)\s+/).concat(rawOrig.split(/\s+(?:\/|\||•|;)\s+/)).map((x) => x.trim()).filter(Boolean);
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const kind = classifyTitleSeg(seg);
      const cleanSeg = (kind !== 'cjk' && HAS_CJK_RE.test(seg)) ? stripInlineCjk(seg) : seg;
      if (kind === 'vi') { if (!viTitle) viTitle = cleanSeg; }
      else if (kind === 'en') { if (!enTitle) enTitle = cleanSeg; else if (!otherLatin && normCmp(cleanSeg) !== normCmp(enTitle)) otherLatin = cleanSeg; }
      else if (kind === 'romaji') { if (!romajiTitle) romajiTitle = cleanSeg; else if (!otherLatin && normCmp(cleanSeg) !== normCmp(romajiTitle)) otherLatin = cleanSeg; }
      else if (kind === 'cjk') { if (!cjkFallback) cjkFallback = seg; }
    }
    const anyLatin = enTitle || romajiTitle || viTitle || otherLatin || stripInlineCjk(rawName) || stripInlineCjk(rawOrig);
    const isDist = (a, b) => !!(a && b && normCmp(a) && normCmp(b) && normCmp(a) !== normCmp(b));
    let primary = '';
    let secondary = '';
    if (ui === 'en') {
      primary = enTitle || romajiTitle || otherLatin || viTitle || anyLatin || rawName || rawOrig || cjkFallback;
      if (romajiTitle && isDist(primary, romajiTitle) && normCmp(primary).indexOf(normCmp(romajiTitle)) === -1) secondary = romajiTitle;
      else if (otherLatin && isDist(primary, otherLatin)) secondary = otherLatin;
      else if (viTitle && isDist(primary, viTitle)) secondary = viTitle;
    } else if (viTitle) {
      primary = viTitle;
      const sp = [];
      if (enTitle && isDist(primary, enTitle)) sp.push(enTitle);
      if (romajiTitle && isDist(primary, romajiTitle) && (!enTitle || (isDist(enTitle, romajiTitle) && normCmp(enTitle).indexOf(normCmp(romajiTitle)) === -1))) sp.push(romajiTitle);
      if (!sp.length && otherLatin && isDist(primary, otherLatin)) sp.push(otherLatin);
      secondary = sp.slice(0, 2).join(' • ');
    } else {
      primary = enTitle || romajiTitle || otherLatin || anyLatin || rawName || rawOrig || cjkFallback;
      if (romajiTitle && isDist(primary, romajiTitle)) secondary = romajiTitle;
      else if (enTitle && isDist(primary, enTitle)) secondary = enTitle;
      else if (otherLatin && isDist(primary, otherLatin)) secondary = otherLatin;
    }
    const secondaryWithYear = secondary ? (yearStr && secondary.indexOf(yearStr) === -1 ? secondary + ' (' + yearStr + ')' : secondary) : (yearStr ? '(' + yearStr + ')' : '');
    return { primary, secondary, secondaryWithYear };
  }

  function cleanFranchiseTitle(raw) {
    return String(raw || '').replace(/^[\s:\-–—•|·/.,]+|[\s:\-–—•|·/]+$/g, '').replace(/\s{2,}/g, ' ').trim();
  }

  function buildOrthoFlexPattern(prefixStr) {
    const clean = cleanFranchiseTitle(prefixStr);
    if (!clean || clean.length < 3) return '';
    return clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/['’‘`]/g, "['’‘`]?")
      .replace(/[ìỳ]/gi, '[ìỳ]')
      .replace(/[íý]/gi, '[íý]')
      .replace(/[ỉỷ]/gi, '[ỉỷ]')
      .replace(/[ĩỹ]/gi, '[ĩỹ]')
      .replace(/[ịỵ]/gi, '[ịỵ]')
      .replace(/(?:òa|oà)/gi, '(?:òa|oà)')
      .replace(/(?:óa|oá)/gi, '(?:óa|oá)')
      .replace(/(?:ỏa|oả)/gi, '(?:ỏa|oả)')
      .replace(/(?:õa|oã)/gi, '(?:õa|oã)')
      .replace(/(?:ọa|oạ)/gi, '(?:ọa|oạ)')
      .replace(/(?:ùy|uỳ)/gi, '(?:ùy|uỳ)')
      .replace(/(?:úy|uý)/gi, '(?:úy|uý)')
      .replace(/(?:ủy|uỷ)/gi, '(?:ủy|uỷ)')
      .replace(/(?:ũy|uỹ)/gi, '(?:ũy|uỹ)')
      .replace(/(?:ụy|uỵ)/gi, '(?:ụy|uỵ)')
      .replace(/\s+/g, '[\\s:\\-–—•|·]+');
  }

  function franchiseForDetail(list, slug) {
    const items = sortFranchiseList(Array.isArray(list) ? list.filter(s => s && s.slug) : []);
    const current = items.find(s => s.slug === slug);
    if (!current) return items;
    // Match on source titles. The API may infer a season from an unrelated title's trailing number.
    const explicit = s => /(?:^|[\s:(-])(?:season|phần|mùa|ss|s)\s*\d+\b/i.test(
      [s.originName, s.en_name, s.fullTitle, s.vi_name].join(' '));
    const season = Number(current.seasonNumber);
    const year = Number(current.year);
    const seen = new Set();
    const identity = s => {
      const title = String(s.originName || s.en_name || '').trim().toLowerCase();
      return title && s.year ? [title, s.year, s.seasonNumber, s.movieNumber, s.episodeCount, !!s.isLiveAction, !!s.isRecap].join('|') : s.slug;
    };
    return items.filter(s => {
      const num = Number(s.seasonNumber);
      if (s !== current && !s.movieNumber && !s.isRecap && !s.isLiveAction && !explicit(s) && explicit(current)) {
        if (!num && season === 1 && s.year && year && Number(s.year) !== year) return false;
        if (num && season && s.year && year && (Number(s.year) - year) * (num - season) < 0) return false;
      }
      const key = identity(s);
      if (s !== current && key === identity(current)) return false;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function sortFranchiseList(rawList) {
    const arr = Array.isArray(rawList) ? rawList.slice() : [];
    const hasSort = arr.some((x) => x && typeof x.sortIndex === 'number');
    return arr.map((s, idx) => ({ s, idx })).sort((a, b) => {
      const la = (a.s && a.s.isLiveAction === true) ? 1 : 0;
      const lb = (b.s && b.s.isLiveAction === true) ? 1 : 0;
      if (la !== lb) return la - lb;
      if (hasSort) {
        const sa = typeof a.s.sortIndex === 'number' ? a.s.sortIndex : 9999;
        const sb = typeof b.s.sortIndex === 'number' ? b.s.sortIndex : 9999;
        if (sa !== sb) return sa - sb;
      }
      return a.idx - b.idx;
    }).map((x) => x.s);
  }

  function formatFranchiseSeasonChip(s, frMeta, list) {
    const ui = state.prefs.uiLang === 'en' ? 'en' : 'vi';
    const meta = frMeta || {};
    const prefixes = [meta.baseTitleVi, meta.baseTitleEn, meta.baseTitleRomaji, meta.baseTitle]
      .map((x) => cleanFranchiseTitle(x)).filter((x) => x.length >= 3).sort((a, b) => b.length - a.length);
    const pats = prefixes.map(buildOrthoFlexPattern).filter(Boolean);
    const hasSeason2 = (list || []).some((it) => {
      if (Number(it && it.seasonNumber) >= 2) return true;
      const pr = ((it && it.name) || '') + ' ' + ((it && it.nameVi) || '') + ' ' + ((it && it.nameEn) || '') + ' ' + ((it && it.fullTitle) || '') + ' ' + ((it && it.slug) || '');
      return /(?:phần|phan|season|ss|mùa|mua)[\s\-_]*(?:[2-9]|\d{2,}|ii|iii|iv)\b/i.test(pr);
    });
    let cur = String(ui === 'en' ? (s.nameEn || s.name || s.title || s.fullTitle || '') : (s.nameVi || s.name || s.title || s.fullTitle || '')).trim();
    const rawPicked = cur;
    for (let i = 0; i < pats.length; i++) {
      const pat = pats[i];
      if (new RegExp('^' + pat + '[\\s:!\\-–—.]*$', 'i').test(cur)) { cur = ''; break; }
      const leadRe = new RegExp('^' + pat + '(?:\\s*[:\\-–—!|•/]+\\s*|\\s+(?=(?:Movie|Phần|Phan|Season|SS|Mùa|OVA|ONA|Special|SP|Mini|Idol|Shinonome|Chapter|Part|Arc|Episode|Tập|\\d+|II|III|IV|V|VI)\\b))', 'i');
      if (leadRe.test(cur)) { cur = cur.replace(leadRe, '').trim(); break; }
      const trailRe = new RegExp('(?:\\s*[:\\-–—|•]+\\s*)' + pat + '(\\s*\\((?:Live-Action|Movie|OVA|ONA|Special|TV)\\))?[\\s.!]*$', 'i');
      if (trailRe.test(cur)) {
        const cand = cur.replace(trailRe, '$1').trim();
        if (cand.length >= 2) { cur = cand; break; }
      }
    }
    cur = cur.replace(/^[:\-–—•|\s]+|[:\-–—•|\s]+$/g, '').trim();
    if (!cur || /^tv\s*series$/i.test(cur)) {
      cur = /^tv\s*series$/i.test(rawPicked) ? 'TV Series' : (hasSeason2 ? (ui === 'en' ? 'Season 1' : 'Phần 1') : 'TV Series');
    } else if (ui === 'en' && !s.nameEn) {
      cur = cur.replace(/^Phần\s+(\d+)\b/i, 'Season $1').replace(/^Mùa\s+(\d+)\b/i, 'Season $1');
    } else if (ui === 'vi' && !s.nameVi) {
      cur = cur.replace(/^Season\s+(\d+)\b/i, 'Phần $1');
    }
    if (s && s.isLiveAction === true) {
      cur = cur.replace(/\s*\((?:Movie|Phim\s*Lẻ)\)\s*/gi, ' ').replace(/\s{2,}/g, ' ').trim();
      if (!/\(\s*live[\s\-]*action\s*\)/i.test(cur)) cur += ' (Live-Action)';
    }
    const fullTip = (ui === 'en' ? (s.originName || s.fullTitle || cur) : (s.fullTitle || cur)) + (s.year ? ' (' + s.year + ')' : '');
    return { label: cur, tooltip: fullTip };
  }

  function tr(vi, en) {
    return state.prefs.uiLang === 'en' ? en : vi;
  }

  function formatSubBadge(m) {
    const subs = Array.isArray(m && m.sub_langs) ? m.sub_langs : [];
    const ui = state.prefs.uiLang === 'en' ? 'en' : 'vi';
    const rawLang = String((m && m.lang) || 'Vietsub').trim();
    if (subs.length >= 2) {
      const viMap = { vi: 'Vietsub', en: 'Engsub', zh: 'Sub Trung', ja: 'Sub Nhật', ko: 'Sub Hàn', th: 'Sub Thái' };
      const enMap = { vi: 'VI Sub', en: 'EN Sub', zh: 'ZH Sub', ja: 'JA Sub', ko: 'KO Sub', th: 'TH Sub' };
      const map = ui === 'en' ? enMap : viMap;
      const ordered = [...subs].sort((a, b) => ((a === 'vi' ? 0 : (a === 'en' ? 1 : 2)) - (b === 'vi' ? 0 : (b === 'en' ? 1 : 2))));
      const top = ordered.slice(0, 2).map((c) => map[c] || c.toUpperCase());
      const extra = ordered.length > 2 ? ' +' + (ordered.length - 2) : '';
      return top.join(' + ') + extra;
    }
    if (ui === 'en') {
      return rawLang.replace(/Vietsub/gi, 'VI Sub').replace(/Engsub/gi, 'EN Sub').replace(/Thuyết Minh/gi, 'Voiceover').replace(/Lồng Tiếng/gi, 'Dubbed');
    }
    return rawLang || 'Vietsub';
  }

  function openTvLanguageModal(isOnboarding) {
    const root = document.getElementById('modalRoot');
    if (!root) return;
    let selUi = state.prefs.uiLang === 'en' ? 'en' : 'vi';
    root.innerHTML = '<div class="modal-backdrop" id="tvLangBackdrop">' +
      '<div class="modal-card" style="max-width:560px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
          '<strong style="font-size:24px">' + (isOnboarding ? 'Chọn ngôn ngữ / Choose Language' : tr('Ngôn ngữ & Phụ đề mặc định', 'Language & Default Subtitle')) + '</strong>' +
          (isOnboarding ? '' : '<button class="tb-btn tv-focus" id="btnCloseTvLang" data-focus-key="tvlang:close" tabindex="-1" style="margin:0">' + svgIcon('close', 18) + '</button>') +
        '</div>' +
        '<div style="font-size:15px;color:var(--text-secondary);margin-bottom:18px">' +
          (isOnboarding ? 'Thiết lập ngôn ngữ giao diện TV và phụ đề mặc định khi phát phim:' : tr('Chọn ngôn ngữ hiển thị và phụ đề mặc định:', 'Choose display language and default subtitle:')) +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;grid-gap:12px">' +
          '<button class="s-row tv-focus" id="btnTvLangVi" data-focus-key="tvlang:vi" tabindex="-1" style="display:flex;flex-direction:column;align-items:flex-start;padding:18px;border-radius:14px;border:2px solid ' + (selUi === 'vi' ? 'var(--accent)' : 'var(--card-stroke)') + ';background:var(--card-fill)">' +
            '<div style="font-size:19px;font-weight:800">Tiếng Việt</div>' +
            '<div style="font-size:13px;color:var(--text-secondary);margin-top:4px">Giao diện Tiếng Việt • Phụ đề mặc định: Tiếng Việt</div>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnTvLangEn" data-focus-key="tvlang:en" tabindex="-1" style="display:flex;flex-direction:column;align-items:flex-start;padding:18px;border-radius:14px;border:2px solid ' + (selUi === 'en' ? 'var(--accent)' : 'var(--card-stroke)') + ';background:var(--card-fill)">' +
            '<div style="font-size:19px;font-weight:800">English</div>' +
            '<div style="font-size:13px;color:var(--text-secondary);margin-top:4px">English UI • Default Subtitle: English</div>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    const choose = (lang) => {
      state.prefs.uiLang = lang;
      state.prefs.defaultSubLang = lang;
      state.prefs.langOnboarded = true;
      savePrefs();
      if (isOnboarding) {
        document.removeEventListener('keydown', chooseWithRemote, true);
        document.removeEventListener('focusin', holdFocus, true);
      }
      root.innerHTML = '';
      if (isOnboarding) {
        startTvHome();
        return;
      }
      render();
      focusByKey('hero:play') || focusFirstInMain();
    };
    document.getElementById('btnTvLangVi').onclick = () => choose('vi');
    document.getElementById('btnTvLangEn').onclick = () => choose('en');
    const cl = document.getElementById('btnCloseTvLang');
    if (cl) cl.onclick = () => { root.innerHTML = ''; focusByKey(state.lastFocusKey) || focusFirstInMain(); };
    document.body.classList.add('dpad-mode');
    const dialog = document.getElementById('tvLangBackdrop');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    const vi = document.getElementById('btnTvLangVi');
    const en = document.getElementById('btnTvLangEn');
    let selected = selUi === 'en' ? en : vi;
    vi.onfocus = () => { selected = vi; };
    en.onfocus = () => { selected = en; };
    selected.focus();
    if (!isOnboarding) return;

    function holdFocus(event) {
      if (!dialog.contains(event.target)) selected.focus();
    }
    function chooseWithRemote(event) {
      const key = event.keyCode || event.which;
      if (key === 37 || key === 38 || key === 21 || key === 19) vi.focus();
      else if (key === 39 || key === 40 || key === 22 || key === 20) en.focus();
      else if (key === 9) (selected === vi ? en : vi).focus();
      else if (key === 13 || key === 23 || key === 66 || key === 32) {
        if (!event.repeat) selected.click();
      } else if (key === 27 || key === 461 || key === 10009 || key === 8) {
        event.stopImmediatePropagation();
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    document.addEventListener('keydown', chooseWithRemote, true);
    document.addEventListener('focusin', holdFocus, true);
  }

  function movieCardHtml(m, focusPrefix) {
    const primary = resolveImg(m.poster_url || m.thumb_url) || IMG_FALLBACK_SVG;
    const secondary = resolveImg(m.thumb_url || m.poster_url) || '';
    const badge = m.quality || m.episode_current || '';
    const yr = m.year ? m.year + ' / ' : '';
    const fk = (focusPrefix || 'card') + ':' + m.slug;
    const t = getDisplayTitles(m);
    const dispTitle = t.primary || m.name || m.slug;
    return '<button class="movie-card tv-focus" data-slug="' + esc(m.slug) + '" data-focus-key="' + esc(fk) + '" tabindex="-1">' +
      '<div class="poster-wrap">' +
        '<img width="210" height="315" decoding="async" loading="lazy" src="' + esc(primary) + '" data-fallback="' + esc(secondary) + '" alt="' + esc(dispTitle) + '" />' +
        (badge ? '<span class="poster-badge">' + esc(badge) + '</span>' : '') +
      '</div>' +
      '<div class="movie-name">' + esc(dispTitle) + '</div>' +
      '<div class="movie-meta">' + esc(yr + formatSubBadge(m)) + '</div>' +
    '</button>';
  }

  function updateHeroInPlace() {
    const heroEl = document.getElementById('heroCard');
    if (!heroEl) return;
    const visibleHero = state.heroMovies.filter((m) => !isBlocked(m.slug));
    const featured = visibleHero.slice(0, 6);
    const hero = featured[state.heroIdx] || featured[0];
    if (!hero) return;

    const bg = resolveImg(hero.thumb_url || hero.poster_url) || IMG_FALLBACK_SVG;
    const bgFb = resolveImg(hero.poster_url) || '';
    const imgEl = heroEl.querySelector('.hero-bg');
    if (imgEl) {
      imgEl.removeAttribute('data-fb-step');
      imgEl.setAttribute('data-fallback', bgFb);
      imgEl.src = bg;
    }
    const tagEl = heroEl.querySelector('.hero-tag');
    if (tagEl) tagEl.textContent = tr('PHIM MỚI', 'NEW') + ' / ' + (hero.quality || 'HD') + ' / ' + formatSubBadge(hero);
    const ht = getDisplayTitles(hero);
    const titleEl = heroEl.querySelector('.hero-title');
    if (titleEl) titleEl.textContent = ht.primary || hero.name || '';
    const subEl = heroEl.querySelector('.hero-sub');
    if (subEl) subEl.textContent = ht.secondaryWithYear || '';

    const playBtn = heroEl.querySelector('[data-play-direct]');
    if (playBtn) playBtn.setAttribute('data-play-direct', hero.slug);
    const detBtn = heroEl.querySelector('[data-open-slug]');
    if (detBtn) detBtn.setAttribute('data-open-slug', hero.slug);
    const favBtn = heroEl.querySelector('[data-fav-slug]');
    if (favBtn) {
      favBtn.setAttribute('data-fav-slug', hero.slug);
      const favActive = isFavorite(hero.slug);
      favBtn.innerHTML = svgIcon(favActive ? 'check' : 'plus', 18) + '<span>' + (favActive ? tr('Đã lưu', 'Saved') : tr('Tủ phim', 'My List')) + '</span>';
    }
    document.querySelectorAll('.hero-dot').forEach((dot) => {
      const idx = parseInt(dot.getAttribute('data-hero-idx'), 10);
      dot.classList.toggle('active', idx === state.heroIdx);
    });
  }

  function renderDiscover() {
    const visibleHero = state.heroMovies.filter((m) => !isBlocked(m.slug));
    const featured = visibleHero.slice(0, 6);
    const hero = featured[state.heroIdx] || featured[0];

    let html = '<div class="chips-row">';
    for (let i = 0; i < CATEGORIES.length; i++) {
      const c = CATEGORIES[i];
      html += '<button class="chip tv-focus ' + (state.category === c.id ? 'active' : '') + '" data-cat="' + c.id + '" data-focus-key="cat:' + c.id + '" tabindex="-1">' + esc(c.label) + '</button>';
    }
    html += '</div>';

    if (state.category === 'all') {
      if (hero) {
        const bg = resolveImg(hero.thumb_url || hero.poster_url) || IMG_FALLBACK_SVG;
        const bgFb = resolveImg(hero.poster_url) || '';
        const favActive = isFavorite(hero.slug);
        const ht = getDisplayTitles(hero);
        const xmasHero = isChristmasSeasonalActive();
        html += '<div id="heroCard" class="hero-card' + (xmasHero ? ' is-christmas' : '') + '">' +
          '<img class="hero-bg" decoding="async" src="' + esc(bg) + '" data-fallback="' + esc(bgFb) + '" alt="" />' +
          '<div class="hero-grad"></div>' +
          (xmasHero ? '<canvas class="christmas-snow-ledge-canvas" data-snow-target="hero" aria-hidden="true"></canvas>' : '') +
          '<div class="hero-body">' +
            '<span class="hero-tag">' + tr('PHIM MỚI', 'NEW') + ' / ' + esc(hero.quality || 'HD') + ' / ' + esc(formatSubBadge(hero)) + '</span>' +
            '<h2 class="hero-title">' + esc(ht.primary || hero.name) + '</h2>' +
            '<div class="hero-sub">' + esc(ht.secondaryWithYear) + '</div>' +
            '<div class="hero-actions">' +
              '<button class="btn-accent tv-focus" data-play-direct="' + esc(hero.slug) + '" data-focus-key="hero:play" tabindex="-1">' + svgIcon('play', 18) + '<span>' + tr('Xem ngay', 'Watch Now') + '</span></button>' +
              '<button class="btn-glass tv-focus" data-open-slug="' + esc(hero.slug) + '" data-focus-key="hero:detail" tabindex="-1">' + svgIcon('info', 18) + '<span>' + tr('Chi tiết', 'Details') + '</span></button>' +
              '<button class="btn-glass tv-focus" data-fav-slug="' + esc(hero.slug) + '" data-focus-key="hero:fav" tabindex="-1">' + svgIcon(favActive ? 'check' : 'plus', 18) + '<span>' + (favActive ? tr('Đã lưu', 'Saved') : tr('Tủ phim', 'My List')) + '</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-nav-row">' +
          '<button class="hero-arrow tv-focus" id="btnHeroPrev" data-focus-key="hero:prev" tabindex="-1" aria-label="Slide trước">' + svgIcon('chevLeft', 18) + '</button>' +
          featured.map((_, idx) => '<button class="hero-dot tv-focus ' + (idx === state.heroIdx ? 'active' : '') + '" data-hero-idx="' + idx + '" data-focus-key="hero:dot:' + idx + '" tabindex="-1" aria-label="Slide ' + (idx + 1) + '"></button>').join('') +
          '<button class="hero-arrow tv-focus" id="btnHeroNext" data-focus-key="hero:next" tabindex="-1" aria-label="Slide sau">' + svgIcon('chevRight', 18) + '</button>' +
        '</div>';
      }

      html += '<div id="seasonalMount">' + renderSeasonalSectionHtml() + '</div>';

      const histSlice = state.history.filter(visibleLibraryItem).slice(0, 12);
      if (histSlice.length > 0) {
        html += '<div class="section-hdr"><h3 class="section-title">' + tr('Tiếp tục xem', 'Continue Watching') + '</h3>' + renderCarouselCtrlsHtml('hist', histSlice.length) + '</div><div class="rail carousel-rail" data-carousel-rail="hist">';
        for (let i = 0; i < histSlice.length; i++) {
          const h = histSlice[i];
          const pct = h.duration > 1 ? Math.min(100, Math.round((h.currentTime || 0) / h.duration * 100)) : 0;
          const ht = getDisplayTitles(h);
          html += '<button class="movie-card tv-focus" data-slug="' + esc(h.slug) + '" data-focus-key="hist:' + esc(h.slug) + '" tabindex="-1">' +
            '<div class="poster-wrap">' +
              '<img width="210" height="315" decoding="async" loading="lazy" src="' + esc(resolveImg(h.poster) || IMG_FALLBACK_SVG) + '" alt="" />' +
              '<span class="poster-badge">' + esc(h.episodeName || 'Tập 1') + '</span>' +
            '</div>' +
            '<div class="movie-name">' + esc(ht.primary || h.name || h.slug) + '</div>' +
            '<div class="movie-meta">' + tr('Đã xem ', 'Watched ') + pct + '%</div>' +
          '</button>';
        }
        html += '</div>';
      }

      const rails = [
        ['Phim bộ mới', 'series', state.seriesMovies],
        ['Phim lẻ', 'single', state.singleMovies],
        ['Hoạt hình & Anime', 'anime', state.animeMovies]
      ];
      for (let r = 0; r < rails.length; r++) {
        const title = rails[r][0];
        const prefix = rails[r][1];
        const vis = (rails[r][2] || []).filter((m) => !isBlocked(m.slug)).slice(0, 14);
        if (!vis.length) continue;
        html += '<div class="section-hdr"><h3 class="section-title">' + title + '</h3>' + renderCarouselCtrlsHtml(prefix, vis.length) + '</div><div class="rail carousel-rail" data-carousel-rail="' + prefix + '">' + vis.map((m) => movieCardHtml(m, prefix)).join('') + '</div>';
      }

      html += '<div id="upcomingMount">' + renderUpcomingHomeRailHtml() + '</div>';

      html += '<div class="section-hdr"><h3 class="section-title">Mới cập nhật</h3></div><div id="discoverGrid" class="movie-grid">' + visibleHero.map((m) => movieCardHtml(m, 'latest')).join('') + '</div>';
      html += '<div class="load-more-wrap"><button id="btnLoadMore" class="btn-glass tv-focus" data-focus-key="discover:more" tabindex="-1">' + (state.loadingMore ? 'Đang tải...' : 'Tải thêm phim') + '</button></div>';
    } else {
      const catObj = CATEGORIES.find((c) => c.id === state.category);
      const catLabel = catObj ? catObj.label : '';
      const list = state.filteredMovies.filter((m) => !isBlocked(m.slug));
      html += '<div class="section-hdr"><h3 class="section-title">' + esc(catLabel) + '</h3></div>';
      if (list.length) {
        html += '<div id="discoverGrid" class="movie-grid">' + list.map((m) => movieCardHtml(m, 'catgrid')).join('') + '</div>';
        html += '<div class="load-more-wrap"><button id="btnLoadMore" class="btn-glass tv-focus" data-focus-key="discover:more" tabindex="-1">' + (state.loadingMore ? 'Đang tải...' : 'Tải thêm phim') + '</button></div>';
      } else {
        html += '<div class="glass-box">Đang tải danh sách phim...</div>';
      }
    }

    return html;
  }

  function formatUpcomingDate(raw) {
    const s = String(raw || '').trim();
    if (!s) return 'Chưa rõ';
    const full = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (full) return full[3] + '/' + full[2] + '/' + full[1];
    const ym = s.match(/^(\d{4})-(\d{2})$/);
    if (ym) return ym[2] + '/' + ym[1];
    return s;
  }

  function formatUpcomingCountdown(item) {
    if (!item) return 'Sắp chiếu';
    if (item.lifecycle === 'available') return 'Đã có bản xem';
    if (item.lifecycle === 'updating') return 'Chờ cập nhật';
    if (typeof item.daysUntil === 'number' && isFinite(item.daysUntil)) {
      if (item.daysUntil === 0) return 'Hôm nay';
      if (item.daysUntil > 0) return 'Còn ' + item.daysUntil + ' ngày';
      return 'Ra mắt ' + Math.abs(item.daysUntil) + ' ngày trước';
    }
    return formatUpcomingDate(item.releaseDate);
  }

  function formatUpcomingCategory(item) {
    if (!item) return 'Chiếu rạp';
    if (item.category === 'anime') return 'Anime';
    if (item.category === 'series' || item.category === 'tv' || item.tmdbType === 'tv') return 'Phim bộ';
    return 'Chiếu rạp';
  }

  function matchesUpcomingType(item, typeFilter) {
    if (!item) return false;
    if (!typeFilter || typeFilter === 'all') return true;
    if (typeFilter === 'anime') return item.category === 'anime';
    if (typeFilter === 'series') return item.category === 'series' || item.category === 'tv' || item.tmdbType === 'tv';
    if (typeFilter === 'movie') return item.category === 'movie' || (!item.category && item.tmdbType === 'movie');
    return true;
  }

  function findUpcomingItemById(id) {
    const clean = String(id || '').trim();
    if (!clean || !state.upcomingData) return null;
    const lists = [state.upcomingData.upcoming, state.upcomingData.updating, state.upcomingData.available];
    for (let i = 0; i < lists.length; i++) {
      const arr = Array.isArray(lists[i]) ? lists[i] : [];
      for (let j = 0; j < arr.length; j++) {
        if (String(arr[j].id) === clean) return arr[j];
      }
    }
    return null;
  }

  function upcomingCardHtml(item, focusPrefix) {
    const poster = resolveImg(item.poster || item.backdrop) || IMG_FALLBACK_SVG;
    const fallback = resolveImg(item.backdrop || item.poster) || '';
    const title = item.title || item.originTitle || item.enTitle || 'Phim sắp chiếu';
    const badge = formatUpcomingCountdown(item);
    const meta = formatUpcomingDate(item.releaseDate) + ' / ' + formatUpcomingCategory(item);
    const fk = (focusPrefix || 'up') + ':' + String(item.id || title);
    return '<button class="movie-card tv-focus" data-upcoming-id="' + esc(item.id) + '" data-focus-key="' + esc(fk) + '" tabindex="-1">' +
      '<div class="poster-wrap">' +
        '<img width="210" height="315" decoding="async" loading="lazy" src="' + esc(poster) + '" data-fallback="' + esc(fallback) + '" alt="' + esc(title) + '" />' +
        '<span class="poster-badge upcoming-badge">' + esc(badge) + '</span>' +
      '</div>' +
      '<div class="movie-name">' + esc(title) + '</div>' +
      '<div class="movie-meta">' + esc(meta) + '</div>' +
    '</button>';
  }

  function renderUpcomingHomeRailHtml() {
    const d = state.upcomingData;
    const list = d && Array.isArray(d.upcoming) ? d.upcoming.slice(0, 16) : [];
    if (!list.length) return '';
    const viewAllBtn = '<button class="carousel-toggle-btn tv-focus" id="btnGoUpcomingTab" data-focus-key="upcoming:all" tabindex="-1"><span>Xem tất cả</span></button>';
    return '<div class="section-hdr"><h3 class="section-title">Phim Sắp Tới</h3>' +
      renderCarouselCtrlsHtml('upcoming', list.length, viewAllBtn) +
      '</div><div class="rail carousel-rail" data-carousel-rail="upcoming">' +
      list.map((item) => upcomingCardHtml(item, 'uphome')).join('') +
      '</div>';
  }

  async function loadUpcoming(forceRefresh) {
    if (state.upcomingLoading && !forceRefresh) return;
    state.upcomingLoading = true;
    state.upcomingError = null;
    if (state.tab === 'upcoming' && !state.detailSlug && !state.upcomingData) {
      render();
    }
    try {
      const data = await api('/api/upcoming', { timeoutMs: 16000 });
      state.upcomingData = {
        upcoming: Array.isArray(data && data.upcoming) ? data.upcoming : [],
        updating: Array.isArray(data && data.updating) ? data.updating : [],
        available: Array.isArray(data && data.available) ? data.available : [],
        counts: (data && data.counts) || {}
      };
      state.upcomingError = null;
      const mount = document.getElementById('upcomingMount');
      if (mount && state.tab === 'discover' && state.category === 'all' && !state.detailSlug) {
        mount.innerHTML = renderUpcomingHomeRailHtml();
      } else if (state.tab === 'upcoming' && !state.detailSlug) {
        render();
        focusFirstInMain() || focusByKey('nav:upcoming');
      }
    } catch (e) {
      state.upcomingError = (e && e.message) ? e.message : 'Lỗi kết nối mạng';
      if (state.tab === 'upcoming' && !state.detailSlug) {
        render();
        focusByKey('upcoming:retry') || focusFirstInMain();
      }
    } finally {
      state.upcomingLoading = false;
    }
  }

  function renderUpcomingPage() {
    const d = state.upcomingData;
    const upList = d && Array.isArray(d.upcoming) ? d.upcoming : [];
    const updList = d && Array.isArray(d.updating) ? d.updating : [];
    const availList = d && Array.isArray(d.available) ? d.available : [];
    const subTabs = [
      ['upcoming', 'Sắp chiếu (' + upList.length + ')'],
      ['updating', 'Chờ cập nhật (' + updList.length + ')'],
      ['available', 'Vừa có bản xem (' + availList.length + ')']
    ];
    const typeChips = [
      ['all', 'Tất cả'],
      ['movie', 'Chiếu rạp'],
      ['anime', 'Anime'],
      ['series', 'Phim bộ']
    ];

    let html = '<div class="upcoming-head">' +
      '<h2 class="section-title" style="font-size:28px;margin:0">Sắp chiếu</h2>' +
      '<div class="upcoming-sub">Những bộ phim sắp ra rạp và chuẩn bị lên sóng.</div>' +
    '</div>';

    html += '<div class="seg-tabs">' + subTabs.map((pair) =>
      '<button class="seg-btn tv-focus ' + (state.upcomingSubTab === pair[0] ? 'active' : '') + '" data-up-seg="' + pair[0] + '" data-focus-key="upseg:' + pair[0] + '" tabindex="-1">' + esc(pair[1]) + '</button>'
    ).join('') + '</div>';

    html += '<div class="chips-row">' + typeChips.map((pair) =>
      '<button class="chip tv-focus ' + (state.upcomingTypeFilter === pair[0] ? 'active' : '') + '" data-up-type="' + pair[0] + '" data-focus-key="uptype:' + pair[0] + '" tabindex="-1">' + esc(pair[1]) + '</button>'
    ).join('') + '</div>';

    if (state.upcomingLoading && !d) {
      return html + '<div class="glass-box">Đang tải danh sách phim sắp chiếu...</div>';
    }
    if (state.upcomingError && !d) {
      return html + '<div class="glass-box">' +
        '<div style="font-weight:700;margin-bottom:8px">Không tải được danh sách phim sắp chiếu</div>' +
        '<div style="color:var(--text-secondary);margin-bottom:14px">' + esc(state.upcomingError) + '</div>' +
        '<button class="btn-accent tv-focus" id="btnRetryUpcoming" data-focus-key="upcoming:retry" tabindex="-1">Thử lại</button>' +
      '</div>';
    }

    const activeSource = state.upcomingSubTab === 'updating'
      ? updList
      : (state.upcomingSubTab === 'available' ? availList : upList);
    const filtered = activeSource.filter((item) => matchesUpcomingType(item, state.upcomingTypeFilter));

    if (!filtered.length) {
      return html + '<div class="glass-box">Chưa có phim phù hợp trong mục này.</div>';
    }
    return html + '<div class="movie-grid">' + filtered.map((item) => upcomingCardHtml(item, 'upgrid')).join('') + '</div>';
  }

  function openUpcomingModal(itemOrId) {
    const item = typeof itemOrId === 'string' ? findUpcomingItemById(itemOrId) : itemOrId;
    if (!item) return;
    const activeEl = document.activeElement;
    if (activeEl && activeEl.dataset && activeEl.dataset.focusKey) {
      state.lastFocusKey = activeEl.dataset.focusKey;
    }
    const root = document.getElementById('modalRoot');
    if (!root) return;

    const backdrop = resolveImg(item.backdrop || item.poster) || '';
    const poster = resolveImg(item.poster || item.backdrop) || IMG_FALLBACK_SVG;
    const posterFb = resolveImg(item.backdrop || item.poster) || '';
    const title = item.title || item.originTitle || item.enTitle || 'Phim sắp chiếu';
    const subTitle = (item.originTitle && item.originTitle !== title)
      ? item.originTitle
      : (item.enTitle && item.enTitle !== title ? item.enTitle : '');
    const releaseStr = formatUpcomingDate(item.releaseDate);
    const countdownStr = formatUpcomingCountdown(item);
    const catLabel = formatUpcomingCategory(item);
    const genres = Array.isArray(item.genres) ? item.genres.filter(Boolean).slice(0, 6) : [];
    const synopsis = String(item.overview || '').replace(/<[^>]+>/g, '').trim() || 'Chưa có mô tả chi tiết cho phim này.';
    const canWatchNow = item.lifecycle === 'available' && Boolean(item.availableSlug);

    root.innerHTML = '<div class="modal-backdrop" id="upcomingModalBackdrop">' +
      '<div class="upcoming-modal-card">' +
        (backdrop ? '<img class="upcoming-modal-bg" src="' + esc(backdrop) + '" alt="" />' : '') +
        '<div class="upcoming-modal-grad"></div>' +
        '<div class="upcoming-modal-body">' +
          '<div class="upcoming-modal-poster">' +
            '<img src="' + esc(poster) + '" data-fallback="' + esc(posterFb) + '" alt="' + esc(title) + '" />' +
          '</div>' +
          '<div class="upcoming-modal-info">' +
            '<div class="upcoming-modal-badges">' +
              '<span class="upcoming-countdown-pill">' + esc(countdownStr) + '</span>' +
              '<span class="upcoming-meta-pill">Ngày chiếu: ' + esc(releaseStr) + '</span>' +
              '<span class="upcoming-meta-pill">' + esc(catLabel) + '</span>' +
            '</div>' +
            '<h2 class="upcoming-modal-title">' + esc(title) + '</h2>' +
            (subTitle ? '<div class="upcoming-modal-origin">' + esc(subTitle) + '</div>' : '') +
            (genres.length
              ? '<div class="chips-row" style="padding:2px 0 8px;margin-bottom:8px;flex-wrap:wrap">' +
                  genres.map((g) => '<span class="chip" style="padding:6px 14px;font-size:14px;margin-bottom:6px">' + esc(g) + '</span>').join('') +
                '</div>'
              : '') +
            '<div class="upcoming-modal-synopsis">' + esc(synopsis) + '</div>' +
            '<div class="upcoming-modal-actions">' +
              (canWatchNow
                ? '<button class="btn-accent tv-focus" id="btnUpcomingWatchNow" data-focus-key="upmodal:watch" tabindex="-1">' + svgIcon('play', 18) + '<span>Xem Phim Ngay</span></button>'
                : '') +
              '<button class="btn-glass tv-focus" id="btnCloseUpcomingModal" data-focus-key="upmodal:close" tabindex="-1">' + svgIcon('close', 18) + '<span>Đóng</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

    const closeModal = () => {
      root.innerHTML = '';
      focusByKey(state.lastFocusKey) || focusFirstInMain();
    };
    const btnWatch = document.getElementById('btnUpcomingWatchNow');
    if (btnWatch) {
      btnWatch.onclick = () => {
        root.innerHTML = '';
        openDetail(item.availableSlug);
      };
    }
    const btnClose = document.getElementById('btnCloseUpcomingModal');
    if (btnClose) btnClose.onclick = closeModal;
    const bd = document.getElementById('upcomingModalBackdrop');
    if (bd) bd.onclick = (e) => { if (e.target === bd) closeModal(); };
    focusByKey(canWatchNow ? 'upmodal:watch' : 'upmodal:close');
  }

  function buildDetailFranchiseHtml(m) {
    if (!state.detailFranchise || state.detailFranchise.length <= 1) return '';
    const fMeta = state.detailFranchiseMeta || {};
    const fBase = cleanFranchiseTitle(state.prefs.uiLang === 'en'
      ? (fMeta.baseTitleEn || getDisplayTitles({ name: fMeta.baseTitle, vi_name: fMeta.baseTitleVi, en_name: fMeta.baseTitleEn, romaji_name: fMeta.baseTitleRomaji }).primary || '')
      : (fMeta.baseTitleVi || getDisplayTitles({ name: fMeta.baseTitle, vi_name: fMeta.baseTitleVi, en_name: fMeta.baseTitleEn, romaji_name: fMeta.baseTitleRomaji }).primary || ''));
    const fHdr = state.prefs.uiLang === 'en'
      ? (fBase ? 'Franchise: ' + fBase + ' (' + state.detailFranchise.length + ' parts)' : 'Franchise (' + state.detailFranchise.length + ' parts)')
      : (fBase ? 'Các phần phim: ' + fBase + ' (' + state.detailFranchise.length + ' phần)' : 'Các phần phim (' + state.detailFranchise.length + ')');
    return '<div class="glass-box">' +
      '<button class="s-row tv-focus" id="btnToggleFranchise" data-focus-key="detail:franchise" tabindex="-1" style="padding:4px 6px">' +
        '<strong>' + esc(fHdr) + '</strong>' +
        '<span style="display:inline-flex;align-items:center;color:var(--accent)">' + (state.franchiseExpanded ? tr('Thu gọn ', 'Collapse ') + svgIcon('chevUp', 16) : tr('Mở rộng ', 'Expand ') + svgIcon('chevDown', 16)) + '</span>' +
      '</button>' +
      (state.franchiseExpanded ? '<div class="franchise-list">' + state.detailFranchise.map((s) => {
        const fc = formatFranchiseSeasonChip(s, fMeta, state.detailFranchise);
        return '<button class="season-chip tv-focus ' + (s.slug === m.slug ? 'active' : '') + '" data-slug="' + esc(s.slug) + '" data-focus-key="season:' + esc(s.slug) + '" title="' + esc(fc.tooltip) + '" tabindex="-1">' + esc(fc.label) + '</button>';
      }).join('') + '</div>' : '') +
    '</div>';
  }

  function buildDetailCommentsHtml() {
    const cmts = (state.detailCommunity && Array.isArray(state.detailCommunity.comments)) ? state.detailCommunity.comments.slice(0, 8) : [];
    if (!cmts.length) return '';
    return '<div class="glass-box" style="margin-top:14px">' +
      '<div style="font-weight:800;font-size:17px;margin-bottom:10px">Bình luận (' + state.detailCommunity.comments.length + ')</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' +
      cmts.map((c) => '<div style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);font-size:14px">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:4px;font-weight:700;color:#ffffff"><span>' + esc(c.author || 'Khán giả') + (c.isAdmin ? ' [Admin]' : '') + '</span></div>' +
        '<div style="color:var(--text-secondary);line-height:1.45">' + esc(c.text || '') + '</div>' +
      '</div>').join('') +
      '</div></div>';
  }

  async function openDetail(slug, pushHistory) {
    if (pushHistory !== false && state.detailSlug && state.detailSlug !== slug) {
      state.detailStack.push(state.detailSlug);
    }
    const reqId = ++state.detailReqSeq;
    state.detailSlug = slug;
    state.detailData = null;
    state.detailError = null;
    state.detailCommunity = { likes: 0, userLiked: false, comments: [] };
    state.detailFranchise = [];
    state.detailFranchiseMeta = null;
    state.detailRelated = [];
    state.selectedServerIdx = 0;
    render();
    focusByKey('detail:back');

    // Fire secondary requests without blocking immediate episode rendering
    api('/api/franchise?slug=' + encodeURIComponent(slug), { timeoutMs: 12000 }).then((fr) => {
      if (state.detailReqSeq !== reqId || state.detailSlug !== slug || !fr) return;
      state.detailFranchise = franchiseForDetail(fr.seasons, slug);
      const curMovie = state.detailData && state.detailData.movie;
      state.detailFranchiseMeta = {
        baseTitle: cleanFranchiseTitle(fr.baseTitle || ''),
        baseTitleVi: cleanFranchiseTitle(fr.baseTitleVi || (curMovie && curMovie.vi_name) || ''),
        baseTitleEn: cleanFranchiseTitle(fr.baseTitleEn || (curMovie && curMovie.en_name) || ''),
        baseTitleRomaji: cleanFranchiseTitle(fr.baseTitleRomaji || (curMovie && curMovie.romaji_name) || '')
      };
      if (curMovie) {
        const frMount = document.getElementById('detailFranchiseMount');
        if (frMount) frMount.innerHTML = buildDetailFranchiseHtml(curMovie);
      }
    }).catch(() => {});

    api('/api/movie/' + encodeURIComponent(slug) + '/community', { timeoutMs: 12000 }).then((cm) => {
      if (state.detailReqSeq !== reqId || state.detailSlug !== slug || !cm) return;
      state.detailCommunity = cm;
      const likeBtn = document.getElementById('btnDetailLike');
      if (likeBtn) {
        likeBtn.innerHTML = '<span>' + (cm.userLiked ? 'Đã thích' : 'Thích') + ' (' + (cm.likes || 0) + ')</span>';
      }
      const cmtMount = document.getElementById('detailCommentsMount');
      if (cmtMount) cmtMount.innerHTML = buildDetailCommentsHtml();
    }).catch(() => {});

    try {
      const data = await fetchMovieDetailCached(slug);
      if (state.detailReqSeq !== reqId || state.detailSlug !== slug) return;
      if (!data || !data.movie) throw new Error('Không tìm thấy thông tin phim');
      state.detailData = data;
      state.detailError = null;
      if (state.detailFranchiseMeta) {
        state.detailFranchiseMeta.baseTitleVi = state.detailFranchiseMeta.baseTitleVi || cleanFranchiseTitle(data.movie.vi_name || '');
        state.detailFranchiseMeta.baseTitleEn = state.detailFranchiseMeta.baseTitleEn || cleanFranchiseTitle(data.movie.en_name || '');
        state.detailFranchiseMeta.baseTitleRomaji = state.detailFranchiseMeta.baseTitleRomaji || cleanFranchiseTitle(data.movie.romaji_name || '');
      }
      setAmbientUrl(resolveImg(data.movie.poster_url || data.movie.thumb_url));
      render();
      focusByKey('detail:play') || focusByKey('detail:back');

      const gSlug = data.movie.category && data.movie.category[0] ? data.movie.category[0].slug : '';
      if (gSlug) {
        api('/api/the-loai?slug=' + encodeURIComponent(gSlug) + '&page=1', { timeoutMs: 12000 }).then((r) => {
          if (state.detailReqSeq !== reqId || state.detailSlug !== slug) return;
          state.detailRelated = (r.items || []).filter((i) => i.slug !== slug).slice(0, 12);
          const relMount = document.getElementById('detailRelatedMount');
          if (relMount && state.detailRelated.length) {
            relMount.innerHTML = '<div class="section-hdr"><h3 class="section-title">Có thể bạn cũng thích</h3></div><div class="rail">' + state.detailRelated.map((rm) => movieCardHtml(rm, 'rel')).join('') + '</div>';
          }
        }).catch(() => {});
      }
    } catch (e) {
      if (state.detailReqSeq !== reqId || state.detailSlug !== slug) return;
      state.detailError = (e && e.message) ? e.message : 'Lỗi kết nối mạng';
      toast('Lỗi tải phim: ' + state.detailError);
      render();
      focusByKey('detail:retry') || focusByKey('detail:back');
    }
  }

  function formatPeopleList(val) {
    if (!val) return '';
    if (Array.isArray(val)) return val.filter(Boolean).join(', ');
    return String(val);
  }

  function renderDetail() {
    const res = state.detailData;
    let html = '<button class="detail-back tv-focus" id="btnDetailBack" data-focus-key="detail:back" tabindex="-1">' + svgIcon('back', 18) + '<span>Quay lại</span></button>';
    if (state.detailError) {
      return html + '<div class="glass-box">' +
        '<div style="font-weight:800;font-size:20px;margin-bottom:8px">Không tải được chi tiết phim</div>' +
        '<div style="color:var(--text-secondary);margin-bottom:16px">' + esc(state.detailError) + '</div>' +
        '<button class="btn-accent tv-focus" id="btnDetailRetry" data-focus-key="detail:retry" tabindex="-1">Thử lại</button>' +
      '</div>';
    }
    if (!res || !res.movie) {
      return html + '<div class="glass-box">Đang tải chi tiết phim...</div>';
    }
    const m = res.movie;
    const servers = res.episodes || [];
    const srv = servers[state.selectedServerIdx] || { server_data: [] };
    const hist = state.history.find((h) => h.slug === m.slug);
    const synopsis = (m.content || '').replace(/<[^>]+>/g, '').trim();
    const poster = resolveImg(m.poster_url || m.thumb_url) || IMG_FALLBACK_SVG;
    const posterFb = resolveImg(m.thumb_url || m.poster_url) || '';
    const actors = formatPeopleList(m.actor);
    const directors = formatPeopleList(m.director);
    const countries = Array.isArray(m.country) ? m.country.map((c) => c.name).filter(Boolean).join(', ') : '';

    const dt = getDisplayTitles(m);
    const detailSubParts = [];
    if (dt.secondary) detailSubParts.push(dt.secondary);
    if (m.year) detailSubParts.push(String(m.year));
    if (m.lang || (Array.isArray(m.sub_langs) && m.sub_langs.length)) detailSubParts.push(formatSubBadge(m));
    const leftCol = '<div>' +
      '<div class="detail-poster-wrap"><img src="' + esc(poster) + '" data-fallback="' + esc(posterFb) + '" alt="" /></div>' +
      '<h2 class="detail-title">' + esc(dt.primary || m.name) + '</h2>' +
      (detailSubParts.length ? '<div class="detail-origin">' + esc(detailSubParts.join(' / ')) + '</div>' : '') +
        '<button class="btn-accent tv-focus" id="btnDetailPlay" data-focus-key="detail:play" tabindex="-1">' + svgIcon('play', 18) + '<span>' + (hist ? 'Xem tiếp: ' + esc(hist.episodeName || 'Tập 1') : 'Xem ngay') + '</span></button>' +
      '<div class="detail-actions">' +
        '<button class="btn-glass tv-focus" id="btnDetailFav" data-focus-key="detail:fav" tabindex="-1">' + svgIcon(isFavorite(m.slug) ? 'check' : 'bookmark', 18) + '<span>' + (isFavorite(m.slug) ? 'Đã lưu' : 'Lưu') + '</span></button>' +
        '<button class="btn-glass tv-focus" id="btnDetailLike" data-focus-key="detail:like" tabindex="-1"><span>' + ((state.detailCommunity && state.detailCommunity.userLiked) ? 'Đã thích' : 'Thích') + ' (' + ((state.detailCommunity && state.detailCommunity.likes) || 0) + ')</span></button>' +
        '<button class="btn-glass tv-focus" id="btnDetailBlock" data-focus-key="detail:block" tabindex="-1">' + svgIcon('eyeOff', 18) + '<span>Ẩn</span></button>' +
      '</div>' +
      '<div class="chips-row">' +
        (m.quality ? '<span class="chip">' + esc(m.quality) + '</span>' : '') +
        (m.episode_current ? '<span class="chip">' + esc(m.episode_current) + '</span>' : '') +
        (m.time ? '<span class="chip">' + esc(m.time) + '</span>' : '') +
        (m.category || []).slice(0, 4).map((c) => '<span class="chip">' + esc(c.name) + '</span>').join('') +
      '</div>' +
      '<div class="glass-box">' +
        (directors ? '<div class="meta-line"><strong>Đạo diễn:</strong> ' + esc(directors) + '</div>' : '') +
        (actors ? '<div class="meta-line"><strong>Diễn viên:</strong> ' + esc(actors) + '</div>' : '') +
        (countries ? '<div class="meta-line"><strong>Quốc gia:</strong> ' + esc(countries) + '</div>' : '') +
        (synopsis ? '<div style="margin-top:10px;font-size:15px;line-height:1.55;color:var(--text-secondary)">' + esc(synopsis) + '</div>' : '') +
      '</div>' +
    '</div>';

    const franchiseHtml = '<div id="detailFranchiseMount">' + buildDetailFranchiseHtml(m) + '</div>';

    const rightCol = '<div>' +
      franchiseHtml +
      '<div class="glass-box">' +
        '<div class="chips-row" style="padding:4px 2px 10px;margin-bottom:8px">' +
          servers.map((s, i) => '<button class="chip tv-focus ' + (i === state.selectedServerIdx ? 'active' : '') + '" data-srv-idx="' + i + '" data-focus-key="srv:' + i + '" tabindex="-1">' + esc(s.server_name) + '</button>').join('') +
        '</div>' +
        '<div style="font-weight:800;font-size:19px;margin-bottom:14px">Danh sách tập (' + (srv.server_data ? srv.server_data.length : 0) + ')</div>' +
        '<div class="ep-grid">' +
          (srv.server_data || []).map((ep, idx) => '<button class="ep-btn tv-focus ' + (hist && hist.episodeIndex === idx ? 'active' : '') + '" data-play-ep="' + idx + '" data-focus-key="ep:' + idx + '" tabindex="-1">' + esc(ep.name) + '</button>').join('') +
        '</div>' +
      '</div>' +
      '<div id="detailCommentsMount">' + buildDetailCommentsHtml() + '</div>' +
      '<div id="detailRelatedMount">' +
        (state.detailRelated.length ? '<div class="section-hdr"><h3 class="section-title">Có thể bạn cũng thích</h3></div><div class="rail">' + state.detailRelated.map((rm) => movieCardHtml(rm, 'rel')).join('') + '</div>' : '') +
      '</div>' +
    '</div>';

    return html + '<div class="detail-layout">' + leftCol + rightCol + '</div>';
  }

  function renderSearch() {
    const topics = ['Hành động', 'Khoa học viễn tưởng', 'Hình sự', 'Tâm lý', 'Hoạt hình', 'Kinh dị', 'Cổ trang', 'Tình cảm'];
    const vis = state.searchResults.filter((m) => !isBlocked(m.slug));

    let kbdHtml = '<div class="tv-keyboard">';
    for (let r = 0; r < KBD_ROWS.length; r++) {
      kbdHtml += '<div class="kbd-row">';
      const row = KBD_ROWS[r];
      for (let c = 0; c < row.length; c++) {
        const key = row[c];
        let label = key;
        let cls = 'kbd-key tv-focus';
        if (key === 'SPACE') { label = 'Dấu cách'; cls += ' wide'; }
        else if (key === 'DEL') { label = svgIcon('backspace', 18) + '<span style="margin-left:6px">Xoá</span>'; cls += ' wide'; }
        else if (key === 'CLEAR') { label = 'Xoá hết'; cls += ' wide'; }
        else if (key === 'SEARCH') { label = 'Tìm kiếm'; cls += ' wide accent'; }
        kbdHtml += '<button class="' + cls + '" data-kbd="' + key + '" data-focus-key="kbd:' + key + '" tabindex="-1">' + label + '</button>';
      }
      kbdHtml += '</div>';
    }
    kbdHtml += '</div>';

    let html = '<div class="search-bar">' +
      '<input id="searchInput" class="search-input tv-focus" data-focus-key="search:input" placeholder="Nhập tên phim hoặc dùng bàn phím bên dưới..." value="' + esc(state.searchQuery) + '" />' +
      '<button id="btnRunSearch" class="btn-accent tv-focus" data-focus-key="search:go" tabindex="-1">Tìm</button>' +
    '</div>' +
    kbdHtml +
    '<div class="chips-row">' +
      topics.map((t, idx) => '<button class="chip tv-focus" data-search-topic="' + esc(t) + '" data-focus-key="topic:' + idx + '" tabindex="-1">' + esc(t) + '</button>').join('') +
    '</div>';

    if (vis.length) {
      html += '<div class="movie-grid">' + vis.map((m) => movieCardHtml(m, 'srch')).join('') + '</div>';
      html += '<div class="load-more-wrap"><button id="btnLoadMoreSearch" class="btn-glass tv-focus" data-focus-key="search:more" tabindex="-1">' + (state.loadingMore ? 'Đang tải...' : 'Tải thêm kết quả') + '</button></div>';
    } else {
      html += '<div class="glass-box" style="text-align:center;color:var(--text-secondary)">' + (state.searchQuery ? 'Không tìm thấy phim phù hợp.' : 'Dùng bàn phím D-Pad hoặc chọn chủ đề để tìm phim.') + '</div>';
    }
    return html;
  }

  let searchDebounce = null;
  async function runSearch(q, page) {
    state.searchQuery = q;
    const p = page || 1;
    const trimmed = q.trim();
    if (!trimmed) {
      state.searchResults = [];
      state.searchPage = 1;
      render();
      return;
    }
    try {
      const r = await api('/api/search?q=' + encodeURIComponent(trimmed) + '&page=' + p);
      const items = r.items || [];
      if (p === 1) {
        state.searchResults = items;
        state.searchPage = 1;
      } else if (items.length) {
        const seen = new Set(state.searchResults.map((x) => x.slug));
        for (let i = 0; i < items.length; i++) {
          if (!seen.has(items[i].slug)) state.searchResults.push(items[i]);
        }
        state.searchPage = p;
      } else {
        toast('Đã hết kết quả tìm kiếm');
      }
      render();
    } catch (e) {
      toast('Lỗi tìm kiếm');
    }
  }

  function renderLibrary() {
    const history = state.history.filter(visibleLibraryItem);
    const favorites = state.favorites.filter(visibleLibraryItem);
    const segs = [
      ['history', 'Đang xem (' + history.length + ')'],
      ['favorites', 'Đã lưu (' + favorites.length + ')'],
      ['blocked', 'Đã ẩn (' + state.blocked.length + ')']
    ];
    let html = '<div class="seg-tabs">' + segs.map((pair) =>
      '<button class="seg-btn tv-focus ' + (state.librarySeg === pair[0] ? 'active' : '') + '" data-lib-seg="' + pair[0] + '" data-focus-key="lib:' + pair[0] + '" tabindex="-1">' + pair[1] + '</button>'
    ).join('') + '</div>';

    if (state.librarySeg === 'history') {
      if (!history.length) return html + '<div class="glass-box">Chưa có phim đang xem.</div>';
      html += history.map((h) => {
        const pct = h.duration > 1 ? Math.min(100, Math.round((h.currentTime || 0) / h.duration * 100)) : 0;
        return '<div class="hist-row">' +
          '<button class="hist-main tv-focus" data-slug="' + esc(h.slug) + '" data-focus-key="histrow:' + esc(h.slug) + '" tabindex="-1">' +
            '<img class="hist-thumb" src="' + esc(resolveImg(h.poster) || IMG_FALLBACK_SVG) + '" alt="" />' +
            '<div style="flex:1;min-width:0">' +
              '<div class="movie-name">' + esc(h.name || h.slug) + '</div>' +
              '<div class="movie-meta">' + esc(h.episodeName || 'Tập 1') + ' (' + pct + '%)</div>' +
              '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
            '</div>' +
          '</button>' +
          '<button class="tb-btn tv-focus" data-del-hist="' + esc(h.slug) + '" data-focus-key="histdel:' + esc(h.slug) + '" tabindex="-1">' + svgIcon('trash', 16) + '<span>Xoá</span></button>' +
        '</div>';
      }).join('');
    } else if (state.librarySeg === 'favorites') {
      if (!state.user) return html + '<div class="glass-box">Đăng nhập để đồng bộ và xem tủ phim đã lưu. <button class="btn-accent tv-focus" id="btnLibLogin" data-focus-key="lib:login" tabindex="-1" style="margin-left:14px">Đăng nhập</button></div>';
      if (!favorites.length) return html + '<div class="glass-box">Chưa có phim đã lưu.</div>';
      html += '<div class="movie-grid">' + favorites.map((f) => movieCardHtml({
        slug: f.slug,
        name: f.name || f.slug,
        poster_url: f.poster,
        year: f.year,
        quality: f.quality,
        lang: f.lang
      }, 'fav')).join('') + '</div>';
    } else {
      if (!state.blocked.length) return html + '<div class="glass-box">Chưa có phim nào bị ẩn.</div>';
      html += state.blocked.map((b) =>
        '<div class="hist-row">' +
          '<div class="hist-main" style="cursor:default">' +
            '<img class="hist-thumb" style="width:68px;height:96px" src="' + esc(resolveImg(b.poster) || IMG_FALLBACK_SVG) + '" alt="" />' +
            '<div style="flex:1;min-width:0">' +
              '<div class="movie-name">' + esc(b.name) + '</div>' +
              '<div class="movie-meta">Đang ẩn khỏi Trang chủ & Tìm kiếm</div>' +
            '</div>' +
          '</div>' +
          '<button class="btn-accent tv-focus" data-unblock="' + esc(b.slug) + '" data-focus-key="unblock:' + esc(b.slug) + '" tabindex="-1">Hiện lại</button>' +
        '</div>'
      ).join('');
    }
    return html;
  }

  function renderMonitorPage() {
    const m = state.monitor;
    const ns = m.netStats;
    const score = Math.min(100, Math.round(
      Math.min(70, m.dlMbps * 1.4) +
      Math.max(0, 30 - Math.min(30, m.pingMs / 5))
    ));
    const t720 = m.dlMbps >= 5;
    const t1080 = m.dlMbps >= 12;
    const t4k = m.dlMbps >= 28;
    const tvRes = window.innerWidth + 'x' + window.innerHeight;
    const hasWebOS = typeof window.webOSSystem !== 'undefined';

    return '<div class="settings-wrap">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">' +
        '<div>' +
          '<h2 style="margin:0 0 4px;font-size:28px">Kiểm tra Mạng TV</h2>' +
          '<div class="s-sub">Đo trực tiếp 4 luồng Cloudflare Edge + máy chủ phim.maniakov.bond (' + esc(m.source) + ')</div>' +
        '</div>' +
        '<button class="btn-accent tv-focus" id="btnRunSpeedtest" data-focus-key="mon:run" tabindex="-1">' + svgIcon('wifi', 18) + '<span>' + (m.testing ? 'Đang đo...' : 'Đo Speedtest TV') + '</span></button>' +
      '</div>' +

      '<div class="kpi-grid">' +
        '<div class="kpi-card"><div class="kpi-lbl">Tải xuống (4 luồng)</div><div class="kpi-val" style="color:#30D158">' + m.dlMbps.toFixed(1) + ' Mbps</div></div>' +
        '<div class="kpi-card"><div class="kpi-lbl">Tải lên (2 luồng)</div><div class="kpi-val" style="color:#0A84FF">' + m.ulMbps.toFixed(1) + ' Mbps</div></div>' +
        '<div class="kpi-card"><div class="kpi-lbl">Ping / Jitter</div><div class="kpi-val">' + Math.round(m.pingMs) + ' / ' + Math.round(m.jitterMs) + ' ms</div></div>' +
        '<div class="kpi-card"><div class="kpi-lbl">Server API</div><div class="kpi-val" style="color:' + (ns && ns.ok ? '#30D158' : '#FF9F0A') + '">' + (ns && ns.ok ? 'Trực tuyến' : 'Đang đo') + '</div></div>' +
      '</div>' +

      '<div class="charts-grid">' +
        '<div class="chart-box">' +
          '<div style="font-size:16px;font-weight:700;margin-bottom:8px">Băng thông Tải xuống (Xanh lá) / Tải lên (Xanh dương) — Mbps</div>' +
          '<canvas id="canvasNetSpeed" width="500" height="155"></canvas>' +
        '</div>' +
        '<div class="chart-box">' +
          '<div style="font-size:16px;font-weight:700;margin-bottom:8px">Ping (Vàng, ms) & CPU Máy chủ (Đỏ, %)</div>' +
          '<canvas id="canvasPingLoad" width="500" height="155"></canvas>' +
        '</div>' +
      '</div>' +

      '<div class="glass-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
          '<strong>Khả năng phát trực tuyến trên Smart TV</strong>' +
          '<span style="font-weight:800;font-size:20px;color:var(--accent)">' + score + '%</span>' +
        '</div>' +
        '<div class="progress-track" style="height:10px;margin-bottom:14px"><div class="progress-fill" style="width:' + score + '%"></div></div>' +
        '<div class="chips-row" style="margin:0;padding:0">' +
          '<span class="chip ' + (t720 ? 'active' : '') + '">720p HD ' + (t720 ? svgIcon('check', 14) : '') + '</span>' +
          '<span class="chip ' + (t1080 ? 'active' : '') + '">1080p60 FHD ' + (t1080 ? svgIcon('check', 14) : '') + '</span>' +
          '<span class="chip ' + (t4k ? 'active' : '') + '">4K UHD ' + (t4k ? svgIcon('check', 14) : '') + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="spec-grid">' +
        '<div class="glass-box">' +
          '<div style="font-weight:800;font-size:18px;margin-bottom:10px">Thông số Smart TV</div>' +
          '<div class="spec-kv"><span>Nền tảng</span><strong>' + (hasWebOS ? 'LG webOS TV' : 'Trình duyệt TV') + '</strong></div>' +
          '<div class="spec-kv"><span>Độ phân giải giao diện</span><strong>' + esc(tvRes) + '</strong></div>' +
          '<div class="spec-kv"><span>Trình phát HLS</span><strong>' + (window.Hls && window.Hls.isSupported() ? 'HLS.js + MSE' : 'Native Video HLS') + '</strong></div>' +
          '<div class="spec-kv"><span>Phiên bản App</span><strong>ManiFlix v' + APP_VERSION + ' (Build ' + APP_BUILD + ')</strong></div>' +
        '</div>' +
        '<div class="glass-box">' +
          '<div style="font-weight:800;font-size:18px;margin-bottom:10px">Máy chủ phim.maniakov.bond</div>' +
          '<div class="spec-kv"><span>Trạng thái API</span><strong>' + (ns && ns.ok ? 'Trực tuyến (OK)' : 'Chờ phản hồi') + '</strong></div>' +
          '<div class="spec-kv"><span>Server RX / TX</span><strong>' + (ns ? ns.rxMbps + ' / ' + ns.txMbps + ' Mbps' : '--') + '</strong></div>' +
          '<div class="spec-kv"><span>Server CPU / RAM</span><strong>' + (ns ? ns.cpuPct + '% / ' + ns.memPct + '%' : '--') + '</strong></div>' +
          '<div class="spec-kv"><span>Uptime Server</span><strong>' + (ns ? Math.floor(ns.uptimeSec / 60) + ' phút' : '--') + '</strong></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function drawChart(canvasId, seriesA, seriesB, colorA, colorB) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const maxVal = Math.max.apply(null, [10].concat(seriesA, seriesB));
    const plot = (arr, color) => {
      if (arr.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let idx = 0; idx < arr.length; idx++) {
        const x = (idx / Math.max(1, arr.length - 1)) * (w - 12) + 6;
        const y = h - 10 - (arr[idx] / maxVal) * (h - 22);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    plot(seriesA, colorA);
    plot(seriesB, colorB);
  }

  async function measureStreamBytes(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const tStart = performance.now();
    let totalBytes = 0;
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        totalBytes += chunk.value ? chunk.value.byteLength : 0;
      }
    } else {
      const buf = await res.arrayBuffer();
      totalBytes = buf.byteLength;
    }
    return { bytes: totalBytes, tStart, tEnd: performance.now() };
  }

  async function runTvSpeedtest() {
    if (state.monitor.testing) return;
    state.monitor.testing = true;
    state.monitor.source = 'Đang đo...';
    if (state.tab === 'monitor') render();

    try {
      const nsPromise = api('/api/net-stats').catch(() => null);

      let useCloudflare = true;
      const pings = [];
      try {
        await fetch(CF_DOWN + '?bytes=0&_w=' + Date.now(), { cache: 'no-store' });
        for (let i = 0; i < 4; i++) {
          const t0 = performance.now();
          await fetch(CF_DOWN + '?bytes=0&_p=' + Date.now() + '_' + i, { cache: 'no-store' });
          pings.push(Math.max(1, performance.now() - t0));
        }
      } catch (e) {
        useCloudflare = false;
        await fetch(API_BASE + '/api/net-probe?kb=1&_w=' + Date.now(), { cache: 'no-store' }).catch(() => {});
        for (let i = 0; i < 4; i++) {
          const t0 = performance.now();
          await fetch(API_BASE + '/api/net-probe?kb=1&_p=' + Date.now() + '_' + i, { cache: 'no-store' });
          pings.push(Math.max(1, performance.now() - t0));
        }
      }

      const avgPing = pings.reduce((a, b) => a + b, 0) / Math.max(1, pings.length);
      let jitterSum = 0;
      for (let i = 1; i < pings.length; i++) jitterSum += Math.abs(pings[i] - pings[i - 1]);
      const jitter = pings.length > 1 ? jitterSum / (pings.length - 1) : 0;
      state.monitor.pingMs = avgPing;
      state.monitor.jitterMs = jitter;

      // 4-stream download speedtest (6MB x 4 on Cloudflare Edge, fallback 2MB x 4 on API)
      const dlCount = 4;
      const dlTasks = [];
      for (let i = 0; i < dlCount; i++) {
        const u = useCloudflare
          ? CF_DOWN + '?bytes=6000000&_r=' + Date.now() + '_' + i
          : API_BASE + '/api/net-probe?kb=2048&_r=' + Date.now() + '_' + i;
        dlTasks.push(measureStreamBytes(u));
      }
      const dlResults = await Promise.all(dlTasks);
      let totalDlBytes = 0;
      let minStart = Infinity;
      let maxEnd = 0;
      for (let i = 0; i < dlResults.length; i++) {
        totalDlBytes += dlResults[i].bytes;
        if (dlResults[i].tStart < minStart) minStart = dlResults[i].tStart;
        if (dlResults[i].tEnd > maxEnd) maxEnd = dlResults[i].tEnd;
      }
      const dlSec = Math.max(0.02, (maxEnd - minStart) / 1000);
      state.monitor.dlMbps = (totalDlBytes * 8) / (dlSec * 1000000);
      state.monitor.source = useCloudflare ? 'Cloudflare Edge (4 luồng)' : 'phim.maniakov.bond (4 luồng)';

      // 2-stream upload test (1.5MB x 2 on Cloudflare, fallback 512KB x 2)
      try {
        const upSize = useCloudflare ? 1500000 : 524288;
        const upUrl = useCloudflare ? CF_UP : API_BASE + '/api/net-up';
        const payloadA = new Uint8Array(upSize);
        const payloadB = new Uint8Array(upSize);
        const u0 = performance.now();
        await Promise.all([
          fetch(upUrl, { method: 'POST', body: payloadA, headers: { 'Content-Type': 'application/octet-stream' } }),
          fetch(upUrl, { method: 'POST', body: payloadB, headers: { 'Content-Type': 'application/octet-stream' } })
        ]);
        const uSec = Math.max(0.02, (performance.now() - u0) / 1000);
        state.monitor.ulMbps = (upSize * 2 * 8) / (uSec * 1000000);
      } catch (e) {
        state.monitor.ulMbps = 0;
      }

      const ns = await nsPromise;
      if (ns) state.monitor.netStats = ns;

      const push = (arr, v) => { arr.push(v); if (arr.length > 20) arr.shift(); };
      push(state.monitor.dlSeries, state.monitor.dlMbps);
      push(state.monitor.ulSeries, state.monitor.ulMbps);
      push(state.monitor.pingSeries, state.monitor.pingMs);
      push(state.monitor.serverCpuSeries, ns && ns.cpuPct ? ns.cpuPct : 0);
    } catch (e) {
      toast('Không đo được tốc độ mạng: ' + e.message);
    } finally {
      state.monitor.testing = false;
      if (state.tab === 'monitor') {
        render();
        drawChart('canvasNetSpeed', state.monitor.dlSeries, state.monitor.ulSeries, '#30D158', '#0A84FF');
        drawChart('canvasPingLoad', state.monitor.pingSeries, state.monitor.serverCpuSeries, '#FF9F0A', '#FA2D48');
      }
    }
  }

async function confirmSecretMode() {
    const steps = [
        ['Mở tab Bí mật?', 'Tab này có nội dung dành cho người trưởng thành.', 'Tiếp tục'],
        ['Bạn muốn thấy tab này trên thiết bị?', 'Khi bật, các phim đã xem từ tab này có thể xuất hiện trong Tiếp tục xem.', 'Mình hiểu'],
        ['Sẵn sàng mở tab?', 'Bạn có thể ẩn tab bất cứ lúc nào trong Cài đặt.', 'Bật Bí mật']
    ];
    const previous = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'secretConfirmTitle');
    dialog.style.cssText = 'box-sizing:border-box;width:min(440px,calc(100% - 32px));padding:24px;border:1px solid #475569;border-radius:18px;background:#172033;color:#f1f5f9;box-shadow:0 20px 80px #000b;font:inherit';
    dialog.innerHTML = '<form method="dialog"><h2 id="secretConfirmTitle" style="margin:0 0 12px"></h2><p style="line-height:1.5"></p><div style="display:flex;gap:12px;justify-content:flex-end;margin-top:22px"><button value="cancel" autofocus style="padding:10px;border-radius:9px">Hủy</button><button value="accept" style="padding:10px;border-radius:9px;background:#bfdbfe;color:#172033"></button></div></form>';
    document.body.append(dialog);
    try {
        for (const [title, message, action] of steps) {
            dialog.querySelector('h2').textContent = title;
            dialog.querySelector('p').textContent = message;
            dialog.querySelector('[value=accept]').textContent = action;
            dialog.returnValue = '';
            const accepted = await new Promise(resolve => {
                dialog.addEventListener('close', () => resolve(dialog.returnValue === 'accept'), { once: true });
                dialog.showModal();
                dialog.querySelector('[value=cancel]').focus();
            });
            if (!accepted) return false;
        }
        return true;
    } finally {
        dialog.remove();
        if (previous?.isConnected) previous.focus();
    }
}

  const secretPreference = 'maniflix_secret_mode';
  let secretEnabled = localStorage.getItem(secretPreference) === '1';
  let secretItems = null;
  let secretSettingsOpens = 0;
  let secretGenreQuery = '';
  let secretGenreItems = [];
  let secretGenreRequest = 0;
  let secretGenreMessage = '';

  async function searchSecretGenres(query) {
    const request = ++secretGenreRequest;
    secretGenreQuery = query;
    secretGenreMessage = 'Đang tải thể loại…';
    render();
    try {
      const data = await api('/api/secret/filters?kind=genre&q=' + encodeURIComponent(query));
      if (request !== secretGenreRequest || !secretEnabled || state.tab !== 'secret') return;
      secretGenreItems = data.items || [];
      secretGenreMessage = secretGenreItems.length ? '' : 'Không tìm thấy thể loại.';
    } catch (e) {
      if (request !== secretGenreRequest || !secretEnabled || state.tab !== 'secret') return;
      secretGenreMessage = 'Không tải được. Hãy thử lại.';
    }
    render();
    document.querySelector('[data-secret-genre]')?.focus();
  }
  let secretRequest = 0;
  let secretPage = 1;
  let secretTotalPages = 1;
  let secretError = false;
  let secretFilter = "";

  function visibleLibraryItem(item) {
    return secretEnabled || !(item.isSecret || /^bm-[a-z0-9]/i.test(String(item.slug || '')));
  }

  function renderSecretCatalog() {
    const pageButton = (page, label) =>
      '<button class="seg-btn tv-focus" data-secret-page="' + page +
      '" data-focus-key="secret:page:' + page + '" tabindex="-1">' + label + '</button>';
    if (secretError) return '<div class="glass-box">Không thể tải danh mục. ' + pageButton(secretPage, 'Thử lại') + '</div>';
    if (!secretItems) return '<div class="glass-box">Đang tải…</div>';
    const content = (secretItems.length
      ? '<div class="movie-grid">' + secretItems.map(item => movieCardHtml(item, 'secret')).join('') + '</div>'
      : '<div class="glass-box">Chưa có nội dung.</div>');
    const filters = '<form id="secretGenreForm"><input class="tv-focus" aria-label="Tìm thể loại" name="query" value="' + esc(secretGenreQuery) +
      '" placeholder="Tìm thể loại"><button class="seg-btn tv-focus" type="submit">Tìm thể loại</button></form>' +
      '<div class="seg-tabs"><button class="seg-btn tv-focus" data-secret-genre="">Tất cả</button>' +
      secretGenreItems.map(tag => '<button class="seg-btn tv-focus" data-secret-genre="' + esc(tag.slug) + '">' + esc(tag.label) + '</button>').join('') +
      '</div><p role="status">' + esc(secretGenreMessage) + '</p>';
    if (secretTotalPages < 2) return filters + content;
    return filters + content + '<div class="seg-tabs">' +
      (secretPage > 1 ? pageButton(secretPage - 1, 'Trang trước') : '') +
      '<span>Trang ' + secretPage + ' / ' + secretTotalPages + '</span>' +
      (secretPage < secretTotalPages ? pageButton(secretPage + 1, 'Trang sau') : '') + '</div>';
  }

  async function loadSecretCatalog(page = 1) {
    if (!secretEnabled) return;
    const request = ++secretRequest;
    secretPage = page;
    secretError = false;
    secretItems = null;
    render();
    try {
      const [kind, slug] = secretFilter.split(':');
      const query = slug && ['genre', 'country'].includes(kind) ? '&' + kind + '=' + encodeURIComponent(slug) : '';
      const data = await api('/api/secret/movies?filters=0&page=' + page + query);
      if (request !== secretRequest || !secretEnabled) return;
      if (!data || !Array.isArray(data.items)) throw new Error('Invalid catalogue response');
      secretItems = data.items;
      secretTotalPages = Math.max(1, parseInt(data.pagination && data.pagination.totalPages, 10) || 1);
    } catch (e) {
      if (request !== secretRequest || !secretEnabled) return;
      secretError = true;
    }
    if (state.tab === 'secret' && !state.detailSlug) {
      render();
      focusFirstInMain() || focusByKey('nav:secret');
    }
  }

  function renderSettings() {
    if (state.settingsSubPage === 'theme') return renderThemeSubPage();

    const modeLabels = { dark: 'Tối', oled: 'Đen OLED', light: 'Sáng', custom: 'Tuỳ chỉnh' };
    const skipLabels = { button: 'Hiện nút bỏ qua (OK)', auto: 'Tự động bỏ qua', off: 'Tắt' };
    const seasonalOn = isSeasonalEnabled();

    return '<div class="settings-wrap">' +
      '<div class="settings-section">' +
        '<div class="settings-label">Tài khoản & Đồng bộ</div>' +
        '<div class="settings-card">' +
          '<button class="s-row tv-focus" id="btnSettingsAuth" data-focus-key="set:auth" tabindex="-1">' +
            '<div>' +
              '<div style="font-weight:700">' + (state.user ? esc(state.user.displayName || state.user.username) : 'Đăng nhập hoặc tạo tài khoản') + '</div>' +
              '<div class="s-sub">' + (state.user ? '@' + esc(state.user.username) + ' — Đang đồng bộ tủ phim & lịch sử' : 'Đồng bộ tủ phim, lịch sử xem & giao diện') + '</div>' +
            '</div>' +
            '<span style="color:var(--accent);font-weight:700">' + (state.user ? 'Đăng xuất' : svgIcon('chevRight', 20)) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div class="settings-section">' +
        '<div class="settings-label">Giao diện & Chẩn đoán</div>' +
        '<button class="s-row tv-focus" id="btnSecretMode" data-focus-key="set:secret" tabindex="-1" aria-pressed="' + secretEnabled + '">Bí mật <span>' + (secretEnabled ? 'Bật' : 'Tắt') + '</span></button>' +
        '<div class="settings-card">' +
          '<button class="s-row tv-focus" data-subpage="theme" data-focus-key="set:theme" tabindex="-1">' +
            '<div>' +
              '<div style="font-weight:700">Giao diện & Chủ đề TV</div>' +
              '<div class="s-sub">Chế độ hiện tại: ' + (modeLabels[state.prefs.themeMode] || 'Tối') + '</div>' +
            '</div>' +
            '<span style="color:var(--accent)">' + svgIcon('chevRight', 20) + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnToggleSeasonalTheme" data-focus-key="set:seasonal" tabindex="-1">' +
            '<div>' +
              '<div style="font-weight:700">' + tr('Chủ đề & Biểu tượng theo mùa', 'Seasonal Theme & Icon') + '</div>' +
              '<div class="s-sub">' + tr('Hiển thị biểu tượng lễ hội, lời chúc & phim đề xuất theo mùa', 'Show seasonal brand icon, greeting & recommended movies rail') + '</div>' +
            '</div>' +
            '<span class="pill-toggle ' + (seasonalOn ? 'on' : '') + '">' + (seasonalOn ? tr('BẬT', 'ON') : tr('TẮT', 'OFF')) + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnSettingsMonitor" data-focus-key="set:monitor" tabindex="-1">' +
            '<div>' +
              '<div style="font-weight:700">Kiểm tra mạng TV (Cloudflare Speedtest)</div>' +
              '<div class="s-sub">Đo băng thông 4 luồng, Ping/Jitter & khả năng phát 4K</div>' +
            '</div>' +
            '<span style="color:var(--accent)">' + svgIcon('chevRight', 20) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div class="settings-section">' +
        '<div class="settings-label">' + tr('Ngôn ngữ & Phụ đề', 'Language & Subtitles') + '</div>' +
        '<div class="settings-card">' +
          '<button class="s-row tv-focus" id="btnToggleUiLang" data-focus-key="set:lang" tabindex="-1">' +
            '<span>' + tr('Ngôn ngữ giao diện', 'Interface Language') + '</span>' +
            '<span class="pill-toggle on">' + (state.prefs.uiLang === 'en' ? 'English' : 'Tiếng Việt') + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnCycleDefaultSub" data-focus-key="set:subdefault" tabindex="-1">' +
            '<span>' + tr('Phụ đề mặc định', 'Default Subtitle') + '</span>' +
            '<span class="pill-toggle on">' + (state.prefs.defaultSubLang === 'en' ? 'English' : (state.prefs.defaultSubLang === 'off' ? tr('Tắt', 'Off') : 'Tiếng Việt')) + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnCycleSubScale" data-focus-key="set:subscale" tabindex="-1">' +
            '<span>Kích thước chữ phụ đề</span>' +
            '<span class="pill-toggle on">' + (state.prefs.subScale || 100) + '%</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnCycleSubColor" data-focus-key="set:subcolor" tabindex="-1">' +
            '<span>Màu chữ phụ đề</span>' +
            '<span class="pill-toggle on" style="color:' + esc(state.prefs.subColor || '#ffffff') + '">' + (TV_SUB_COLOR_LABELS[(state.prefs.subColor || '#ffffff').toLowerCase()] || 'Tuỳ chỉnh') + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnCycleSubFont" data-focus-key="set:subfont" tabindex="-1">' +
            '<span>Phông chữ phụ đề</span>' +
            '<span class="pill-toggle on">' + esc(state.prefs.subFont || 'Mặc định') + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnCycleSubStyle" data-focus-key="set:substyle" tabindex="-1">' +
            '<span>Kiểu nền &amp; độ đậm phụ đề</span>' +
            '<span class="pill-toggle on">' + ({ outline: 'Viền đen', shadow: 'Bóng mềm', box55: 'Hộp mờ', box85: 'Hộp đậm' }[state.prefs.subStyle || 'outline'] || 'Viền đen') + ' · ' + (Number(state.prefs.subWeight) === 400 ? 'Thường' : 'Đậm') + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnCycleSubPos" data-focus-key="set:subpos" tabindex="-1">' +
            '<span>Vị trí phụ đề dọc</span>' +
            '<span class="pill-toggle on">' + ({ low: 'Thấp', mid: 'Chuẩn', high: 'Cao' }[state.prefs.subPos || 'mid'] || 'Chuẩn') + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div class="settings-section">' +
        '<div class="settings-label">' + tr('Trình phát TV', 'TV Player') + '</div>' +
        '<div class="settings-card">' +
          '<button class="s-row tv-focus" id="btnCycleTvVolBoost" data-focus-key="set:volboost" tabindex="-1">' +
            '<div><div>Khuếch đại âm lượng (Audio Boost)</div><div class="s-sub">Tăng âm lượng từ 100% lên đến 300%</div></div>' +
            '<span class="pill-toggle on">' + (state.prefs.volBoost || 100) + '%</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnToggleAutoAds" data-focus-key="set:autoads" tabindex="-1">' +
            '<span>Tự cắt đoạn quảng cáo (TheIntroDB)</span>' +
            '<span class="pill-toggle ' + (state.prefs.autoCutAds ? 'on' : '') + '">' + (state.prefs.autoCutAds ? 'BẬT' : 'TẮT') + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnCycleIntroSkip" data-focus-key="set:introskip" tabindex="-1">' +
            '<span>Mở đầu & kết thúc (TheIntroDB)</span>' +
            '<span class="pill-toggle on">' + (skipLabels[state.prefs.introSkip] || 'Hiện nút') + '</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnToggleAutoNext" data-focus-key="set:autonext" tabindex="-1">' +
            '<span>Tự chuyển tập tiếp theo</span>' +
            '<span class="pill-toggle ' + (state.prefs.autoNext ? 'on' : '') + '">' + (state.prefs.autoNext ? 'BẬT' : 'TẮT') + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div class="settings-section">' +
        '<div class="settings-label">Ứng dụng</div>' +
        '<div class="settings-card">' +
          '<div class="s-row" style="cursor:default"><span>Phiên bản</span><span class="s-sub">v' + APP_VERSION + ' (Build ' + APP_BUILD + ' · ' + TV_PKG_ID + ')</span></div>' +
          '<button class="s-row tv-focus" id="btnCheckTvUpdates" data-focus-key="set:update" tabindex="-1">' +
            '<div><div style="font-weight:700">Kiểm tra cập nhật</div><div class="s-sub">Kiểm tra phiên bản mới nhất cho Smart TV</div></div>' +
            '<span style="color:var(--accent);font-weight:700">Kiểm tra</span>' +
          '</button>' +
          '<button class="s-row tv-focus" id="btnResetPrefs" data-focus-key="set:reset" tabindex="-1">' +
            '<span style="color:#ff453a;font-weight:700">Đặt lại cài đặt mặc định</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderThemeSubPage() {
    const modes = [
      ['dark', 'Tối'],
      ['light', 'Sáng']
    ];
    const isLight = state.prefs.themeMode === 'light' || hexLuminance(state.prefs.bg) > 0.55;
    return '<div class="settings-wrap">' +
      '<button class="detail-back tv-focus" data-subpage="main" data-focus-key="theme:back" tabindex="-1">' + svgIcon('back', 18) + '<span>Cài đặt</span></button>' +
      '<h2 style="margin:0 0 16px;font-size:28px">Giao diện & Chủ đề TV</h2>' +

      '<div class="glass-box">' +
        '<div style="font-weight:700;margin-bottom:12px">Chế độ nền</div>' +
        '<div class="chips-row" style="margin:0">' +
          modes.map((m) => '<button class="chip tv-focus ' + ((m[0] === 'light') === isLight ? 'active' : '') + '" data-theme-mode="' + m[0] + '" data-focus-key="tmode:' + m[0] + '" tabindex="-1">' + m[1] + '</button>').join('') +
        '</div>' +
      '</div>' +

      '<div class="glass-box">' +
        '<div style="font-weight:700;margin-bottom:12px">Bộ chủ đề Editorial Noir (6 bảng màu)</div>' +
        '<div class="chips-row" style="margin:0">' +
          THEME_PRESETS.map((pr) => '<button class="chip tv-focus ' + (state.prefs.presetId === pr.id ? 'active' : '') + '" data-preset="' + pr.id + '" data-focus-key="preset:' + pr.id + '" tabindex="-1">' + esc(pr.name) + '</button>').join('') +
        '</div>' +
      '</div>' +

      '<div class="settings-card">' +
        '<div class="s-row" style="cursor:default">' +
          '<span>Màu nhấn nổi bật</span>' +
          '<div class="swatch-row">' +
            ACCENT_PRESETS.map((a) => '<button class="swatch tv-focus ' + (state.prefs.accent.toLowerCase() === a.hex.toLowerCase() ? 'active' : '') + '" style="background:' + a.hex + '" data-accent="' + a.hex + '" data-focus-key="accent:' + a.id + '" tabindex="-1" title="' + a.name + '"></button>').join('') +
          '</div>' +
        '</div>' +
        '<button class="s-row tv-focus" id="btnToggleUltraSmooth" data-focus-key="theme:ultrasmooth" tabindex="-1">' +
          '<div><div>Chế độ Siêu Mượt TV</div><div class="s-sub">Tối ưu 60fps trên TV GPU, tắt đổ bóng nặng khi cuộn</div></div>' +
          '<span class="pill-toggle ' + (state.prefs.ultraSmooth !== false ? 'on' : '') + '">' + (state.prefs.ultraSmooth !== false ? 'BẬT' : 'TẮT') + '</span>' +
        '</button>' +
        '<button class="s-row tv-focus" id="btnToggleAmbient" data-focus-key="theme:ambient" tabindex="-1">' +
          '<span>Ánh nền theo màu chủ đạo</span>' +
          '<span class="pill-toggle ' + (state.prefs.ambient ? 'on' : '') + '">' + (state.prefs.ambient ? 'BẬT' : 'TẮT') + '</span>' +
        '</button>' +
        (state.user ? '<button class="s-row tv-focus" id="btnSyncTheme" data-focus-key="theme:sync" tabindex="-1"><span style="display:inline-flex;align-items:center;color:var(--accent);font-weight:700">' + svgIcon('cloudUp', 18) + '<span style="margin-left:8px">Đồng bộ giao diện lên tài khoản</span></span></button>' : '') +
      '</div>' +
    '</div>';
  }

  function openPlayer(movie, servers, serverIndex, episodeIndex, resumeTime, triedServersSet) {
    const triedServerIndices = (triedServersSet instanceof Set) ? new Set(triedServersSet) : new Set();
    triedServerIndices.add(serverIndex);
    const srv = servers[serverIndex] || { server_data: [] };
    const ep = srv.server_data[episodeIndex];
    if (!ep || !ep.link_m3u8) {
      if (Array.isArray(servers) && servers.length > 1) {
        for (let i = 0; i < servers.length; i++) {
          if (triedServerIndices.has(i)) continue;
          const altData = (servers[i] && Array.isArray(servers[i].server_data)) ? servers[i].server_data : [];
          if (!altData.length) continue;
          const altEpIdx = Math.max(0, Math.min(episodeIndex, altData.length - 1));
          if (altData[altEpIdx] && altData[altEpIdx].link_m3u8) {
            state.selectedServerIdx = i;
            toast('Máy chủ hiện tại bận, đang tự động chuyển sang máy chủ dự phòng...');
            openPlayer(movie, servers, i, altEpIdx, resumeTime, triedServerIndices);
            return;
          }
        }
      }
      toast('Tập này chưa có luồng HLS');
      return;
    }

    if (state.player && typeof state.player.destroy === 'function') {
      state.player.destroy();
    }

    const root = document.getElementById('playerRoot');
    const rawUrl = ep.link_m3u8.trim();
    const prefSub = state.prefs.defaultSubLang || 'vi';
    const cleanUrl = buildTvPlaybackUrl(rawUrl, prefSub);

    let hls = null;
    let markers = [];
    const skippedIds = new Set();
    let lastSave = -999;
    let hudHidden = false;
    let hudTimer = null;
    let osdTimer = null;
    let drawerOpen = false;
    let aspectOpen = false;
    let activeSkipObj = null;
    let resumeApplied = false;
    let levels = [];
    let currentLevel = -1;
    const speeds = [0.75, 1, 1.25, 1.5, 2];
    let speedIdx = 1;
    const aspects = [
      ['fit', 'Gốc', ''],
      ['fill', 'Tràn viền', 'aspect-fill'],
      ['stretch', 'Kéo đầy', 'aspect-stretch'],
      ['16x9', '16:9', 'aspect-16x9'],
      ['21x9', '21:9', 'aspect-21x9'],
      ['4x3', '4:3', 'aspect-4x3'],
      ['free', 'Tự do', '']
    ];
    let aspectZoom = Number(state.prefs.aspectZoom) || 100;
    let aspectScaleX = Number(state.prefs.aspectScaleX) || 100;
    let aspectScaleY = Number(state.prefs.aspectScaleY) || 100;
    let aspectMode = state.prefs.aspectMode || 'fit';

    function aspectSummary() {
      if (aspectMode === 'free' || aspectZoom !== 100 || aspectScaleX !== 100 || aspectScaleY !== 100) {
        if (aspectScaleX !== 100 || aspectScaleY !== 100) return 'Tự do ' + aspectZoom + '%';
        return 'Tự do ' + aspectZoom + '%';
      }
      const found = aspects.find((a) => a[0] === aspectMode);
      return found ? found[1] : 'Gốc';
    }

    document.body.classList.add('is-playing');
    stopSeasonalParticles();

    root.innerHTML = '<div id="playerOverlay" class="player-overlay">' +
      '<div id="playerStage" class="player-stage">' +
        '<video id="videoEl" autoplay playsinline></video>' +
        '<div id="seekOsd" class="seek-osd hidden"></div>' +
        '<button id="btnSkipMarker" class="skip-floating tv-focus hidden" data-focus-key="player:skip" tabindex="-1"><span>Bỏ qua mở đầu</span>' + svgIcon('forward', 18) + '</button>' +
      '</div>' +
      '<div class="player-hud-top">' +
        '<div style="min-width:0">' +
          '<div style="font-weight:800;font-size:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(getDisplayTitles(movie).primary || movie.name) + ' — ' + esc(ep.name) + '</div>' +
          '<div id="playerSourceLbl" style="font-size:15px;color:#a8b0c4;margin-top:3px">Nguồn: Chuẩn (clean-m3u8)</div>' +
        '</div>' +
        '<div class="player-btn-group">' +
          '<button class="tb-btn tv-focus" id="btnPlayerDrawer" data-focus-key="player:drawer" tabindex="-1">' + svgIcon('list', 18) + '<span>Tập & Nguồn</span></button>' +
          '<button class="tb-btn tv-focus" id="btnPlayerClose" data-focus-key="player:close" tabindex="-1">' + svgIcon('close', 18) + '<span>Đóng</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="player-hud-bottom">' +
        '<div style="display:flex;justify-content:space-between;font-size:15px;font-weight:700;margin-bottom:4px">' +
          '<span id="lblCurTime">00:00</span>' +
          '<span id="lblDurTime">00:00</span>' +
        '</div>' +
        '<div id="playerScrubber" class="player-scrubber tv-focus" data-focus-key="player:scrub" tabindex="-1">' +
          '<div id="scrubBuf" class="player-scrubber-buf" style="width:0%"></div>' +
          '<div id="scrubFill" class="player-scrubber-fill" style="width:0%"></div>' +
          '<div id="scrubMarkers"></div>' +
        '</div>' +
        '<div id="tvCaptionTools" style="display:none;justify-content:flex-end;align-items:center;gap:10px;margin:8px 0">' +
          '<span id="tvCaptionTime" aria-live="polite"></span>' +
          '<button class="tb-btn tv-focus" data-focus-key="player:earlier" tabindex="-1">−0.5 s</button>' +
          '<button class="tb-btn tv-focus" data-focus-key="player:zero" tabindex="-1">' + tr('Đặt lại','Reset') + '</button>' +
          '<button class="tb-btn tv-focus" data-focus-key="player:later" tabindex="-1">+0.5 s</button>' +
        '</div>' +
        '<div class="player-btn-row">' +
          '<div class="player-btn-group">' +
            '<button class="tb-btn tv-focus" id="btnPlayPause" data-focus-key="player:play" tabindex="-1">' + svgIcon('pause', 18) + '<span>Tạm dừng</span></button>' +
            '<button class="tb-btn tv-focus" id="btnSeekBack" data-focus-key="player:rew" tabindex="-1">' + svgIcon('rew', 18) + '<span>-15s</span></button>' +
            '<button class="tb-btn tv-focus" id="btnSeekFwd" data-focus-key="player:ff" tabindex="-1">' + svgIcon('ff', 18) + '<span>+15s</span></button>' +
            '<button class="tb-btn tv-focus" id="btnPrevEp" data-focus-key="player:prev" tabindex="-1"' + (episodeIndex <= 0 ? ' disabled style="opacity:0.4"' : '') + '>' + svgIcon('prev', 18) + '<span>Tập trước</span></button>' +
            '<button class="tb-btn tv-focus" id="btnNextEp" data-focus-key="player:next" tabindex="-1"' + (episodeIndex + 1 >= srv.server_data.length ? ' disabled style="opacity:0.4"' : '') + '>' + svgIcon('next', 18) + '<span>Tập sau</span></button>' +
          '</div>' +
          '<div class="player-btn-group">' +
            '<button class="tb-btn tv-focus hidden" id="btnPlayerSub" style="display:none" data-focus-key="player:sub" tabindex="-1">Phụ đề: Tự động</button>' +
            '<button class="tb-btn tv-focus" id="btnPlayerQuality" data-focus-key="player:quality" tabindex="-1">Chất lượng: Tự động</button>' +
            '<button class="tb-btn tv-focus" id="btnPlayerSpeed" data-focus-key="player:speed" tabindex="-1">Tốc độ: 1x</button>' +
            '<button class="tb-btn tv-focus" id="btnPlayerAspect" data-focus-key="player:aspect" tabindex="-1">Tỉ lệ: ' + esc(aspectSummary()) + '</button>' +
            '<button class="tb-btn tv-focus" id="btnPlayerVolBoost" data-focus-key="player:volboost" tabindex="-1">Âm: ' + (state.prefs.volBoost || 100) + '%</button>' +
            '<button class="tb-btn tv-focus" id="btnFailover" data-focus-key="player:failover" tabindex="-1">Đổi nguồn</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="playerDrawer" class="player-drawer hidden"></div>' +
      '<div id="playerAspectModal" class="player-aspect-backdrop hidden"></div>' +
    '</div>';

    const overlay = document.getElementById('playerOverlay');
    const video = document.getElementById('videoEl');
    const stage = document.getElementById('playerStage');
    const skipBtn = document.getElementById('btnSkipMarker');
    const drawer = document.getElementById('playerDrawer');
    const aspectModal = document.getElementById('playerAspectModal');
    const osd = document.getElementById('seekOsd');

    function captionTiming(video) {
        const originals = new WeakMap(), seen = new WeakMap();
        let delay = 0;
        function refresh(force) {
            if (!video.textTracks || (!delay && !force)) return;
            for (const track of Array.from(video.textTracks)) {
                if (!['captions','subtitles'].includes(track.kind) || !track.cues) continue;
                const cues = track.cues, previous = seen.get(track);
                if (!force && previous && previous.size === cues.length &&
                    previous.first === cues[0] && previous.last === cues[cues.length-1] && previous.delay === delay) continue;
                // The live cue list can re-sort while editing a cue. Snapshot it first.
                for (const cue of Array.from(cues)) {
                    if (!originals.has(cue)) originals.set(cue,[cue.startTime,cue.endTime]);
                    const [start, end] = originals.get(cue);
                    const a = Math.max(0,start + delay), b = Math.max(a + .001,end + delay);
                    try {
                        if (a >= cue.endTime) { cue.endTime = b; cue.startTime = a; }
                        else { cue.startTime = a; cue.endTime = b; }
                    } catch (_) {}
                }
                seen.set(track,{size:cues.length,first:cues[0],last:cues[cues.length-1],delay});
            }
        }
        video.addEventListener('timeupdate',()=>refresh(false));
        video.addEventListener('seeked',()=>refresh(true));
        return {
            setOffset(value) {
                delay = Math.round(Math.min(10,Math.max(-10,Number(value)||0))*10)/10;
                refresh(true);
            },
            getOffset:()=>delay,
            refresh:()=>refresh(false)
        };
    }
    const timing = captionTiming(video);
    const tools = document.getElementById('tvCaptionTools');
    function adjustCaption(step) {
      timing.setOffset(step===0 ? 0 : timing.getOffset()+step);
      const seconds=timing.getOffset();
      document.getElementById('tvCaptionTime').textContent =
        tr('Độ trễ phụ đề ','Subtitle delay ') + (seconds>0 ? '+' : '') + seconds.toFixed(1)+' s';
    }
    adjustCaption(0);
    tools.querySelectorAll('button').forEach((button,i)=>{
      button.onclick=()=>{adjustCaption([-.5,0,.5][i]);showHud(true)};
    });

    function applyTvSubStyleAndCues() {
      const sc = Math.max(60, Math.min(200, Number(state.prefs.subScale) || 100));
      const col = state.prefs.subColor || '#ffffff';
      const st = state.prefs.subStyle || 'outline';
      const wt = Number(state.prefs.subWeight) === 400 ? '400' : '700';
      const pos = state.prefs.subPos || 'mid';
      const fontFam = String(state.prefs.subFont || '').replace(/["';{}]/g, '').trim();
      if (fontFam) ensureTvSubFontLoaded(fontFam);
      const fontCssVal = fontFam ? ('"' + fontFam + '", sans-serif') : '';
      const bgVal = st === 'box85' ? 'rgba(0,0,0,0.85)' : (st === 'box55' ? 'rgba(0,0,0,0.55)' : 'transparent');
      const shVal = st === 'outline'
        ? '0 0 4px #000, 0 1px 3px #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
        : '0 2px 6px rgba(0,0,0,0.95)';
      stage.style.setProperty('--mf-tv-sub-scale', String(sc / 100));
      stage.style.setProperty('--mf-tv-sub-color', col);
      stage.style.setProperty('--mf-tv-sub-bg', bgVal);
      stage.style.setProperty('--mf-tv-sub-shadow', shVal);
      stage.style.setProperty('--mf-tv-sub-weight', wt);
      stage.style.setProperty('--mf-tv-sub-font', fontCssVal || 'inherit');
      let cueStyleEl = document.getElementById('mfTvCueFontStyle');
      if (fontCssVal) {
        if (!cueStyleEl) {
          cueStyleEl = document.createElement('style');
          cueStyleEl.id = 'mfTvCueFontStyle';
          document.head.appendChild(cueStyleEl);
        }
        cueStyleEl.textContent = '.player-stage video::cue { font-family: ' + fontCssVal + ' !important; }';
      } else if (cueStyleEl) {
        cueStyleEl.textContent = '';
      }
      try {
        const cueLine = pos === 'low' ? -1 : (pos === 'high' ? -4 : -2);
        if (video && video.textTracks) {
          for (let i = 0; i < video.textTracks.length; i++) {
            const tt = video.textTracks[i];
            if (tt && tt.cues) {
              for (let j = 0; j < tt.cues.length; j++) { try { tt.cues[j].line = cueLine; } catch (e) {} }
            }
            if (tt && !tt._mfTvLineHook) {
              tt._mfTvLineHook = true;
              tt.addEventListener('cuechange', () => {
                const lp = state.prefs.subPos === 'low' ? -1 : (state.prefs.subPos === 'high' ? -4 : -2);
                if (tt.cues) for (let k = 0; k < tt.cues.length; k++) { try { tt.cues[k].line = lp; } catch (e) {} }
              });
            }
          }
        }
      } catch (e) {}
    }

    let tvAudioCtx = null;
    let tvAudioChain = null;
    function applyTvVolBoost() {
      const pct = Math.max(100, Math.min(300, Number(state.prefs.volBoost) || 100));
      const vBtn = document.getElementById('btnPlayerVolBoost');
      if (vBtn) vBtn.textContent = 'Âm: ' + pct + '%';
      const factor = pct / 100;
      if (!tvAudioChain) {
        if (factor <= 1.001) return;
        const sUrl = video.currentSrc || video.src || '';
        let sameOrig = true;
        try {
          if (sUrl && !sUrl.startsWith('/') && !sUrl.startsWith('blob:')) {
            sameOrig = new URL(sUrl, window.location.origin).origin === window.location.origin;
          }
        } catch (e) { sameOrig = false; }
        if (!sameOrig) return;
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          tvAudioCtx = new AC();
          if (tvAudioCtx.state === 'suspended') tvAudioCtx.resume().catch(() => {});
          const src = tvAudioCtx.createMediaElementSource(video);
          const gainNode = tvAudioCtx.createGain();
          const comp = tvAudioCtx.createDynamicsCompressor();
          comp.threshold.value = -6;
          comp.knee.value = 12;
          comp.ratio.value = 12;
          comp.attack.value = 0.003;
          comp.release.value = 0.15;
          gainNode.gain.value = factor;
          src.connect(gainNode);
          gainNode.connect(comp);
          comp.connect(tvAudioCtx.destination);
          tvAudioChain = { gainNode, comp };
        } catch (e) {}
      } else {
        if (tvAudioCtx && tvAudioCtx.state === 'suspended') tvAudioCtx.resume().catch(() => {});
        tvAudioChain.gainNode.gain.value = factor;
      }
    }
    applyTvSubStyleAndCues();

    function applyPlayerAspect() {
      const entry = aspects.find((a) => a[0] === aspectMode) || aspects[0];
      stage.className = 'player-stage ' + entry[2];
      const effX = (Math.max(50, Math.min(200, aspectZoom)) / 100) * (Math.max(50, Math.min(200, aspectScaleX)) / 100);
      const effY = (Math.max(50, Math.min(200, aspectZoom)) / 100) * (Math.max(50, Math.min(200, aspectScaleY)) / 100);
      video.style.transformOrigin = 'center center';
      video.style.transform = (Math.abs(effX - 1) > 0.001 || Math.abs(effY - 1) > 0.001)
        ? ('scale(' + effX.toFixed(4) + ',' + effY.toFixed(4) + ')')
        : '';
      const btn = document.getElementById('btnPlayerAspect');
      if (btn) btn.textContent = 'Tỉ lệ: ' + aspectSummary();
      state.prefs.aspectMode = aspectMode;
      state.prefs.aspectZoom = aspectZoom;
      state.prefs.aspectScaleX = aspectScaleX;
      state.prefs.aspectScaleY = aspectScaleY;
      localStorage.setItem('mf.prefs', JSON.stringify(state.prefs));
    }
    applyPlayerAspect();

    function showHud(autoHide) {
      hudHidden = false;
      overlay.classList.remove('hud-hidden');
      clearTimeout(hudTimer);
      if (autoHide !== false && !video.paused && !drawerOpen && !aspectOpen) {
        hudTimer = setTimeout(() => {
          hudHidden = true;
          overlay.classList.add('hud-hidden');
        }, 4200);
      }
    }

    function showOsd(text) {
      osd.textContent = text;
      osd.classList.remove('hidden');
      clearTimeout(osdTimer);
      osdTimer = setTimeout(() => osd.classList.add('hidden'), 1200);
    }

    function seekBy(delta) {
      const dur = video.duration || 0;
      const target = Math.max(0, Math.min(dur || Infinity, (video.currentTime || 0) + delta));
      video.currentTime = target;
      showOsd((delta > 0 ? '+' : '') + delta + 's (' + formatTime(target) + ')');
      showHud(true);
    }

    function saveProgress(force) {
      const t = video.currentTime || 0;
      const dur = video.duration || 0;
      if (!force && (t <= 5 || Math.abs(t - lastSave) < 12)) return;
      if (t <= 3) return;
      lastSave = t;
      const entry = {
        slug: movie.slug,
        name: movie.name,
        poster: movie.poster_url || movie.thumb_url,
        episodeIndex,
        episodeName: ep.name,
        currentTime: t,
        duration: dur
      };
      state.history = [entry].concat(state.history.filter((x) => x.slug !== movie.slug)).slice(0, 40);
      localStorage.setItem('mf.history', JSON.stringify(state.history));
      if (state.token) {
        api('/api/user/history', { method: 'POST', json: entry }).catch(() => {});
      }
    }

    function renderMarkersOnScrubber() {
      const box = document.getElementById('scrubMarkers');
      const dur = video.duration || 0;
      if (!box || !dur || !markers.length) return;
      box.style.pointerEvents = 'none';
      box.innerHTML = markers.map((mk) => {
        const startPct = Math.max(0, Math.min(100, (mk.start / dur) * 100));
        const end = mk.openEnd ? dur : Math.min(dur, mk.end);
        const widthPct = Math.max(0.6, ((end - mk.start) / dur) * 100);
        return '<div class="player-marker-tick" style="left:' + startPct + '%;width:' + widthPct + '%;pointer-events:none"></div>';
      }).join('');
    }

    function updateQualityButton() {
      const btn = document.getElementById('btnPlayerQuality');
      if (!btn) return;
      if (!levels.length) {
        btn.textContent = 'Chất lượng: Tự động';
        return;
      }
      if (currentLevel < 0 || !levels[currentLevel]) {
        btn.textContent = 'Chất lượng: Tự động';
      } else {
        const h = levels[currentLevel].height;
        btn.textContent = 'Chất lượng: ' + (h ? h + 'p' : 'Mức ' + (currentLevel + 1));
      }
    }

    function hasSubtitleTrack(list) {
      return Array.isArray(list) && list.length > 0;
    }

    function updateSubButtonVisibility(tracksList) {
      const btnSub = document.getElementById('btnPlayerSub');
      if (!btnSub) return false;
      const show = hasSubtitleTrack(tracksList);
      tools.style.display = show ? 'flex' : 'none';
      timing.refresh();
      btnSub.classList.toggle('hidden', !show);
      btnSub.style.display = show ? 'inline-flex' : 'none';
      if (!show && document.activeElement === btnSub) {
        focusByKey('player:quality') || focusByKey('player:play');
      }
      return show;
    }

    function getNativeVideoSubTracks() {
      const out = [];
      if (!video || !video.textTracks) return out;
      for (let i = 0; i < video.textTracks.length; i++) {
        const tt = video.textTracks[i];
        if (tt.kind !== 'subtitles' && tt.kind !== 'captions') continue;
        out.push({ tt, lang: tt.language || '', name: tt.label || tt.language || ('Sub ' + (out.length + 1)) });
      }
      return out;
    }

    let autoFailoverTriggered = false;
    function tryTvAutoFailover() {
      if (autoFailoverTriggered || !Array.isArray(servers) || servers.length <= 1) return false;
      triedServerIndices.add(serverIndex);
      let nextIdx = -1;
      for (let i = 0; i < servers.length; i++) {
        if (triedServerIndices.has(i)) continue;
        const sData = (servers[i] && Array.isArray(servers[i].server_data)) ? servers[i].server_data : [];
        if (sData.length > 0) {
          nextIdx = i;
          break;
        }
      }
      if (nextIdx < 0) return false;
      const nextData = servers[nextIdx].server_data || [];
      const normEpName = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const parseEpNum = (s) => {
        const str = String(s || '').trim();
        if (/\b(ova|special|sp)\b/i.test(str) && !/\b(?:tập|tap|ep|episode)\s*[1-9]/i.test(str)) return null;
        const m = str.match(/(\d+)/);
        return m ? parseInt(m[1], 10) : null;
      };
      let targetEpIdx = Math.max(0, Math.min(episodeIndex, nextData.length - 1));
      if (ep && ep.name) {
        const curNorm = normEpName(ep.name);
        const exactIdx = nextData.findIndex((x) => normEpName(x && x.name) === curNorm);
        if (exactIdx >= 0) {
          targetEpIdx = exactIdx;
        } else {
          const curNum = parseEpNum(ep.name);
          if (curNum !== null) {
            const numIdx = nextData.findIndex((x) => parseEpNum(x && x.name) === curNum);
            if (numIdx >= 0) targetEpIdx = numIdx;
          }
        }
      }
      const curPos = (video && video.currentTime > 0) ? Math.floor(video.currentTime) : (resumeTime || 0);
      autoFailoverTriggered = true;
      triedServerIndices.add(nextIdx);
      state.selectedServerIdx = nextIdx;
      toast('Máy chủ hiện tại bận, đang tự động chuyển sang máy chủ dự phòng...');
      closePlayer();
      openPlayer(movie, servers, nextIdx, targetEpIdx, curPos, triedServerIndices);
      return true;
    }

    function attachStream(srcUrl, label) {
      const lbl = document.getElementById('playerSourceLbl');
      if (lbl) lbl.textContent = 'Nguồn: ' + label;
      if (hls) { hls.destroy(); hls = null; }
      if (tvAudioCtx && typeof tvAudioCtx.close === 'function') { try { tvAudioCtx.close(); } catch (e) {} }
      tvAudioCtx = null;
      tvAudioChain = null;
      levels = [];
      currentLevel = -1;
      updateQualityButton();
      updateSubButtonVisibility([]);
      video.onerror = () => {
        if (hls && !hls._mfExhausted) return;
        if (!tryTvAutoFailover()) {
          toast('Không thể phát luồng hiện tại, thử chọn server khác');
        }
      };

      if (window.Hls && window.Hls.isSupported()) {
        hls = new window.Hls({
          enableWorker: true, startFragPrefetch: true,
          subtitleDisplay: true,
          maxBufferLength: 24,
          maxMaxBufferLength: 45,
          backBufferLength: 10
        });
        hls.loadSource(srcUrl);
        hls.attachMedia(video);
        hls.on(window.Hls.Events.MANIFEST_PARSED, (_, data) => {
          levels = (data && data.levels) ? data.levels : (hls.levels || []);
          updateQualityButton();
          updateSubButtonVisibility(hls.subtitleTracks || []);
        });
        hls.on(window.Hls.Events.SUBTITLE_TRACKS_UPDATED, () => {
          const tracks = hls.subtitleTracks || [];
          const defSub = (state.prefs.defaultSubLang || 'vi').toLowerCase();
          const btnSub = document.getElementById('btnPlayerSub');
          const showSubBtn = updateSubButtonVisibility(tracks);
          if (defSub === 'off') {
            hls.subtitleTrack = -1;
            if (showSubBtn && btnSub) btnSub.textContent = tr('Phụ đề: Tắt', 'Sub: Off');
            return;
          }
          const re = defSub === 'en' ? /\b(en|eng|english)\b/i : /vi|vie|viet/i;
          let matchIdx = tracks.findIndex((t) => re.test((t.lang || '') + ' ' + (t.name || '')));
          if (matchIdx < 0) matchIdx = tracks.findIndex((t) => /vi|vie|viet/i.test((t.lang || '') + ' ' + (t.name || '')));
          if (matchIdx >= 0) hls.subtitleTrack = matchIdx;
          else if (tracks.length > 0 && hls.subtitleTrack < 0) hls.subtitleTrack = 0;
          if (showSubBtn && btnSub && tracks.length > 0) {
            const cur = tracks[hls.subtitleTrack];
            btnSub.textContent = tr('Phụ đề: ', 'Sub: ') + (cur ? (cur.name || cur.lang || 'VI') : tr('Tắt', 'Off'));
          }
        });
        hls.on(window.Hls.Events.ERROR, (_, data) => {
          if (data && data.fatal) {
            const isVs = rawUrl.indexOf('/api/hls-master/') !== -1 || rawUrl.indexOf('/api/raw-hls/') !== -1;
            const isBackendVirtual = rawUrl.indexOf('/api/ani-master/') !== -1 || rawUrl.indexOf('/api/hls-src/') !== -1;
            const fbUrl = isVs ? (cleanUrl + '&ap=1') : rawUrl;
            if (!isBackendVirtual && srcUrl !== fbUrl) {
              attachStream(fbUrl, isVs ? 'Dự phòng (proxy)' : 'Dự phòng (gốc)');
            } else {
              if (hls) hls._mfExhausted = true;
              if (tryTvAutoFailover()) return;
              if (!isVs && !isBackendVirtual && video.canPlayType('application/vnd.apple.mpegurl')) {
                if (hls) { hls.destroy(); hls = null; }
      if (tvAudioCtx && typeof tvAudioCtx.close === 'function') { try { tvAudioCtx.close(); } catch (e) {} }
      tvAudioCtx = null;
      tvAudioChain = null;
                video.src = rawUrl;
              } else {
                toast('Không thể phát luồng hiện tại, thử chọn server khác');
              }
            }
          }
        });
      } else {
        video.src = srcUrl;
        const syncNativeSubs = () => {
          const nTracks = getNativeVideoSubTracks();
          const showSubBtn = updateSubButtonVisibility(nTracks);
          const btnSub = document.getElementById('btnPlayerSub');
          if (showSubBtn && btnSub) {
            const act = nTracks.find((x) => x.tt.mode === 'showing');
            btnSub.textContent = tr('Phụ đề: ', 'Sub: ') + (act ? act.name : tr('Tắt', 'Off'));
          }
        };
        if (video.textTracks && !video.textTracks._mfTvBound) {
          video.textTracks._mfTvBound = true;
          video.textTracks.addEventListener('addtrack', syncNativeSubs);
          video.textTracks.addEventListener('change', syncNativeSubs);
        }
        video.addEventListener('loadedmetadata', syncNativeSubs);
      }
    }

    attachStream(cleanUrl, 'Chuẩn (clean-m3u8)');

    const epDigits = (ep.slug || String(episodeIndex + 1)).replace(/\D+/g, '') || '1';
    const titleHint = movie.origin_name || movie.name || '';
    api('/api/ads/' + encodeURIComponent(movie.slug) + '/' + encodeURIComponent(epDigits) + '?title=' + encodeURIComponent(titleHint))
      .then((r) => {
        markers = r.markers || [];
        renderMarkersOnScrubber();
        evaluateSkipMarkers(false);
      })
      .catch(() => {});

    function renderDrawer() {
      const curSrv = servers[serverIndex] || { server_data: [] };
      drawer.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
        '<strong style="font-size:22px">Chọn tập & Nguồn</strong>' +
        '<button class="tb-btn tv-focus" id="btnCloseDrawer" data-focus-key="drawer:close" tabindex="-1">' + svgIcon('close', 18) + '<span>Đóng</span></button>' +
      '</div>' +
      '<div class="chips-row" style="margin-bottom:12px">' +
        servers.map((s, idx) => '<button class="chip tv-focus ' + (idx === serverIndex ? 'active' : '') + '" data-dsrv="' + idx + '" data-focus-key="dsrv:' + idx + '" tabindex="-1">' + esc(s.server_name) + '</button>').join('') +
      '</div>' +
      '<div class="player-drawer-body">' +
        '<div class="ep-grid">' +
          (curSrv.server_data || []).map((item, idx) => '<button class="ep-btn tv-focus ' + (idx === episodeIndex ? 'active' : '') + '" data-dep="' + idx + '" data-focus-key="dep:' + idx + '" tabindex="-1">' + esc(item.name) + '</button>').join('') +
        '</div>' +
      '</div>';

      document.getElementById('btnCloseDrawer').onclick = () => {
        drawerOpen = false;
        drawer.classList.add('hidden');
        showHud(true);
        focusByKey('player:drawer');
      };
      drawer.querySelectorAll('[data-dsrv]').forEach((el) => {
        el.onclick = () => {
          const newSrv = parseInt(el.getAttribute('data-dsrv'), 10) || 0;
          closePlayer();
          openPlayer(movie, servers, newSrv, 0, 0);
        };
      });
      drawer.querySelectorAll('[data-dep]').forEach((el) => {
        el.onclick = () => {
          const newEp = parseInt(el.getAttribute('data-dep'), 10) || 0;
          closePlayer();
          openPlayer(movie, servers, serverIndex, newEp, 0);
        };
      });
    }

    function openDrawer() {
      drawerOpen = true;
      drawer.classList.remove('hidden');
      renderDrawer();
      focusByKey('dep:' + episodeIndex) || focusByKey('drawer:close');
    }

    function closePlayer() {
      clearTimeout(hudTimer);
      clearTimeout(osdTimer);
      window.removeEventListener('mouseup', finishTvScrub);
      saveProgress(true);
      if (hls) { hls.destroy(); hls = null; }
      if (tvAudioCtx && typeof tvAudioCtx.close === 'function') { try { tvAudioCtx.close(); } catch (e) {} }
      tvAudioCtx = null;
      tvAudioChain = null;
      video.pause();
      video.removeAttribute('src');
      root.innerHTML = '';
      state.player = null;
      document.body.classList.remove('is-playing');
      syncSeasonalEffects();
      if (state.detailSlug) render();
      else focusByKey(state.lastFocusKey) || focusFirstInMain();
    }

    function togglePlayPause() {
      if (video.paused) {
        video.play().catch(() => {});
        showOsd('Phát');
      } else {
        video.pause();
        showOsd('Tạm dừng');
      }
      showHud(true);
    }

    document.getElementById('btnPlayPause').onclick = togglePlayPause;
    document.getElementById('btnSeekBack').onclick = () => seekBy(-15);
    document.getElementById('btnSeekFwd').onclick = () => seekBy(15);
    document.getElementById('btnPlayerClose').onclick = closePlayer;
    document.getElementById('btnPlayerDrawer').onclick = openDrawer;
    document.getElementById('btnPrevEp').onclick = () => {
      if (episodeIndex > 0) { closePlayer(); openPlayer(movie, servers, serverIndex, episodeIndex - 1, 0); }
    };
    document.getElementById('btnNextEp').onclick = () => {
      if (episodeIndex + 1 < srv.server_data.length) { closePlayer(); openPlayer(movie, servers, serverIndex, episodeIndex + 1, 0); }
    };
    function renderAspectModal(focusKey) {
      aspectModal.innerHTML = '<div class="player-aspect-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
          '<strong style="font-size:22px">Tỉ lệ &amp; Khung hình tự do</strong>' +
          '<button class="tb-btn tv-focus" id="btnCloseAspectModal" data-focus-key="asp:close" tabindex="-1" style="margin:0">' + svgIcon('close', 18) + '</button>' +
        '</div>' +
        '<div class="chips-row" style="margin:0 0 14px;flex-wrap:wrap">' +
          aspects.map((a) => '<button class="chip tv-focus ' + (aspectMode === a[0] ? 'active' : '') + '" data-asp-mode="' + a[0] + '" data-focus-key="asp:' + a[0] + '" tabindex="-1">' + esc(a[1]) + '</button>').join('') +
        '</div>' +
        '<div class="aspect-step-row"><span>Phóng to chung (Zoom)</span><div class="aspect-step-ctrls">' +
          '<button class="tb-btn tv-focus" data-asp-k="zoom" data-asp-d="-5" data-focus-key="asp:zm" tabindex="-1" style="margin:0">-5%</button>' +
          '<span class="aspect-step-val">' + aspectZoom + '%</span>' +
          '<button class="tb-btn tv-focus" data-asp-k="zoom" data-asp-d="5" data-focus-key="asp:zp" tabindex="-1" style="margin:0">+5%</button>' +
        '</div></div>' +
        '<div class="aspect-step-row"><span>Kéo ngang (Rộng X)</span><div class="aspect-step-ctrls">' +
          '<button class="tb-btn tv-focus" data-asp-k="scaleX" data-asp-d="-5" data-focus-key="asp:xm" tabindex="-1" style="margin:0">-5%</button>' +
          '<span class="aspect-step-val">' + aspectScaleX + '%</span>' +
          '<button class="tb-btn tv-focus" data-asp-k="scaleX" data-asp-d="5" data-focus-key="asp:xp" tabindex="-1" style="margin:0">+5%</button>' +
        '</div></div>' +
        '<div class="aspect-step-row"><span>Kéo dọc (Cao Y)</span><div class="aspect-step-ctrls">' +
          '<button class="tb-btn tv-focus" data-asp-k="scaleY" data-asp-d="-5" data-focus-key="asp:ym" tabindex="-1" style="margin:0">-5%</button>' +
          '<span class="aspect-step-val">' + aspectScaleY + '%</span>' +
          '<button class="tb-btn tv-focus" data-asp-k="scaleY" data-asp-d="5" data-focus-key="asp:yp" tabindex="-1" style="margin:0">+5%</button>' +
        '</div></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:12px;margin-top:14px">' +
          '<button class="btn-glass tv-focus" id="btnAspReset" data-focus-key="asp:reset" tabindex="-1">Đặt lại 100%</button>' +
          '<button class="btn-accent tv-focus" id="btnAspDone" data-focus-key="asp:done" tabindex="-1" style="margin:0">Xong</button>' +
        '</div>' +
      '</div>';
      const closeAsp = () => {
        aspectOpen = false;
        aspectModal.classList.add('hidden');
        aspectModal.innerHTML = '';
        showHud(true);
        focusByKey('player:aspect');
      };
      aspectModal.onclick = (e) => { if (e.target === aspectModal) closeAsp(); };
      document.getElementById('btnCloseAspectModal').onclick = closeAsp;
      document.getElementById('btnAspDone').onclick = closeAsp;
      document.getElementById('btnAspReset').onclick = () => {
        aspectMode = 'fit'; aspectZoom = 100; aspectScaleX = 100; aspectScaleY = 100;
        applyPlayerAspect();
        renderAspectModal('asp:reset');
      };
      aspectModal.querySelectorAll('[data-asp-mode]').forEach((b) => {
        b.onclick = () => {
          aspectMode = b.getAttribute('data-asp-mode') || 'fit';
          if (aspectMode === 'fit' || aspectMode === 'fill' || aspectMode === 'stretch') {
            aspectZoom = 100; aspectScaleX = 100; aspectScaleY = 100;
          }
          applyPlayerAspect();
          renderAspectModal('asp:' + aspectMode);
        };
      });
      aspectModal.querySelectorAll('[data-asp-k]').forEach((b) => {
        b.onclick = () => {
          const k = b.getAttribute('data-asp-k');
          const d = parseInt(b.getAttribute('data-asp-d') || '0', 10);
          if (k === 'zoom') aspectZoom = Math.max(50, Math.min(200, aspectZoom + d));
          if (k === 'scaleX') aspectScaleX = Math.max(50, Math.min(200, aspectScaleX + d));
          if (k === 'scaleY') aspectScaleY = Math.max(50, Math.min(200, aspectScaleY + d));
          if (aspectMode === 'fit') aspectMode = 'free';
          applyPlayerAspect();
          renderAspectModal(b.getAttribute('data-focus-key'));
        };
      });
      focusByKey(focusKey || ('asp:' + aspectMode));
    }

    document.getElementById('btnPlayerAspect').onclick = () => {
      aspectOpen = true;
      drawerOpen = false;
      drawer.classList.add('hidden');
      aspectModal.classList.remove('hidden');
      showHud(false);
      renderAspectModal();
    };
    const btnVolBoost = document.getElementById('btnPlayerVolBoost');
    if (btnVolBoost) btnVolBoost.onclick = () => {
      const steps = [100, 125, 150, 200, 250, 300];
      const cur = Number(state.prefs.volBoost) || 100;
      const idx = steps.indexOf(cur);
      const next = steps[(idx >= 0 ? idx + 1 : 0) % steps.length];
      state.prefs.volBoost = next;
      savePrefs();
      applyTvVolBoost();
      toast('Âm lượng: ' + next + '%');
      showHud(true);
    };
    document.getElementById('btnPlayerSpeed').onclick = () => {
      speedIdx = (speedIdx + 1) % speeds.length;
      video.playbackRate = speeds[speedIdx];
      document.getElementById('btnPlayerSpeed').textContent = 'Tốc độ: ' + speeds[speedIdx] + 'x';
      showHud(true);
    };
    document.getElementById('btnPlayerSub').onclick = () => {
      if (!hls) {
        const nTracks = getNativeVideoSubTracks();
        if (!hasSubtitleTrack(nTracks)) return;
        const curIdx = nTracks.findIndex((x) => x.tt.mode === 'showing');
        let nextIdx = curIdx + 1;
        if (nextIdx >= nTracks.length) nextIdx = -1;
        nTracks.forEach((x, i) => { x.tt.mode = (i === nextIdx) ? 'showing' : 'disabled'; });
        const lbl = nextIdx >= 0 ? nTracks[nextIdx].name : tr('Tắt', 'Off');
        document.getElementById('btnPlayerSub').textContent = tr('Phụ đề: ', 'Sub: ') + lbl;
        showHud(true);
        return;
      }
      const tracks = hls.subtitleTracks || [];
      if (!hasSubtitleTrack(tracks)) return;
      let nextIdx = hls.subtitleTrack + 1;
      if (nextIdx >= tracks.length) nextIdx = -1;
      hls.subtitleTrack = nextIdx;
      hls.subtitleDisplay = nextIdx >= 0;
          if (video && video.textTracks) {
            const idx = hls.subtitleTrack;
            const trk = (idx >= 0 && hls.subtitleTracks) ? hls.subtitleTracks[idx] : null;
            const aL = trk ? String(trk.lang || '').toLowerCase() : '';
            const aN = trk ? String(trk.name || '').toLowerCase() : '';
            for (let i = 0; i < video.textTracks.length; i++) {
              const tt = video.textTracks[i];
              if (tt.kind !== 'subtitles' && tt.kind !== 'captions') continue;
              if (idx < 0) { tt.mode = 'disabled'; continue; }
              const tL = String(tt.language || '').toLowerCase();
              const tN = String(tt.label || '').toLowerCase();
              tt.mode = ((tL && aL && (tL === aL || tL.indexOf(aL.slice(0, 2)) === 0)) || (tN && aN && tN === aN) || video.textTracks.length === 1) ? 'showing' : 'hidden';
            }
          }
      const lbl = nextIdx >= 0 ? (tracks[nextIdx].name || tracks[nextIdx].lang || 'Sub') : tr('Tắt', 'Off');
      document.getElementById('btnPlayerSub').textContent = tr('Phụ đề: ', 'Sub: ') + lbl;
      showHud(true);
    };
    document.getElementById('btnPlayerQuality').onclick = () => {
      if (!hls || !levels.length) {
        toast('Đang phát chất lượng tự động');
        return;
      }
      if (currentLevel < 0) currentLevel = levels.length - 1;
      else currentLevel = currentLevel - 1;
      hls.currentLevel = currentLevel;
      updateQualityButton();
      showHud(true);
    };
    document.getElementById('btnFailover').onclick = () => {
      const lbl = document.getElementById('playerSourceLbl');
      const isClean = lbl && lbl.textContent.indexOf('Chuẩn') !== -1;
      const isVs = rawUrl.indexOf('/api/hls-master/') !== -1 || rawUrl.indexOf('/api/raw-hls/') !== -1;
      const fbUrl = isVs ? (cleanUrl + '&ap=1') : rawUrl;
      attachStream(isClean ? fbUrl : cleanUrl, isClean ? (isVs ? 'Dự phòng (proxy)' : 'Dự phòng (gốc)') : 'Chuẩn (clean-m3u8)');
      showHud(true);
    };
    const scrubberEl = document.getElementById('playerScrubber');
    let tvScrubDragging = false;
    let tvScrubTargetSec = 0;
    let tvScrubCommitUntil = 0;
    const applyTvScrubVisual = (sec, dur) => {
      const fill = document.getElementById('scrubFill');
      const lblCur = document.getElementById('lblCurTime');
      if (fill && dur > 0) fill.style.width = Math.min(100, Math.max(0, (sec / dur) * 100)) + '%';
      if (lblCur) lblCur.textContent = formatTime(sec);
    };
    const getTvScrubSec = (clientX) => {
      const rect = scrubberEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      return ratio * (video.duration || 0);
    };
    scrubberEl.onmousedown = (e) => {
      if (e.button !== 0 || !video.duration) return;
      e.preventDefault();
      tvScrubDragging = true;
      tvScrubTargetSec = getTvScrubSec(e.clientX);
      applyTvScrubVisual(tvScrubTargetSec, video.duration);
      showHud(false);
    };
    overlay.addEventListener('mousemove', (e) => {
      if (!tvScrubDragging || !video.duration) return;
      tvScrubTargetSec = getTvScrubSec(e.clientX);
      applyTvScrubVisual(tvScrubTargetSec, video.duration);
    });
    const finishTvScrub = (e) => {
      if (!tvScrubDragging) return;
      tvScrubDragging = false;
      if (e && typeof e.clientX === 'number' && video.duration) {
        tvScrubTargetSec = getTvScrubSec(e.clientX);
      }
      if (video.duration) {
        tvScrubCommitUntil = Date.now() + 1000;
        applyTvScrubVisual(tvScrubTargetSec, video.duration);
        if (hls) { try { hls.startLoad(tvScrubTargetSec); } catch (err) {} }
        video.currentTime = tvScrubTargetSec;
        evaluateSkipMarkers(true);
      }
      showHud(true);
    };
    window.addEventListener('mouseup', finishTvScrub);
    scrubberEl.onclick = (e) => {
      if (!e || e.detail === 0 || (e.clientX === 0 && e.clientY === 0)) {
        togglePlayPause();
        return;
      }
      if (Date.now() < tvScrubCommitUntil) return;
      if (video.duration) {
        const target = getTvScrubSec(e.clientX);
        tvScrubTargetSec = target;
        tvScrubCommitUntil = Date.now() + 1000;
        applyTvScrubVisual(target, video.duration);
        if (hls) { try { hls.startLoad(target); } catch (err) {} }
        video.currentTime = target;
        evaluateSkipMarkers(true);
      }
      showHud(true);
    };

    let programmaticSkipUntil = 0;
    function getMarkerKey(mk, endSec) {
      return (mk && mk.id) ? String(mk.id) : (((mk && mk.type) || 'skip') + '_' + (mk ? mk.start : 0) + '_' + endSec);
    }

    function evaluateSkipMarkers(isFromSeek) {
      const t = video.currentTime || 0;
      const dur = video.duration || 0;
      const inProgSkip = Date.now() < programmaticSkipUntil;
      activeSkipObj = null;
      for (let i = 0; i < markers.length; i++) {
        const mk = markers[i];
        if (!mk || typeof mk.start !== 'number' || typeof mk.end !== 'number') continue;
        const end = mk.openEnd && dur > mk.start ? dur : mk.end;
        if (end <= mk.start) continue;
        const mkId = getMarkerKey(mk, end);
        const mode = mk.mode || (mk.type === 'ad' ? 'cut' : 'skip');
        if (mode === 'cut' && state.prefs.autoCutAds && !skippedIds.has(mkId) && t >= mk.start && t < end) {
          skippedIds.add(mkId);
          programmaticSkipUntil = Date.now() + 900;
          video.currentTime = end + 0.1;
          toast('Đã tự động bỏ qua quảng cáo');
          return;
        }
        if (mode === 'skip' && state.prefs.introSkip !== 'off' && t >= mk.start && t < end) {
          if (isFromSeek && !inProgSkip) {
            skippedIds.delete(mkId);
          }
          if (!skippedIds.has(mkId)) {
            if (state.prefs.introSkip === 'auto' && !isFromSeek) {
              skippedIds.add(mkId);
              programmaticSkipUntil = Date.now() + 900;
              video.currentTime = end + 0.1;
              toast('Đã tự động bỏ qua mở đầu');
              return;
            }
            activeSkipObj = { mk, end, mkId };
          }
        }
      }

      if (activeSkipObj) {
        const wasHidden = skipBtn.classList.contains('hidden');
        const lbl = activeSkipObj.mk.type === 'outro'
          ? 'Bỏ qua kết thúc (OK)'
          : (activeSkipObj.mk.type === 'recap' ? 'Bỏ qua tóm tắt (OK)' : (activeSkipObj.mk.type === 'intro' ? 'Bỏ qua phần giới thiệu (OK)' : (activeSkipObj.mk.label || 'Bỏ qua mở đầu (OK)')));
        skipBtn.innerHTML = '<span>' + esc(lbl) + '</span>' + svgIcon('forward', 18);
        skipBtn.classList.remove('hidden');
        skipBtn.onclick = () => {
          if (!activeSkipObj) return;
          skippedIds.add(activeSkipObj.mkId);
          programmaticSkipUntil = Date.now() + 900;
          video.currentTime = activeSkipObj.end + 0.1;
          skipBtn.classList.add('hidden');
          activeSkipObj = null;
        };
        if (wasHidden && hudHidden) {
          skipBtn.focus({ preventScroll: true });
        }
      } else {
        skipBtn.classList.add('hidden');
      }
    }

    video.onloadedmetadata = () => {
      if (!resumeApplied && resumeTime && resumeTime > 5 && (!video.duration || resumeTime < video.duration - 15)) {
        resumeApplied = true;
        video.currentTime = resumeTime;
        toast('Tiếp tục từ ' + formatTime(resumeTime));
      }
      renderMarkersOnScrubber();
      evaluateSkipMarkers(false);
    };
    video.onseeked = () => {
      evaluateSkipMarkers(true);
    };
    video.onplay = () => {
      const btn = document.getElementById('btnPlayPause');
      if (btn) btn.innerHTML = svgIcon('pause', 18) + '<span>Tạm dừng</span>';
      applyTvSubStyleAndCues();
      applyTvVolBoost();
      showHud(true);
      evaluateSkipMarkers(false);
    };
    video.onpause = () => {
      const btn = document.getElementById('btnPlayPause');
      if (btn) btn.innerHTML = svgIcon('play', 18) + '<span>Phát</span>';
      showHud(false);
      evaluateSkipMarkers(false);
    };

    video.ontimeupdate = () => {
      const t = video.currentTime || 0;
      const dur = video.duration || 0;
      if (tvScrubDragging || (Date.now() < tvScrubCommitUntil && (video.seeking || Math.abs(t - tvScrubTargetSec) > 1.5))) {
        applyTvScrubVisual(tvScrubTargetSec, dur);
        return;
      }
      tvScrubCommitUntil = 0;
      const lblCur = document.getElementById('lblCurTime');
      const lblDur = document.getElementById('lblDurTime');
      const fill = document.getElementById('scrubFill');
      const buf = document.getElementById('scrubBuf');
      if (lblCur) lblCur.textContent = formatTime(t);
      if (lblDur) lblDur.textContent = formatTime(dur);
      if (fill && dur > 0) fill.style.width = Math.min(100, (t / dur) * 100) + '%';
      if (buf && dur > 0 && video.buffered && video.buffered.length > 0) {
        const endBuf = video.buffered.end(video.buffered.length - 1);
        buf.style.width = Math.min(100, (endBuf / dur) * 100) + '%';
      }

      evaluateSkipMarkers(false);

      saveProgress(false);
    };

    video.onended = () => {
      if (state.prefs.autoNext && episodeIndex + 1 < srv.server_data.length) {
        closePlayer();
        openPlayer(movie, servers, serverIndex, episodeIndex + 1, 0);
      } else {
        showHud(false);
      }
    };

    overlay.onmousemove = () => showHud(true);

    state.player = {
      isHudHidden: () => hudHidden,
      isDrawerOpen: () => drawerOpen,
      isAspectOpen: () => aspectOpen,
      closeAspectModal: () => {
        aspectOpen = false;
        if (aspectModal) {
          aspectModal.classList.add('hidden');
          aspectModal.innerHTML = '';
        }
        showHud(true);
        focusByKey('player:aspect');
      },
      hasActiveSkip: () => Boolean(activeSkipObj),
      triggerSkip: () => { if (skipBtn && !skipBtn.classList.contains('hidden')) skipBtn.click(); },
      closeDrawer: () => {
        drawerOpen = false;
        drawer.classList.add('hidden');
        showHud(true);
        focusByKey('player:drawer');
      },
      showHud,
      togglePlayPause,
      play: () => { video.play().catch(() => {}); showOsd('Phát'); showHud(true); },
      pause: () => { video.pause(); showOsd('Tạm dừng'); showHud(true); },
      seekBy,
      close: closePlayer
    };

    showHud(true);
    focusByKey('player:play');
  }

  function openAuthModal() {
    const root = document.getElementById('modalRoot');
    let reg = false;
    const draw = () => {
      root.innerHTML = '<div class="modal-backdrop" id="authBackdrop">' +
        '<div class="modal-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">' +
            '<strong style="font-size:22px">' + (state.user ? 'Tài khoản ManiFlix' : (reg ? 'Đăng ký' : 'Đăng nhập')) + '</strong>' +
            '<button class="tb-btn tv-focus" id="btnCloseAuth" data-focus-key="auth:close" tabindex="-1" style="margin:0">' + svgIcon('close', 18) + '</button>' +
          '</div>' +
          (state.user ?
            '<div class="s-sub" style="margin-bottom:16px;font-size:16px">Đang đăng nhập: <strong>@' + esc(state.user.username) + '</strong></div>' +
            '<button class="btn-accent tv-focus" style="width:100%;margin:0" id="btnDoLogout" data-focus-key="auth:logout" tabindex="-1">Đăng xuất</button>'
            :
            '<div class="seg-tabs" style="grid-template-columns:1fr 1fr;margin-bottom:16px">' +
              '<button class="seg-btn tv-focus ' + (!reg ? 'active' : '') + '" id="tabLogin" data-focus-key="auth:tlogin" tabindex="-1">Đăng nhập</button>' +
              '<button class="seg-btn tv-focus ' + (reg ? 'active' : '') + '" id="tabReg" data-focus-key="auth:treg" tabindex="-1">Đăng ký</button>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column">' +
              '<input id="authUser" class="search-input tv-focus" data-focus-key="auth:user" placeholder="Tên đăng nhập" style="margin:0 0 10px" />' +
              (reg ? '<input id="authDisp" class="search-input tv-focus" data-focus-key="auth:disp" placeholder="Tên hiển thị" style="margin:0 0 10px" />' : '') +
              '<input id="authPass" type="password" class="search-input tv-focus" data-focus-key="auth:pass" placeholder="Mật khẩu" style="margin:0 0 10px" />' +
              '<div id="authErr" style="color:#ff453a;font-size:15px;margin-bottom:10px"></div>' +
              '<button class="btn-accent tv-focus" id="btnAuthSubmit" data-focus-key="auth:submit" tabindex="-1" style="margin:0">' + (reg ? 'Tạo tài khoản' : 'Đăng nhập') + '</button>' +
            '</div>'
          ) +
        '</div>' +
      '</div>';

      const closeModal = () => {
        root.innerHTML = '';
        focusByKey(state.lastFocusKey) || focusFirstInMain();
      };
      document.getElementById('btnCloseAuth').onclick = closeModal;
      document.getElementById('authBackdrop').onclick = (e) => { if (e.target.id === 'authBackdrop') closeModal(); };
      if (state.user) {
        document.getElementById('btnDoLogout').onclick = () => {
          state.token = '';
          state.user = null;
          state.favorites = [];
          localStorage.removeItem('mf.token');
          updateAccountUI();
          closeModal();
          render();
        };
        focusByKey('auth:logout');
      } else {
        document.getElementById('tabLogin').onclick = () => { reg = false; draw(); };
        document.getElementById('tabReg').onclick = () => { reg = true; draw(); };
        document.getElementById('btnAuthSubmit').onclick = async () => {
          const username = document.getElementById('authUser').value.trim();
          const password = document.getElementById('authPass').value;
          const displayName = reg ? document.getElementById('authDisp').value.trim() : '';
          try {
            const r = await api(reg ? '/api/auth/register' : '/api/auth/login', {
              method: 'POST',
              json: reg ? { username, password, displayName: displayName || username } : { username, password }
            });
            if (r.token) {
              state.token = r.token;
              state.user = r.user;
              localStorage.setItem('mf.token', r.token);
              if (state.user && state.user.themeConfig) {
                applyUserThemeConfig(state.user.themeConfig);
              }
              await refreshLibrary();
              updateAccountUI();
              closeModal();
              render();
              toast('Đăng nhập thành công');
            } else {
              document.getElementById('authErr').textContent = r.error || 'Lỗi đăng nhập';
            }
          } catch (e) {
            document.getElementById('authErr').textContent = e.message;
          }
        };
        focusByKey('auth:user');
      }
    };
    draw();
  }

  function compareSemver(a, b) {
    const pa = String(a || '0').split('.').map((x) => parseInt(x, 10) || 0);
    const pb = String(b || '0').split('.').map((x) => parseInt(x, 10) || 0);
    const n = Math.max(pa.length, pb.length);
    for (let i = 0; i < n; i++) {
      const va = pa[i] || 0;
      const vb = pb[i] || 0;
      if (va !== vb) return va > vb ? 1 : -1;
    }
    return 0;
  }

  function openTvUpdateModal(cfg, isForce) {
    const root = document.getElementById('modalRoot');
    if (!root) return;
    const dlUrl = (cfg && cfg.downloadUrl) ? cfg.downloadUrl : TV_DOWNLOAD_URL;
    const shortUrl = TV_DOWNLOAD_URL.replace(/^https?:\/\//i, '');
    const qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=164x164&margin=6&data=' + encodeURIComponent(TV_DOWNLOAD_URL);
    const verLbl = String((cfg && cfg.latestVersion) || APP_VERSION);
    const notes = String((cfg && cfg.releaseNotes) || 'Cải thiện tốc độ tải phim, sửa phím OK trên thanh tiến trình và nâng cao độ ổn định.');
    const title = String((cfg && cfg.title) || ('ManiFlix Smart TV v' + verLbl));

    root.innerHTML = '<div class="modal-backdrop" id="tvUpdateBackdrop" data-force="' + (isForce ? '1' : '0') + '">' +
      '<div class="modal-card" style="max-width:680px;background:linear-gradient(155deg, rgba(22,28,46,0.96), rgba(11,15,25,0.98));border:2px solid rgba(255,255,255,0.22);box-shadow:0 24px 64px rgba(0,0,0,0.72)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
          '<div style="display:flex;align-items:center;gap:12px">' +
            '<span style="padding:4px 11px;border-radius:999px;font-size:13px;font-weight:800;background:' + (isForce ? '#ff3b30' : 'var(--accent)') + ';color:#fff">' + (isForce ? 'CẬP NHẬT BẮT BUỘC' : 'BẢN CẬP NHẬT MỚI') + '</span>' +
            '<strong style="font-size:22px">' + esc(title) + '</strong>' +
          '</div>' +
          (!isForce ? '<button class="tb-btn tv-focus" id="btnCloseTvUpdate" data-focus-key="tvupd:close" tabindex="-1" style="margin:0">' + svgIcon('close', 18) + '</button>' : '') +
        '</div>' +
        '<div style="display:flex;gap:20px;align-items:center;margin-bottom:18px">' +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-size:15px;color:var(--text-secondary);margin-bottom:10px">Phiên bản hiện tại: <strong>v' + esc(APP_VERSION) + '</strong> &rarr; Mới nhất: <strong style="color:#30d158">v' + esc(verLbl) + '</strong></div>' +
            '<div style="font-size:15px;line-height:1.55;color:var(--text-primary);padding:14px;border-radius:14px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);margin-bottom:12px">' + esc(notes) + '</div>' +
            '<div style="font-size:14px;color:var(--text-secondary)">Quét mã QR hoặc truy cập <strong style="color:var(--text-primary)">' + esc(shortUrl) + '</strong> để tải gói cài đặt TV mới nhất.</div>' +
          '</div>' +
          '<div style="flex-shrink:0;padding:10px;border-radius:16px;background:#ffffff;display:flex;flex-direction:column;align-items:center">' +
            '<img src="' + esc(qrSrc) + '" width="148" height="148" alt="QR" style="display:block;border-radius:8px" onerror="this.style.display=\'none\'" />' +
            '<div style="font-size:11px;font-weight:800;color:#0b0f19;margin-top:6px">v' + esc(verLbl) + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:12px;justify-content:flex-end">' +
          (!isForce ? '<button class="btn-glass tv-focus" id="btnSnoozeTvUpdate" data-focus-key="tvupd:snooze" tabindex="-1">Nhắc lại sau 24 giờ</button>' : '') +
          '<a href="' + esc(dlUrl) + '" download="' + (IS_TIZEN_TV ? 'ManiFlix-Tizen.wgt' : 'ManiFlix-webOS.ipk') + '" class="btn-accent tv-focus" id="btnDownloadTvUpdate" data-focus-key="tvupd:dl" tabindex="-1" style="text-decoration:none">' + svgIcon('cloudUp', 18) + '<span>Tải bản cập nhật v' + esc(verLbl) + '</span></a>' +
        '</div>' +
      '</div>' +
    '</div>';

    const closeModal = () => {
      if (isForce) return;
      root.innerHTML = '';
      focusByKey(state.lastFocusKey) || focusFirstInMain();
    };
    const btnClose = document.getElementById('btnCloseTvUpdate');
    if (btnClose) btnClose.onclick = closeModal;
    const btnSnooze = document.getElementById('btnSnoozeTvUpdate');
    if (btnSnooze) btnSnooze.onclick = () => {
      try { localStorage.setItem('mf.tv.updateSnoozeUntil', String(Date.now() + 24 * 3600 * 1000)); } catch (e) {}
      closeModal();
      toast('Sẽ nhắc cập nhật lại sau 24 giờ');
    };
    const bd = document.getElementById('tvUpdateBackdrop');
    if (bd) bd.onclick = (e) => { if (e.target === bd && !isForce) closeModal(); };
    focusByKey('tvupd:dl');
  }

  async function checkTvForUpdates(manual) {
    try {
      const cfg = await api(TV_VERSION_ENDPOINT);
      if (!cfg || !cfg.latestVersion) {
        if (manual) toast('Không kiểm tra được phiên bản mới');
        return;
      }
      const latest = String(cfg.latestVersion).trim();
      const minReq = String(cfg.minRequiredVersion || '1.0.0').trim();
      const isForce = cfg.mode === 'force' || cfg.forceUpdate === true || compareSemver(APP_VERSION, minReq) < 0;
      if (compareSemver(APP_VERSION, latest) >= 0) {
        if (manual) toast('Bạn đang dùng phiên bản mới nhất (v' + APP_VERSION + ')');
        return;
      }
      if (!manual && !isForce) {
        const snoozeUntil = parseInt(localStorage.getItem('mf.tv.updateSnoozeUntil') || '0', 10) || 0;
        if (Date.now() < snoozeUntil) return;
      }
      openTvUpdateModal(cfg, isForce);
    } catch (e) {
      if (manual) toast('Lỗi kiểm tra cập nhật: ' + e.message);
    }
  }

  function openTvNativeInstallModal() {
    const root = document.getElementById('modalRoot');
    if (!root) return;
    const cards = [
      { key: 'tvdl:sony', label: 'Sony Bravia APK', sub: 'Google TV / Android TV', href: '/download/sony-tv', dl: 'ManiFlix-AndroidTV.apk' },
      { key: 'tvdl:androidtv', label: 'TV360 / Android TV APK', sub: 'TV360 Box, FPT Play Box, Mi Box', href: '/download/android-tv', dl: 'ManiFlix-AndroidTV.apk' },
      { key: 'tvdl:webos', label: 'LG webOS IPK', sub: 'LG Smart TV (.ipk)', href: '/download/webos', dl: 'ManiFlix-webOS.ipk' },
      { key: 'tvdl:tizen', label: 'Samsung Tizen WGT', sub: 'Samsung Smart TV (.wgt)', href: '/download/tizen', dl: 'ManiFlix-Tizen.wgt' }
    ];
    root.innerHTML = '<div class="modal-backdrop" id="tvInstallBackdrop">' +
      '<div class="modal-card" style="max-width:660px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
          '<strong style="font-size:22px">Cài App Gốc TV</strong>' +
          '<button class="tb-btn tv-focus" id="btnCloseTvInstall" data-focus-key="tvdl:close" tabindex="-1" style="margin:0">' + svgIcon('close', 18) + '</button>' +
        '</div>' +
        '<div style="font-size:15px;color:var(--text-secondary);margin-bottom:16px">Chọn phiên bản app gốc phù hợp với Smart TV / TV Box của bạn:</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;grid-gap:12px">' +
          cards.map((c) => (
            '<a href="' + c.href + '" download="' + c.dl + '" class="s-row tv-focus" data-focus-key="' + c.key + '" tabindex="-1" style="display:flex;flex-direction:column;align-items:flex-start;text-decoration:none;color:var(--text-primary);padding:16px;border-radius:14px;border:2px solid var(--card-stroke);background:var(--card-fill);">' +
              '<div style="display:flex;align-items:center;gap:8px;font-size:17px;font-weight:800">' + svgIcon('cloudUp', 18) + '<span>' + c.label + '</span></div>' +
              '<div style="font-size:13px;color:var(--text-secondary);margin-top:4px">' + c.sub + '</div>' +
            '</a>'
          )).join('') +
        '</div>' +
      '</div>' +
    '</div>';
    const closeModal = () => {
      root.innerHTML = '';
      focusByKey(state.lastFocusKey) || focusFirstInMain();
    };
    document.getElementById('btnCloseTvInstall').onclick = closeModal;
    document.getElementById('tvInstallBackdrop').onclick = (e) => { if (e.target.id === 'tvInstallBackdrop') closeModal(); };
    focusByKey('tvdl:sony');
  }

  function render() {
    const activeEl = document.activeElement;
    if (activeEl && activeEl.dataset && activeEl.dataset.focusKey) {
      state.lastFocusKey = activeEl.dataset.focusKey;
    }

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === state.tab);
      if (btn.dataset.tab === 'secret') {
        btn.hidden = !secretEnabled;
        btn.style.display = secretEnabled ? '' : 'none';
      }
    });

    const mc = document.getElementById('mainContent');
    if (state.detailSlug) {
      mc.innerHTML = renderDetail();
    } else if (state.tab === 'discover') {
      mc.innerHTML = renderDiscover();
    } else if (state.tab === 'upcoming') {
      mc.innerHTML = renderUpcomingPage();
    } else if (state.tab === 'search') {
      mc.innerHTML = renderSearch();
    } else if (state.tab === 'library') {
      mc.innerHTML = renderLibrary();
    } else if (state.tab === 'secret') {
      mc.innerHTML = renderSecretCatalog();
    } else if (state.tab === 'monitor') {
      mc.innerHTML = renderMonitorPage();
    } else {
      mc.innerHTML = renderSettings();
    }
    bindDynamicEvents();
    syncSeasonalEffects();
    if (!state.player && !document.getElementById('modalRoot').innerHTML) {
      focusByKey(state.lastFocusKey);
    }
    if (state.tab === 'monitor' && !state.detailSlug && state.monitor.dlSeries.length) {
      drawChart('canvasNetSpeed', state.monitor.dlSeries, state.monitor.ulSeries, '#30D158', '#0A84FF');
      drawChart('canvasPingLoad', state.monitor.pingSeries, state.monitor.serverCpuSeries, '#FF9F0A', '#FA2D48');
    }
  }

  function bindDynamicEvents() {
    const genreForm = document.getElementById('secretGenreForm');
    if (genreForm) genreForm.onsubmit = event => {
      event.preventDefault();
      searchSecretGenres(genreForm.elements.query.value.trim());
    };
    document.querySelectorAll('[data-secret-genre]').forEach(button => {
      button.onclick = () => {
        secretFilter = button.dataset.secretGenre;
        loadSecretCatalog();
      };
    });
    document.querySelectorAll('[data-secret-page]').forEach(button => {
      button.onclick = () => loadSecretCatalog(Number(button.dataset.secretPage));
    });
    const secretToggle = document.getElementById('btnSecretMode');
    if (secretToggle) secretToggle.style.display = secretSettingsOpens >= 5 ? '' : 'none';
    if (secretToggle) secretToggle.onclick = async () => {
      if (!secretEnabled && !await confirmSecretMode()) return;
      secretEnabled = !secretEnabled;
      localStorage.setItem(secretPreference, secretEnabled ? '1' : '0');
      secretRequest++;
      secretFilter = "";
      secretItems = null;
      state.lastFocusKey = 'set:secret';
      render();
    };
    const mc = document.getElementById('mainContent');
    mc.onclick = (e) => {
      const targetBtn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (targetBtn && targetBtn.dataset) {
        if (targetBtn.id === 'btnDetailRetry') { openDetail(state.detailSlug, false); return; }
        if (targetBtn.id === 'btnToggleFranchise') { state.franchiseExpanded = !state.franchiseExpanded; render(); return; }
        if (targetBtn.id === 'btnGoUpcomingTab') { switchTab('upcoming'); return; }
        if (targetBtn.id === 'btnRetryUpcoming') { loadUpcoming(true); return; }
        if (targetBtn.dataset.upcomingId) { openUpcomingModal(targetBtn.dataset.upcomingId); return; }
        if (targetBtn.dataset.upSeg) { state.upcomingSubTab = targetBtn.dataset.upSeg; render(); return; }
        if (targetBtn.dataset.upType) { state.upcomingTypeFilter = targetBtn.dataset.upType; render(); return; }
        if (targetBtn.dataset.carouselPrev) { stepCarouselRail(targetBtn.dataset.carouselPrev, -1); return; }
        if (targetBtn.dataset.carouselNext) { stepCarouselRail(targetBtn.dataset.carouselNext, 1); return; }
        if (targetBtn.id === 'btnToggleSeasonalExpand') {
          state.seasonalExpanded = !state.seasonalExpanded;
          state.lastFocusKey = 'seasonal:expand';
          const mount = document.getElementById('seasonalMount');
          if (mount) {
            mount.innerHTML = renderSeasonalSectionHtml();
            syncSeasonalEffects();
            focusByKey('seasonal:expand');
          } else {
            render();
          }
          return;
        }
      }
      const slugBtn = e.target && e.target.closest ? e.target.closest('[data-slug]') : null;
      if (slugBtn) { openDetail(slugBtn.dataset.slug); return; }
      const openBtn = e.target && e.target.closest ? e.target.closest('[data-open-slug]') : null;
      if (openBtn) { openDetail(openBtn.dataset.openSlug); return; }
      const playDirectBtn = e.target && e.target.closest ? e.target.closest('[data-play-direct]') : null;
      if (playDirectBtn) { playMovieDirect(playDirectBtn.dataset.playDirect); return; }
    };
    mc.querySelectorAll('[data-cat]').forEach((el) => {
      el.onclick = () => selectCategory(el.dataset.cat);
    });
    mc.querySelectorAll('[data-hero-idx]').forEach((el) => {
      el.onclick = () => { state.heroIdx = parseInt(el.dataset.heroIdx, 10) || 0; updateHeroInPlace(); };
    });
    const hPrev = document.getElementById('btnHeroPrev');
    if (hPrev) hPrev.onclick = () => {
      const len = Math.min(6, state.heroMovies.filter((m) => !isBlocked(m.slug)).length);
      if (len) { state.heroIdx = (state.heroIdx - 1 + len) % len; updateHeroInPlace(); }
    };
    const hNext = document.getElementById('btnHeroNext');
    if (hNext) hNext.onclick = () => {
      const len = Math.min(6, state.heroMovies.filter((m) => !isBlocked(m.slug)).length);
      if (len) { state.heroIdx = (state.heroIdx + 1) % len; updateHeroInPlace(); }
    };
    const btnMore = document.getElementById('btnLoadMore');
    if (btnMore) btnMore.onclick = loadMoreDiscover;

    mc.querySelectorAll('[data-fav-slug]').forEach((el) => {
      el.onclick = async () => {
        if (!state.token) { openAuthModal(); return; }
        const slug = el.getAttribute('data-fav-slug');
        const m = state.heroMovies.find((x) => x.slug === slug);
        if (!m) return;
        try {
          const r = await api('/api/user/favorites/toggle', {
            method: 'POST',
            json: { slug: m.slug, name: m.name, poster: m.poster_url || m.thumb_url || '', year: m.year || 0, quality: m.quality || 'HD', lang: m.lang || 'Vietsub' }
          });
          if (Array.isArray(r.favorites)) state.favorites = r.favorites;
          const favActive = isFavorite(m.slug);
          el.innerHTML = svgIcon(favActive ? 'check' : 'plus', 18) + '<span>' + (favActive ? 'Đã lưu' : 'Tủ phim') + '</span>';
          toast(favActive ? 'Đã lưu vào tủ phim' : 'Đã xoá khỏi tủ phim');
        } catch (e) {}
      };
    });

    const backBtn = document.getElementById('btnDetailBack');
    if (backBtn) backBtn.onclick = navigateBack;
    mc.querySelectorAll('[data-srv-idx]').forEach((el) => {
      el.onclick = () => { state.selectedServerIdx = parseInt(el.dataset.srvIdx, 10) || 0; render(); };
    });
    mc.querySelectorAll('[data-play-ep]').forEach((el) => {
      el.onclick = () => {
        const epIdx = parseInt(el.dataset.playEp, 10) || 0;
        openPlayer(state.detailData.movie, state.detailData.episodes || [], state.selectedServerIdx, epIdx, 0);
      };
    });
    const dPlay = document.getElementById('btnDetailPlay');
    if (dPlay) dPlay.onclick = () => {
      const m = state.detailData.movie;
      const srv = (state.detailData.episodes || [])[state.selectedServerIdx] || { server_data: [] };
      const hist = state.history.find((h) => h.slug === m.slug);
      const epIdx = hist && Number.isInteger(hist.episodeIndex) && hist.episodeIndex < srv.server_data.length ? hist.episodeIndex : 0;
      const resumeSec = hist && hist.episodeIndex === epIdx && hist.currentTime > 5 ? hist.currentTime : 0;
      openPlayer(m, state.detailData.episodes || [], state.selectedServerIdx, epIdx, resumeSec);
    };
    const dFav = document.getElementById('btnDetailFav');
    if (dFav) dFav.onclick = async () => {
      if (!state.token) { openAuthModal(); return; }
      const m = state.detailData.movie;
      const r = await api('/api/user/favorites/toggle', {
        method: 'POST',
        json: { slug: m.slug, name: m.name, poster: m.poster_url || m.thumb_url || '', year: m.year || 0, quality: m.quality || 'HD', lang: m.lang || 'Vietsub' }
      });
      if (Array.isArray(r.favorites)) state.favorites = r.favorites;
      const favActive = isFavorite(m.slug);
      dFav.innerHTML = svgIcon(favActive ? 'check' : 'bookmark', 18) + '<span>' + (favActive ? 'Đã lưu' : 'Lưu') + '</span>';
      toast(favActive ? 'Đã lưu vào tủ phim' : 'Đã xoá khỏi tủ phim');
    };
    const dLike = document.getElementById('btnDetailLike');
    if (dLike) dLike.onclick = async () => {
      try {
        const m = state.detailData.movie;
        const r = await api('/api/movie/' + encodeURIComponent(m.slug) + '/like', { method: 'POST', json: {} });
        state.detailCommunity = Object.assign(state.detailCommunity || { comments: [] }, { likes: r.likes || 0, userLiked: Boolean(r.userLiked) });
        dLike.innerHTML = '<span>' + (state.detailCommunity.userLiked ? 'Đã thích' : 'Thích') + ' (' + state.detailCommunity.likes + ')</span>';
      } catch (e) {}
    };
    const dBlock = document.getElementById('btnDetailBlock');
    if (dBlock) dBlock.onclick = () => {
      const m = state.detailData.movie;
      if (!isBlocked(m.slug)) {
        state.blocked.unshift({ slug: m.slug, name: m.name, poster: m.poster_url || m.thumb_url });
        localStorage.setItem('mf.blocked', JSON.stringify(state.blocked));
      }
      state.detailSlug = null;
      toast('Đã ẩn "' + m.name + '"');
      render();
    };

    const sInput = document.getElementById('searchInput');
    if (sInput) {
      sInput.oninput = (e) => {
        clearTimeout(searchDebounce);
        const val = e.target.value;
        state.searchQuery = val;
        searchDebounce = setTimeout(() => runSearch(val, 1), 360);
      };
      sInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.stopPropagation();
          runSearch(sInput.value, 1);
        }
      };
    }
    const sBtn = document.getElementById('btnRunSearch');
    if (sBtn) sBtn.onclick = () => runSearch(state.searchQuery, 1);
    const sMore = document.getElementById('btnLoadMoreSearch');
    if (sMore) sMore.onclick = () => runSearch(state.searchQuery, state.searchPage + 1);
    mc.querySelectorAll('[data-search-topic]').forEach((el) => {
      el.onclick = () => runSearch(el.dataset.searchTopic, 1);
    });
    mc.querySelectorAll('[data-kbd]').forEach((el) => {
      el.onclick = () => {
        const k = el.dataset.kbd;
        if (k === 'SPACE') state.searchQuery += ' ';
        else if (k === 'DEL') state.searchQuery = state.searchQuery.slice(0, -1);
        else if (k === 'CLEAR') { state.searchQuery = ''; state.searchResults = []; }
        else if (k === 'SEARCH') { runSearch(state.searchQuery, 1); return; }
        else state.searchQuery += k.toLowerCase();
        const inp = document.getElementById('searchInput');
        if (inp) inp.value = state.searchQuery;
      };
    });

    mc.querySelectorAll('[data-lib-seg]').forEach((el) => {
      el.onclick = () => { state.librarySeg = el.dataset.libSeg; render(); };
    });
    const libLogin = document.getElementById('btnLibLogin');
    if (libLogin) libLogin.onclick = openAuthModal;
    mc.querySelectorAll('[data-del-hist]').forEach((el) => {
      el.onclick = () => {
        const slug = el.dataset.delHist;
        state.history = state.history.filter((x) => x.slug !== slug);
        localStorage.setItem('mf.history', JSON.stringify(state.history));
        if (state.token) api('/api/user/history/delete', { method: 'POST', json: { slug } }).catch(() => {});
        render();
      };
    });
    mc.querySelectorAll('[data-unblock]').forEach((el) => {
      el.onclick = () => {
        state.blocked = state.blocked.filter((b) => b.slug !== el.dataset.unblock);
        localStorage.setItem('mf.blocked', JSON.stringify(state.blocked));
        render();
      };
    });

    const sAuth = document.getElementById('btnSettingsAuth');
    if (sAuth) sAuth.onclick = openAuthModal;
    const sMon = document.getElementById('btnSettingsMonitor');
    if (sMon) sMon.onclick = () => switchTab('monitor');
    mc.querySelectorAll('[data-subpage]').forEach((el) => {
      el.onclick = () => { state.settingsSubPage = el.dataset.subpage; render(); focusFirstInMain(); };
    });

    const btnSeasonal = document.getElementById('btnToggleSeasonalTheme');
    if (btnSeasonal) btnSeasonal.onclick = () => {
      state.prefs.seasonalThemeEnabled = !(state.prefs.seasonalThemeEnabled !== false);
      savePrefs();
      applySeasonalBrandIcon();
      syncSeasonalEffects();
      if (isSeasonalEnabled() && !state.seasonalTheme) fetchSeasonalTheme();
      render();
      toast(state.prefs.seasonalThemeEnabled ? tr('Đã bật Chủ đề theo mùa', 'Seasonal Theme enabled') : tr('Đã tắt Chủ đề theo mùa', 'Seasonal Theme disabled'));
    };
    const btnLang = document.getElementById('btnToggleUiLang');
    if (btnLang) btnLang.onclick = () => { state.prefs.uiLang = state.prefs.uiLang === 'en' ? 'vi' : 'en'; savePrefs(); render(); };
    const btnDefSub = document.getElementById('btnCycleDefaultSub');
    if (btnDefSub) btnDefSub.onclick = () => {
      const order = ['vi', 'en', 'off'];
      const idx = (order.indexOf(state.prefs.defaultSubLang || 'vi') + 1) % order.length;
      state.prefs.defaultSubLang = order[idx];
      savePrefs();
      render();
    };
    const btnSubScale = document.getElementById('btnCycleSubScale');
    if (btnSubScale) btnSubScale.onclick = () => {
      const vals = [80, 100, 120, 140, 170, 200, 60];
      const cur = Number(state.prefs.subScale) || 100;
      const idx = vals.indexOf(cur);
      state.prefs.subScale = vals[(idx >= 0 ? idx + 1 : 0) % vals.length];
      savePrefs();
      render();
    };
    const btnSubColor = document.getElementById('btnCycleSubColor');
    if (btnSubColor) btnSubColor.onclick = () => {
      const idx = TV_SUB_COLORS.indexOf((state.prefs.subColor || '#ffffff').toLowerCase());
      state.prefs.subColor = TV_SUB_COLORS[(idx >= 0 ? idx + 1 : 0) % TV_SUB_COLORS.length];
      savePrefs();
      render();
    };
    const btnSubFont = document.getElementById('btnCycleSubFont');
    if (btnSubFont) btnSubFont.onclick = () => {
      const curFont = String(state.prefs.subFont || '');
      const idx = TV_SUB_FONTS.indexOf(curFont);
      const nextFont = TV_SUB_FONTS[(idx >= 0 ? idx + 1 : 0) % TV_SUB_FONTS.length];
      state.prefs.subFont = nextFont;
      if (nextFont) ensureTvSubFontLoaded(nextFont);
      savePrefs();
      render();
    };
    const btnSubStyle = document.getElementById('btnCycleSubStyle');
    if (btnSubStyle) btnSubStyle.onclick = () => {
      const combos = [
        ['outline', 700], ['shadow', 700], ['box55', 700], ['box85', 700],
        ['outline', 400], ['box55', 400]
      ];
      const curS = state.prefs.subStyle || 'outline';
      const curW = Number(state.prefs.subWeight) === 400 ? 400 : 700;
      const idx = combos.findIndex((c) => c[0] === curS && c[1] === curW);
      const next = combos[(idx >= 0 ? idx + 1 : 0) % combos.length];
      state.prefs.subStyle = next[0];
      state.prefs.subWeight = next[1];
      savePrefs();
      render();
    };
    const btnSubPos = document.getElementById('btnCycleSubPos');
    if (btnSubPos) btnSubPos.onclick = () => {
      const pos = ['mid', 'high', 'low'];
      const idx = pos.indexOf(state.prefs.subPos || 'mid');
      state.prefs.subPos = pos[(idx >= 0 ? idx + 1 : 0) % pos.length];
      savePrefs();
      render();
    };
    const btnTvVol = document.getElementById('btnCycleTvVolBoost');
    if (btnTvVol) btnTvVol.onclick = () => {
      const vols = [100, 125, 150, 200, 250, 300];
      const idx = vols.indexOf(Number(state.prefs.volBoost) || 100);
      state.prefs.volBoost = vols[(idx >= 0 ? idx + 1 : 0) % vols.length];
      savePrefs();
      render();
    };
    const btnAds = document.getElementById('btnToggleAutoAds');
    if (btnAds) btnAds.onclick = () => { state.prefs.autoCutAds = !state.prefs.autoCutAds; savePrefs(); render(); };
    const btnSkip = document.getElementById('btnCycleIntroSkip');
    if (btnSkip) btnSkip.onclick = () => {
      const order = ['button', 'auto', 'off'];
      const idx = (order.indexOf(state.prefs.introSkip) + 1) % order.length;
      state.prefs.introSkip = order[idx];
      savePrefs();
      render();
    };
    const btnNext = document.getElementById('btnToggleAutoNext');
    if (btnNext) btnNext.onclick = () => { state.prefs.autoNext = !state.prefs.autoNext; savePrefs(); render(); };
    const btnReset = document.getElementById('btnResetPrefs');
    if (btnReset) btnReset.onclick = () => {
      const defPal = resolveNoirPresetPalette('noir_obsidian', 'dark');
      state.prefs = Object.assign({}, state.prefs, {
        themeMode: 'dark',
        presetId: defPal.id,
        accent: defPal.accent,
        accent2: defPal.accent2,
        bg: defPal.bg,
        surface: defPal.surface,
        ambient: true,
        ultraSmooth: true,
        seasonalThemeEnabled: true,
        autoCutAds: true,
        introSkip: 'button',
        autoNext: true,
        subScale: 100,
        subColor: '#ffffff',
        subFont: '',
        subStyle: 'outline',
        subWeight: 700,
        subPos: 'mid',
        volBoost: 100
      });
      savePrefs();
      applySeasonalBrandIcon();
      syncSeasonalEffects();
      if (!state.seasonalTheme) fetchSeasonalTheme();
      toast('Đã đặt lại mặc định Editorial Noir');
      render();
    };

    mc.querySelectorAll('[data-theme-mode]').forEach((el) => {
      el.onclick = () => {
        const pal = resolveNoirPresetPalette(state.prefs.presetId, el.dataset.themeMode);
        state.prefs.themeMode = pal.mode;
        state.prefs.presetId = pal.id;
        state.prefs.accent = pal.accent;
        state.prefs.accent2 = pal.accent2;
        state.prefs.bg = pal.bg;
        state.prefs.surface = pal.surface;
        savePrefs();
        render();
      };
    });
    mc.querySelectorAll('[data-preset]').forEach((el) => {
      el.onclick = () => {
        const pal = resolveNoirPresetPalette(el.dataset.preset, state.prefs.themeMode);
        state.prefs.presetId = pal.id;
        state.prefs.themeMode = pal.mode;
        state.prefs.accent = pal.accent;
        state.prefs.accent2 = pal.accent2;
        state.prefs.bg = pal.bg;
        state.prefs.surface = pal.surface;
        savePrefs();
        render();
      };
    });
    mc.querySelectorAll('[data-accent]').forEach((el) => {
      el.onclick = () => { state.prefs.accent = el.dataset.accent; state.prefs.accent2 = el.dataset.accent; savePrefs(); render(); };
    });
    const btnUltra = document.getElementById('btnToggleUltraSmooth');
    if (btnUltra) btnUltra.onclick = () => { state.prefs.ultraSmooth = !(state.prefs.ultraSmooth !== false); savePrefs(); render(); };
    const btnAmb = document.getElementById('btnToggleAmbient');
    if (btnAmb) btnAmb.onclick = () => { state.prefs.ambient = !state.prefs.ambient; savePrefs(); render(); };
    const btnSyncTheme = document.getElementById('btnSyncTheme');
    if (btnSyncTheme) btnSyncTheme.onclick = async () => {
      try {
        const payload = {
          presetId: state.prefs.presetId,
          accent: state.prefs.accent,
          accent2: state.prefs.accent2 || state.prefs.accent,
          bg: state.prefs.bg,
          surface: state.prefs.surface
        };
        await api('/api/user/theme', { method: 'POST', json: Object.assign({ themeConfig: payload }, payload) });
        toast('Đã đồng bộ giao diện lên tài khoản');
      } catch (e) { toast('Lỗi đồng bộ giao diện'); }
    };

    const btnSpeed = document.getElementById('btnRunSpeedtest');
    if (btnSpeed) btnSpeed.onclick = runTvSpeedtest;
    const btnCheckUpd = document.getElementById('btnCheckTvUpdates');
    if (btnCheckUpd) btnCheckUpd.onclick = () => checkTvForUpdates(true);
  }

  let musicFrame = null;
  function openMusicTab() {
    if (musicFrame) return;
    if (state.player) state.player.close();
    const frame = document.createElement('iframe');
    musicFrame = frame;
    frame.title = 'Nhạc';
    frame.allow = 'autoplay; fullscreen';
    frame.style.cssText = 'position:fixed;inset:0;left:0;top:0;width:100vw;height:100vh;border:0;z-index:2147483646;background:#0b0b10';
    frame.onload = () => { if (frame === musicFrame) frame.contentWindow.focus(); };
    frame.src = 'js/Music.html?ui=' + (state.prefs.uiLang === 'en' ? 'en' : 'vi');
    document.getElementById('appShell').inert = true;
    document.body.appendChild(frame);
    frame.focus();
  }
  function closeMusicTab() {
    if (!musicFrame) return;
    musicFrame.remove();
    musicFrame = null;
    document.getElementById('appShell').inert = false;
    focusElement(document.querySelector('#sidebar .nav-item.active') || document.querySelector('[data-tab="discover"]'));
  }
  window.addEventListener('message', e => {
    if (musicFrame && e.source === musicFrame.contentWindow && e.data && e.data.mfMusicBack === true) closeMusicTab();
  });
  function switchTab(tab) {
    if (tab === 'music') return openMusicTab();
    if (musicFrame) closeMusicTab();
    if (tab === 'secret' && !secretEnabled) return;
    if (state.player) state.player.close();
    const modal = document.getElementById('modalRoot');
    if (modal) modal.innerHTML = '';
    if (tab === 'settings' && state.tab !== 'settings') secretSettingsOpens++;
    state.tab = tab;
    state.detailSlug = null;
    state.detailStack = [];
    if (tab !== 'settings') state.settingsSubPage = 'main';
    state.lastFocusKey = 'nav:' + tab;
    render();
    if (tab === 'secret' && !secretItems) loadSecretCatalog();
    if (tab === 'upcoming' && !state.upcomingData && !state.upcomingLoading) loadUpcoming(false);
    if (tab === 'monitor' && !state.monitor.testing) {
      runTvSpeedtest();
      focusByKey('mon:run');
    } else {
      focusFirstInMain() || focusByKey('nav:' + tab);
    }
  }

  function navigateBack() {
    if (!state.prefs.langOnboarded) return;
    if (musicFrame) return closeMusicTab();
    const modal = document.getElementById('modalRoot');
    if (modal && modal.innerHTML.trim() !== '') {
      const updBd = document.getElementById('tvUpdateBackdrop');
      if (updBd && updBd.getAttribute('data-force') === '1') {
        toast('Vui lòng cập nhật phiên bản mới để tiếp tục');
        return;
      }
      modal.innerHTML = '';
      focusByKey(state.lastFocusKey) || focusFirstInMain();
      return;
    }
    if (state.player) {
      if (state.player.isAspectOpen && state.player.isAspectOpen()) {
        state.player.closeAspectModal();
      } else if (state.player.isDrawerOpen()) {
        state.player.closeDrawer();
      } else {
        state.player.close();
      }
      return;
    }
    if (state.detailSlug) {
      if (state.detailStack.length > 0) {
        const prevSlug = state.detailStack.pop();
        openDetail(prevSlug, false);
      } else {
        state.detailSlug = null;
        render();
        focusFirstInMain();
      }
      return;
    }
    if (state.tab === 'settings' && state.settingsSubPage !== 'main') {
      state.settingsSubPage = 'main';
      render();
      focusByKey('set:theme');
      return;
    }
    if (state.tab !== 'discover') {
      switchTab('discover');
      return;
    }
    if (state.category !== 'all') {
      selectCategory('all');
      focusByKey('cat:all');
      return;
    }
    if (window.webOSSystem && typeof window.webOSSystem.platformBack === 'function') {
      window.webOSSystem.platformBack();
    } else {
      window.close();
    }
  }

  /* 2D Spatial Focus Navigation Engine */
  function getFocusContainer() {
    if (state.player) {
      if (state.player.isAspectOpen && state.player.isAspectOpen()) return document.getElementById('playerAspectModal');
      if (state.player.isDrawerOpen()) return document.getElementById('playerDrawer');
      return document.getElementById('playerOverlay');
    }
    const modal = document.getElementById('modalRoot');
    if (modal && modal.innerHTML.trim() !== '') return modal;
    return document.getElementById('appShell');
  }

  function getFocusables(container) {
    if (!container) return [];
    const nodes = container.querySelectorAll('.tv-focus');
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.disabled || el.classList.contains('hidden')) continue;
      if (el.offsetWidth > 0 && el.offsetHeight > 0) out.push(el);
    }
    return out;
  }

  function getRelativeOffsetTop(el, root) {
    let top = 0;
    let node = el;
    while (node && node !== root) {
      top += node.offsetTop;
      node = node.offsetParent;
    }
    return top;
  }

  function focusElement(el) {
    if (!el) return false;
    el.focus({ preventScroll: true });
    if (el.dataset && el.dataset.focusKey) {
      state.lastFocusKey = el.dataset.focusKey;
    }
    scheduleFocusPrefetch(el);
    // Zero-reflow horizontal centering for rails/chips using offsetLeft
    const rail = el.closest('.rail, .chips-row');
    if (rail) {
      const targetLeft = Math.max(0, el.offsetLeft - (rail.clientWidth - el.offsetWidth) / 2);
      rail.scrollLeft = targetLeft;
    }
    // Zero-reflow vertical scroll for mainContent / drawer using accumulated offsetTop
    const mc = el.closest('#mainContent, .player-drawer-body');
    if (mc) {
      const relTop = getRelativeOffsetTop(el, mc);
      const viewTop = mc.scrollTop;
      const viewBottom = viewTop + mc.clientHeight;
      const elBottom = relTop + el.offsetHeight;
      if (relTop < viewTop + 36) {
        mc.scrollTop = Math.max(0, relTop - 36);
      } else if (elBottom > viewBottom - 36) {
        mc.scrollTop = elBottom - mc.clientHeight + 36;
      }
    }
    return true;
  }

  function focusByKey(key) {
    if (!key) return false;
    const container = getFocusContainer();
    if (!container) return false;
    const nodes = getFocusables(container);
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].dataset && nodes[i].dataset.focusKey === key) {
        return focusElement(nodes[i]);
      }
    }
    return false;
  }

  function focusFirstInMain() {
    const mc = document.getElementById('mainContent');
    const items = getFocusables(mc);
    return items.length ? focusElement(items[0]) : false;
  }

  function jumpToActiveSidebar() {
    const activeNav = document.querySelector('#sidebar .nav-item.active') || document.querySelector('#sidebar .nav-item');
    return activeNav ? focusElement(activeNav) : false;
  }

  function getGridCols(gridEl, items) {
    if (gridEl.classList.contains('movie-grid')) return 6;
    if (!items.length) return 1;
    const firstTop = items[0].offsetTop;
    let cols = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].offsetTop === firstTop) cols++;
      else break;
    }
    return Math.max(1, cols);
  }

  function moveFocusSpatial(dir) {
    const container = getFocusContainer();
    const list = getFocusables(container);
    if (!list.length) return;

    const cur = document.activeElement;
    if (!cur || list.indexOf(cur) === -1) {
      focusElement(list[0]);
      return;
    }

    const inSidebar = Boolean(cur.closest('#sidebar'));
    const inMain = Boolean(cur.closest('#mainContent'));

    // O(1) indexed navigation for Sidebar vertical stack
    if (inSidebar) {
      if (dir === 'up' || dir === 'down') {
        const navItems = getFocusables(document.getElementById('sidebar'));
        const idx = navItems.indexOf(cur);
        if (idx !== -1) {
          if (dir === 'up' && idx > 0) { focusElement(navItems[idx - 1]); return; }
          if (dir === 'down' && idx + 1 < navItems.length) { focusElement(navItems[idx + 1]); return; }
        }
        return;
      }
      if (dir === 'right') {
        const mainList = getFocusables(document.getElementById('mainContent'));
        if (mainList.length) {
          const curRect = cur.getBoundingClientRect();
          let best = mainList[0];
          let bestDist = Infinity;
          for (let i = 0; i < mainList.length; i++) {
            const r = mainList[i].getBoundingClientRect();
            const d = Math.abs((r.top + r.height / 2) - (curRect.top + curRect.height / 2)) * 2 + r.left;
            if (d < bestDist) { bestDist = d; best = mainList[i]; }
          }
          focusElement(best);
          return;
        }
      }
    }

    // O(1) indexed navigation inside horizontal rows
    const hRow = cur.closest('.rail, .chips-row, .kbd-row, .detail-actions, .player-btn-group, .swatch-row, .hero-actions, .hero-nav-row, .aspect-step-ctrls, .carousel-ctrls, .seg-tabs, .upcoming-modal-actions');
    if (hRow && (dir === 'left' || dir === 'right')) {
      const rowItems = getFocusables(hRow);
      const idx = rowItems.indexOf(cur);
      if (idx !== -1) {
        const isLoopCarousel = hRow.classList.contains('carousel-rail') && rowItems.length > 1;
        if (dir === 'left') {
          if (idx > 0) { focusElement(rowItems[idx - 1]); return; }
          if (isLoopCarousel) { focusElement(rowItems[rowItems.length - 1]); return; }
          if (inMain) { jumpToActiveSidebar(); return; }
        } else if (dir === 'right') {
          if (idx + 1 < rowItems.length) { focusElement(rowItems[idx + 1]); return; }
          if (isLoopCarousel) { focusElement(rowItems[0]); return; }
        }
      }
    }

    // O(1) indexed navigation inside grids (.movie-grid, .ep-grid)
    const grid = cur.closest('.movie-grid, .ep-grid');
    if (grid) {
      const gridItems = getFocusables(grid);
      const idx = gridItems.indexOf(cur);
      if (idx !== -1) {
        const cols = getGridCols(grid, gridItems);
        const col = idx % cols;
        if (dir === 'left') {
          if (col > 0) { focusElement(gridItems[idx - 1]); return; }
          if (inMain) { jumpToActiveSidebar(); return; }
        } else if (dir === 'right') {
          if (col + 1 < cols && idx + 1 < gridItems.length) { focusElement(gridItems[idx + 1]); return; }
        } else if (dir === 'up') {
          if (idx - cols >= 0) { focusElement(gridItems[idx - cols]); return; }
        } else if (dir === 'down') {
          if (idx + cols < gridItems.length) { focusElement(gridItems[idx + cols]); return; }
        }
      }
    }

    // O(1) indexed navigation inside .settings-card vertical stack
    const sCard = cur.closest('.settings-card');
    if (sCard && (dir === 'up' || dir === 'down')) {
      const cardItems = getFocusables(sCard);
      const idx = cardItems.indexOf(cur);
      if (idx !== -1) {
        if (dir === 'up' && idx > 0) { focusElement(cardItems[idx - 1]); return; }
        if (dir === 'down' && idx + 1 < cardItems.length) { focusElement(cardItems[idx + 1]); return; }
      }
    }

    // Fallback 2D spatial scan ONLY when crossing sections (cached rects in single pass)
    const rects = new Array(list.length);
    for (let i = 0; i < list.length; i++) rects[i] = list[i].getBoundingClientRect();
    const curIdx = list.indexOf(cur);
    const cr = rects[curIdx];
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height / 2;

    let bestEl = null;
    let bestScore = Infinity;

    for (let i = 0; i < list.length; i++) {
      if (i === curIdx) continue;
      const r = rects[i];
      const tx = r.left + r.width / 2;
      const ty = r.top + r.height / 2;
      const dx = tx - cx;
      const dy = ty - cy;

      let primary = 0;
      let perp = 0;
      let overlap = false;

      if (dir === 'right') {
        if (dx <= 6 || r.left < cr.left + 6) continue;
        primary = Math.max(1, r.left - cr.right) + dx * 0.25;
        perp = Math.abs(dy);
        overlap = !(r.bottom < cr.top || r.top > cr.bottom);
      } else if (dir === 'left') {
        if (dx >= -6 || r.right > cr.right - 6) continue;
        primary = Math.max(1, cr.left - r.right) + (-dx) * 0.25;
        perp = Math.abs(dy);
        overlap = !(r.bottom < cr.top || r.top > cr.bottom);
      } else if (dir === 'down') {
        if (dy <= 6 || r.top < cr.top + 6) continue;
        primary = Math.max(1, r.top - cr.bottom) + dy * 0.25;
        perp = Math.abs(dx);
        overlap = !(r.right < cr.left || r.left > cr.right);
      } else if (dir === 'up') {
        if (dy >= -6 || r.bottom > cr.bottom - 6) continue;
        primary = Math.max(1, cr.top - r.bottom) + (-dy) * 0.25;
        perp = Math.abs(dx);
        overlap = !(r.right < cr.left || r.left > cr.right);
      }

      const penalty = overlap ? perp * 0.85 : perp * 2.8 + 180;
      const score = primary + penalty;
      if (score < bestScore) {
        bestScore = score;
        bestEl = list[i];
      }
    }

    if (bestEl) {
      focusElement(bestEl);
    } else if (inMain && dir === 'left') {
      jumpToActiveSidebar();
    }
  }

  /* Magic Remote Pointer Sync (delta > 10px prevents cursor fighting D-Pad) */
  let lastMouseX = -1;
  let lastMouseY = -1;
  document.addEventListener('mousemove', (e) => {
    if (lastMouseX < 0) {
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      return;
    }
    const dx = Math.abs(e.clientX - lastMouseX);
    const dy = Math.abs(e.clientY - lastMouseY);
    if (dx <= 10 && dy <= 10) return;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    document.body.classList.remove('dpad-mode');
    const t = e.target && e.target.closest ? e.target.closest('.tv-focus') : null;
    if (t && !t.disabled) {
      t.focus({ preventScroll: true });
      if (t.dataset && t.dataset.focusKey) state.lastFocusKey = t.dataset.focusKey;
    }
  }, { passive: true });

  /* Full LG webOS Remote + Keyboard Engine */
  let lastDpadTs = 0;
  document.addEventListener('keydown', (e) => {
    const code = e.keyCode || e.which;
    const active = document.activeElement;
    const isInput = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');

    if (code === 37 || code === 38 || code === 39 || code === 40) {
      const now = performance.now();
      if (e.repeat && now - lastDpadTs < 75) {
        e.preventDefault();
        return;
      }
      lastDpadTs = now;
      document.body.classList.add('dpad-mode');
    } else if (code === 13 || code === 461 || (code >= 403 && code <= 417) || (code >= 183 && code <= 186)) {
      document.body.classList.add('dpad-mode');
    }

    // LG & Sony Color Keys (403-406, 183-186)
    if (code === 403 || code === 183) { e.preventDefault(); switchTab('discover'); return; }
    if (code === 404 || code === 184) { e.preventDefault(); switchTab('search'); return; }
    if (code === 405 || code === 185) { e.preventDefault(); switchTab('library'); return; }
    if (code === 406 || code === 186) { e.preventDefault(); switchTab('monitor'); return; }

    // Back / Escape / Backspace
    if (code === 461 || code === 27 || (code === 8 && !isInput)) {
      e.preventDefault();
      navigateBack();
      return;
    }

    // Media Keys when player open
    if (state.player) {
      if (code === 415) { e.preventDefault(); state.player.play(); return; }
      if (code === 19) { e.preventDefault(); state.player.pause(); return; }
      if (code === 413) { e.preventDefault(); state.player.close(); return; }
      if (code === 412) { e.preventDefault(); state.player.seekBy(-15); return; }
      if (code === 417) { e.preventDefault(); state.player.seekBy(15); return; }
      if (code === 32 || code === 179) { e.preventDefault(); state.player.togglePlayPause(); return; }

      if (!state.player.isDrawerOpen() && !(state.player.isAspectOpen && state.player.isAspectOpen())) {
        if (state.player.isHudHidden()) {
          if (code === 37) { e.preventDefault(); state.player.seekBy(-15); return; }
          if (code === 39) { e.preventDefault(); state.player.seekBy(15); return; }
          if (code === 13) {
            e.preventDefault();
            if (state.player.hasActiveSkip()) state.player.triggerSkip();
            else state.player.togglePlayPause();
            return;
          }
          if (code === 38 || code === 40) {
            e.preventDefault();
            state.player.showHud(true);
            focusByKey('player:play');
            return;
          }
        } else {
          state.player.showHud(true);
          if (active && active.id === 'playerScrubber') {
            if (code === 37) { e.preventDefault(); state.player.seekBy(-15); return; }
            if (code === 39) { e.preventDefault(); state.player.seekBy(15); return; }
            if (code === 13) { e.preventDefault(); state.player.togglePlayPause(); return; }
          }
        }
      }
    }

    // D-Pad 37/38/39/40
    if (code === 37) {
      if (isInput && active.selectionStart > 0) return;
      e.preventDefault();
      moveFocusSpatial('left');
      return;
    }
    if (code === 39) {
      if (isInput && active.selectionStart < active.value.length) return;
      e.preventDefault();
      moveFocusSpatial('right');
      return;
    }
    if (code === 38) {
      e.preventDefault();
      moveFocusSpatial('up');
      return;
    }
    if (code === 40) {
      e.preventDefault();
      moveFocusSpatial('down');
      return;
    }

    // OK / Enter (13)
    if (code === 13) {
      if (isInput) return;
      if (active && active.id === 'playerScrubber' && state.player) {
        e.preventDefault();
        state.player.togglePlayPause();
        return;
      }
      if (active && active.classList.contains('tv-focus')) {
        e.preventDefault();
        active.click();
      }
    }
  });

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });
  const btnTvNativeInstall = document.getElementById('btnTvNativeInstall');
  if (btnTvNativeInstall) btnTvNativeInstall.onclick = openTvNativeInstallModal;
  document.getElementById('sidebarUserCard').onclick = openAuthModal;

  // Auto-rotate hero banner in-place every 8s when on Discover home and near top
  setInterval(() => {
    const mc = document.getElementById('mainContent');
    if (mc && mc.scrollTop < 220 && state.tab === 'discover' && state.category === 'all' && !state.detailSlug && !state.player && !document.getElementById('modalRoot').innerHTML) {
      const len = Math.min(6, state.heroMovies.filter((m) => !isBlocked(m.slug)).length);
      if (len > 1) {
        const active = document.activeElement;
        if (!active || !active.closest('.hero-card, .hero-nav-row')) {
          state.heroIdx = (state.heroIdx + 1) % len;
          updateHeroInPlace();
        }
      }
    }
  }, 8000);

  async function checkTvAnnouncement() {
    try {
      const data = await api('/api/announcements/active');
      const ann = data && data.announcement;
      if (!ann || !ann.id || !ann.message) return;
      if (localStorage.getItem('mf.dismissedNotice') === ann.id) return;
      const old = document.getElementById('tvAdminNoticeBanner');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      const clr = ann.level === 'warn' ? '#f59e0b' : (ann.level === 'important' ? '#e5482e' : (ann.level === 'maintenance' ? '#a855f7' : '#3b82f6'));
      const box = document.createElement('div');
      box.id = 'tvAdminNoticeBanner';
      box.className = 'tv-notice-banner';
      box.style.borderColor = clr;
      box.innerHTML = '<div style="font-weight:800;margin-bottom:4px;color:#ffffff">' + esc(ann.title || 'THÔNG BÁO') + '</div>' +
        '<div style="color:#cbd5e1;line-height:1.4">' + esc(ann.message) + '</div>';
      document.body.appendChild(box);
      setTimeout(() => {
        try { localStorage.setItem('mf.dismissedNotice', ann.id); } catch (e) {}
        if (box.parentNode) box.parentNode.removeChild(box);
      }, 10000);
    } catch (e) {}
  }

  window.addEventListener('resize', () => {
    renderSeasonalSnowCaps();
    resizeSeasonalParticles();
  });
  document.addEventListener('visibilitychange', () => {
    syncSeasonalParticles();
  });

  applyTheme();
  applySeasonalBrandIcon();
  syncSeasonalEffects();
  if (!state.token) updateAccountUI();
  // Wait for a choice before any page or update can take remote focus.
  function startTvHome() {
    loadDiscover();
    loadUpcoming(false);
    fetchSeasonalTheme();
    setTimeout(() => { checkTvAnnouncement(); }, 1200);
    setTimeout(() => checkTvForUpdates(false), 1800);
  }
  if (state.prefs.langOnboarded) startTvHome();
  else openTvLanguageModal(true);
})();
