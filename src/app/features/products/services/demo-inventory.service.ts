import { Injectable } from '@angular/core';
import { Product, ProductPayload } from '../models/product.model';

const STORAGE_KEY = 'devicehub_demo_inventory_v4';

@Injectable({ providedIn: 'root' })
export class DemoInventoryService {
  initialize(seed: Product[], additions: Product[] = [], latest: Product[] = []): Product[] {
    const stored = this.read();
    if (stored) return stored;
    // Upgrade an open tab once, retaining edits and deletions in the previous catalogue.
    const v3 = this.read('devicehub_demo_inventory_v3');
    const v2 = this.read('devicehub_demo_inventory_v2');
    const previous = v3 ?? v2 ?? this.read('devicehub_demo_inventory_v1');
    if (!previous) return this.reset(seed);
    const incoming = v3
      ? latest
      : v2
        ? additions.filter((p) => p.tipo !== 'Smartphone')
        : additions;
    return this.persist([
      ...previous,
      ...incoming.filter((item) => !previous.some((p) => p.id === item.id || p.nome === item.nome)),
    ]);
  }

  reset(seed: Product[]): Product[] {
    return this.persist(seed);
  }

  create(products: Product[], product: Product): Product[] {
    if (products.some((current) => current.id === product.id)) {
      throw new Error('Identificativo prodotto duplicato.');
    }
    return this.persist([...products, product]);
  }

  update(products: Product[], id: string, changes: Partial<ProductPayload>): Product[] {
    if (!products.some((product) => product.id === id)) {
      throw new Error('Prodotto non trovato.');
    }
    return this.persist(
      products.map((product) => (product.id === id ? { ...product, ...changes } : product)),
    );
  }

  delete(products: Product[], id: string): Product[] {
    if (!products.some((product) => product.id === id)) {
      throw new Error('Prodotto non trovato.');
    }
    return this.persist(products.filter((product) => product.id !== id));
  }

  private read(key = STORAGE_KEY): Product[] | null {
    try {
      const value = sessionStorage.getItem(key);
      if (!value) return null;
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as Product[]) : null;
    } catch {
      return null;
    }
  }

  private persist(products: Product[]): Product[] {
    const snapshot = products.map((product) => ({ ...product }));
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    return snapshot;
  }
}
