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
});
