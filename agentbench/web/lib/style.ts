// Configuration keys: color AND shape, so charts survive grayscale.
export const CONFIG_STYLE = [
  { glyph: "●", color: "#2c5b8a", shape: "circle" }, { glyph: "■", color: "#17766e", shape: "square" },
  { glyph: "◆", color: "#8a5a12", shape: "diamond" }, { glyph: "▲", color: "#5f6672", shape: "triangle" },
] as const;
export const styleFor = (i: number) => CONFIG_STYLE[i % CONFIG_STYLE.length];
