// Eight made-up grocery items, drawn as vector art (180x260 each). Names are bilingual.
const INK = '#1d1466';
const defs = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs>`;
const shine = (x, y, h) => `<rect x="${x}" y="${y}" width="9" height="${h}" rx="4.500" fill="#fff" opacity=".35"/>`;
const label = (x, y, w, h, fill = '#fff') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${INK}" stroke-width="4"/>`;

const ART = {
  milk: () => `${defs('g', '#e8f1ff', '#ffffff')}
    <path d="M42 70L90 22L138 70V240Q138 250 128 250H52Q42 250 42 240Z" fill="url(#g)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M42 70H138" stroke="${INK}" stroke-width="5"/><path d="M90 22V70" stroke="${INK}" stroke-width="4" opacity=".5"/>
    <rect x="42" y="150" width="96" height="70" fill="#3b82f6" opacity=".92"/>
    <path d="M90 100C74 124 66 136 66 148C66 161 77 170 90 170C103 170 114 161 114 148C114 136 106 124 90 100Z" fill="#60a5fa" stroke="${INK}" stroke-width="5" transform="translate(0 -4)"/>
    <text x="90" y="205" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="26" fill="#fff">MILK</text>${shine(54, 84, 130)}`,
  juice: () => `${defs('g', '#f97316', '#fdba74')}
    <rect x="78" y="14" width="24" height="26" rx="6" fill="#fde047" stroke="${INK}" stroke-width="5"/>
    <path d="M66 40H114L136 78V232Q136 248 120 248H60Q44 248 44 232V78Z" fill="url(#g)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    ${label(56, 108, 68, 84)}
    <circle cx="90" cy="150" r="26" fill="#fb923c" stroke="${INK}" stroke-width="5"/><circle cx="90" cy="150" r="16" fill="#fed7aa"/>
    <path d="M90 134V166M74 150H106M78.500 138.500L101.500 161.500M101.500 138.500L78.500 161.500" stroke="#fb923c" stroke-width="3"/>
    <path d="M96 118Q110 104 124 112Q112 124 96 118Z" fill="#22c55e" stroke="${INK}" stroke-width="4"/>${shine(52, 90, 110)}`,
  cereal: () => `${defs('g', '#facc15', '#fde68a')}
    <rect x="30" y="20" width="120" height="226" rx="10" fill="url(#g)" stroke="${INK}" stroke-width="6"/>
    <rect x="30" y="20" width="120" height="30" rx="10" fill="#ef4444" stroke="${INK}" stroke-width="6"/>
    <ellipse cx="90" cy="150" rx="46" ry="22" fill="#fff" stroke="${INK}" stroke-width="5"/>
    <path d="M44 150Q50 186 90 188Q130 186 136 150Z" fill="#a5b4ff" stroke="${INK}" stroke-width="5"/>
    <g fill="#f59e0b" stroke="${INK}" stroke-width="3"><circle cx="72" cy="144" r="9"/><circle cx="92" cy="138" r="9"/><circle cx="110" cy="146" r="9"/></g>
    <text x="90" y="104" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="26" fill="${INK}">CRUNCH</text>
    <text x="90" y="226" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="18" fill="${INK}">CEREAL</text>`,
  soup: () => `${defs('g', '#cbd5e1', '#f8fafc')}
    <rect x="34" y="62" width="112" height="170" rx="12" fill="url(#g)" stroke="${INK}" stroke-width="6"/>
    <rect x="30" y="52" width="120" height="16" rx="7" fill="#94a3b8" stroke="${INK}" stroke-width="5"/><rect x="30" y="226" width="120" height="16" rx="7" fill="#94a3b8" stroke="${INK}" stroke-width="5"/>
    <rect x="34" y="92" width="112" height="108" fill="#ef4444"/><path d="M34 92H146M34 200H146" stroke="${INK}" stroke-width="5"/>
    <circle cx="90" cy="146" r="28" fill="#fb7185" stroke="${INK}" stroke-width="5"/><path d="M80 120Q90 108 100 120Q90 128 80 120Z" fill="#22c55e" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="80" cy="140" rx="6" ry="10" fill="#fff" opacity=".45"/>${shine(44, 72, 150)}`,
  coffee: () => `${defs('g', '#92400e', '#b45309')}
    <path d="M40 54H140L148 238Q148 248 138 248H42Q32 248 32 238Z" fill="url(#g)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M40 54Q90 82 140 54V32Q90 56 40 32Z" fill="#78350f" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    ${label(50, 110, 80, 96, '#fde68a')}
    <ellipse cx="90" cy="158" rx="24" ry="32" fill="#78350f" stroke="${INK}" stroke-width="5" transform="rotate(20 90 158)"/>
    <path d="M82 130Q104 156 84 188" fill="none" stroke="#fde68a" stroke-width="5" stroke-linecap="round"/>${shine(46, 78, 150)}`,
  cookies: () => `${defs('g', '#7c3aed', '#a78bfa')}
    <rect x="28" y="40" width="124" height="196" rx="14" fill="url(#g)" stroke="${INK}" stroke-width="6"/>
    <rect x="28" y="40" width="124" height="26" rx="14" fill="#5b21b6" stroke="${INK}" stroke-width="6"/>
    <circle cx="90" cy="148" r="42" fill="#d97706" stroke="${INK}" stroke-width="6"/>
    <g fill="#451a03"><circle cx="74" cy="134" r="6.500"/><circle cx="102" cy="130" r="6"/><circle cx="92" cy="156" r="7"/><circle cx="72" cy="162" r="5"/><circle cx="110" cy="158" r="5.500"/></g>
    <text x="90" y="222" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="20" fill="#fff">COOKIES</text>`,
  pasta: () => `${defs('g', '#16a34a', '#4ade80')}
    <path d="M40 24H140V44L148 60V236Q148 248 136 248H44Q32 248 32 236V60L40 44Z" fill="url(#g)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M36 44H144" stroke="${INK}" stroke-width="5" stroke-dasharray="6 5"/>
    ${label(48, 100, 84, 100, '#fef9c3')}
    <path d="M62 190C70 120 80 110 90 150C100 190 110 180 118 118" fill="none" stroke="#f59e0b" stroke-width="9" stroke-linecap="round"/>
    <path d="M66 176C74 128 84 124 92 156" fill="none" stroke="#fcd34d" stroke-width="5" stroke-linecap="round"/>
    <text x="90" y="224" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="22" fill="#fff">PASTA</text>`,
  honey: () => `${defs('g', '#f59e0b', '#fde047')}
    <rect x="48" y="26" width="84" height="34" rx="8" fill="#92400e" stroke="${INK}" stroke-width="6"/>
    <path d="M50 60H130Q154 84 154 124V220Q154 246 128 246H52Q26 246 26 220V124Q26 84 50 60Z" fill="url(#g)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    ${label(44, 112, 92, 84, '#fff7ed')}
    <path d="M90 126L112 138V164L90 176L68 164V138Z" fill="#fbbf24" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M78 148H102M90 140V158" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${shine(36, 100, 110)}`,
};

export const catalog = Object.freeze([
  { id: 'milk', name: { en: 'Fresh Milk', fa: 'شیر تازه' } },
  { id: 'juice', name: { en: 'Orange Juice', fa: 'آب پرتقال' } },
  { id: 'cereal', name: { en: 'Crunchy Cereal', fa: 'غلات صبحانه' } },
  { id: 'soup', name: { en: 'Tomato Soup', fa: 'سوپ گوجه' } },
  { id: 'coffee', name: { en: 'Coffee Beans', fa: 'دانه قهوه' } },
  { id: 'cookies', name: { en: 'Choco Cookies', fa: 'کلوچه شکلاتی' } },
  { id: 'pasta', name: { en: 'Spiral Pasta', fa: 'ماکارونی' } },
  { id: 'honey', name: { en: 'Golden Honey', fa: 'عسل طلایی' } },
]);

export function productSvg(id) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 260" width="180" height="260">${ART[id]()}</svg>`;
}

// Resolves to a 180x260 canvas for one product.
export function productCanvas(id) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 180;
      c.height = 260;
      c.getContext('2d').drawImage(img, 0, 0, 180, 260);
      resolve(c);
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(productSvg(id));
  });
}
