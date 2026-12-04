// Box shadows from the design's elevation classes. React Native 0.83 renders
// CSS box-shadow strings natively on Android and iOS.

export const elev = {
  e1: '0 1px 2px rgba(15,23,42,0.05), 0 1px 3px rgba(15,23,42,0.04)',
  e2: '0 2px 4px rgba(15,23,42,0.05), 0 6px 16px -4px rgba(15,23,42,0.09)',
  e3: '0 8px 28px -6px rgba(15,23,42,0.16), 0 2px 6px rgba(15,23,42,0.06)',
  // Web parity: flat, no glow (the design sets .elev-brand to box-shadow:none).
  brand: '0 0 0 0 rgba(0,0,0,0)',
  md: '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)',
  lg: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
  xl: '0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
  sm: '0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)',
  '2xl': '0 25px 50px -12px rgba(0,0,0,0.25)',
} as const;

/** Names the design compiler looks up (`elev-1`, `shadow-sm`). */
export const shadowTokens = {
  elev1: elev.e1,
  elev2: elev.e2,
  elev3: elev.e3,
  elevBrand: elev.brand,
  sm: elev.sm,
  md: elev.md,
  lg: elev.lg,
  xl: elev.xl,
  '2xl': elev['2xl'],
} as const;

export const meshes = {
  brand:
    'radial-gradient(110% 80% at 8% 0%, #2C7BFF 0%, rgba(44,123,255,0) 55%), radial-gradient(95% 85% at 100% 8%, #6E4BFF 0%, rgba(110,75,255,0) 52%), linear-gradient(150deg, #123E9C, #0B1E46)',
  warm:
    'radial-gradient(100% 80% at 0% 0%, #FFD9A8 0%, rgba(255,217,168,0) 55%), radial-gradient(90% 80% at 100% 20%, #FFB3C7 0%, rgba(255,179,199,0) 50%), linear-gradient(140deg, #FFF3E4, #FFE9F0)',
  mint:
    'radial-gradient(100% 80% at 10% 0%, #A8F0D2 0%, rgba(168,240,210,0) 55%), radial-gradient(90% 80% at 100% 30%, #BEE3FF 0%, rgba(190,227,255,0) 52%), linear-gradient(140deg, #EAFBF3, #E8F4FF)',
  map:
    'radial-gradient(circle at 30% 20%, #C7E0F4 0%, rgba(199,224,244,0) 40%), radial-gradient(circle at 80% 60%, #E5F3DC 0%, rgba(229,243,220,0) 45%), radial-gradient(circle at 50% 90%, #FAEED5 0%, rgba(250,238,213,0) 40%), linear-gradient(135deg, #EAF0F6, #DDE6EE)',
} as const;

/** Tailwind ring-N: a spread-only shadow that sits outside the box without changing layout. */
export function ring(color: string, width = 1): string {
  return `0 0 0 ${width}px ${color}`;
}

/** Combine several shadow strings into one box-shadow value. */
export function shadows(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(', ');
}
