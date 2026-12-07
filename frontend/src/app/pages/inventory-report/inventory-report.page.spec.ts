import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CategoriaRolloInventario, ReporteInventario, ResumenRolloInventario } from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';
import { InventoryReportPage } from './inventory-report.page';

describe('InventoryReportPage', () => {
  const rolls: ResumenRolloInventario[] = [
    {
      rollId: 1,
      category: CategoriaRolloInventario.PAN_MASA,
      nombre: 'Rollo de prueba',
      anchoCm: 28,
      consumoPromedioSemanal: 25,
      semanasDisponibles: 2.5,
      details: [],
      totalKg: 62.5
    },
    {
      rollId: 2,
      category: CategoriaRolloInventario.PAN_MASA,
      nombre: 'Rollo sin consumo',
      anchoCm: 30,
      consumoPromedioSemanal: 0,
      semanasDisponibles: 0,
      details: [],
      totalKg: 0
    },
    {
      rollId: 3,
      category: CategoriaRolloInventario.PAN_MASA,
      nombre: 'Rollo sin dato',
      anchoCm: 32,
      consumoPromedioSemanal: null,
      semanasDisponibles: null,
      details: [],
      totalKg: 0
    }
  ];
  const report: ReporteInventario = {
    id: 8,
    fecha: '2026-12-01',
    createdByUserId: 2,
    createdByUsername: 'admin',
    createdAt: '2026-12-01T10:00:00.000Z',
    rollLines: [],
    supplyLines: [],
    bagLines: [],
    rollTotals: rolls,
    rollCategories: [{
      category: CategoriaRolloInventario.PAN_MASA,
      rolls,
      totalKg: 62.5
    }],
    totalRollKg: 62.5
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InventoryReportPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '8' } } } },
        { provide: ApiService, useValue: { getInventoryReport: () => of(report) } }
      ]
    }).compileComponents();
  });

  it('shows two decimal places and handles zero and undefined consumption', () => {
    const fixture = TestBed.createComponent(InventoryReportPage);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent as string;
    expect(content).toContain('Semanas disponibles');
    expect(content).toContain('Consumo promedio semanal');
    expect(content).toContain('2.50');
    expect(content).toContain('0.00');
    expect(content).toContain('Sin definir');
    expect(content).toContain('No calculable');
  });
});
