/** Where a dropdown menu goes in the window: next to its trigger, flipped or shifted to stay on screen. */

export type MenuSide = 'top' | 'bottom';
export type MenuAlign = 'start' | 'center' | 'end';

export interface Box {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
}

/** Gap between the trigger and the menu, and the menu's minimum distance from the window edges. */
export const MENU_GAP = 8;

export function placeMenu(
  anchor: Box,
  menu: { width: number; height: number },
  viewport: { width: number; height: number },
  side: MenuSide,
  align: MenuAlign,
): { top: number; left: number } {
  const wanted =
    align === 'start' ? anchor.left : align === 'end' ? anchor.right - menu.width : anchor.left + (anchor.width - menu.width) / 2;
  const maxLeft = Math.max(MENU_GAP, viewport.width - menu.width - MENU_GAP);
  const left = Math.min(Math.max(wanted, MENU_GAP), maxLeft);

  const below = anchor.bottom + MENU_GAP;
  const above = anchor.top - MENU_GAP - menu.height;
  const fitsBelow = below + menu.height <= viewport.height - MENU_GAP;
  const fitsAbove = above >= MENU_GAP;
  const top = side === 'top' ? (fitsAbove || !fitsBelow ? above : below) : fitsBelow || !fitsAbove ? below : above;
  return { top: Math.max(MENU_GAP, top), left };
}
