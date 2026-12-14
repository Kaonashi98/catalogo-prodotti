import { Product } from './models/product.model';

export function inventoryCsv(products: Product[]): string {
  const rows = products.map((p) => {
    const name = p.nome
      .replace(/[\r\n\t]/g, ' ')
      .replace(/^\s*([=+@-])/, "'$1")
      .replaceAll('"', '""');
    return [
      '"' + name + '"',
      p.prezzo.toFixed(2).replace('.', ','),
      p.quantita,
      p.disponibile ? 'Sì' : 'No',
    ].join(';');
  });
  return '\uFEFF' + ['Modello;Prezzo EUR;Quantità;Disponibile', ...rows].join('\r\n');
}
