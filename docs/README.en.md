# DeviceHub

[Live demo](https://catalogo-prodotti.vercel.app/) · [Italian documentation](../README.md)

DeviceHub is an Angular inventory demo with separate sections for 24 smartphones, 12 tablets and 12 laptops. Visitors can change stock, edit products and upload images without overwriting another visitor’s work. Supabase supplies the initial data. Each tab keeps its own inventory in session storage. If the request fails, a bundled catalogue provides a working demo with simulated stock.

![Desktop inventory](desktop.png)

## Try it

1. Filter by brand and price. Switch between grid and table views.
2. Select two or three devices in one category and choose **Confronta** to compare them.
3. Open **Gestisci**, change the quantity and reload. Choose **Ripristina demo** to discard changes.
4. Choose **Esporta CSV** to download the filtered results.

Prices were recorded on 8 September 2026 and [14 December 2026](catalogo-2026-12-14.md). [Sources](catalogo-2026-09-08.md) are historical. The interface is in Italian.

## Development

Use Node.js 22 and npm 10. Run `npm ci` and `npm start`, then open http://localhost:4200. Run `npm test -- --watch=false` and `npm run build` for unit tests and the production build. Install Chromium with `npx playwright install chromium` before running `npm run e2e`.

The browser uses a public Supabase key. Database permissions are managed separately. See the [migration notes](../README.md#supabase-e-sicurezza-della-demo) before connecting another project.
