export type Spread = 'jam' | 'chocolate' | 'sesame' | 'cheese' | 'lemon' | 'peanut' | 'pistachioCream' | 'preserve'

/** `gloss` is how strongly a paste shines, `clear` how much of the dough
 *  shows through where it is thin, `edge` how dark its rim is against the
 *  dough. Its look is a photo, public/fill/<kind>.webp; `fine` is how many
 *  times smaller than the others' the photo is laid (a jam's petals and
 *  ridges are small), and `glow` how much light a clear paste holds. */
export const spreads: Record<
  Spread,
  { name: string; swatch: string; gloss: number; clear: number; edge: number; fine?: number; glow?: number }
> = {
  jam: { name: 'Rose jam', swatch: '#b4233c', gloss: 1, clear: 0.55, edge: 0.3, glow: 1 },
  chocolate: { name: 'Chocolate spread', swatch: '#6b3d24', gloss: 0.7, clear: 0.1, edge: 0.45 },
  sesame: { name: 'Black sesame paste', swatch: '#34312f', gloss: 0.5, clear: 0.1, edge: 0.5 },
  lemon: { name: 'Lemon curd', swatch: '#ecb538', gloss: .86, clear: .21, edge: .21, glow: .45 },
  peanut: { name: 'Peanut butter', swatch: '#b7753a', gloss: .36, clear: .06, edge: .33 },
  pistachioCream: { name: 'Pistachio cream', swatch: '#a8af58', gloss: .56, clear: .08, edge: .27 },
  preserve: { name: 'Blueberry jam', swatch: '#682247', gloss: .99, clear: .38, edge: .4, glow: .53 },
  cheese: { name: 'Cream cheese', swatch: '#f4eeda', gloss: 0.25, clear: 0, edge: 0.22 },
}
