# DeviceHub

![Angular](https://img.shields.io/badge/Angular-21-b51756) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6) ![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-18775b) [![CI](https://github.com/Kaonashi98/catalogo-prodotti/actions/workflows/ci.yml/badge.svg)](https://github.com/Kaonashi98/catalogo-prodotti/actions/workflows/ci.yml)

[English overview](docs/README.en.md)

DeviceHub è una web app Angular per esplorare e gestire un inventario dimostrativo di smartphone, tablet e laptop. Mostra un flusso CRUD completo, filtri combinabili, immagini ottimizzate e prezzi accompagnati da fonti datate, senza permettere ai visitatori di alterare permanentemente il dataset condiviso.

[Demo online](https://catalogo-prodotti.vercel.app/) · [Fonti del catalogo](docs/catalogo-2026-09-08.md)

![Inventario desktop](docs/desktop.png)

[Tablet](docs/tablet.png) · [Laptop](docs/laptop.png) · [Vista mobile](docs/mobile.png) · [Tabella in tema scuro](docs/table.png)

## Prova la demo

Cerca un modello e apri **Gestisci**. Aumenta la quantità, guarda il contatore dei pezzi e ricarica la pagina. La modifica resta nella scheda. Con **Ripristina demo** puoi ricominciare.

## Funzionalità

- Griglia e tabella, tema scuro predefinito e tema chiaro con preferenze salvate in locale.
- Confronto tra due o tre dispositivi della stessa categoria, filtro per fascia di prezzo ed esportazione CSV dei risultati.
- Statistiche dinamiche e gestione delle scorte in un pannello laterale.
- Se Supabase non risponde entro sei secondi o restituisce un errore, la demo usa il catalogo incluso con scorte simulate. Le modifiche già salvate nella scheda hanno precedenza.

- 48 dispositivi in tre sezioni con statistiche, filtri ed esportazione indipendenti. Il catalogo comprende 24 smartphone, 12 tablet e 12 laptop.
- Ricerca per modello, marchio e memoria, filtro per disponibilità e ordinamento.
- Creazione, modifica, eliminazione, quantità e disponibilità in una sandbox per scheda browser.
- Ripristino immediato della sandbox ai dati originali caricati da Supabase.
- Upload con validazione, limite di 4 MB, ridimensionamento e conversione WebP.
- Stati di caricamento, feedback accessibili e fallback per errori di rete o immagini.
- Layout responsive, navigabile da tastiera e pubblicato su Vercel.

Quantità e disponibilità sono dati dimostrativi, non scorte dei negozi citati. I prezzi sono rilevazioni dell’8 settembre e del 14 dicembre 2026 e non si aggiornano automaticamente. Il link alla fonte compare quando nome e prezzo corrispondono al catalogo di riferimento.

## Stack

- Angular 21 e TypeScript 5.9
- Angular Forms e HttpClient
- RxJS
- Supabase/PostgreSQL
- SCSS
- Vitest
- GitHub Actions e Vercel

## Architettura

```text
src/app/
├── core/config/                  # configurazione infrastrutturale pubblica
├── features/products/
│   ├── inventory-banner.ts       # riepilogo dinamico
│   ├── inventory-csv.ts          # esportazione dei risultati
│   ├── models/                   # contratti TypeScript
│   └── services/
│       ├── product-api.service.ts       # lettura Supabase
│       ├── demo-inventory.service.ts    # CRUD isolato in sessionStorage
│       ├── product-catalog.service.ts   # normalizzazione e metadati
│       └── product-image.service.ts     # validazione e compressione immagini
├── app.ts                        # stato e coordinamento della vista
└── app.html                      # interfaccia principale
```

La dimensione attuale non giustifica uno store globale o un backend applicativo aggiuntivo. I servizi separano I/O, dominio e immagini, mentre il componente principale coordina un'unica pagina.

## Supabase e sicurezza della demo

Supabase fornisce i primi 20 modelli in sola lettura. Il JSON locale aggiunge [ventotto modelli](docs/catalogo-2026-12-14.md) se assenti. Le operazioni CRUD dell'interfaccia lavorano su una copia in `sessionStorage`: ogni scheda del browser è isolata, un refresh conserva la prova in corso e **Ripristina dati originali** ricrea la copia dal dataset Supabase.

Il client richiede solo i sei campi usati dal catalogo (`id`, `nome`, `prezzo`, `disponibile`, `quantita` e `immagine`). Questa selezione limita i dati trasferiti alla demo. I permessi di accesso vanno configurati sul database.

URL e chiave pubblica di Supabase sono in `src/app/core/config/supabase.config.ts` e risultano visibili nel browser. Tieni le chiavi private e le credenziali del database fuori dal frontend e dal repository. Git ignora i file `.env` locali. Per condividere un esempio usa `.env.example` con valori fittizi.

Per rendere il database realmente non modificabile tramite chiamate REST dirette, applica in Supabase SQL Editor:

```text
supabase/migrations/20260912_read_only_portfolio_demo.sql
```

La migration abilita RLS, conserva le policy esistenti, aggiunge una policy `SELECT` dedicata e revoca ogni privilegio diverso dalla lettura ai ruoli pubblici. Verificala prima su un progetto di staging: non è stata applicata automaticamente da questo repository. Prima della migration, genera e conserva il rollback fedele ai grant correnti eseguendo `supabase/rollback/20260912_generate_exact_grants_rollback.sql`.

## Avvio locale

Richiede Node.js 22 e npm 10.

```bash
npm ci
npm start
```

Apri `http://localhost:4200`.

## Verifiche

```bash
npm test -- --watch=false
npm run build
npx playwright install chromium
npm run e2e
```

I test coprono componente, filtri, normalizzazione, accesso Supabase in lettura, sandbox CRUD, ripristino e immagini. I test Playwright simulano un errore di rete e verificano il CRUD, il ripristino, i filtri, il confronto e le preferenze su mobile. Il workflow `.github/workflows/ci.yml` esegue `npm ci`, build e test a ogni push su `main` e pull request.

## Deployment

La demo è distribuita con Vercel dal repository GitHub. Prima di considerare pubblicato un cambiamento occorre verificare il deploy e il bundle effettivamente servito; una build locale riuscita non dimostra da sola l'aggiornamento della demo.

## Limiti dichiarati

- La sandbox è intenzionalmente limitata alla singola scheda e non sincronizza modifiche tra visitatori.
- Il frontend non amministra le policy Supabase; la migration RLS richiede applicazione manuale.
- Non esistono autenticazione, ruoli applicativi o aggiornamento automatico dei prezzi.
