import type { Flavour } from './flow.ts'

// Shader colours for each dough. raw is the unbaked dough, crust the golden
// stage of baking and dark the deepest browning; crumb is the baked inside,
// kept for when the loaf can be cut. cut is what shows inside a scored cut
// that opened in the oven: mostly the gold of fresh bread, with a little of
// the dough's own colour. speck adds dark seeds or bran.
export type Colours = {
  name: string
  swatch: string
  raw: [number, number, number]
  crust: [number, number, number]
  dark: [number, number, number]
  crumb: [number, number, number]
  cut: [number, number, number]
  speck: [number, number, number]
  specks: number
}

export const flavours: Record<Flavour, Colours> = {
  plain: {
    name: 'Plain',
    swatch: '#f6e3c6',
    raw: [1.076, 0.9, 0.706],
    crust: [1.01, 0.61, 0.21],
    dark: [0.66, 0.241, 0.059],
    crumb: [1, 0.93, 0.8],
    cut: [1.037, 0.788, 0.492],
    speck: [0, 0, 0],
    specks: 0,
  },
  rose: {
    name: 'Rose',
    swatch: '#eccdc4',
    raw: [1.05, 0.78, 0.74],
    crust: [1, 0.6, 0.38],
    dark: [0.62, 0.25, 0.14],
    crumb: [0.92, 0.72, 0.66],
    cut: [1.04, 0.74, 0.58],
    speck: [0, 0, 0],
    specks: 0,
  },
  cocoa: {
    name: 'Cocoa',
    swatch: '#b98f74',
    raw: [0.78, 0.56, 0.42],
    crust: [0.62, 0.38, 0.2],
    dark: [0.34, 0.16, 0.07],
    crumb: [0.52, 0.34, 0.23],
    cut: [0.72, 0.47, 0.3],
    speck: [0, 0, 0],
    specks: 0,
  },
  matcha: {
    name: 'Matcha',
    swatch: '#d5d6a6',
    raw: [0.9, 0.93, 0.63],
    crust: [0.76, 0.73, 0.38],
    dark: [0.58, 0.44, 0.17],
    crumb: [0.86, 0.87, 0.6],
    cut: [0.92, 0.87, 0.5],
    speck: [0, 0, 0],
    specks: 0,
  },
  sesame: {
    name: 'Black sesame',
    swatch: '#c9c0b2',
    raw: [0.9, 0.83, 0.72],
    crust: [0.7, 0.54, 0.38],
    dark: [0.4, 0.25, 0.14],
    crumb: [0.68, 0.61, 0.53],
    cut: [0.86, 0.73, 0.56],
    speck: [0.16, 0.14, 0.13],
    specks: 0.7,
  },
  wheat: {
    name: 'Whole wheat',
    swatch: '#d8b084',
    raw: [0.96, 0.76, 0.56],
    crust: [0.88, 0.5, 0.2],
    dark: [0.52, 0.22, 0.07],
    crumb: [0.8, 0.62, 0.44],
    cut: [0.95, 0.7, 0.42],
    speck: [0.5, 0.28, 0.13],
    specks: 0.7,
  },
}
