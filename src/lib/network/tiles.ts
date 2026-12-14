// Tile-grid layout of the 34 provinces (x = column, y = row), shaped like Vietnam.
export interface TileCell {
  x: number;
  y: number;
  abbr: string;
}

export const TILE_GRID: Record<string, TileCell> = {
  "100012": { x: 1, y: 0, abbr: "LC" },
  "100015": { x: 2, y: 0, abbr: "LCa" },
  "100008": { x: 3, y: 0, abbr: "TQ" },
  "100004": { x: 5, y: 0, abbr: "CB" },
  "100011": { x: 0, y: 1, abbr: "ĐB" },
  "100019": { x: 4, y: 1, abbr: "TN" },
  "100020": { x: 6, y: 1, abbr: "LS" },
  "100014": { x: 1, y: 2, abbr: "SL" },
  "100025": { x: 3, y: 2, abbr: "PT" },
  "100001": { x: 4, y: 2, abbr: "HN" },
  "100024": { x: 5, y: 2, abbr: "BN" },
  "100031": { x: 6, y: 2, abbr: "HP" },
  "100022": { x: 7, y: 2, abbr: "QN" },
  "100037": { x: 4, y: 3, abbr: "NB" },
  "100033": { x: 5, y: 3, abbr: "HY" },
  "100038": { x: 4, y: 4, abbr: "TH" },
  "100040": { x: 3, y: 5, abbr: "NA" },
  "100042": { x: 4, y: 6, abbr: "HT" },
  "100044": { x: 5, y: 7, abbr: "QT" },
  "100046": { x: 6, y: 8, abbr: "Huế" },
  "100048": { x: 7, y: 9, abbr: "ĐN" },
  "100051": { x: 7, y: 10, abbr: "QNg" },
  "100052": { x: 7, y: 11, abbr: "GL" },
  "100066": { x: 7, y: 12, abbr: "ĐL" },
  "100056": { x: 8, y: 13, abbr: "KH" },
  "100080": { x: 5, y: 14, abbr: "TNi" },
  "100068": { x: 7, y: 14, abbr: "LĐ" },
  "100082": { x: 4, y: 15, abbr: "ĐT" },
  "100079": { x: 6, y: 15, abbr: "HCM" },
  "100075": { x: 7, y: 15, abbr: "ĐNai" },
  "100091": { x: 3, y: 16, abbr: "AG" },
  "100092": { x: 4, y: 16, abbr: "CT" },
  "100086": { x: 5, y: 16, abbr: "VL" },
  "100096": { x: 3, y: 17, abbr: "CM" },
};

export const TILE_COLS = 9;
export const TILE_ROWS = 18;

// Island groups rendered as outline tiles east of the mainland.
export const ISLAND_TILES = [
  { key: "HS", x: 8, y: 9 },
  { key: "TS", x: 8, y: 15 },
] as const;

export const CITY_CODES = ["100001", "100048", "100079", "100092"] as const;
