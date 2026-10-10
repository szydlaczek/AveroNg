export interface MaskSlot {
  literal: string | null;
  token: string;
  optional: boolean;
}
export function compileMask(mask: string): MaskSlot[] {
  const slots: MaskSlot[] = [];
  let optional = false,
    escaped = false;
  for (const char of mask) {
    if (!escaped && char === '\\') {
      escaped = true;
      continue;
    }
    if (!escaped && char === '?') {
      optional = true;
      continue;
    }
    slots.push({
      literal: !escaped && ['9', 'a', '*'].includes(char) ? null : char,
      token: char,
      optional,
    });
    escaped = false;
  }
  return slots;
}
export function accepts(slot: MaskSlot, char: string): boolean {
  return (
    slot.literal === null &&
    (slot.token === '9' ? /^[0-9]$/ : slot.token === 'a' ? /^[a-zA-Z]$/ : /^[a-zA-Z0-9]$/).test(
      char,
    )
  );
}
export function parseMask(text: string, slots: MaskSlot[], slotChar: string): (string | null)[] {
  const values: (string | null)[] = slots.map(() => null);
  let cursor = 0;
  const formatted =
    text.length === slots.length &&
    slots.every((slot, i) => slot.literal === null || text[i] === slot.literal);
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (formatted) {
      if (accepts(slot, text[i])) values[i] = text[i];
      continue;
    }
    if (slot.literal !== null) {
      if (text[cursor] === slot.literal) cursor++;
      continue;
    }
    while (cursor < text.length) {
      const char = text[cursor++];
      if (accepts(slot, char)) {
        values[i] = char;
        break;
      }
      if (char === (slotChar.length > 1 ? (slotChar[i] ?? '_') : slotChar || '_')) break;
    }
  }
  return values;
}
export function formatMask(
  values: (string | null)[],
  slots: MaskSlot[],
  placeholder: string,
  focused: boolean,
): string {
  if (!focused && !values.some(Boolean)) return '';
  const last = values.reduce((index, value, i) => (value ? i : index), -1);
  const requiredEnd = slots.reduce((index, slot, i) => (!slot.optional ? i : index), -1);
  const end = focused ? slots.length - 1 : Math.max(last, requiredEnd);
  return slots
    .slice(0, end + 1)
    .map(
      (slot, i) =>
        slot.literal ??
        values[i] ??
        (placeholder.length > 1 ? (placeholder[i] ?? '_') : placeholder || '_'),
    )
    .join('');
}
