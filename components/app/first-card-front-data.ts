// Printed fields of the front of the first card, copied from the supplied card HTML.
// The text uses the private-use glyph variants (U+F70A, U+F70E ...) of the bundled card font, so keep the \u escapes.
export type FirstCardField = { id: string; x: number; y: number; size: number; fill: string; stroke: number; text: string }

export const FIRST_CARD_FIELDS: readonly FirstCardField[] = [
  {
    id: 'number',
    x: 345.1,
    y: 92.8,
    size: 42.5,
    fill: '#111111',
    stroke: 1.26,
    text: '1 3099 03735 85 1'
  },
  {
    id: 'thai-name',
    x: 261.9,
    y: 149.0,
    size: 52.5,
    fill: '#111111',
    stroke: 1.277,
    text: '\u0e19\u0e32\u0e22 \u0e44\u0e2d\u0e22\uf70e\u0e13\u0e1e\u0e07\u0e28\uf70e \u0e23\u0e34\u0e49\u0e27\u0e28\u0e23\u0e35\u0e01\u0e38\u0e25'
  },
  {
    id: 'english-first',
    x: 337.7,
    y: 200.6,
    size: 39.8,
    fill: '#4a59a3',
    stroke: 0.812,
    text: 'Mr. Ainapong '
  },
  {
    id: 'english-last',
    x: 378.4,
    y: 226.3,
    size: 39.8,
    fill: '#4a59a3',
    stroke: 1.028,
    text: 'Riewsrikul'
  },
  {
    id: 'birth-th',
    x: 380.5,
    y: 273.0,
    size: 37.5,
    fill: '#111111',
    stroke: 0.883,
    text: '19 \u0e1e.\u0e22. 2549'
  },
  {
    id: 'birth-en',
    x: 414.5,
    y: 302.5,
    size: 39.2,
    fill: '#4a59a3',
    stroke: 1.192,
    text: '19 Nov. 2006'
  },
  {
    id: 'address-1',
    x: 100.5,
    y: 351.0,
    size: 34.5,
    fill: '#111111',
    stroke: 1.049,
    text: '\u0e17\u0e35\u0e48\u0e2d\u0e22\u0e39\uf70a 376 \u0e0b.\u0e21\u0e34\u0e15\u0e23\u0e32\u0e20\u0e32\u0e1e 15 \u0e15.\u0e43\u0e19\u0e40\u0e21\u0e37\u0e2d\u0e07 \u0e2d.\u0e40\u0e21\u0e37\u0e2d\u0e07\u0e19\u0e04\u0e23\u0e23\u0e32\u0e0a\u0e2a\u0e35\u0e21\u0e32'
  },
  {
    id: 'address-2',
    x: 103.2,
    y: 378.6,
    size: 34.5,
    fill: '#111111',
    stroke: 0.786,
    text: '\u0e08.\u0e19\u0e04\u0e23\u0e23\u0e32\u0e0a\u0e2a\u0e35\u0e21\u0e32'
  },
  {
    id: 'issue-th',
    x: 103.2,
    y: 415.0,
    size: 33.5,
    fill: '#111111',
    stroke: 0.764,
    text: '19 \u0e18.\u0e04. 2567'
  },
  {
    id: 'issue-label-th',
    x: 106.4,
    y: 436.4,
    size: 25.2,
    fill: '#111111',
    stroke: 0.482,
    text: '\u0e27\u0e31\u0e19\u0e2d\u0e2d\u0e01\u0e1a\u0e31\u0e15\u0e23'
  },
  {
    id: 'issue-en',
    x: 103.2,
    y: 464.0,
    size: 33.6,
    fill: '#4a59a3',
    stroke: 0.641,
    text: '19 Dec. 2024'
  },
  {
    id: 'issue-label-en',
    x: 106.4,
    y: 482.4,
    size: 26.0,
    fill: '#4a59a3',
    stroke: 0.441,
    text: 'Date of Issue'
  },
  {
    id: 'expiry-th',
    x: 443.5,
    y: 412.9,
    size: 32.4,
    fill: '#111111',
    stroke: 0.56,
    text: '18 \u0e1e.\u0e22. 2576'
  },
  {
    id: 'expiry-label-th',
    x: 444.6,
    y: 434.9,
    size: 25.7,
    fill: '#111111',
    stroke: 0.469,
    text: '\u0e27\u0e31\u0e19\u0e1a\u0e31\u0e15\u0e23\u0e2b\u0e21\u0e14\u0e2d\u0e32\u0e22\u0e38'
  },
  {
    id: 'expiry-en',
    x: 443.5,
    y: 463.6,
    size: 33.5,
    fill: '#4a59a3',
    stroke: 0.659,
    text: '18 Nov. 2033'
  },
  {
    id: 'expiry-label-en',
    x: 443.5,
    y: 482.4,
    size: 26.0,
    fill: '#4a59a3',
    stroke: 0.461,
    text: 'Date of Expiry'
  },
  {
    id: 'photo-code',
    x: 627.2,
    y: 459.2,
    size: 32.5,
    fill: '#111111',
    stroke: 0.84,
    text: '3001-02-12191346'
  }
]
