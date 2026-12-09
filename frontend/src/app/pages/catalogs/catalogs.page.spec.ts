import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CatalogoItem, ProductCategory, ProveedorCatalogoItem } from '../../models/entrada.model';
import { CategoriaRolloInventario } from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';
import { CatalogsPage } from './catalogs.page';

describe('CatalogsPage', () => {
  let apiService: jasmine.SpyObj<ApiService>;
  const suppliers: ProveedorCatalogoItem[] = [
    { id: 1, nombre: 'Distribuidora Norte', nit: '900123', razonSocial: 'Distribuidora Norte', activo: true },
    { id: 2, nombre: 'Empaques Sur', nit: '800456', razonSocial: 'Empaques Sur', activo: false }
  ];
  const products: CatalogoItem[] = [
    { id: 1, nombre: 'Harina', category: ProductCategory.MATERIA_PRIMA, activo: true },
    { id: 2, nombre: 'Rollo de masa', category: ProductCategory.ROLLO, anchoCm: 26, rollCategory: CategoriaRolloInventario.PAN_MASA, consumoPromedioSemanal: 6.5, activo: true },
    { id: 3, nombre: 'Núcleo', category: ProductCategory.INSUMO_ADICIONAL, unidad: 'unidad', activo: true },
    { id: 4, nombre: 'Bolsa para pan', category: ProductCategory.BOLSA, cantidadPorPaquete: 10, activo: true }
  ];

  beforeEach(async () => {
    apiService = jasmine.createSpyObj<ApiService>('ApiService', [
      'getSuppliers',
      'getProducts',
      'createProduct',
      'updateProduct'
    ]);
    apiService.getSuppliers.and.returnValue(of(suppliers));
    apiService.getProducts.and.returnValue(of(products));
    await TestBed.configureTestingModule({
      imports: [CatalogsPage],
      providers: [{ provide: ApiService, useValue: apiService }]
    }).compileComponents();
  });

  it('filters suppliers and products by their searchable details', () => {
    const fixture = TestBed.createComponent(CatalogsPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();

    page.supplierSearch = '8004';
    expect(page.filteredSuppliers.map((item) => item.id)).toEqual([2]);

    page.productSearch = '26 cm';
    expect(page.productsForCategory(ProductCategory.ROLLO).map((item) => item.id)).toEqual([2]);
    expect(page.productsForCategory(ProductCategory.MATERIA_PRIMA)).toEqual([]);
    page.productSearch = '6.5';
    expect(page.productsForCategory(ProductCategory.ROLLO).map((item) => item.id)).toEqual([2]);
    page.productSearch = '10 unidades';
    expect(page.productsForCategory(ProductCategory.BOLSA).map((item) => item.id)).toEqual([4]);
    expect(page.productDetails(products[3])).toBe('10 unidades por paquete');
  });

  it('opens product editing in a modal with the selected category details', () => {
    const page = TestBed.createComponent(CatalogsPage).componentInstance;

    page.beginProductEdit(products[1]);

    expect(page.modal).toBe('edit-product');
    expect(page.isEditingProduct).toBeTrue();
    expect(page.productName).toBe('Rollo de masa');
    expect(page.productRollWidthCm).toBe('26');
    expect(page.productWeeklyConsumption).toBe(6.5);
  });

  it('updates a product name and an optional raw-material unit of measure', () => {
    const fixture = TestBed.createComponent(CatalogsPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    const updatedProduct: CatalogoItem = {
      ...products[0],
      nombre: 'Harina de trigo',
      unidad: 'kg'
    };
    apiService.updateProduct.and.returnValue(of(updatedProduct));
    page.beginProductEdit(products[0]);
    page.productName = 'Harina de trigo';
    page.productSupplyUnit = ' kg ';

    page.saveModal();

    expect(apiService.updateProduct).toHaveBeenCalledWith(1, {
      nombre: 'Harina de trigo',
      category: ProductCategory.MATERIA_PRIMA,
      unidad: 'kg'
    });
    expect(page.products[0]).toEqual(updatedProduct);
    expect(page.productDetails(updatedProduct)).toBe('Unidad de medida: kg');
  });

  it('updates the weekly consumption for rolls and accepts zero', () => {
    const fixture = TestBed.createComponent(CatalogsPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    const updatedProduct = { ...products[1], consumoPromedioSemanal: 0 };
    apiService.updateProduct.and.returnValue(of(updatedProduct));
    page.beginProductEdit(products[1]);
    page.productWeeklyConsumption = 0;

    page.saveModal();

    expect(apiService.updateProduct).toHaveBeenCalledWith(2, {
      nombre: 'Rollo de masa',
      category: ProductCategory.ROLLO,
      anchoCm: 26,
      rollCategory: CategoriaRolloInventario.PAN_MASA,
      consumoPromedioSemanal: 0
    });
  });

  it('creates rolls with a validated weekly consumption value', () => {
    const fixture = TestBed.createComponent(CatalogsPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    apiService.createProduct.and.returnValue(of(products[1]));
    page.openCreateProduct();
    page.productName = 'Rollo nuevo';
    page.productCategory = ProductCategory.ROLLO;
    page.productRollWidthCm = '28';
    page.productRollCategory = CategoriaRolloInventario.PAN_MASA;
    page.productWeeklyConsumption = 12.75;

    page.saveModal();

    expect(apiService.createProduct).toHaveBeenCalledWith({
      nombre: 'Rollo nuevo',
      category: ProductCategory.ROLLO,
      anchoCm: 28,
      rollCategory: CategoriaRolloInventario.PAN_MASA,
      consumoPromedioSemanal: 12.75
    });
  });

  it('rejects negative weekly consumption before saving a roll', () => {
    const fixture = TestBed.createComponent(CatalogsPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.beginProductEdit(products[1]);
    page.productWeeklyConsumption = -0.1;

    page.saveModal();

    expect(page.modalError).toContain('consumo promedio semanal');
    expect(apiService.updateProduct).not.toHaveBeenCalled();
  });

  it('saves category changes and the new category details from the edit modal', () => {
    const fixture = TestBed.createComponent(CatalogsPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    const updatedProduct = {
      ...products[0],
      category: ProductCategory.INSUMO_ADICIONAL,
      unidad: 'paquete'
    };
    apiService.updateProduct.and.returnValue(of(updatedProduct));
    page.beginProductEdit(products[0]);
    page.productCategory = ProductCategory.INSUMO_ADICIONAL;
    page.productSupplyUnit = 'paquete';

    page.saveModal();

    expect(apiService.updateProduct).toHaveBeenCalledWith(1, {
      nombre: 'Harina',
      category: ProductCategory.INSUMO_ADICIONAL,
      unidad: 'paquete'
    });
    expect(page.products[0]).toEqual(updatedProduct);
  });

  it('requires and saves the package quantity for bag products', () => {
    const fixture = TestBed.createComponent(CatalogsPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    const updatedProduct = products[3];
    apiService.updateProduct.and.returnValue(of(updatedProduct));
    page.beginProductEdit(products[0]);
    page.productCategory = ProductCategory.BOLSA;
    page.productBagQuantityPerPackage = '10';

    page.saveModal();

    expect(apiService.updateProduct).toHaveBeenCalledWith(1, {
      nombre: 'Harina',
      category: ProductCategory.BOLSA,
      cantidadPorPaquete: 10
    });
  });
});
