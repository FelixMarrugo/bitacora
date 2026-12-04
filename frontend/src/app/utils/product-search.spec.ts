import { CatalogoItem, ProductCategory } from '../models/entrada.model';
import { filterProductsByName } from './product-search';

describe('filterProductsByName', () => {
  const products: CatalogoItem[] = [
    { id: 1, nombre: 'Harina de maíz', category: ProductCategory.MATERIA_PRIMA, activo: true },
    { id: 2, nombre: 'Rollo azul', category: ProductCategory.ROLLO, anchoCm: 24, activo: true }
  ];

  it('filters product names without requiring accent-sensitive exact matches', () => {
    expect(filterProductsByName(products, 'maiz')).toEqual([products[0]]);
  });

  it('searches by the displayed roll width and returns all products for an empty query', () => {
    expect(filterProductsByName(products, '24 cm')).toEqual([products[1]]);
    expect(filterProductsByName(products, '  ')).toEqual(products);
  });
});
