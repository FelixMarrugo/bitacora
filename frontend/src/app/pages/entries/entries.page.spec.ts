import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { EntradaBitacora } from '../../models/entrada.model';
import { ApiService } from '../../services/api.service';
import { EntriesPage } from './entries.page';

describe('EntriesPage', () => {
  const entries: EntradaBitacora[] = [
    {
      id: 1,
      fecha: '2026-11-30',
      proveedor: 'Proveedor A',
      hora: '08:00:00',
      yaIngresadoErp: true,
      consecutivoErp: 'ERP-0001',
      numeroFacturas: 'FAC-9988'
    },
    { id: 2, fecha: '2026-11-29', proveedor: 'Proveedor B', hora: '09:00:00', yaIngresadoErp: false },
    { id: 3, fecha: '2026-11-27', proveedor: 'Proveedor B', hora: '10:00:00', yaIngresadoErp: false }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntriesPage],
      providers: [
        provideRouter([]),
        {
          provide: ApiService,
          useValue: {
            getDashboard: () => of({}),
            getEntradas: () => of(entries)
          }
        }
      ]
    }).compileComponents();
  });

  it('shows all fetched entries when no date filters are set', () => {
    const fixture = TestBed.createComponent(EntriesPage);
    const page = fixture.componentInstance;

    page.loadEntries();

    expect(page.dateFrom).toBe('');
    expect(page.dateTo).toBe('');
    expect(page.filteredEntries.map((entry) => entry.id)).toEqual([1, 2, 3]);
    expect(page.summary).toEqual({ entradas: 3, pendientes: 2, enErp: 1 });
  });

  it('updates the counts to match the date, search, and ERP filters', () => {
    const fixture = TestBed.createComponent(EntriesPage);
    const page = fixture.componentInstance;

    page.loadEntries();
    page.dateFrom = '2026-11-28';
    page.dateTo = '2026-11-30';
    page.applyFilter();
    page.entrySearch = 'proveedor b';
    page.erpFilter = 'pending';

    expect(page.visibleEntries.map((entry) => entry.id)).toEqual([2]);
    expect(page.summary).toEqual({ entradas: 1, pendientes: 1, enErp: 0 });
  });

  it('finds entries by ERP consecutive and invoice references', () => {
    const fixture = TestBed.createComponent(EntriesPage);
    const page = fixture.componentInstance;
    page.loadEntries();

    page.entrySearch = 'FAC-9988';
    expect(page.visibleEntries.map((entry) => entry.id)).toEqual([1]);

    page.entrySearch = 'ERP-0001';
    expect(page.visibleEntries.map((entry) => entry.id)).toEqual([1]);
  });

  it('renders mobile cards with progressive product disclosure', () => {
    const fixture = TestBed.createComponent(EntriesPage);
    const page = fixture.componentInstance;
    const entry: EntradaBitacora = {
      id: 4,
      fecha: '2026-11-26',
      proveedor: 'Proveedor C',
      hora: '11:00:00',
      yaIngresadoErp: false,
      productos: [
        { producto: 'Producto 1', cantidad: 1 },
        { producto: 'Producto 2', cantidad: 2 },
        { producto: 'Producto 3', cantidad: 3 },
        { producto: 'Producto 4', cantidad: 4 }
      ]
    };

    page.entries = [entry];
    page.filteredEntries = [entry];
    page.isLoadingEntries = false;
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('ion-card') as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.textContent).toContain('Proveedor C');
    expect(card.textContent).toContain('Orden de compra');
    expect(card.textContent).toContain('Consecutivo ERP');
    expect(card.textContent).toContain('Número(s) de factura');
    expect(card.textContent).toContain('Ver 2 productos más');
    expect(card.textContent).not.toContain('Producto 3');

    page.toggleProducts(entry, 0);
    fixture.detectChanges();
    expect(card.textContent).toContain('Producto 3');
    expect(card.textContent).toContain('Producto 4');
    expect(card.textContent).toContain('Ver menos');

    page.toggleProducts({ ...entry, id: 5 }, 1);
    expect(page.isProductsExpanded(entry, 0)).toBeTrue();
    expect(page.isProductsExpanded({ ...entry, id: 5 }, 1)).toBeTrue();
    page.toggleProducts(entry, 0);
    expect(page.isProductsExpanded(entry, 0)).toBeFalse();
  });

  it('shows loading and empty states', () => {
    const fixture = TestBed.createComponent(EntriesPage);
    const page = fixture.componentInstance;

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cargando entradas...');

    page.isLoadingEntries = false;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se encontraron entradas');
  });
});
