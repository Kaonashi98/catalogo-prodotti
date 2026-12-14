import { Directive, ElementRef, inject } from '@angular/core';

// Only pixels connected to the outside can belong to the white studio backdrop.
// Screens, lettering and highlights enclosed by the device stay opaque.
export function studioMask({ data, width, height }: ImageData, threshold = 206): boolean {
  const size = width * height;
  const queue = new Int32Array(size);
  const seen = new Uint8Array(size);
  let tail = 0;
  let removed = 0;
  function visit(i: number) {
    if (seen[i]) return;
    seen[i] = 1;
    const offset = i * 4;
    if (data[offset + 3] === 0) {
      queue[tail++] = i;
      return;
    }
    const low = Math.min(data[offset], data[offset + 1], data[offset + 2]);
    if (low < threshold || Math.max(data[offset], data[offset + 1], data[offset + 2]) - low > 19)
      return;
    removed++;
    data[offset + 3] = Math.min(data[offset + 3], Math.max(0, threshold + 16 - low) * 12);
    queue[tail++] = i;
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit(size - width + x);
  }
  for (let y = 0; y < size; y += width) {
    visit(y);
    visit(y + width - 1);
  }
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    if (i >= width) visit(i - width);
    if (i < size - width) visit(i + width);
    if (i % width) visit(i - 1);
    if ((i + 1) % width) visit(i + 1);
  }
  return removed > 0 && tail < size * 0.94;
}

const masks = new Map<string, string>();
@Directive({ selector: 'img[productPhoto]', host: { '(load)': 'reveal()' } })
export class ProductPhoto {
  private readonly image = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;
  async reveal() {
    const img = this.image;
    const src = img.currentSrc;
    img.classList.remove('ready');
    try {
      // A new source or a removed card can interrupt decoding.
      await img.decode().catch(() => undefined);
      if (img.currentSrc === src && img.isConnected) this.render();
    } finally {
      if (img.currentSrc === src && img.naturalWidth) img.classList.add('ready');
    }
  }

  private render() {
    const img = this.image;
    const src = img.currentSrc;
    img.style.maskImage = '';
    const ipad = src.startsWith(location.origin + '/images/devices/ipad-');
    if (
      !ipad &&
      !src.startsWith(location.origin + '/images/phones/') &&
      !src.startsWith('data:image/')
    )
      return;
    const cacheable = src.startsWith(location.origin + '/');
    // The remaining bundled photos already have a clean alpha channel.
    if (cacheable && !ipad && !/\/(galaxy-[\w-]+|realme-[\w-]+|iphone-17e)\.webp$/.test(src))
      return;
    if (cacheable && masks.has(src)) {
      img.style.maskImage = masks.get(src)!;
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    context.drawImage(img, 0, 0);
    const frame = context.getImageData(0, 0, canvas.width, canvas.height);
    let mask = '';
    // The pale blue S26 housing is nearly white along the camera edge.
    if (studioMask(frame, ipad ? 229 : src.endsWith('/galaxy-s26.webp') ? 237 : 206)) {
      for (let i = 0; i < frame.data.length; i += 4)
        frame.data[i] = frame.data[i + 1] = frame.data[i + 2] = 0;
      context.putImageData(frame, 0, 0);
      mask = 'url("' + canvas.toDataURL() + '")';
    }
    img.style.maskImage = mask;
    if (cacheable) masks.set(src, mask);
  }
}
