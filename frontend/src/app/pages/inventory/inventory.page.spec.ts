import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CategoriaRolloInventario, Inventario } from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';
import { InventoryPage } from './inventory.page';

describe('InventoryPage', () => {
  const inventories: Inventario[] = [{
    id: 8,
    fecha: '2026-12-01',
    createdByUserId: 2,
    createdByUsername: 'admin',
    createdAt: '2026-12-01T10:00:00.000Z',
    rollLines: [
      { rollId: 1, rollCategory: CategoriaRolloInventario.PAN_MASA, weightKg: 2.5, quantity: 3 },
      { rollId: 2, rollCategory: CategoriaRolloInventario.PAN_MASA, weightKg: 1.25, quantity: 2 },
      { rollId: 3, rollCategory: CategoriaRolloInventario.HOGAZA, weightKg: 4, quantity: 1 }
    ],
    supplyLines: [],
    bagLines: [
      { bagId: 4, bagName: 'Bolsa pan', cantidadPorPaquete: 10, quantity: 3 },
      { bagId: 4, bagName: 'Bolsa pan', cantidadPorPaquete: 10, quantity: 2 }
    ]
  }];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InventoryPage],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { getInventories: () => of(inventories) } }
      ]
    }).compileComponents();
  });

  it('sums roll quantity and represented kilograms by category', () => {
    const page = TestBed.createComponent(InventoryPage).componentInstance;

    expect(page.totalRollQuantityForCategory(inventories[0], CategoriaRolloInventario.PAN_MASA)).toBe(5);
    expect(page.totalRollKgForCategory(inventories[0], CategoriaRolloInventario.PAN_MASA)).toBe(10);
    expect(page.totalRollQuantity(inventories[0])).toBe(6);
  });

  it('toggles the expanded category summary per inventory', () => {
    const page = TestBed.createComponent(InventoryPage).componentInstance;

    expect(page.isSummaryExpanded(8)).toBeFalse();
    page.toggleSummary(8);
    expect(page.isSummaryExpanded(8)).toBeTrue();
    page.toggleSummary(8);
    expect(page.isSummaryExpanded(8)).toBeFalse();
  });

  it('calculates bag packages and units separately from roll totals', () => {
    const page = TestBed.createComponent(InventoryPage).componentInstance;

    expect(page.totalBagPackages(inventories[0])).toBe(5);
    expect(page.totalBagUnits(inventories[0])).toBe(50);
    expect(page.totalRollQuantity(inventories[0])).toBe(6);
  });
});
