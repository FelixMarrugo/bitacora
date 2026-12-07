import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CatalogoItem, EntradaBitacora, ProductCategory, ProveedorCatalogoItem } from '../../models/entrada.model';
import { Inventario, ReporteInventario } from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';
import { ExcelExportService } from '../../services/excel-export.service';
import { ReportsPage } from './reports.page';

describe('ReportsPage', () => {
  const suppliers: ProveedorCatalogoItem[] = [
    { id: 1, nombre: 'Proveedor A', nit: '111', razonSocial: 'Proveedor A', activo: true, createdAt: '2026-01-01T10:00:00.000Z' },
    { id: 2, nombre: 'Proveedor B', nit: '222', razonSocial: 'Proveedor B', activo: false, createdAt: '2026-02-01T10:00:00.000Z' }
  ];
  const products: CatalogoItem[] = [
    { id: 1, nombre: 'Harina', category: ProductCategory.MATERIA_PRIMA, activo: true },
    { id: 2, nombre: 'Rollo azul', category: ProductCategory.ROLLO, anchoCm: 24, rollCategory: null, consumoPromedioSemanal: 12.5, activo: true },
    { id: 3, nombre: 'Bolsa', category: ProductCategory.INSUMO_ADICIONAL, unidad: 'unidad', activo: true },
    { id: 4, nombre: 'Bolsa pan', category: ProductCategory.BOLSA, cantidadPorPaquete: 10, activo: true }
  ];
  const entries: EntradaBitacora[] = [
    {
      id: 1,
      fecha: '2026-03-10',
      hora: '08:00:00',
      proveedor: 'Proveedor A',
      yaIngresadoErp: true,
      consecutivoErp: 'ERP-0001',
      numeroFacturas: 'FAC-100, FAC-101',
      productos: [{ producto: 'Harina', cantidad: 10 }, { producto: 'Rollo azul', cantidad: 2 }]
    },
    {
      id: 2,
      fecha: '2026-03-11',
      hora: '09:00:00',
      proveedor: 'Proveedor B',
      yaIngresadoErp: false,
      productos: [{ producto: 'Harina', cantidad: 5 }]
    },
    {
      id: 3,
      fecha: '2026-04-01',
      hora: '10:00:00',
      proveedor: 'Proveedor A',
      producto: 'Bolsa',
      cantidad: 20,
      yaIngresadoErp: false
    }
  ];
  const inventories: Inventario[] = [
    {
      id: 8,
      fecha: '2026-03-10',
      createdByUserId: 2,
      createdByUsername: 'admin',
      createdAt: '2026-03-10T12:00:00.000Z',
      rollLines: [],
      supplyLines: [],
      bagLines: []
    }
  ];
  const inventoryReport: ReporteInventario = {
    ...inventories[0],
    rollTotals: [],
    rollCategories: [],
    totalRollKg: 0
  };

  let excelExport: jasmine.SpyObj<ExcelExportService>;
  let apiService: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    excelExport = jasmine.createSpyObj<ExcelExportService>('ExcelExportService', [
      'download',
      'downloadInventoryReports'
    ]);
    apiService = jasmine.createSpyObj<ApiService>('ApiService', [
      'getSuppliers',
      'getProducts',
      'getEntradas',
      'getInventories',
      'getInventoryReport'
    ]);
    apiService.getSuppliers.and.returnValue(of(suppliers));
    apiService.getProducts.and.returnValue(of(products));
    apiService.getEntradas.and.returnValue(of(entries));
    apiService.getInventories.and.returnValue(of(inventories));
    apiService.getInventoryReport.and.returnValue(of(inventoryReport));
    await TestBed.configureTestingModule({
      imports: [ReportsPage],
      providers: [
        { provide: ApiService, useValue: apiService },
        { provide: ExcelExportService, useValue: excelExport }
      ]
    }).compileComponents();
  });

  const createPage = (): ReportsPage => {
    const fixture = TestBed.createComponent(ReportsPage);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('loads catalogs and provides all product categories for export', () => {
    const page = createPage();

    expect(page.suppliers.length).toBe(2);
    expect(page.products.map((product) => page.productCategoryLabel(product.category))).toEqual([
      'Materia Prima',
      'Rollos',
      'Insumos adicionales',
      'Bolsas'
    ]);
  });

  it('filters entries by inclusive dates, supplier, product and ERP status', () => {
    const page = createPage();
    page.entryDateFrom = '2026-03-10';
    page.entryDateTo = '2026-03-31';
    page.entrySupplier = 'Proveedor A';
    page.entryProduct = 'Rollo azul';
    page.entryErpStatus = 'entered';

    expect(page.filteredEntries.map((entry) => entry.id)).toEqual([1]);
  });

  it('exports matching entries as a row for each product', () => {
    const page = createPage();
    page.entrySupplier = 'Proveedor A';
    page.downloadEntries();

    const sheets = excelExport.download.calls.mostRecent().args[1];
    expect(sheets[0].rows.length).toBe(3);
    expect(sheets[0].rows.map((row) => row['Producto'])).toEqual(['Harina', 'Rollo azul', 'Bolsa']);
    expect(sheets[0].rows[0]['Estado']).toBe('Ingresada al ERP');
    expect(sheets[0].rows[0]['Consecutivo de entrada al ERP']).toBe('ERP-0001');
    expect(sheets[0].rows[0]['Número de facturas']).toBe('FAC-100, FAC-101');
    expect(sheets[0].rows[2]['Consecutivo de entrada al ERP']).toBe('');
    expect(sheets[0].rows[2]['Número de facturas']).toBe('');
  });

  it('exports catalog creation dates and all product details', () => {
    const page = createPage();
    page.downloadSuppliers();
    page.downloadProducts();

    expect(excelExport.download.calls.argsFor(0)[1][0].rows[0]['Fecha de creación'])
      .toBe('2026-01-01T10:00:00.000Z');
    expect(excelExport.download.calls.argsFor(1)[1][0].rows[1]).toEqual(jasmine.objectContaining({
      ID: 2,
      Nombre: 'Rollo azul',
      'Ancho (cm)': 24,
      'Consumo promedio semanal': 12.5,
      Categoría: 'Rollos'
    }));
    expect(excelExport.download.calls.argsFor(1)[1][0].rows[3]).toEqual(jasmine.objectContaining({
      Nombre: 'Bolsa pan',
      'Cantidad por paquete': 10,
      Categoría: 'Bolsas'
    }));
  });

  it('loads inventories for the selected date, showing the responsible user as an option', () => {
    const page = createPage();
    page.onInventoryDateChange('2026-03-10');

    expect(apiService.getInventories).toHaveBeenCalledWith('2026-03-10', '2026-03-10');
    expect(page.inventoryOptions).toEqual(inventories);
    expect(page.selectedInventoryId).toBeNull();
  });

  it('downloads the selected inventory report only', () => {
    const page = createPage();
    page.inventoryOptions = inventories;
    page.selectedInventoryId = 8;
    page.downloadSelectedInventory();

    expect(apiService.getInventoryReport).toHaveBeenCalledOnceWith(8);
    expect(excelExport.downloadInventoryReports).toHaveBeenCalledOnceWith(
      [inventoryReport],
      'inventario_8_2026-03-10'
    );
  });
});
