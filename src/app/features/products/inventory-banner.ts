import { ProductPhoto } from './product-photo';
import { DeviceType } from './models/product.model';
import { Component, input } from '@angular/core';
@Component({
  selector: 'inventory-banner',
  imports: [ProductPhoto],
  template: ` <section>
    <div class="copy">
      <strong><i></i> INVENTARIO DEMO</strong>
      <h1><span>DeviceHub · </span>Catalogo {{ tipo().toLowerCase() }}</h1>
      <div class="stats">
        @for (stat of stats(); track stat.label + stat.value) {
          <div>
            <b>{{ stat.value }}</b> {{ stat.label }}
          </div>
        }
      </div>
    </div>
    @if (tipo() === 'Smartphone') {
      <img
        productPhoto
        class="rear"
        src="/images/phones/pixel-11-pro.webp"
        alt=""
        fetchpriority="high"
      />
      <img
        productPhoto
        class="front"
        src="/images/phones/iphone-17-pro.webp"
        alt=""
        fetchpriority="high"
      />
    } @else if (tipo() === 'Tablet') {
      <img
        productPhoto
        class="rear slate"
        src="/images/devices/tab-s12-ultra.png"
        alt=""
        fetchpriority="high"
      />
      <img
        productPhoto
        class="front slate"
        src="/images/devices/surface-pro-12.png"
        alt=""
        fetchpriority="high"
      />
    } @else {
      <img
        productPhoto
        class="rear notebook"
        src="/images/devices/mac-neo.png"
        alt=""
        fetchpriority="high"
      />
      <img
        productPhoto
        class="front notebook"
        src="/images/devices/macbook-air.png"
        alt=""
        fetchpriority="high"
      />
    }
  </section>`,
  styles: `
    section {
      background: linear-gradient(112deg, #0d1936, #173772 58%, #4479ee);
      color: white;
      position: relative;
      isolation: isolate;
      overflow: hidden;
      border-radius: 22px;
      padding: 31px 38px;
    }
    section:before {
      content: '';
      position: absolute;
      z-index: -2;
      border: 1px solid #ffffff36;
      border-radius: 50%;
      width: 510px;
      height: 510px;
      right: -12px;
      top: -126px;
      box-shadow:
        0 0 0 54px #ffffff09,
        0 0 0 108px #ffffff09;
    }
    section::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -2;
      background: radial-gradient(ellipse 29% 92% at 67% 78%, #53daff38, transparent);
    }
    @media (prefers-reduced-motion: no-preference) {
      section::after {
        animation: glow 4.6s ease-in-out;
      }
      section::before {
        animation: ripple 4.6s ease-in-out;
      }
      img:not(.ready) {
        opacity: 0;
      }
      .front.ready {
        animation:
          float 3.8s ease-in-out,
          dissolve 0.44s ease-out backwards;
      }
      .rear.ready {
        animation:
          float 4.3s 0.25s ease-in-out backwards,
          dissolve 0.48s 0.12s ease-out backwards;
      }
      @keyframes dissolve {
        from {
          opacity: 0;
        }
      }
      i {
        animation: pulse 2.2s ease-out 2;
      }
      b {
        display: inline-block;
        animation: settle 0.42s ease-out;
      }
      @keyframes glow {
        50% {
          translate: -15% -16%;
          opacity: 0.55;
        }
      }
      @keyframes ripple {
        50% {
          scale: 1.09;
          opacity: 0.72;
        }
      }
      @keyframes float {
        0% {
          translate: 0 18px;
        }

        46% {
          translate: 0 -7px;
        }
        75% {
          translate: 0 3px;
        }
      }
      @keyframes pulse {
        55%,
        100% {
          box-shadow: 0 0 0 10px #63efcb00;
        }
      }
      @keyframes settle {
        from {
          opacity: 0.5;
          translate: 0 5px;
          color: #63efcb;
        }
      }
    }
    @media (hover: hover) and (prefers-reduced-motion: no-preference) {
      img {
        transition: transform 0.65s cubic-bezier(0.2, 0.8, 0.2, 1);
      }
      section:hover .front {
        transform: translate(5px, -6px) rotate(15deg);
      }
      section:hover .rear {
        transform: translate(-5px, -3px) rotate(-15deg);
      }
    }
    strong {
      font-size: 11px;
      letter-spacing: 1.8px;
      color: #c5d6ff;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    i {
      background: #63efcb;
      border-radius: 50%;
      height: 7px;
      width: 7px;
      box-shadow: 0 0 0 4px #63efcb21;
    }
    h1 {
      font-size: clamp(32px, 3.5vw, 46px);
      margin: 8px 0 16px;
      letter-spacing: -0.05em;
      line-height: 1.15;
    }
    h1 span {
      position: absolute;
      clip-path: inset(100%);
    }
    .stats,
    .stats div {
      display: flex;
      align-items: baseline;
      color: #e5edff;
      gap: 7px;
    }
    .stats div + div {
      border-left: 1px solid #ffffff42;
      padding-left: 17px;
      margin-left: 10px;
    }
    b {
      color: white;
      font-size: 21px;
    }
    img {
      position: absolute;
      height: 305px;
      right: 5%;
      top: 10px;
      transform: rotate(12deg);
      filter: drop-shadow(0 10px 18px #02143155);
      z-index: -1;
    }
    .rear {
      right: 21%;
      transform: rotate(-12deg);
      top: 34px;
    }
    .slate {
      height: 220px;
      right: 4%;
      top: 9px;
    }
    .rear.slate {
      height: 232px;
      right: 20%;
      top: 0;
    }
    .notebook {
      height: 255px;
      right: 2%;
      top: -19px;
      transform: rotate(7deg);
    }
    .rear.notebook {
      height: 223px;
      right: 19%;
      top: -6px;
      transform: rotate(-9deg);
    }
    @media (hover: hover) and (prefers-reduced-motion: no-preference) {
      section:hover .front.notebook {
        transform: translate(8px, -6px) rotate(10deg);
      }
      section:hover .rear.notebook {
        transform: translate(-8px, -4px) rotate(-12deg);
      }
    }
    @media (max-width: 1060px) {
      .rear {
        display: none;
      }
      img {
        right: 1%;
      }
    }
    @media (max-width: 840px) {
      img {
        display: none;
      }
      section {
        padding: 24px;
      }
    }
    @media (max-width: 600px) {
      section {
        padding: 21px 17px;
        border-radius: 16px;
      }
      h1 {
        font-size: clamp(23px, 6.9vw, 34px);
      }
      .stats {
        justify-content: space-between;
        font-size: 12px;
        gap: 2px;
      }
      .stats div {
        display: grid;
        gap: 1px;
      }
      .stats div + div {
        padding-left: 3vw;
        margin: 0;
      }
      b {
        font-size: 19px;
      }
      section:before {
        right: -350px;
      }
    }
  `,
})
export class InventoryBanner {
  readonly tipo = input.required<DeviceType>();
  readonly stats = input.required<{ value: number | string; label: string }[]>();
}
