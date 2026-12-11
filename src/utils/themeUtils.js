export const PALETTE_PRESETS = [
  {
    id: 'classic',
    name: 'Классический крем',
    colors: { bg: '#fafaf9', card: '#ffffff', text: '#292524', accent: '#292524' },
  },
  {
    id: 'sage',
    name: 'Шалфей и эвкалипт',
    colors: { bg: '#f2f5f1', card: '#ffffff', text: '#1f2e24', accent: '#4a6b53' },
  },
  {
    id: 'blush',
    name: 'Пудровый пион',
    colors: { bg: '#fdf4f5', card: '#ffffff', text: '#3d2228', accent: '#b56576' },
  },
  {
    id: 'terracotta',
    name: 'Тёплая терракота',
    colors: { bg: '#fbf6f0', card: '#ffffff', text: '#3b241a', accent: '#b85c38' },
  },
  {
    id: 'navy',
    name: 'Вечерний сапфир (тёмная)',
    colors: { bg: '#0f172a', card: '#1e293b', text: '#f8fafc', accent: '#d4af37' },
  },
];

export const DECOR_STYLES = [
  { id: 'none', name: 'Без декора' },
  { id: 'minimal', name: 'Минимализм (линия и ромб)' },
  { id: 'hearts', name: 'Романтика (сердца)' },
  { id: 'botanical', name: 'Ботаника (веточка)' },
  { id: 'classic', name: 'Классический вензель' },
];

export const DEFAULT_BLOCKS = [
  { id: 'photographer', label: '📸 Ссылка на фотографа', visible: true },
  { id: 'table', label: '🪑 Назначенный стол', visible: true },
  { id: 'welcome', label: '💌 Приветственный текст', visible: true },
  { id: 'gallery', label: '🖼️ Фотогалерея Love Story', visible: true },
  { id: 'schedule', label: '🕒 Программа дня', visible: true },
  { id: 'dress_code', label: '👗 Дресс-код и палитра', visible: true },
  { id: 'rsvp', label: '✅ Анкета присутствия (RSVP)', visible: true },
  { id: 'songs', label: '🎵 Плейлист для диджея', visible: true },
  { id: 'guest_album', label: '📸 Живой фотоальбом от гостей (QR)', visible: true },
  { id: 'wishes', label: '📖 Книга пожеланий', visible: true },
  { id: 'wishlist', label: '🎁 Вишлист подарков', visible: true },
];

export const DEFAULT_DESIGN = {
  paletteId: 'classic',
  colors: { ...PALETTE_PRESETS[0].colors },
  decorStyle: 'minimal',
  stickyTimer: true,
  floatingRsvp: true,
  blocks: DEFAULT_BLOCKS,
};

// Парсинг сохранённого design_json с защитой от старых/неполных данных
export function parseDesign(designJson) {
  if (!designJson) return DEFAULT_DESIGN;
  try {
    const parsed = typeof designJson === 'string' ? JSON.parse(designJson) : designJson;
    const savedBlocks = Array.isArray(parsed.blocks) ? parsed.blocks : [];
    const savedMap = Object.fromEntries(savedBlocks.map((b) => [b.id, b]));

    // Сохраняем порядок пользователя и добавляем новые блоки, если они появились
    const mergedBlocks = [
      ...savedBlocks.filter((b) => DEFAULT_BLOCKS.some((def) => def.id === b.id)),
      ...DEFAULT_BLOCKS.filter((def) => !savedMap[def.id]),
    ];

    return {
      ...DEFAULT_DESIGN,
      ...parsed,
      colors: { ...DEFAULT_DESIGN.colors, ...(parsed.colors || {}) },
      blocks: mergedBlocks,
    };
  } catch {
    return DEFAULT_DESIGN;
  }
}

// --- Расчёт контрастности по стандарту WCAG 2.1 ---

function hexToRgb(hex) {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function getLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastRatio(hex1, hex2) {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Возвращает белый или тёмный текст с максимальным контрастом к фону
export function getReadableTextColor(bgHex) {
  const whiteContrast = getContrastRatio('#ffffff', bgHex);
  const darkContrast = getContrastRatio('#1c1917', bgHex);
  return whiteContrast >= darkContrast ? '#ffffff' : '#1c1917';
}

export function isLowContrast(textHex, bgHex) {
  return getContrastRatio(textHex, bgHex) < 4.5;
}

export const DRINK_OPTIONS = [
  'Игристое / шампанское',
  'Белое вино',
  'Красное вино',
  'Крепкий алкоголь',
  'Коктейли',
  'Безалкогольные напитки',
];

export function getQrCodeUrl(targetUrl, size = 200) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(targetUrl)}`;
}