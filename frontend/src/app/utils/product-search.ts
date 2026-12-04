import { catalogProductLabel, CatalogoItem } from '../models/entrada.model';

export function filterProductsByName(products: CatalogoItem[], searchTerm: string): CatalogoItem[] {
  const search = normalizeText(searchTerm);
  if (!search) {
    return products;
  }

  return products.filter((product) => normalizeText(catalogProductLabel(product)).includes(search));
}

function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
}
