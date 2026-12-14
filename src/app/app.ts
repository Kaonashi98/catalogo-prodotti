import { ProductPhoto } from './features/products/product-photo';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InventoryBanner } from './features/products/inventory-banner';
import { inventoryCsv } from './features/products/inventory-csv';
import { finalize, timeout } from 'rxjs';
import {
  deviceTypes,
  DeviceType,
  Product,
  ProductFormErrors,
  ProductPayload,
} from './features/products/models/product.model';
import {
  FALLBACK_IMAGE,
  ProductCatalogService,
} from './features/products/services/product-catalog.service';
import { ProductApiService } from './features/products/services/product-api.service';
import { DemoInventoryService } from './features/products/services/demo-inventory.service';
import { ProductImageService } from './features/products/services/product-image.service';
import { ProductFormService } from './features/products/services/product-form.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ProductPhoto, InventoryBanner, CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.scss'],
})
export class AppComponent implements OnInit, OnDestroy {
  @ViewChild('addDialog') private addDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild('nuovaImmagineInput') private nuovaImmagineInput?: ElementRef<HTMLInputElement>;

  private readonly api = inject(ProductApiService);
  private readonly inventory = inject(DemoInventoryService);
  private readonly catalog = inject(ProductCatalogService);
  private readonly images = inject(ProductImageService);
  private readonly productForm = inject(ProductFormService);
  private readonly cdr = inject(ChangeDetectorRef);
  private seedProducts: Product[] = [];

  prodotti: Product[] = [];
  ricerca = '';
  marcaSelezionata = 'Tutti';
  filtroDisponibilita = 'tutti';
  ordinamento = 'recenti';
  gestioneId: string | null = null;
  readonly pendingIds = new Set<string>();
  dataVerifica(prodotto: Product): string {
    return this.scheda(prodotto)?.verificatoIl.split('-').reverse().join('/') ?? '';
  }
  readonly formatiEuro = new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    useGrouping: true,
  });

  nuovoNome = '';
  nuovoPrezzo: number | null = null;
  nuovaQuantita: number | null = null;
  nuovaImmaginePreview = '';
  nuovoProdottoErrors: ProductFormErrors = this.creaErroriNuovoProdotto();
  isProcessingImage = false;
  editingId: string | null = null;
  pendingDeleteId: string | null = null;
  editNome = '';
  editPrezzo: number | null = null;
  editQuantita = 1;
  editDisponibile = true;
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  isSuccessFading = false;
  private fadeTimer: ReturnType<typeof setTimeout> | null = null;
  private clearTimer: ReturnType<typeof setTimeout> | null = null;

  @ViewChild('details') details?: ElementRef<HTMLDialogElement>;
  minimo: number | null = null;
  massimo: number | null = null;
  locale = false;
  filtriAperti = false;
  confronto: string[] = [];
  tabella = this.preference('vista') === 'tabella';
  scuro = this.preference('tema') !== 'chiaro';

  private preference(key: string, value?: string) {
    try {
      if (value) localStorage.setItem('devicehub-' + key, value);
      return localStorage.getItem('devicehub-' + key);
    } catch {
      return null;
    }
  }

  cambiaTema() {
    this.scuro = !this.scuro;
    this.preference('tema', this.scuro ? 'scuro' : 'chiaro');
  }
  vista(table: boolean) {
    this.tabella = table;
    this.preference('vista', table ? 'tabella' : 'griglia');
  }
  get selezionati() {
    return this.prodotti.filter((p) => this.confronto.includes(p.id));
  }
  get corrente() {
    return this.prodotti.find((p) => p.id === this.gestioneId);
  }
  seleziona(id: string) {
    if (this.confronto.includes(id)) this.confronto = this.confronto.filter((x) => x !== id);
    else if (this.confronto.length < 3) this.confronto = [...this.confronto, id];
  }
  esporta() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([inventoryCsv(this.prodottiFiltrati)], { type: 'text/csv;charset=utf-8' }),
    );
    a.download = 'devicehub.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  private inizializza(rows: Product[]) {
    const additions = this.catalog.additions(rows);
    this.seedProducts = this.normalizzaEOrdina([...rows, ...additions]);
    try {
      this.prodotti = this.normalizzaEOrdina(
        this.inventory.initialize(
          this.seedProducts,
          this.seedProducts.filter((p) => this.scheda(p)?.integrazione),
          this.seedProducts.filter((p) => (this.scheda(p)?.ordine ?? 0) > 32),
        ),
      );
    } catch {
      this.prodotti = this.seedProducts;
      this.errorMessage =
        'Archiviazione della scheda non disponibile. Puoi consultare il catalogo.';
    }
  }

  ngOnInit(): void {
    this.caricaDati();
  }
  ngOnDestroy(): void {
    this.pulisciTimerMessaggi();
  }
  formattaPrezzo(prezzo: number): string {
    return this.formatiEuro.format(prezzo);
  }
  scheda(prodotto: Product) {
    return this.catalog.entryFor(prodotto);
  }
  marca(prodotto: Product): string {
    return this.catalog.brandFor(prodotto);
  }
  titolo(prodotto: Product): string {
    return prodotto.nome.replace(/^(Samsung|Apple|Google|OPPO|realme|Microsoft|ASUS)\s+/i, '');
  }
  prezzoVerificato(prodotto: Product): boolean {
    return this.scheda(prodotto)?.prezzo === prodotto.prezzo;
  }

  readonly sezioni = deviceTypes;
  sezione: DeviceType = 'Smartphone';
  elenco(tipo: DeviceType) {
    return this.prodotti.filter((p) => (p.tipo ?? 'Smartphone') === tipo);
  }
  get dispositivi() {
    return this.elenco(this.sezione);
  }
  cambiaSezione(tipo: DeviceType) {
    if (tipo === this.sezione) return;
    this.sezione = tipo;
    this.resetFiltri();
    this.filtriAperti = false;
    this.confronto = [];
    this.successMessage = '';
  }
  get marche(): string[] {
    return [...new Set(this.dispositivi.map((p) => this.marca(p)))].sort((a, b) =>
      a.localeCompare(b, 'it'),
    );
  }
  contaMarca(marca: string): number {
    return this.dispositivi.filter((p) => this.marca(p) === marca).length;
  }
  get prodottiFiltrati(): Product[] {
    return this.catalog.filterAndSort(this.dispositivi, {
      minimo: this.minimo,
      massimo: this.massimo,
      ricerca: this.ricerca,
      marca: this.marcaSelezionata,
      disponibilita: this.filtroDisponibilita,
      ordinamento: this.ordinamento,
    });
  }
  get filtriAttivi(): boolean {
    return (
      this.minimo != null ||
      this.massimo != null ||
      !!this.ricerca ||
      this.marcaSelezionata !== 'Tutti' ||
      this.filtroDisponibilita !== 'tutti'
    );
  }
  get nuovoNomeValido(): boolean {
    return this.nuovoNome.trim().length > 0;
  }
  get nuovoPrezzoValido(): boolean {
    return (
      this.nuovoNomeValido &&
      this.nuovoPrezzo !== null &&
      Number.isFinite(Number(this.nuovoPrezzo)) &&
      Number(this.nuovoPrezzo) > 0
    );
  }
  get nuovaQuantitaValida(): boolean {
    return (
      this.nuovoPrezzoValido &&
      this.nuovaQuantita !== null &&
      Number.isFinite(Number(this.nuovaQuantita)) &&
      Number(this.nuovaQuantita) >= 0
    );
  }
  get nuovaImmagineValida(): boolean {
    return this.nuovaImmaginePreview.trim().length > 0;
  }
  get prodottiDisponibili(): number {
    return this.dispositivi.filter((p) => p.disponibile && p.quantita > 0).length;
  }
  get prodottiEsauriti(): number {
    return this.dispositivi.length - this.prodottiDisponibili;
  }
  get pezziTotali(): number {
    return this.dispositivi.reduce((totale, p) => totale + Math.max(0, p.quantita), 0);
  }

  caricaDati(): void {
    if (this.isLoading) return;
    this.isLoading = true;
    this.errorMessage = '';
    this.api
      .loadProducts()
      .pipe(
        timeout(6000),
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (prodotti) => {
          this.locale = false;
          this.inizializza(prodotti);
        },
        error: () => {
          this.locale = true;
          this.inizializza(this.catalog.localSeed());
        },
      });
  }

  ripristinaDemo(): void {
    if (!this.seedProducts.length) return;
    try {
      this.prodotti = this.normalizzaEOrdina(this.inventory.reset(this.seedProducts));
      this.confronto = [];
      this.gestioneId = null;
      this.pendingDeleteId = null;
      this.annullaModifica();
      this.resetFiltri();
      this.mostraSuccesso('Demo ripristinata ai dati originali.');
    } catch {
      this.mostraErrore('Ripristino della sandbox non riuscito. Riprova.');
    }
  }
  resetFiltri(): void {
    this.minimo = null;
    this.massimo = null;
    this.ricerca = '';
    this.marcaSelezionata = 'Tutti';
    this.filtroDisponibilita = 'tutti';
  }
  apriNuovoProdotto(): void {
    this.addDialog?.nativeElement.showModal();
  }
  chiudiNuovoProdotto(): void {
    if (this.addDialog?.nativeElement.open) this.addDialog.nativeElement.close();
  }
  toggleGestione(prodotto: Product): void {
    this.successMessage = '';
    this.gestioneId = prodotto.id;
    this.details?.nativeElement.showModal();
    this.pendingDeleteId = null;
    this.annullaModifica();
  }

  aggiungiProdotto(): void {
    if (this.isSaving) return;
    if (this.isProcessingImage) {
      this.nuovoProdottoErrors = {
        ...this.creaErroriNuovoProdotto(),
        immagine: "Attendi la preparazione dell'immagine prima di salvare.",
      };
      return;
    }
    const quantita = this.catalog.normalizeQuantity(this.nuovaQuantita);
    const formValue = {
      nome: this.nuovoNome,
      prezzo: this.nuovoPrezzo,
      quantita: this.nuovaQuantita,
      immagine: this.nuovaImmaginePreview,
    };
    this.nuovoProdottoErrors = this.productForm.validate(formValue);
    if (Object.values(this.nuovoProdottoErrors).some(Boolean)) return;
    const prodotto = this.productForm.createProduct(formValue, quantita);
    prodotto.tipo = this.sezione;
    this.isSaving = true;
    try {
      this.prodotti = this.normalizzaEOrdina(this.inventory.create(this.prodotti, prodotto));
      this.resetNuovoProdottoForm();
      this.chiudiNuovoProdotto();
      this.resetFiltri();
      this.mostraSuccesso('Dispositivo aggiunto alla demo.');
    } catch {
      this.mostraErrore('Non riesco ad aggiungere il dispositivo alla demo. Riprova.');
    } finally {
      this.isSaving = false;
    }
  }

  richiediEliminazione(id: string): void {
    this.pendingDeleteId = id;
    this.errorMessage = '';
    this.successMessage = '';
  }
  annullaEliminazione(): void {
    this.pendingDeleteId = null;
  }
  eliminaProdotto(id: string): void {
    if (!id || this.pendingIds.has(id)) return;
    this.pendingIds.add(id);
    try {
      this.prodotti = this.inventory.delete(this.prodotti, id);
      this.details?.nativeElement.close();
      this.confronto = this.confronto.filter((x) => x !== id);
      this.pendingDeleteId = null;
      this.gestioneId = null;
      this.mostraSuccesso('Dispositivo eliminato dalla demo.');
    } catch {
      this.mostraErrore('Eliminazione non riuscita. Riprova.');
    } finally {
      this.pendingIds.delete(id);
    }
  }

  iniziaModifica(prodotto: Product): void {
    this.editingId = prodotto.id;
    this.pendingDeleteId = null;
    this.editNome = prodotto.nome;
    this.editPrezzo = prodotto.prezzo;
    this.editQuantita = prodotto.quantita;
    this.editDisponibile = prodotto.disponibile;
    this.errorMessage = '';
    this.successMessage = '';
  }
  annullaModifica(): void {
    this.editingId = null;
    this.editNome = '';
    this.editPrezzo = null;
    this.editQuantita = 1;
    this.editDisponibile = true;
  }
  salvaModifica(): void {
    if (this.editingId === null || this.isSaving) return;
    const nome = this.editNome.trim();
    const quantita = this.editDisponibile ? this.catalog.normalizeQuantity(this.editQuantita) : 0;
    if (
      !Number.isSafeInteger(this.editQuantita) ||
      this.editQuantita < 0 ||
      !nome ||
      !Number.isFinite(this.editPrezzo) ||
      !this.editPrezzo ||
      this.editPrezzo <= 0
    ) {
      this.mostraErrore('Completa correttamente i campi di modifica.');
      return;
    }
    const id = this.editingId;
    const corrente = this.prodotti.find((p) => p.id === id);
    const payload: ProductPayload = {
      nome,
      prezzo: this.editPrezzo,
      disponibile: this.editDisponibile && quantita > 0,
      quantita,
      immagine: corrente?.immagine || this.catalog.imageForName(nome),
    };
    this.isSaving = true;
    try {
      this.prodotti = this.normalizzaEOrdina(this.inventory.update(this.prodotti, id, payload));
      this.annullaModifica();
      this.mostraSuccesso('Dispositivo aggiornato nella demo.');
    } catch {
      this.editingId = id;
      this.mostraErrore('Aggiornamento non riuscito. Riprova.');
    } finally {
      this.isSaving = false;
    }
  }

  toggleDisponibile(prodotto: Product): void {
    const disponibile = !prodotto.disponibile;
    this.aggiornaProdotto(
      prodotto,
      { disponibile, quantita: disponibile ? Math.max(1, prodotto.quantita) : 0 },
      'Disponibilità aggiornata nella demo.',
    );
  }
  diminuisciQuantita(prodotto: Product): void {
    this.aggiornaQuantita(prodotto, prodotto.quantita - 1);
  }
  aumentaQuantita(prodotto: Product): void {
    this.aggiornaQuantita(prodotto, prodotto.quantita + 1);
  }
  aggiornaQuantita(prodotto: Product, valore: number): void {
    const quantita = this.catalog.normalizeQuantity(valore);
    this.aggiornaProdotto(
      prodotto,
      { quantita, disponibile: quantita > 0 },
      'Quantità aggiornata nella demo.',
    );
  }
  aggiornaQuantitaDaInput(prodotto: Product, event: Event): void {
    this.aggiornaQuantita(prodotto, Number((event.target as HTMLInputElement).value));
  }

  selezionaImmagine(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.rimuoviImmagineSelezionata();
      return;
    }
    const validation = this.images.validate(file);
    if (!validation.valid) {
      this.nuovoProdottoErrors.immagine = validation.message;
      input.value = '';
      return;
    }
    this.isProcessingImage = true;
    this.errorMessage = '';
    this.images
      .prepare(file)
      .then((immagine) => {
        this.nuovaImmaginePreview = immagine;
        this.nuovoProdottoErrors.immagine = '';
      })
      .catch(() => {
        this.nuovoProdottoErrors.immagine =
          'Non riesco a preparare questa immagine. Prova con un altro file.';
      })
      .finally(() => {
        this.isProcessingImage = false;
        this.cdr.detectChanges();
      });
  }
  rimuoviImmagineSelezionata(): void {
    this.nuovaImmaginePreview = '';
    this.isProcessingImage = false;
    this.nuovoProdottoErrors.immagine = '';
    if (this.nuovaImmagineInput?.nativeElement) this.nuovaImmagineInput.nativeElement.value = '';
  }
  pulisciErroreNuovoProdotto(campo: keyof ProductFormErrors): void {
    this.nuovoProdottoErrors[campo] = '';
  }
  usaImmagineFallback(prodotto: Product): void {
    if (prodotto.immagine !== FALLBACK_IMAGE) prodotto.immagine = FALLBACK_IMAGE;
  }

  private aggiornaProdotto(
    prodotto: Product,
    modifiche: Partial<ProductPayload>,
    messaggio: string,
  ): void {
    if (this.pendingIds.has(prodotto.id)) return;
    this.pendingIds.add(prodotto.id);
    const backup = this.prodotti;
    try {
      const quantita = this.catalog.normalizeQuantity(modifiche.quantita ?? prodotto.quantita);
      const changes = {
        ...modifiche,
        quantita,
        disponibile: Boolean((modifiche.disponibile ?? prodotto.disponibile) && quantita > 0),
      };
      this.prodotti = this.inventory.update(this.prodotti, prodotto.id, changes);
      this.mostraSuccesso(messaggio);
    } catch {
      this.prodotti = backup;
      this.mostraErrore('Aggiornamento non riuscito. Riprova.');
    } finally {
      this.pendingIds.delete(prodotto.id);
    }
  }
  private normalizzaEOrdina(prodotti: Product[]): Product[] {
    return prodotti
      .map((p) => this.catalog.normalizeProduct(p))
      .sort((a, b) => this.catalog.compare(a, b));
  }
  private creaErroriNuovoProdotto(): ProductFormErrors {
    return { nome: '', prezzo: '', quantita: '', immagine: '' };
  }
  private resetNuovoProdottoForm(): void {
    this.nuovoNome = '';
    this.nuovoPrezzo = null;
    this.nuovaQuantita = null;
    this.nuovaImmaginePreview = '';
    this.nuovoProdottoErrors = this.creaErroriNuovoProdotto();
    this.isProcessingImage = false;
    if (this.nuovaImmagineInput?.nativeElement) this.nuovaImmagineInput.nativeElement.value = '';
  }
  private mostraErrore(message: string): void {
    this.pulisciTimerMessaggi();
    this.errorMessage = message;
    this.successMessage = '';
    this.isSuccessFading = false;
    this.cdr.detectChanges();
  }
  private mostraSuccesso(message: string): void {
    this.pulisciTimerMessaggi();
    this.successMessage = message;
    this.errorMessage = '';
    this.isSuccessFading = false;
    this.cdr.detectChanges();
    this.fadeTimer = setTimeout(() => {
      this.isSuccessFading = true;
      this.cdr.detectChanges();
    }, 4300);
    this.clearTimer = setTimeout(() => {
      this.successMessage = '';
      this.isSuccessFading = false;
      this.cdr.detectChanges();
    }, 5000);
  }
  private pulisciTimerMessaggi(): void {
    if (this.fadeTimer) clearTimeout(this.fadeTimer);
    if (this.clearTimer) clearTimeout(this.clearTimer);
    this.fadeTimer = null;
    this.clearTimer = null;
  }
}
