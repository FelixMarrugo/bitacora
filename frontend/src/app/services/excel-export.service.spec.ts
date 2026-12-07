import { CategoriaRolloInventario, ReporteInventario } from '../models/inventario.model';
import { ExcelExportService } from './excel-export.service';

describe('ExcelExportService', () => {
  it('lists every roll and consolidates its quantity while preserving detailed calculations', () => {
    const service = new ExcelExportService();
    const download = spyOn(service, 'download');
    const report: ReporteInventario = {
      id: 8,
      fecha: '2026-12-01',
      createdByUserId: 2,
      createdByUsername: 'admin',
      createdAt: '2026-12-01T10:00:00.000Z',
      rollLines: [
        { rollId: 1, weightKg: 15.9, quantity: 23 },
        { rollId: 1, weightKg: 7, quantity: 20 }
      ],
      supplyLines: [],
      bagLines: [
        {
          bagId: 3,
          bagName: 'Bolsa pan',
          cantidadPorPaquete: 10,
          quantity: 4,
          legacyRollWeightKg: 3.25
        }
      ],
      rollTotals: [
        {
          rollId: 1,
          category: CategoriaRolloInventario.PAN_MASA,
          nombre: 'Rollo de prueba',
          anchoCm: 24,
          consumoPromedioSemanal: 25,
          semanasDisponibles: 20.23,
          details: [
            { weightKg: 15.9, quantity: 23, totalKg: 365.7 },
            { weightKg: 7, quantity: 20, totalKg: 140 }
          ],
          totalKg: 505.7
        },
        {
          rollId: 2,
          category: CategoriaRolloInventario.GENERICOS,
          nombre: 'Rollo sin existencias',
          anchoCm: 36,
          consumoPromedioSemanal: 0,
          semanasDisponibles: 0,
          details: [],
          totalKg: 0
        },
        {
          rollId: 3,
          category: CategoriaRolloInventario.HOGAZA,
          nombre: 'Rollo sin promedio',
          anchoCm: 28,
          consumoPromedioSemanal: null,
          semanasDisponibles: null,
          details: [],
          totalKg: 0
        }
      ],
      rollCategories: [],
      totalRollKg: 505.7
    };

    service.downloadInventoryReports([report], 'inventario_8');

    const sheets = download.calls.mostRecent().args[1];
    const rollSheet = sheets.find((sheet) => sheet.name === 'Rollos');
    const bagSheet = sheets.find((sheet) => sheet.name === 'Bolsas');
    const detailSheet = sheets.find((sheet) => sheet.name === 'Detalle rollos');

    expect(rollSheet?.rows).toEqual([
      jasmine.objectContaining({
        Rollo: 'Rollo de prueba',
        'Cantidad de rollos': 43,
        'Total kilos': 505.7,
        'Consumo promedio semanal': 25,
        'Semanas disponibles': 20.23
      }),
      jasmine.objectContaining({
        Rollo: 'Rollo sin existencias',
        'Cantidad de rollos': 0,
        'Total kilos': 0,
        'Consumo promedio semanal': 0,
        'Semanas disponibles': 0
      }),
      jasmine.objectContaining({
        Rollo: 'Rollo sin promedio',
        'Consumo promedio semanal': 'Sin definir',
        'Semanas disponibles': 'No calculable'
      })
    ]);
    expect(rollSheet?.numberFormats).toEqual({
      'Consumo promedio semanal': '0.0##',
      'Semanas disponibles': '0.00'
    });
    expect(bagSheet?.rows).toEqual([jasmine.objectContaining({
      Bolsa: 'Bolsa pan',
      Paquetes: 4,
      'Total unidades': 40,
      'Peso previo migrado (kg)': 3.25
    })]);
    expect(detailSheet?.rows.length).toBe(2);
  });
});
