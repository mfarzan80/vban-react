/**
 * Colour tokens for the data grid, derived from Vben's design tokens (CSS variables).
 * Values are CSS colour expressions, so builtin themes, custom primary colours and
 * dark mode (html.dark) apply without re-rendering.
 */

export type Mode = 'dark' | 'light';
export type PaletteName = 'error' | 'info' | 'primary' | 'secondary' | 'success' | 'warning';

export interface ColorScale {
  dark: string;
  light: string;
  main: string;
}

const hsl = (channels: string) => `hsl(${channels})`;
const shade = (color: string, mix: string, amount: number) => `color-mix(in srgb, ${color} ${amount}%, ${mix})`;

function scale(channels: string): ColorScale {
  const main = hsl(channels);
  return { dark: shade(main, 'black', 72), light: shade(main, 'white', 62), main };
}

export const primary = scale('var(--primary)');
export const secondary = scale('262 83% 58%');
export const info = scale('199 89% 48%');
export const success = scale('var(--success)');
export const warning = scale('var(--warning)');
export const error = scale('var(--destructive)');

export const palettes: Record<PaletteName, ColorScale> = { error, info, primary, secondary, success, warning };

/** Neutral scale mapped onto Vben surfaces/text. */
export const grey = {
  200: 'hsl(var(--accent))',
  300: 'hsl(var(--border))',
  400: 'hsl(var(--muted-foreground) / 0.5)',
  500: 'hsl(var(--muted-foreground))',
  600: 'hsl(var(--muted-foreground))',
  800: 'hsl(var(--foreground))',
} as const;

/** Translucent version of a colour: hex → rgba(), any other CSS colour → color-mix(). */
export function alpha(color: string, opacity: number): string {
  if (/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(color)) {
    const h = color.slice(1);
    const n = Number.parseInt(h.length === 3 ? [...h].map((c) => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${opacity})`;
  }
  return `color-mix(in srgb, ${color} ${Math.round(opacity * 100)}%, transparent)`;
}

export const radius = { md: 8, sm: 6 } as const;
export const fontFamily = 'var(--font-family)';
