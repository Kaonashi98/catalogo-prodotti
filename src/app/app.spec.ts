import { inventoryCsv } from './features/products/inventory-csv';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app';
import { SUPABASE_CONFIG } from './core/config/supabase.config';
import catalogo from './catalogo-verificato.json';

const LIST = `${SUPABASE_CONFIG.productsUrl}?select=id,nome,prezzo,disponibile,quantita,immagine&order=created_at.asc`;
const dati = catalogo.map((p, i) => ({
  id: String(i + 1),
  nome: p.nome,
  prezzo: p.prezzo,
  immagine: p.immagineFonte,
  disponibile: i % 2 === 0,
  quantita: i % 2 === 0 ? 3 : 0,
}));

describe('DeviceHub', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function avvia(rows = dati) {
    if (rows.length < 20 && !sessionStorage.getItem('devicehub_demo_inventory_v4'))
      sessionStorage.setItem('devicehub_demo_inventory_v4', JSON.stringify(rows));
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    http.expectOne(LIST).flush(rows.map((p) => ({ ...p })));
    fixture.detectChanges();
    return {
      fixture,
      app: fixture.componentInstance,
      element: fixture.nativeElement as HTMLElement,
    };
  }

  it('integra il catalogo remoto e aggiorna la scheda precedente una sola volta', () => {
    sessionStorage.setItem('devicehub_demo_inventory_v1', JSON.stringify(dati.slice(1, 20)));
    const { app, fixture } = avvia(dati.slice(0, 20));
    expect(app.prodotti).toHaveLength(47);
    expect(app.dataVerifica(app.prodotti[0])).toBe('14/12/2026');
    app.eliminaProdotto('local-21');
    fixture.destroy();
    const next = avvia(dati.slice(0, 20)).app;
    expect(next.prodotti).toHaveLength(46);
    next.ripristinaDemo();
    expect(next.prodotti).toHaveLength(48);
  });

  it('aggiorna una sessione da 24 modelli senza ripristinare telefoni eliminati', () => {
    sessionStorage.setItem('devicehub_demo_inventory_v2', JSON.stringify(dati.slice(0, 23)));
    const { app } = avvia(dati.slice(0, 20));
    expect(app.dispositivi).toHaveLength(23);
    app.ricerca = 'Xiaomi';
    app.confronto = ['1'];
    app.cambiaSezione('Tablet');
    expect(app.selezionati).toHaveLength(0);
    expect(app.prodottiFiltrati).toHaveLength(12);
    expect(app.marche).toEqual(['Apple', 'Microsoft', 'OPPO', 'Samsung', 'Xiaomi']);
    app.cambiaSezione('Laptop');
    expect(app.prodottiFiltrati).toHaveLength(12);
    expect(app.prodottiFiltrati[0].nome).toContain('MacBook Pro');
  });

  it('aggiunge i 16 nuovi dispositivi una sola volta conservando le eliminazioni', () => {
    sessionStorage.setItem('devicehub_demo_inventory_v3', JSON.stringify(dati.slice(0, 31)));
    const { app, fixture } = avvia(dati.slice(0, 20));
    expect(app.elenco('Laptop')).toHaveLength(11);
    expect(app.elenco('Tablet')).toHaveLength(12);
    app.eliminaProdotto('local-33');
    fixture.destroy();
    expect(avvia(dati.slice(0, 20)).app.elenco('Tablet')).toHaveLength(11);
  });

  it('mostra ventiquattro schede, sei marchi e fonti specifiche', () => {
    const { app, element } = avvia();
    expect(element.querySelector('h1')?.textContent).toContain('DeviceHub');
    expect(element.querySelectorAll('article.card')).toHaveLength(24);
    expect(app.marche).toHaveLength(6);
    expect(element.querySelectorAll('a.source-link')).toHaveLength(24);
    expect(element.querySelector('#demo-sandbox-note')?.closest('dialog')).toBeTruthy();
  });

  it('normalizza fotografie remote e ordina per uscita italiana decrescente', () => {
    const { app } = avvia([...dati].reverse());
    const sorted = app.prodottiFiltrati;
    expect(sorted.slice(0, 4).map((p) => p.nome)).toEqual([
      'Xiaomi 18 Pro Max',
      'OPPO Find X10 Pro Max',
      'iPhone 18 Pro',
      'iPhone 18 Pro Max',
    ]);
    const dates = sorted.map((p) => app.scheda(p)?.uscitaItalia);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(sorted.map((p) => p.immagine)).toEqual(sorted.map((p) => app.scheda(p)?.immagine));
  });

  it('combina ricerca per parole, marchio e disponibilità', () => {
    const { app } = avvia();
    app.ricerca = ' PIXEL 256 ';
    app.marcaSelezionata = 'Google';
    app.filtroDisponibilita = 'disponibili';
    expect(app.prodottiFiltrati.map((p) => p.nome)).toEqual([
      'Google Pixel 11 Pro',
      'Google Pixel 11 Pro XL',
      'Google Pixel 11',
    ]);
    app.resetFiltri();
    expect(app.prodottiFiltrati).toHaveLength(24);
  });

  it('ordina per prezzo senza mutare l’ordine del catalogo', () => {
    const { app } = avvia();
    app.ordinamento = 'prezzo-asc';
    expect(app.prodottiFiltrati[0].nome).toBe('realme 16 Pro 5G');
    app.ordinamento = 'prezzo-desc';
    expect(app.prodottiFiltrati[0].nome).toBe('Samsung Galaxy Z Fold8');
    expect(app.prodotti[0].nome).toBe('Xiaomi 18 Pro Max');
  });

  it('mostra lo stato vuoto quando la ricerca non trova modelli', () => {
    const { app, fixture, element } = avvia();
    app.ricerca = 'nessuna-corrispondenza';
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(element.querySelectorAll('article.card')).toHaveLength(0);
    expect(element.textContent).toContain('Nessun dispositivo trovato');
  });

  it('calcola inventario e formatta gli euro in italiano', () => {
    const { app } = avvia();
    expect(app.prodottiDisponibili).toBe(12);
    expect(app.prodottiEsauriti).toBe(12);
    expect(app.pezziTotali).toBe(36);
    expect(app.formattaPrezzo(1599.99).replace(/\s/g, '')).toBe('1.599,99€');
  });

  it('valida valori non finiti, quantità negative e immagine obbligatoria', () => {
    const { app } = avvia([]);
    app.nuovoNome = 'Telefono personale';
    app.nuovoPrezzo = Infinity;
    app.nuovaQuantita = -1;
    app.aggiungiProdotto();
    expect(app.nuovoProdottoErrors.prezzo).not.toBe('');
    expect(app.nuovoProdottoErrors.quantita).not.toBe('');
    expect(app.nuovoProdottoErrors.immagine).toContain('foto reale');
    http.expectNone(SUPABASE_CONFIG.productsUrl);
  });

  it('esegue la creazione una sola volta nella sandbox senza POST', () => {
    const { app } = avvia([]);
    app.nuovoNome = 'Telefono personale';
    app.nuovoPrezzo = 299.99;
    app.nuovaQuantita = 0;
    app.nuovaImmaginePreview = 'data:image/webp;base64,preview';
    app.aggiungiProdotto();
    expect(app.prodotti).toHaveLength(1);
    expect(app.prodotti[0].disponibile).toBe(false);
    expect(app.nuovoNome).toBe('');
    expect(app.isSaving).toBe(false);
    http.expectNone(SUPABASE_CONFIG.productsUrl);
  });

  it('azzera quantità e disponibilità soltanto nella sandbox', () => {
    const { app } = avvia([dati[0]]);
    app.toggleDisponibile(app.prodotti[0]);
    expect(app.prodotti[0]).toMatchObject({ disponibile: false, quantita: 0 });
    expect(app.pendingIds.size).toBe(0);
    http.expectNone(`${SUPABASE_CONFIG.productsUrl}?id=eq.1`);
  });

  it('salva una modifica locale e preserva il riferimento immagine del catalogo', () => {
    const { app } = avvia([dati[0]]);
    app.iniziaModifica(app.prodotti[0]);
    app.editDisponibile = false;
    app.editQuantita = 8;
    app.editPrezzo = 1400;
    app.salvaModifica();
    expect(app.prodotti[0]).toMatchObject({ prezzo: 1400, disponibile: false, quantita: 0 });
    expect(app.prodotti[0].immagine).toBe(catalogo[0].immagine);
    expect(app.isSaving).toBe(false);
  });

  it('annulla e conferma l’eliminazione senza DELETE remoto', () => {
    const { app } = avvia([dati[0]]);
    app.richiediEliminazione('1');
    app.annullaEliminazione();
    expect(app.prodotti).toHaveLength(1);
    app.richiediEliminazione('1');
    app.eliminaProdotto('1');
    expect(app.prodotti).toHaveLength(0);
    http.expectNone(`${SUPABASE_CONFIG.productsUrl}?id=eq.1`);
  });

  it('ripristina il dataset originale dopo modifiche distruttive locali', () => {
    const { app } = avvia([dati[0], dati[1]]);
    app.eliminaProdotto('1');
    expect(app.prodotti).toHaveLength(1);
    app.ripristinaDemo();
    expect(app.dispositivi.map((p) => p.id)).toEqual([
      'local-24',
      'local-23',
      'local-21',
      'local-22',
      '1',
      '2',
    ]);
    expect(app.successMessage).toContain('ripristinata');
  });

  it('riusa la sandbox nella stessa sessione dopo un nuovo caricamento', () => {
    const first = avvia([dati[0], dati[1]]);
    first.app.eliminaProdotto('1');
    first.fixture.destroy();
    const second = avvia([dati[0], dati[1]]);
    expect(second.app.prodotti.map((p) => p.id)).toEqual(['2']);
  });

  it('usa un fallback immagine senza creare cicli', () => {
    const { app } = avvia([dati[0]]);
    app.usaImmagineFallback(app.prodotti[0]);
    app.usaImmagineFallback(app.prodotti[0]);
    expect(app.prodotti[0].immagine).toBe('/images/immagine-non-disponibile.svg');
  });

  it('apre i 48 modelli locali se Supabase non risponde', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    http.expectOne(LIST).flush({}, { status: 503, statusText: 'Non disponibile' });
    fixture.detectChanges();
    expect(fixture.componentInstance.prodotti).toHaveLength(48);
    expect(fixture.componentInstance.isLoading).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Il catalogo remoto non è disponibile');
    expect(fixture.nativeElement.textContent).toContain('Riprova');
  });
});

it('protegge il CSV da formule, virgolette e separatori', () => {
  expect(inventoryCsv([{ ...dati[0], nome: '=A1;"test"', prezzo: 3.5 }])).toContain(
    `"'=A1;""test""";3,50;3;Sì`,
  );
});
