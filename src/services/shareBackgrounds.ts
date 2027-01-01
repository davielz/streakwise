import { mixHex, sanitizeSvgId } from './shareLayout';

export type ShareBgKey =
  | 'fajar'
  | 'malam'
  | 'kontur'
  | 'sutra'
  | 'prisma'
  | 'bara'
  | 'kabut'
  | 'warna';

export const SHARE_BG_KEYS: readonly ShareBgKey[] = [
  'fajar',
  'malam',
  'kontur',
  'sutra',
  'prisma',
  'bara',
  'kabut',
  'warna',
];

export interface ShareBackgroundDef {
  key: ShareBgKey;
  watermarkColor: string;
  draw: (
    h: number,
    uid: string,
    habitColorHex: string,
    isThumbnail?: boolean,
  ) => string;
}

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}

function ridge(
  y: number,
  amp: number,
  seed: number,
  h: number,
  fill: string,
): string {
  const r = rng(seed);
  let p: [number, number][] = [];
  for (let i = 0; i <= 4; i += 1) {
    p.push([i * 270, y - r() * amp]);
  }
  let j = amp * 0.45;
  for (let n = 0; n < 4; n += 1) {
    const q: [number, number][] = [p[0]];
    for (let i = 1; i < p.length; i += 1) {
      const a = p[i - 1];
      const b = p[i];
      q.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (r() - 0.5) * j], b);
    }
    p = q;
    j *= 0.55;
  }
  const coords = p.map((v) => `${v[0].toFixed(0)} ${v[1].toFixed(0)}`).join('L');
  return `<path d="M0 ${h}L${coords}L1080 ${h}Z" fill="${fill}"/>`;
}

const lin = (
  id: string,
  stops: readonly (readonly [number, string, number?])[],
  x2 = 0,
  y2 = 1,
): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
    .map(
      ([offset, color, alpha = 1]) =>
        `<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`,
    )
    .join('')}</linearGradient>`;

const rad = (id: string, color: string, alpha = 1): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${alpha}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

const full = (h: number, fill: string): string =>
  `<rect width="1080" height="${h}" fill="${fill}"/>`;

const blob = (
  id: string,
  x: number,
  y: number,
  rx: number,
  ry: number,
): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;

export const SHARE_BACKGROUNDS: Record<ShareBgKey, ShareBackgroundDef> = {
  fajar: {
    key: 'fajar',
    watermarkColor: '#FFFFFF',
    draw: (h, rawUid) => {
      const u = sanitizeSvgId(rawUid);
      return `<defs>${lin(u + 's', [
        [0, '#171A45'],
        [0.38, '#6B3F7A'],
        [0.68, '#EB7560'],
        [1, '#FFC98F'],
      ])}${rad(u + 'g', '#FFE3A8', 0.9)}</defs>${full(h, `url(#${u}s)`)}${blob(
        u + 'g',
        830,
        h * 0.13,
        330,
        330,
      )}<circle cx="830" cy="${h * 0.13}" r="92" fill="#FFE9BC"/>${ridge(
        h * 0.76,
        200,
        11,
        h,
        '#9A4E6E',
      )}${ridge(h * 0.82, 190, 23, h, '#633058')}${ridge(
        h * 0.89,
        160,
        37,
        h,
        '#3A1D41',
      )}${ridge(h * 0.95, 110, 53, h, '#1B1028')}`;
    },
  },
  malam: {
    key: 'malam',
    watermarkColor: '#FFFFFF',
    draw: (h, rawUid) => {
      const u = sanitizeSvgId(rawUid);
      const r = rng(91);
      let stars = '';
      for (let i = 0; i < 150; i += 1) {
        stars += `<circle cx="${r() * 1080}" cy="${r() * h * 0.8}" r="${r() * 2.6 + 0.6}" fill="#FFFFFF" opacity="${(r() * 0.7 + 0.2).toFixed(2)}"/>`;
      }
      return `<defs>${lin(u + 's', [
        [0, '#040615'],
        [0.55, '#0E1B42'],
        [1, '#163A52'],
      ])}${lin(
        u + 'a',
        [
          [0, '#3CF2C0', 0],
          [0.5, '#3CF2C0', 0.55],
          [1, '#6A7BFF', 0],
        ],
        1,
        0,
      )}</defs>${full(h, `url(#${u}s)`)}${stars}<path d="M-50 ${h * 0.2}C250 ${h * 0.04} 520 ${h * 0.3} 1130 ${h * 0.06}L1130 ${h * 0.14}C620 ${h * 0.36} 300 ${h * 0.14} -50 ${h * 0.32}Z" fill="url(#${u}a)"/><path d="M-50 ${h * 0.27}C300 ${h * 0.15} 700 ${h * 0.34} 1130 ${h * 0.18}L1130 ${h * 0.2}C700 ${h * 0.39} 320 ${h * 0.22} -50 ${h * 0.34}Z" fill="url(#${u}a)" opacity="0.6"/>${ridge(
        h * 0.86,
        200,
        71,
        h,
        '#0C1A2E',
      )}${ridge(h * 0.94, 130, 83, h, '#050A14')}`;
    },
  },
  kontur: {
    key: 'kontur',
    watermarkColor: '#F1F5E4',
    draw: (h, rawUid, _habitColorHex, isThumbnail = false) => {
      const u = sanitizeSvgId(rawUid);
      let lines = '';
      const centers: readonly [number, number, number][] = [
        [120, h * 0.1, 1],
        [990, h * 0.86, 3],
      ];
      for (const [cx, cy, p] of centers) {
        for (let k = 1; k <= 15; k += 1) {
          const R = k * 58;
          let d = '';
          for (let i = 0; i <= 90; i += 1) {
            const a = (i / 90) * Math.PI * 2;
            const q =
              R *
              (1 +
                0.14 * Math.sin(3 * a + p + k * 0.12) +
                0.07 * Math.sin(5 * a + p * 2) +
                0.03 * Math.sin(9 * a + k * 0.3));
            d +=
              (i ? 'L' : 'M') +
              (cx + Math.cos(a) * q).toFixed(1) +
              ' ' +
              (cy + Math.sin(a) * q).toFixed(1);
          }
          const strokeWidth = isThumbnail ? 6 : k % 5 ? 2 : 4;
          const opacity = isThumbnail ? 0.6 : k % 5 ? 0.2 : 0.4;
          lines += `<path d="${d}Z" fill="none" stroke="#D5E3B8" stroke-width="${strokeWidth}" opacity="${opacity}"/>`;
        }
      }
      return `<defs>${lin(
        u + 's',
        [
          [0, '#24382B'],
          [1, '#111D17'],
        ],
        1,
        1,
      )}</defs>${full(h, `url(#${u}s)`)}${lines}`;
    },
  },
  sutra: {
    key: 'sutra',
    watermarkColor: '#FFE7C7',
    draw: (h, rawUid, _habitColorHex, isThumbnail = false) => {
      const u = sanitizeSvgId(rawUid);
      let lines = '';
      const strokeWidth = isThumbnail ? 6 : 2.2;
      const opacityAttr = isThumbnail ? ' opacity="0.6"' : '';
      for (let i = 0; i < 34; i += 1) {
        const d = i * 11;
        lines += `<path d="M-40 ${h * 0.02 + d}C300 ${h * 0.2 + d * 0.4} 640 ${-h * 0.08 + d * 1.9} 1120 ${h * 0.13 + d * 0.7}" fill="none" stroke="url(#${u}g)" stroke-width="${strokeWidth}"${opacityAttr}/>`;
        lines += `<path d="M-40 ${h * 0.95 - d * 0.6}C380 ${h * 0.72 - d * 1.5} 700 ${h * 1.06 - d * 0.5} 1120 ${h * 0.8 - d}" fill="none" stroke="url(#${u}g)" stroke-width="${strokeWidth}"${opacityAttr}/>`;
      }
      return `<defs>${lin(
        u + 's',
        [
          [0, '#4A0F28'],
          [0.55, '#23061A'],
          [1, '#3A0C24'],
        ],
        1,
        1,
      )}${lin(
        u + 'g',
        [
          [0, '#E9B872', 0.05],
          [0.5, '#FFE0AC', 0.65],
          [1, '#E57B8E', 0.1],
        ],
        1,
        0,
      )}</defs>${full(h, `url(#${u}s)`)}${lines}`;
    },
  },
  prisma: {
    key: 'prisma',
    watermarkColor: '#FFFFFF',
    draw: (h, rawUid) => {
      const u = sanitizeSvgId(rawUid);
      return `<defs>${rad(u + 'a', '#8B5CF6')}${rad(u + 'b', '#06B6D4')}${rad(
        u + 'c',
        '#FB7185',
      )}${rad(u + 'd', '#2563EB')}</defs>${full(h, '#241454')}${blob(
        u + 'a',
        80,
        h * 0.12,
        850,
        h * 0.45,
      )}${blob(u + 'b', 1060, h * 0.3, 700, h * 0.4)}${blob(
        u + 'c',
        900,
        h * 0.93,
        820,
        h * 0.42,
      )}${blob(u + 'd', 60, h * 0.82, 760, h * 0.4)}`;
    },
  },
  bara: {
    key: 'bara',
    watermarkColor: '#FFE9D6',
    draw: (h, rawUid) => {
      const u = sanitizeSvgId(rawUid);
      const r = rng(7);
      let sparks = '';
      for (let i = 0; i < 90; i += 1) {
        const y = h * (1 - r() * r());
        const cx = r() * 1080;
        const radius = r() * 5 + 1;
        const fill = r() > 0.5 ? '#FFC15A' : '#FF7A2F';
        const opacity = (0.25 + (0.7 * y) / h * r()).toFixed(2);
        sparks += `<circle cx="${cx}" cy="${y}" r="${radius}" fill="${fill}" opacity="${opacity}"/>`;
      }
      return `<defs>${rad(u + 'a', '#FF6A13', 0.95)}${rad(
        u + 'b',
        '#C0143C',
        0.75,
      )}${rad(u + 'c', '#FFB020', 0.4)}</defs>${full(h, '#140605')}${blob(
        u + 'b',
        0,
        h * 0.62,
        800,
        h * 0.45,
      )}${blob(u + 'a', 600, h * 1.02, 900, h * 0.42)}${blob(
        u + 'c',
        1050,
        0,
        600,
        h * 0.35,
      )}${sparks}`;
    },
  },
  kabut: {
    key: 'kabut',
    watermarkColor: '#FFFFFF',
    draw: (h, rawUid) => {
      const u = sanitizeSvgId(rawUid);
      return `<defs>${lin(u + 's', [
        [0, '#CFDEDC'],
        [1, '#F6EFE6'],
      ])}${lin(u + 'f', [
        [0, '#F1EEE7', 0],
        [1, '#F1EEE7', 0.8],
      ])}</defs>${full(h, `url(#${u}s)`)}<circle cx="220" cy="${h * 0.11}" r="74" fill="#FFF9EC"/>${ridge(
        h * 0.72,
        230,
        5,
        h,
        '#B9CBC6',
      )}<rect y="${h * 0.64}" width="1080" height="${h * 0.14}" fill="url(#${u}f)"/>${ridge(
        h * 0.8,
        210,
        19,
        h,
        '#90ABA5',
      )}<rect y="${h * 0.73}" width="1080" height="${h * 0.11}" fill="url(#${u}f)" opacity="0.7"/>${ridge(
        h * 0.88,
        180,
        29,
        h,
        '#688A84',
      )}${ridge(h * 0.96, 120, 41, h, '#3F605C')}`;
    },
  },
  warna: {
    key: 'warna',
    watermarkColor: '#FFFFFF',
    draw: (h, rawUid, habitColorHex) => {
      const u = sanitizeSvgId(rawUid);
      const top = mixHex(habitColorHex, '#FFFFFF', 0.25);
      const bottom = mixHex(habitColorHex, '#17100E', 0.65);
      return `<defs>${lin(
        u + 's',
        [
          [0, top],
          [0.5, habitColorHex],
          [1, bottom],
        ],
        0.6,
        1,
      )}</defs>${full(h, `url(#${u}s)`)}<g fill="none" stroke="#FFFFFF" opacity="0.14" stroke-width="56"><circle cx="1010" cy="${h * 0.08}" r="250"/><circle cx="1010" cy="${h * 0.08}" r="400"/><circle cx="40" cy="${h * 0.96}" r="280"/></g>`;
    },
  },
};
