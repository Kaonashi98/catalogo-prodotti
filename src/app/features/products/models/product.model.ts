export const deviceTypes = ['Smartphone', 'Tablet', 'Laptop'] as const;
export type DeviceType = (typeof deviceTypes)[number];
export interface Product {
  tipo?: DeviceType;
  id: string;
  nome: string;
  prezzo: number;
  disponibile: boolean;
  quantita: number;
  immagine: string;
}

export type ProductPayload = Omit<Product, 'id'>;

export interface ProductFormErrors {
  nome: string;
  prezzo: string;
  quantita: string;
  immagine: string;
}

export interface ProductFilters {
  minimo?: number | null;
  massimo?: number | null;
  ricerca: string;
  marca: string;
  disponibilita: string;
  ordinamento: string;
}

export interface CatalogEntry {
  tipo: DeviceType;
  specifiche?: string;
  nome: string;
  marca: string;
  memoria: string;
  colore: string;
  prezzo: number;
  tipoPrezzo: string;
  negozio: string;
  fonte: string;
  immagineFonte: string;
  immagine: string;
  categoria: string;
  ordine: number;
  integrazione?: boolean;
  uscitaItalia: string;
  verificatoIl: string;
}
