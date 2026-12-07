import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { ReporteInventario } from '../models/inventario.model';

export interface ExcelSheet {
  name: string;
  headers?: string[];
  rows: Record<string, string | number | boolean | null>[];
  numberFormats?: Record<string, string>;
}

@Injectable({
  providedIn: 'root'
})
export class ExcelExportService {
  download(fileName: string, sheets: ExcelSheet[]): void {
    if (sheets.length === 0) {
      throw new Error('El archivo debe contener al menos una hoja.');
    }

    const workbook = XLSX.utils.book_new();
    for (const sheet of sheets) {
      const worksheet = XLSX.utils.json_to_sheet(sheet.rows, { header: sheet.headers });
      for (const [header, format] of Object.entries(sheet.numberFormats ?? {})) {
        const headers = sheet.headers ?? Object.keys(sheet.rows[0] ?? {});
        const columnIndex = headers.indexOf(header);
        if (columnIndex < 0) {
          throw new Error(`No se encontró la columna "${header}" para aplicar formato numérico.`);
        }
        for (let rowIndex = 1; rowIndex <= sheet.rows.length; rowIndex += 1) {
          const cell = worksheet[XLSX.utils.encode_cell({ r: rowIndex, c: columnIndex })];
          if (cell && typeof cell.v === 'number') {
            cell.z = format;
          }
        }
      }
      XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name);
    }

    XLSX.writeFile(workbook, `${fileName}.xlsx`);
  }

  downloadInventoryReports(reports: ReporteInventario[], fileName: string): void {
    const inventoryRows = reports.map((report) => ({
      'ID inventario': report.id,
      Fecha: report.fecha,
      'Realizado por': report.createdByUsername,
      'Total de rollos': report.rollLines.reduce((total, line) => total + Number(line.quantity), 0),
      'Total kilos': report.totalRollKg,
      'Paquetes de bolsas': report.bagLines.reduce((total, line) => total + Number(line.quantity), 0),
      'Unidades de bolsas': report.bagLines.reduce(
        (total, line) => total + Number(line.quantity) * Number(line.cantidadPorPaquete),
        0
      ),
      'Insumos contados': report.supplyLines.length
    }));
    const rollRows = reports.flatMap((report) => report.rollTotals.map((roll) => ({
      'ID inventario': report.id,
      Fecha: report.fecha,
      Categoría: roll.category,
      Rollo: roll.nombre,
      'Ancho (cm)': roll.anchoCm,
      'Cantidad de rollos': roll.details.reduce((total, detail) => total + Number(detail.quantity), 0),
      'Total kilos': roll.totalKg,
      'Consumo promedio semanal': roll.consumoPromedioSemanal ?? 'Sin definir',
      'Semanas disponibles': roll.semanasDisponibles ?? 'No calculable'
    })));
    const rollDetailRows = reports.flatMap((report) => report.rollTotals.flatMap((roll) =>
      roll.details.map((detail) => ({
        'ID inventario': report.id,
        Fecha: report.fecha,
        Categoría: roll.category,
        Producto: roll.nombre,
        'Ancho (cm)': roll.anchoCm,
        'Peso por rollo (kg)': detail.weightKg,
        'Cantidad de rollos': detail.quantity,
        'Total kilos': detail.totalKg
      }))
    ));
    const supplyRows = reports.flatMap((report) => report.supplyLines.map((supply) => ({
      'ID inventario': report.id,
      Fecha: report.fecha,
      Insumo: supply.supplyName ?? `Insumo ${supply.supplyId}`,
      Unidad: supply.unit ?? '',
      Cantidad: Number(supply.quantity)
    })));
    const bagRows = reports.flatMap((report) => report.bagLines.map((bag) => ({
      'ID inventario': report.id,
      Fecha: report.fecha,
      Bolsa: bag.bagName ?? `Bolsa ${bag.bagId}`,
      'Unidades por paquete': bag.cantidadPorPaquete ?? '',
      Paquetes: Number(bag.quantity),
      'Total unidades': Number(bag.quantity) * Number(bag.cantidadPorPaquete ?? 0),
      'Peso previo migrado (kg)': bag.legacyRollWeightKg ?? ''
    })));

    this.download(fileName, [
      {
        name: 'Bolsas',
        headers: ['ID inventario', 'Fecha', 'Bolsa', 'Unidades por paquete', 'Paquetes', 'Total unidades', 'Peso previo migrado (kg)'],
        rows: bagRows
      },
      {
        name: 'Rollos',
        headers: ['ID inventario', 'Fecha', 'Categoría', 'Rollo', 'Ancho (cm)', 'Cantidad de rollos', 'Total kilos', 'Consumo promedio semanal', 'Semanas disponibles'],
        rows: rollRows,
        numberFormats: {
          'Consumo promedio semanal': '0.0##',
          'Semanas disponibles': '0.00'
        }
      },
      {
        name: 'Resumen',
        rows: inventoryRows
      },
      {
        name: 'Detalle rollos',
        headers: ['ID inventario', 'Fecha', 'Categoría', 'Producto', 'Ancho (cm)', 'Peso por rollo (kg)', 'Cantidad de rollos', 'Total kilos'],
        rows: rollDetailRows
      },
      {
        name: 'Insumos',
        headers: ['ID inventario', 'Fecha', 'Insumo', 'Unidad', 'Cantidad'],
        rows: supplyRows
      }
    ]);
  }
}
