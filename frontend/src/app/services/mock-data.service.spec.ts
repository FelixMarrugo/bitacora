import { firstValueFrom } from 'rxjs';
import { EntradaBitacora, ProductCategory } from '../models/entrada.model';
import { CategoriaRolloInventario } from '../models/inventario.model';
import { MockDataService } from './mock-data.service';

describe('MockDataService catalogs and product lines', () => {
  const storageKeys = [
    'bitacora.mock.entries',
    'bitacora.mock.suppliers',
    'bitacora.mock.products'
  ];
  let service: MockDataService;

  beforeEach(() => {
    storageKeys.forEach((key) => localStorage.removeItem(key));
    service = new MockDataService();
  });

  afterEach(() => storageKeys.forEach((key) => localStorage.removeItem(key)));

  it('creates catalog options and persists multiple products with independent quantities', async () => {
    const suppliers = await firstValueFrom(service.getSuppliers(true));
    const products = await firstValueFrom(service.getProducts(true));
    expect(suppliers.length).toBeGreaterThan(0);
    expect(products.length).toBeGreaterThan(1);

    await expectAsync(firstValueFrom(service.createSupplier('900.123.456-7', suppliers[0].razonSocial)))
      .toBeRejected();

    const newSupplier = await firstValueFrom(
      service.createSupplier('901.234.567-8', 'Proveedor temporal')
    );
    expect(newSupplier.nit).toBe('901.234.567-8');
    expect(newSupplier.razonSocial).toBe('Proveedor temporal');

    const createdProduct = await firstValueFrom(service.createProduct({
      nombre: 'Producto temporal',
      category: ProductCategory.MATERIA_PRIMA
    }));
    await firstValueFrom(service.updateProduct(createdProduct.id, { activo: false }));
    expect((await firstValueFrom(service.getProducts(true))).some((item) => item.id === createdProduct.id))
      .toBeFalse();

    const createdRoll = await firstValueFrom(service.createProduct({
      nombre: 'Rollo temporal',
      category: ProductCategory.ROLLO,
      anchoCm: 26,
      rollCategory: CategoriaRolloInventario.PAN_MASA,
      consumoPromedioSemanal: 0
    }));
    expect(createdRoll).toEqual(jasmine.objectContaining({
      category: ProductCategory.ROLLO,
      anchoCm: 26
    }));

    const createdBag = await firstValueFrom(service.createProduct({
      nombre: 'Bolsa temporal',
      category: ProductCategory.BOLSA,
      cantidadPorPaquete: 10
    }));
    expect(createdBag).toEqual(jasmine.objectContaining({
      category: ProductCategory.BOLSA,
      cantidadPorPaquete: 10
    }));

    const entry: EntradaBitacora = {
      fecha: '2026-03-01',
      hora: '09:00',
      proveedor: newSupplier.razonSocial,
      proveedorNit: newSupplier.nit,
      productos: [
        { producto: products[0].nombre, cantidad: 12 },
        { producto: products[1].nombre, cantidad: 3 }
      ],
      cantidad: 0
    };
    const createdEntry = await firstValueFrom(service.createEntrada(entry));

    expect(createdEntry.proveedorNit).toBe(newSupplier.nit);
    expect(createdEntry.productos).toEqual(entry.productos);
    expect(createdEntry.cantidad).toBe(15);

    const restored = new MockDataService();
    const persistedEntry = await firstValueFrom(restored.getEntrada(createdEntry.id!));
    expect(persistedEntry.productos).toEqual(entry.productos);
    expect(persistedEntry.cantidad).toBe(15);
  });

  it('requires ERP references on new ERP entries but preserves legacy entries without references', async () => {
    const pendingEntry = await firstValueFrom(service.getEntrada(2));

    await expectAsync(firstValueFrom(service.updateEntrada(pendingEntry.id!, {
      yaIngresadoErp: true
    }))).toBeRejectedWithError(/consecutivo y el número de facturas/);

    const completedEntry = await firstValueFrom(service.updateEntrada(pendingEntry.id!, {
      yaIngresadoErp: true,
      consecutivoErp: ' ERP-25 ',
      numeroFacturas: 'FAC-10, FAC-11'
    }));
    expect(completedEntry).toEqual(jasmine.objectContaining({
      yaIngresadoErp: true,
      consecutivoErp: 'ERP-25',
      numeroFacturas: 'FAC-10, FAC-11'
    }));

    const legacyEntry = await firstValueFrom(service.getEntrada(1));
    expect(legacyEntry.consecutivoErp).toBeUndefined();
    expect(legacyEntry.numeroFacturas).toBeUndefined();
    const updatedLegacyEntry = await firstValueFrom(service.updateEntrada(1, {
      observaciones: 'Se conserva el registro histórico'
    }));
    expect(updatedLegacyEntry.consecutivoErp).toBeUndefined();
    expect(updatedLegacyEntry.numeroFacturas).toBeUndefined();
  });

  it('migrates existing name-only suppliers to legal-name records', async () => {
    localStorage.setItem('bitacora.mock.suppliers', JSON.stringify([
      { id: 20, nombre: 'Proveedor anterior', activo: true }
    ]));
    const migratedService = new MockDataService();
    const suppliers = await firstValueFrom(migratedService.getSuppliers());

    expect(suppliers).toContain(jasmine.objectContaining({
      id: 20,
      nit: '',
      razonSocial: 'Proveedor anterior'
    }));
  });

  it('changes product categories and clears details from the previous category', async () => {
    const product = await firstValueFrom(service.createProduct({
      nombre: 'Producto para reclasificar',
      category: ProductCategory.MATERIA_PRIMA
    }));

    const roll = await firstValueFrom(service.updateProduct(product.id, {
      category: ProductCategory.ROLLO,
      anchoCm: 26,
      rollCategory: CategoriaRolloInventario.PAN_MASA,
      consumoPromedioSemanal: 3.5
    }));
    expect(roll).toEqual(jasmine.objectContaining({
      category: ProductCategory.ROLLO,
      anchoCm: 26,
      rollCategory: CategoriaRolloInventario.PAN_MASA,
      consumoPromedioSemanal: 3.5,
      unidad: null
    }));

    const supply = await firstValueFrom(service.updateProduct(product.id, {
      category: ProductCategory.INSUMO_ADICIONAL,
      unidad: 'paquete'
    }));
    expect(supply).toEqual(jasmine.objectContaining({
      category: ProductCategory.INSUMO_ADICIONAL,
      anchoCm: null,
      rollCategory: null,
      unidad: 'paquete',
      cantidadPorPaquete: null
    }));

    const bag = await firstValueFrom(service.updateProduct(product.id, {
      category: ProductCategory.BOLSA,
      cantidadPorPaquete: 10
    }));
    expect(bag).toEqual(jasmine.objectContaining({
      category: ProductCategory.BOLSA,
      cantidadPorPaquete: 10,
      unidad: null,
      anchoCm: null,
      rollCategory: null
    }));
  });

  it('renames raw materials and stores their optional unit of measure', async () => {
    const product = await firstValueFrom(service.createProduct({
      nombre: 'Harina temporal',
      category: ProductCategory.MATERIA_PRIMA
    }));

    const updated = await firstValueFrom(service.updateProduct(product.id, {
      nombre: 'Harina de trigo',
      unidad: ' kg '
    }));

    expect(updated).toEqual(jasmine.objectContaining({
      nombre: 'Harina de trigo',
      category: ProductCategory.MATERIA_PRIMA,
      unidad: 'kg'
    }));
    expect(await firstValueFrom(service.getProducts())).toContain(jasmine.objectContaining({
      id: product.id,
      nombre: 'Harina de trigo',
      unidad: 'kg'
    }));
  });
});
