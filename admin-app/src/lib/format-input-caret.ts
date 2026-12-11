const isSignificant = (char: string) => /[A-Za-z0-9]/.test(char);

/**
 * Formats an input's current value and keeps the caret where the user was typing.
 *
 * A controlled input whose formatted value differs from what was typed (e.g. "PB10ZM" →
 * "PB10 ZM") has its caret thrown to the end by React, so a backspace or edit in the middle of a
 * plate / licence number jumps the cursor. This writes the formatted value to the DOM directly,
 * places the caret after the same number of letters/digits it was after, and returns the value
 * for state — React then finds the DOM already matching and leaves the caret alone.
 */
export function formatInputPreservingCaret(
  input: HTMLInputElement,
  format: (raw: string) => string
): string {
  const raw = input.value;
  const formatted = format(raw);
  const caret = input.selectionStart;
  if (caret === null || formatted === raw) return formatted;

  const significantBeforeCaret = [...raw.slice(0, caret)].filter(
    isSignificant
  ).length;
  let position = 0;
  let seen = 0;
  while (position < formatted.length && seen < significantBeforeCaret) {
    if (isSignificant(formatted[position])) seen += 1;
    position += 1;
  }

  input.value = formatted;
  input.setSelectionRange(position, position);
  return formatted;
}
