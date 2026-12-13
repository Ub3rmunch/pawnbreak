// Keyboard shortcuts. The on-screen <kbd> hints show the same keys.
import { act } from './actions.ts';
import { content } from './content.ts';
import { PIECE_KINDS } from './logic/endgame.ts';
import { PAWN_KEYS, findGroup } from './screens/endgame.ts';
import { app, goBack } from './state.ts';

/** Handles one key press. Returns true if the screen needs re-rendering. */
export function handleKey(e: KeyboardEvent): boolean {
  const target = e.target as HTMLElement;
  if (target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return false;
  const k = e.key.toLowerCase(), v = app.view;
  const onButton = target.tagName === 'BUTTON'; // Enter on a focused button presses that button instead

  if (k === 'escape' || k === 'backspace') { e.preventDefault(); return goBack(); }

  // Keep Tab inside an open sheet, so focus never lands on the screen behind it.
  if (k === 'tab' && app.sheet) {
    const buttons = [...document.querySelectorAll<HTMLElement>('.sheet button')];
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const next = e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length;
    e.preventDefault();
    buttons[next]?.focus();
    return false;
  }

  // A sheet is open: number keys pick an option.
  if (app.sheet?.kind === 'side') {
    const side = content.shapes[app.sheet.shape].sides[Number(k) - 1];
    if (side) { act('side', { id: side.id }); return true; }
    return false;
  }
  if (app.sheet?.kind === 'group') {
    const option = findGroup(app.sheet.group).options?.[Number(k) - 1];
    if (option) { act('end', { id: option.type }); return true; }
    return false;
  }

  switch (v.name) {
    case 'home':
      if (k === 'o') { act('opening'); return true; }
      if (k === 'c') { act('checklist'); return true; }
      if (k === 'm') { act('middlegame'); return true; }
      if (k === 'e') { act('endgame'); return true; }
      return false;
    case 'middlegame':
      if (k >= '1' && k <= '9' && content.shapes[Number(k) - 1]) { act('shape', { i: String(Number(k) - 1) }); return true; }
      if (k === '0' || k === 'n') { act('describe'); return true; }
      return false;
    case 'endgame': {
      if (k >= '1' && k <= '8') { // 1-4 your pieces, 5-8 theirs, in the order N B R Q
        const i = Number(k) - 1;
        act('piece', { w: i < 4 ? 'me' : 'them', k: PIECE_KINDS[i % 4] });
        return true;
      }
      if (k === 'enter' && !onButton) { act('show-endgame'); return true; }
      if (PAWN_KEYS[k]) { act('passer', { o: PAWN_KEYS[k] }); return true; }
      return false;
    }
    case 'questions':
      if (k === 'enter' && !onButton) { act('show-answers'); return true; }
      return false;
    case 'checklist': {
      const last = v.step >= v.answers.length;
      if (!last && (k === 'y' || k === 'n')) { act('check', { v: k === 'y' ? 'yes' : 'no' }); return true; }
      if (!last && v.answers[v.step] !== null && (k === 'arrowright' || (k === 'enter' && !onButton))) { act('check-next'); return true; }
      if (k === 'arrowleft' && v.step > 0) { act('check-step', { i: String(v.step - 1) }); return true; }
      if (last && k === 'r') { act('check-restart'); return true; }
      return false;
    }
    case 'plans': {
      const plan = content.plans[v.ids[v.index]];
      if (k >= '1' && k <= '9' && v.ids[Number(k) - 1]) { act('pick', { i: String(Number(k) - 1) }); return true; }
      if (k === 'arrowright' || k === 'arrowleft') {
        const dir = k === 'arrowright' ? 1 : -1;
        if (v.showHow && plan.how) v.step = (v.step + dir + plan.how.length) % plan.how.length;
        else { v.index = (v.index + dir + v.ids.length) % v.ids.length; v.whyOpen = false; }
        return true;
      }
      if (k === 'h' && plan.how) { act('how'); return true; }
      if (k === 'm' && v.source.kind === 'opening' && v.index === v.ids.length - 1) { act('middlegame'); return true; }
      return false;
    }
    default:
      return false;
  }
}
