import { describe, expect, it } from 'vitest';
import { richText } from '../../src/text/rich.ts';

const fen = 'r2q1rk1/3bbpp1/p1n1pn1p/1p1p4/3P1B2/P1P2N1P/1P1N1PP1/1BRQK2R b K - 0 13';
const ctx = { fen, youAreBlack: true };
const squares = (html: string) => [...html.matchAll(/data-sq="([^"]+)"/g)].map((m) => m[1]);

describe('rich plan text', () => {
  it('lights up a file', () => {
    expect(squares(richText('a rook on the c-file', ctx))).toContain('c1 c2 c3 c4 c5 c6 c7 c8');
  });
  it('finds their c-pawn, not yours', () => {
    expect(squares(richText('their c-pawn is weak', ctx))).toEqual(['c3']);
  });
  it('splits "a- and b-pawns" into two links, each with a pawn picture', () => {
    const html = richText('push your a- and b-pawns', ctx);
    expect(squares(html)).toEqual(['a6', 'b5']);
    expect(html.match(/#pbP/g)).toHaveLength(2);
  });
  it('draws the pawn in "d-pawn"', () => {
    const html = richText('their c-pawn', ctx);
    expect(html).toMatch(/c-<span class="tp">.*#pwP/);
  });
  it('colours an ownerless piece by who has it', () => {
    expect(richText('the d-pawn', { fen: '4k3/8/8/3p4/8/8/8/4K3 w - - 0 1', youAreBlack: false })).toContain('#pbP');
  });
  it('lights up the centre pawns', () => {
    expect(squares(richText('your centre pawns', ctx))[0].split(' ').sort()).toEqual(['d5', 'e6']);
  });
  it('makes no links when the board on screen is another one', () => {
    expect(squares(richText('the c-file', { ...ctx, links: false }))).toEqual([]);
  });
  it('counts ranks from your side', () => {
    expect(squares(richText('Rook to the 7th rank', { youAreBlack: true }))).toEqual(['a2 b2 c2 d2 e2 f2 g2 h2']);
  });
  it('draws pieces in the owner\'s colour, keeping the words for screen readers', () => {
    const html = richText('Park your knight in front of their bishop', ctx);
    expect(html).toContain('#pbN');
    expect(html).toContain('#pwB');
    expect(html).toContain('<span class="sr">knight</span>');
  });
  it('leaves kingside and queenside alone', () => {
    expect(richText("Play on the kingside, king-side and the king's side", ctx)).not.toContain('<svg');
  });
  it('escapes text', () => {
    expect(richText('a < b', ctx)).toBe('a &lt; b');
  });
});
