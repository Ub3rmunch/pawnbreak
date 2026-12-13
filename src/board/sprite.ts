// Puts the 12 piece drawings into the page once, as <symbol>s that every board <use>s.
// The drawings are the Pawnbreak set in ./pieces/ (wP.svg = white pawn, bK.svg = black king, ...).
const files = import.meta.glob('./pieces/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export function pieceSprite(): string {
  let symbols = '';
  for (const [path, svg] of Object.entries(files)) {
    const code = path.slice(-6, -4); // "./pieces/wP.svg" -> "wP"
    const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 45 45';
    const inner = svg.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '');
    symbols += `<symbol id="p${code}" viewBox="${viewBox}">${inner}</symbol>`;
  }
  // The soft shadow under arrows and marks; sizes are in board squares.
  const shade = '<filter id="pb-shade" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy=".03" stdDeviation=".035" flood-color="#000" flood-opacity=".6"/></filter>';
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${shade}</defs>${symbols}</svg>`;
}
