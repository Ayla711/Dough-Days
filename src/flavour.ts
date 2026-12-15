import type { Flavour } from './flow.ts'

// Shader colours for each dough. raw is the unbaked dough, crust the golden
// stage of baking and dark the deepest browning; crumb is the baked inside,
// kept for when the loaf can be cut. speck adds dark seeds or bran.
export type Colours = {
  name: string
  swatch: string
  raw: [number, number, number]
  crust: [number, number, number]
  dark: [number, number, number]
  crumb: [number, number, number]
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
    speck: [0, 0, 0],
    specks: 0,
  },
  rose: {
    name: 'Rose',
    swatch: '#f2b5b5',
    raw: [1.08, 0.72, 0.72],
    crust: [1, 0.6, 0.38],
    dark: [0.62, 0.25, 0.14],
    crumb: [0.93, 0.64, 0.6],
    speck: [0, 0, 0],
    specks: 0,
  },
  cocoa: {
    name: 'Cocoa',
    swatch: '#a87454',
    raw: [0.74, 0.5, 0.36],
    crust: [0.5, 0.29, 0.16],
    dark: [0.27, 0.13, 0.06],
    crumb: [0.44, 0.26, 0.16],
    speck: [0, 0, 0],
    specks: 0,
  },
  matcha: {
    name: 'Matcha',
    swatch: '#c3d595',
    raw: [0.84, 0.93, 0.6],
    crust: [0.7, 0.62, 0.28],
    dark: [0.4, 0.3, 0.1],
    crumb: [0.6, 0.64, 0.34],
    speck: [0, 0, 0],
    specks: 0,
  },
  sesame: {
    name: 'Black sesame',
    swatch: '#b9b3ad',
    raw: [0.86, 0.8, 0.71],
    crust: [0.7, 0.54, 0.38],
    dark: [0.4, 0.25, 0.14],
    crumb: [0.64, 0.58, 0.52],
    speck: [0.07, 0.06, 0.06],
    specks: 0.85,
  },
  wheat: {
    name: 'Whole wheat',
    swatch: '#d9a774',
    raw: [0.95, 0.72, 0.5],
    crust: [0.86, 0.48, 0.2],
    dark: [0.5, 0.21, 0.07],
    crumb: [0.8, 0.6, 0.42],
    speck: [0.5, 0.28, 0.13],
    specks: 0.7,
  },
}
