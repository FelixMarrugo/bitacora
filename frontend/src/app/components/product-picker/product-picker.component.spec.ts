import { CatalogoItem, ProductCategory } from '../../models/entrada.model';
import { ProductPickerComponent } from './product-picker.component';

describe('ProductPickerComponent', () => {
  const products: CatalogoItem[] = [
    { id: 1, nombre: 'Harina de maíz', category: ProductCategory.MATERIA_PRIMA, activo: true },
    { id: 2, nombre: 'Rollo azul', category: ProductCategory.ROLLO, anchoCm: 24, activo: true },
    { id: 3, nombre: 'Producto anterior', category: ProductCategory.MATERIA_PRIMA, activo: false }
  ];

  it('filters by searchable label and prevents selecting excluded or inactive products', () => {
    const component = new ProductPickerComponent();
    component.products = products;
    component.search = '24 cm';
    component.excludedProducts = ['Rollo azul (24 cm)'];

    expect(component.filteredProducts).toEqual([products[1]]);
    expect(component.isSelectable(products[1])).toBeFalse();
    expect(component.isSelectable(products[2])).toBeFalse();
  });

  it('allows the inactive product already on the entry and selects an active option', () => {
    const component = new ProductPickerComponent();
    component.products = products;
    component.selectedProduct = 'Producto anterior';
    component.allowInactiveSelected = true;
    const selected: string[] = [];
    component.selectedProductChange.subscribe((name) => selected.push(name));

    expect(component.isSelectable(products[2])).toBeTrue();
    component.selectProduct(products[0]);

    expect(selected).toEqual(['Harina de maíz']);
    expect(component.search).toBe('Harina de maíz');
    expect(component.dropdownOpen).toBeFalse();
  });

  it('supports selecting the highlighted result with the keyboard', () => {
    const component = new ProductPickerComponent();
    component.products = products;
    const selected: string[] = [];
    component.selectedProductChange.subscribe((name) => selected.push(name));
    component.openDropdown();
    component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    component.onKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(selected).toEqual(['Rollo azul (24 cm)']);
  });
});
