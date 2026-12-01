export type Y2kFilterCategory = 'Y2K' | 'Film' | 'Vintage' | 'Dreamy' | 'Digital';

type RGBTone = readonly [number, number, number];

export interface Y2kFilterProfile {
  exposure: number;
  contrast: number;
  saturation: number;
  warmth: number;
  tint: number;
  shadowTone: RGBTone;
  highlightTone: RGBTone;
  fade: number;
  grain: number;
  vignette: number;
  bloom: number;
  lightLeak: number;
  rgbShift: number;
  scanlines: number;
}

interface Y2kFilterPreset {
  id: string;
  name: string;
  category: Y2kFilterCategory;
  description: string;
  thumbnailColors: readonly [string, string];
  profile: Y2kFilterProfile;
}

export const y2kFilters = [
  {
    id: 'digital-camera-2004',
    name: 'Digital Camera 2004',
    category: 'Digital',
    description: 'Hard flash, cool cyan shadows, punchy contrast, and fine digital noise.',
    thumbnailColors: ['#d6edf0', '#423c63'],
    profile: {
      exposure: 2, contrast: 1.28, saturation: 1.12, warmth: -3, tint: 0,
      shadowTone: [0, 7, 18], highlightTone: [5, 3, 15],
      fade: 0.01, grain: 6, vignette: 0.05, bloom: 0, lightLeak: 0, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'kodak-gold',
    name: 'Kodak Gold',
    category: 'Film',
    description: 'Golden highlights, faded shadows, film grain, and a soft vignette.',
    thumbnailColors: ['#ffe29a', '#754b45'],
    profile: {
      exposure: 3, contrast: 0.92, saturation: 0.96, warmth: 16, tint: -2,
      shadowTone: [8, 5, -5], highlightTone: [13, 7, -8],
      fade: 0.09, grain: 9, vignette: 0.17, bloom: 0.02, lightLeak: 0, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'pink-dream',
    name: 'Pink Dream',
    category: 'Dreamy',
    description: 'Soft magenta tones, glowing highlights, gentle contrast, and fine grain.',
    thumbnailColors: ['#ffe0ef', '#8e659d'],
    profile: {
      exposure: 6, contrast: 0.82, saturation: 0.86, warmth: 5, tint: 13,
      shadowTone: [7, -4, 12], highlightTone: [11, 4, 14],
      fade: 0.1, grain: 4, vignette: 0.04, bloom: 0.28, lightLeak: 0, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'cyber-blue',
    name: 'Cyber Blue',
    category: 'Digital',
    description: 'Deep blue shadows, icy highlights, strong contrast, and subtle RGB split.',
    thumbnailColors: ['#91dfe4', '#292c65'],
    profile: {
      exposure: -1, contrast: 1.3, saturation: 1.18, warmth: -13, tint: 2,
      shadowTone: [-8, 3, 18], highlightTone: [-2, 8, 20],
      fade: 0.02, grain: 4, vignette: 0.07, bloom: 0.02, lightLeak: 0, rgbShift: 2, scanlines: 0,
    },
  },
  {
    id: 'vhs-2000',
    name: 'VHS 2000',
    category: 'Y2K',
    description: 'Scanlines, analog noise, RGB separation, and small horizontal glitches.',
    thumbnailColors: ['#ed90bc', '#485477'],
    profile: {
      exposure: 1, contrast: 1.04, saturation: 1.04, warmth: 1, tint: 3,
      shadowTone: [5, 0, 10], highlightTone: [7, 2, 4],
      fade: 0.05, grain: 17, vignette: 0.06, bloom: 0, lightLeak: 0, rgbShift: 2, scanlines: 0.24,
    },
  },
  {
    id: 'disposable-film',
    name: 'Disposable Film',
    category: 'Film',
    description: 'Warm faded colors, randomized light leaks, film grain, and a vignette.',
    thumbnailColors: ['#ffe0a6', '#77527a'],
    profile: {
      exposure: 5, contrast: 0.88, saturation: 0.9, warmth: 14, tint: 1,
      shadowTone: [10, 4, -6], highlightTone: [12, 7, -8],
      fade: 0.12, grain: 12, vignette: 0.2, bloom: 0.02, lightLeak: 52, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'fuji-superia',
    name: 'Fuji Superia',
    category: 'Film',
    description: 'Crisp greens, cool cyan shadows, vivid skin tones, and fine film grain.',
    thumbnailColors: ['#b8e4c4', '#33576d'],
    profile: {
      exposure: 1, contrast: 1.12, saturation: 1.18, warmth: -4, tint: -1,
      shadowTone: [-5, 9, 9], highlightTone: [1, 5, -2],
      fade: 0.025, grain: 8, vignette: 0.09, bloom: 0, lightLeak: 0, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'polaroid-classic',
    name: 'Polaroid Classic',
    category: 'Vintage',
    description: 'Creamy instant-film whites, lifted blacks, muted color, and rounded falloff.',
    thumbnailColors: ['#f7e9c7', '#9c7772'],
    profile: {
      exposure: 7, contrast: 0.78, saturation: 0.72, warmth: 11, tint: -3,
      shadowTone: [13, 9, 1], highlightTone: [13, 9, -4],
      fade: 0.19, grain: 5, vignette: 0.22, bloom: 0.04, lightLeak: 0, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'night-flash',
    name: 'Night Flash',
    category: 'Digital',
    description: 'Bright on-camera flash, inky blue shadows, and sharp party snapshots.',
    thumbnailColors: ['#b9d1e8', '#21223c'],
    profile: {
      exposure: 4, contrast: 1.34, saturation: 1.24, warmth: -2, tint: 1,
      shadowTone: [-11, -4, 17], highlightTone: [11, 8, 3],
      fade: 0, grain: 3, vignette: 0.15, bloom: 0.06, lightLeak: 0, rgbShift: 1, scanlines: 0,
    },
  },
  {
    id: 'purple-haze',
    name: 'Purple Haze',
    category: 'Dreamy',
    description: 'Lavender shadows, rosy highlights, soft contrast, and a hazy glow.',
    thumbnailColors: ['#e1c7f5', '#634d8e'],
    profile: {
      exposure: 5, contrast: 0.86, saturation: 0.92, warmth: 2, tint: 12,
      shadowTone: [7, -6, 18], highlightTone: [10, 1, 16],
      fade: 0.11, grain: 5, vignette: 0.08, bloom: 0.31, lightLeak: 8, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'portra-soft',
    name: 'Portra Soft',
    category: 'Film',
    description: 'Soft portrait contrast, warm skin tones, gentle greens, and fine grain.',
    thumbnailColors: ['#f6dfc3', '#7c7964'],
    profile: {
      exposure: 8, contrast: 0.84, saturation: 0.83, warmth: 8, tint: 1,
      shadowTone: [7, 5, -3], highlightTone: [12, 8, 2],
      fade: 0.13, grain: 3, vignette: 0.06, bloom: 0.08, lightLeak: 0, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'summer-2003',
    name: 'Summer 2003',
    category: 'Y2K',
    description: 'Sunlit vacation warmth, saturated skies, soft halation, and a light leak.',
    thumbnailColors: ['#ffe690', '#ee986e'],
    profile: {
      exposure: 7, contrast: 1.02, saturation: 1.22, warmth: 17, tint: -1,
      shadowTone: [7, 4, -7], highlightTone: [16, 8, -8],
      fade: 0.07, grain: 7, vignette: 0.04, bloom: 0.1, lightLeak: 19, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'mono-chrome',
    name: 'Mono Chrome',
    category: 'Vintage',
    description: 'Silver-gelatin monochrome, lifted blacks, crisp contrast, and visible grain.',
    thumbnailColors: ['#e6e1d9', '#41414a'],
    profile: {
      exposure: 1, contrast: 1.18, saturation: 0, warmth: 1, tint: 0,
      shadowTone: [-3, -2, 3], highlightTone: [7, 6, 5],
      fade: 0.08, grain: 14, vignette: 0.19, bloom: 0, lightLeak: 0, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'cyber-pop',
    name: 'Cyber Pop',
    category: 'Digital',
    description: 'Electric candy color, deep contrast, split RGB edges, and subtle scanlines.',
    thumbnailColors: ['#61ebdc', '#d548b3'],
    profile: {
      exposure: 2, contrast: 1.36, saturation: 1.62, warmth: 1, tint: 4,
      shadowTone: [-5, 5, 16], highlightTone: [12, 2, 12],
      fade: 0.01, grain: 3, vignette: 0.08, bloom: 0.04, lightLeak: 0, rgbShift: 3, scanlines: 0.09,
    },
  },
  {
    id: 'sunset-film',
    name: 'Sunset Film',
    category: 'Film',
    description: 'Peach and amber highlights, dusky violet shadows, and a warm film leak.',
    thumbnailColors: ['#ffc68c', '#795472'],
    profile: {
      exposure: 3, contrast: 0.96, saturation: 1.08, warmth: 21, tint: 5,
      shadowTone: [10, -5, 12], highlightTone: [18, 5, -11],
      fade: 0.08, grain: 9, vignette: 0.16, bloom: 0.07, lightLeak: 27, rgbShift: 0, scanlines: 0,
    },
  },
  {
    id: 'dreamy-1999',
    name: 'Dreamy 1999',
    category: 'Dreamy',
    description: 'Airy pastel color, soft focus bloom, lifted shadows, and nostalgic haze.',
    thumbnailColors: ['#f4d8ea', '#9bb8d1'],
    profile: {
      exposure: 9, contrast: 0.74, saturation: 0.78, warmth: 4, tint: 7,
      shadowTone: [12, 4, 13], highlightTone: [13, 7, 14],
      fade: 0.16, grain: 4, vignette: 0.1, bloom: 0.38, lightLeak: 12, rgbShift: 0, scanlines: 0,
    },
  },
] as const satisfies readonly Y2kFilterPreset[];

export type Y2kFilterId = (typeof y2kFilters)[number]['id'];
