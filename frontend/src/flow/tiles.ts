// Dish tiles: the top 3 dishes most chosen or said for this video (brief §4.5). "Kuch aur" is always the 4th.

export interface Tile {
  id: string;
  label: string;
}

const TILE_LABEL: Record<string, string> = { snacks: 'Snacks' };

export function tileLabel(id: string, name: string): string {
  return TILE_LABEL[id] ?? name;
}

/** Top 3 ids by count (ties keep insertion order) and the most-told dish (the fallback for unclear answers). */
export function rankTiles(
  counts: Record<string, number>,
  available: string[],
): { ids: string[]; mostTold: string } {
  const ids = Object.entries(counts)
    .filter(([id]) => available.includes(id))
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
  return { ids: ids.slice(0, 3), mostTold: ids[0] ?? available[0] ?? 'biryani' };
}
