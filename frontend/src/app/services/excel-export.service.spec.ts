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
      rollTotals: [
        {
          rollId: 1,
          category: CategoriaRolloInventario.PAN_MASA,
          nombre: 'Rollo de prueba',
          anchoCm: 24,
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
    const detailSheet = sheets.find((sheet) => sheet.name === 'Detalle rollos');

    expect(rollSheet?.rows).toEqual([
      jasmine.objectContaining({
        Rollo: 'Rollo de prueba',
        'Cantidad de rollos': 43,
        'Total kilos': 505.7
      }),
      jasmine.objectContaining({
        Rollo: 'Rollo sin existencias',
        'Cantidad de rollos': 0,
        'Total kilos': 0
      })
    ]);
    expect(detailSheet?.rows.length).toBe(2);
  });
});
