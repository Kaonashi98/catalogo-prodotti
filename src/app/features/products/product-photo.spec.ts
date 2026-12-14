import { studioMask } from './product-photo';

it('rimuove solo il fondo collegato ai bordi e conserva lo schermo bianco', () => {
  const data = new Uint8ClampedArray(5 * 5 * 4).fill(255);
  for (const i of [6, 7, 8, 11, 13, 16, 17, 18]) {
    data.fill(0, i * 4, i * 4 + 3);
  }
  expect(studioMask({ data, width: 5, height: 5 } as ImageData)).toBe(true);
  expect(data[3]).toBe(0);
  expect(data[12 * 4 + 3]).toBe(255);
});
