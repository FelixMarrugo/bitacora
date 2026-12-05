import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { EntradaBitacora } from '../../models/entrada.model';
import { ApiService } from '../../services/api.service';
import { DashboardPage } from './dashboard.page';

describe('DashboardPage', () => {
  const previousMonth = new Date();
  previousMonth.setDate(1);
  previousMonth.setMonth(previousMonth.getMonth() - 1);
  const previousMonthKey = `${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, '0')}`;
  const entries: EntradaBitacora[] = [
    {
      id: 1,
      fecha: `${previousMonthKey}-10`,
      proveedor: 'Proveedor A',
      hora: '08:00:00',
      yaIngresadoErp: true,
      productos: [
        { producto: 'Harina', cantidad: 2 },
        { producto: 'Pan', cantidad: 1 }
      ]
    },
    {
      id: 2,
      fecha: `${previousMonthKey}-15`,
      proveedor: 'Proveedor B',
      hora: '09:00:00',
      yaIngresadoErp: false,
      productos: [{ producto: 'Harina', cantidad: 3 }]
    },
    {
      id: 3,
      fecha: `${previousMonthKey}-20`,
      proveedor: 'Proveedor B',
      hora: '10:00:00',
      yaIngresadoErp: false,
      productos: [{ producto: 'Pan', cantidad: 5 }]
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [{
        provide: ApiService,
        useValue: { getEntradas: () => of(entries) }
      }, provideRouter([])]
    }).compileComponents();
  });

  it('summarizes total, pending, and ERP-entered entries', () => {
    const page = TestBed.createComponent(DashboardPage).componentInstance;
    page.entries = entries;

    expect(page.totalEntries).toBe(3);
    expect(page.pendingEntries).toBe(2);
    expect(page.enteredEntries).toBe(1);
    expect(page.enteredPercent).toBe(33);
  });

  it('builds monthly and supplier chart datasets from the entries', () => {
    const page = TestBed.createComponent(DashboardPage).componentInstance;
    page.entries = entries;

    expect(page.monthlyEntries).toHaveSize(6);
    expect(page.monthlyEntries.find((month) => month.key === previousMonthKey)?.count).toBe(3);
    expect(page.supplierEntries).toEqual([
      jasmine.objectContaining({ name: 'Proveedor B', count: 2, width: 100 }),
      jasmine.objectContaining({ name: 'Proveedor A', count: 1, width: 50 })
    ]);
    expect(page.productQuantities).toEqual([
      jasmine.objectContaining({ name: 'Pan', quantity: 6, width: 100 }),
      jasmine.objectContaining({ name: 'Harina', quantity: 5, width: jasmine.any(Number) })
    ]);
  });

  it('includes every supplier instead of limiting the chart to five', () => {
    const page = TestBed.createComponent(DashboardPage).componentInstance;
    page.entries = ['Proveedor F', 'Proveedor E', 'Proveedor D', 'Proveedor C', 'Proveedor B', 'Proveedor A']
      .map((proveedor, index) => ({
        id: index + 1,
        fecha: `${previousMonthKey}-10`,
        proveedor,
        hora: '08:00:00'
      }));

    expect(page.supplierEntries.map((supplier) => supplier.name)).toEqual([
      'Proveedor A',
      'Proveedor B',
      'Proveedor C',
      'Proveedor D',
      'Proveedor E',
      'Proveedor F'
    ]);
  });

  it('groups multiple products under one entry detail', () => {
    const page = TestBed.createComponent(DashboardPage).componentInstance;
    page.entries = entries;

    expect(page.entryProductDetails).toHaveSize(3);
    expect(page.entryProductDetails.find((detail) => detail.entryId === 1)?.enteredToErp).toBeTrue();
    expect(page.entryProductDetails.find((detail) => detail.entryId === 2)?.enteredToErp).toBeFalse();
    expect(page.entryProductDetails.find((detail) => detail.entryId === 1)?.products)
      .toEqual([
        { product: 'Harina', quantity: 2 },
        { product: 'Pan', quantity: 1 }
      ]);
  });

  it('cross-filters dashboard metrics and products by month and supplier, and clears filters', () => {
    const page = TestBed.createComponent(DashboardPage).componentInstance;
    page.entries = entries;

    page.toggleMonth(previousMonthKey);
    page.toggleSupplier('Proveedor B');

    expect(page.hasActiveFilters).toBeTrue();
    expect(page.selectedMonthLabel).toContain(previousMonthKey.slice(0, 4));
    expect(page.totalEntries).toBe(2);
    expect(page.pendingEntries).toBe(2);
    expect(page.enteredEntries).toBe(0);
    expect(page.monthlyEntries.find((month) => month.key === previousMonthKey)?.count).toBe(2);
    expect(page.supplierEntries.find((supplier) => supplier.name === 'Proveedor B')?.count).toBe(2);
    expect(page.productQuantities).toEqual([
      jasmine.objectContaining({ name: 'Pan', quantity: 5, width: 100 }),
      jasmine.objectContaining({ name: 'Harina', quantity: 3, width: 60 })
    ]);

    page.clearFilters();

    expect(page.hasActiveFilters).toBeFalse();
    expect(page.totalEntries).toBe(3);
    expect(page.productQuantities[0].quantity).toBe(6);
  });

  it('uses product selection to filter other charts while keeping the product chart available', () => {
    const page = TestBed.createComponent(DashboardPage).componentInstance;
    page.entries = entries;

    page.toggleProduct('Harina');

    expect(page.selectedProduct).toBe('Harina');
    expect(page.totalEntries).toBe(2);
    expect(page.monthlyEntries.find((month) => month.key === previousMonthKey)?.count).toBe(2);
    expect(page.supplierEntries.map((supplier) => supplier.count)).toEqual([1, 1]);
    expect(page.productQuantities.map((product) => product.name)).toEqual(['Pan', 'Harina']);
    expect(page.entryProductDetails.map((detail) => detail.products.map((product) => product.product)))
      .toEqual([['Harina'], ['Harina']]);

    page.toggleProduct('Harina');
    expect(page.totalEntries).toBe(3);

    page.toggleMonth(previousMonthKey);
    page.toggleSupplier('Proveedor B');
    page.toggleProduct('Harina');
    expect(page.totalEntries).toBe(1);

    page.clearFilters();

    expect(page.hasActiveFilters).toBeFalse();
    expect(page.selectedProduct).toBeNull();
    expect(page.totalEntries).toBe(3);
  });

  it('handles an empty dataset without invalid chart values', () => {
    const page = TestBed.createComponent(DashboardPage).componentInstance;

    expect(page.pendingPercent).toBe(0);
    expect(page.enteredPercent).toBe(0);
    expect(page.monthlyEntries.every((month) => month.height === 0)).toBeTrue();
    expect(page.supplierEntries).toEqual([]);
  });

  it('keeps dashboard content within the mobile-first layout width', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = 'block';
    host.style.width = '340px';
    fixture.detectChanges();

    for (const element of Array.from(host.querySelectorAll<HTMLElement>('[class]'))) {
      for (const className of Array.from(element.classList)) {
        if (/^(sm|md|lg|xl|2xl):/.test(className)) {
          element.classList.remove(className);
        }
      }
    }

    const main = host.querySelector('main') as HTMLElement;
    const metrics = main.querySelector('[aria-label="Indicadores de entradas"]') as HTMLElement;

    expect(getComputedStyle(metrics).gridTemplateColumns.trim().split(/\s+/)).toHaveSize(3);
    expect(main.scrollWidth).toBeLessThanOrEqual(main.clientWidth);
  });
});
