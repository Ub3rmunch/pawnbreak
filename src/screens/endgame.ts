// "What's left on the board?": the Pawns row, the You/Them piece tiles, and the group question sheet.
import { drawBoard, pawnFen, pieceIcons } from '../board/board.ts';
import { content } from '../content.ts';
import { esc } from '../html.ts';
import { PIECE_KINDS, PIECE_NAMES, type PieceCounts, type PieceKind } from '../logic/endgame.ts';
import type { EndgameGroup, Passer, Square } from '../types.ts';

/** The 5 "Pawns" tiles: answer, label, your pawns, their pawns, passed pawns to tint, key. */
const PAWN_TILES: [Passer, string, Square[], Square[], Square[], string][] = [
  ['None', 'No passed pawns', ['c4', 'e4'], ['c5', 'e5'], [], 'n'],
  ['Mine', 'I have one', ['c4', 'e4', 'h5'], ['c5', 'e5'], ['h5'], 'm'],
  ['Theirs', 'They have one', ['c4', 'e4'], ['c5', 'e5', 'a3'], ['a3'], 't'],
  ['Both', 'We both have one', ['c4', 'e4', 'h5'], ['c5', 'e5', 'a3'], ['h5', 'a3'], 'b'],
  ['NoPawns', 'No pawns left', [], [], [], '0'],
];
/** Keys on the endgame screen: N M T B 0 pick the Pawns tile. */
export const PAWN_KEYS: Record<string, Passer> = Object.fromEntries(PAWN_TILES.map((t) => [t[5], t[0]]));

const passPicture = (mine: Square[], theirs: Square[], tint: Square[]) =>
  drawBoard({ fen: pawnFen(mine, theirs), flip: false }, 'Passed pawns', { ranks: [2, 7], highlight: tint, className: 'pic' });

function pieceTileIcons(kind: PieceKind, who: 'me' | 'them', n: number): string {
  const one = `<svg viewBox="0 0 45 45" class="pc"><use href="#p${who === 'me' ? 'w' : 'b'}${kind}"/></svg>`;
  return `<span class="pcs ${n ? '' : 'zero'} ${n === 2 ? 'two' : ''}">${n === 2 ? one + one : one}</span>`;
}

export function endgameScreen(passer: Passer, pieces: PieceCounts): string {
  const pawnTiles = PAWN_TILES.map(([value, label, mine, theirs, tint, key]) =>
    `<button class="tile ${passer === value ? 'on' : ''}" aria-pressed="${passer === value}" data-a="passer" data-o="${value}">${passPicture(mine, theirs, tint)}<span class="name">${esc(label)}</span><kbd>${key.toUpperCase()}</kbd></button>`).join('');

  const pieceRows = (['me', 'them'] as const).map((who, row) => {
    const tiles = PIECE_KINDS.map((kind, i) => {
      const n = pieces[who][kind], name = PIECE_NAMES[kind];
      const text = n ? `${n} ${name}${n > 1 ? 's' : ''}` : name[0].toUpperCase() + name.slice(1);
      // Screen readers hear "Your knight, 0" style names: the hidden words fill in what the picture shows.
      return `<button class="tile pct ${n ? 'on' : ''}" style="grid-row:${row * 2 + 2}" data-a="piece" data-w="${who}" data-k="${kind}" aria-pressed="${n > 0}">${pieceTileIcons(kind, who, n)}<span class="name"><span class="sr">${who === 'me' ? 'Your' : 'Their'} </span>${text}<span class="sr">${n ? '' : ' (none)'}</span></span><kbd aria-hidden="true">${row * 4 + i + 1}</kbd></button>`;
    }).join('');
    return `<span class="who" style="grid-row:${row * 2 + 1}">${who === 'me' ? 'You' : 'Them'}</span>${tiles}`;
  }).join('');

  return `<h2>What's left on the board?</h2>
  <h3 class="sec">Pawns</h3><p class="label">Does anyone have a pawn nobody can stop? Or are the pawns all gone?</p>
  <div class="pass">${pawnTiles}</div>
  <h3 class="sec">Pieces</h3><p class="label">Tap a piece once if there's one, twice if there are two. Kings don't count.</p>
  <div class="pcgrid">${pieceRows}
  </div><div class="gorow"><button class="go" data-a="show-endgame">Show me plans <kbd>Enter</kbd></button></div>`;
}

export function findGroup(id: string): EndgameGroup {
  const group = [...content.groups, ...content.noPawnGroups].find((g) => g.id === id);
  if (!group) throw new Error(`No endgame group "${id}"`);
  return group;
}

/** The follow-up question for a group, e.g. "Which one is yours?" */
export function groupSheet(groupId: string): string {
  const g = findGroup(groupId);
  const tiles = (g.options ?? []).map((o, i) =>
    `<button class="tile eopt" data-a="end" data-id="${o.type}">${pieceIcons(o.icons, o.squareColours)}<span class="name">${esc(o.label)}</span><kbd>${i + 1}</kbd></button>`).join('');
  return `<div class="scrim" data-a="close"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(g.ask)}" data-stop="1">
  <h2 style="margin-bottom:16px">${esc(g.ask)}</h2>
  <div class="sides">${tiles}</div></div></div>`;
}
