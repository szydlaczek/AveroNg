export interface AvColorPickerRGB {
  r: number;
  g: number;
  b: number;
}
export interface AvColorPickerHSB {
  h: number;
  s: number;
  b: number;
}
export type AvColorPickerValue = string | AvColorPickerRGB | AvColorPickerHSB;
export type AvColorPickerFormat = 'hex' | 'rgb' | 'hsb';

export const clamp = (value: number, max: number): number => Math.min(max, Math.max(0, value));
export function hsbToRgb({ h, s, b }: AvColorPickerHSB): AvColorPickerRGB {
  const hue = (h % 360) / 60;
  const chroma = (b / 100) * (s / 100);
  const x = chroma * (1 - Math.abs((hue % 2) - 1));
  const m = b / 100 - chroma;
  const channels =
    hue < 1
      ? [chroma, x, 0]
      : hue < 2
        ? [x, chroma, 0]
        : hue < 3
          ? [0, chroma, x]
          : hue < 4
            ? [0, x, chroma]
            : hue < 5
              ? [x, 0, chroma]
              : [chroma, 0, x];
  const [r, g, blue] = channels.map((channel) => Math.round((channel + m) * 255));
  return { r, g, b: blue };
}
export function rgbToHsb({ r, g, b }: AvColorPickerRGB): AvColorPickerHSB {
  const [red, green, blue] = [r, g, b].map((channel) => channel / 255);
  const max = Math.max(red, green, blue),
    min = Math.min(red, green, blue),
    delta = max - min;
  let h = 0;
  if (delta)
    h =
      max === red
        ? ((green - blue) / delta) % 6
        : max === green
          ? (blue - red) / delta + 2
          : (red - green) / delta + 4;
  return { h: (h * 60 + 360) % 360, s: max ? (delta / max) * 100 : 0, b: max * 100 };
}
export function toHex(color: AvColorPickerHSB): string {
  const { r, g, b } = hsbToRgb(color);
  return [r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('');
}
export function parseColor(value: unknown): AvColorPickerHSB | null {
  if (typeof value === 'string') {
    let hex = value.trim().replace(/^#/, '');
    if (!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex)) return null;
    if (hex.length === 3) hex = [...hex].map((char) => char + char).join('');
    return rgbToHsb({
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    });
  }
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const finite = (key: string): boolean =>
    typeof record[key] === 'number' && Number.isFinite(record[key]);
  if (['r', 'g', 'b'].every(finite))
    return rgbToHsb({
      r: clamp(record['r'] as number, 255),
      g: clamp(record['g'] as number, 255),
      b: clamp(record['b'] as number, 255),
    });
  if (['h', 's', 'b'].every(finite))
    return {
      h: clamp(record['h'] as number, 360),
      s: clamp(record['s'] as number, 100),
      b: clamp(record['b'] as number, 100),
    };
  return null;
}
