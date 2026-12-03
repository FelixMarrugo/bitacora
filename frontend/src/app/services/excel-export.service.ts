import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { ReporteInventario } from '../models/inventario.model';

export interface ExcelSheet {
  name: string;
  headers?: string[];
  rows: Record<string, string | number | boolean | null>[];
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
      'Total kilos': roll.totalKg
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
        headers: ['ID inventario', 'Fecha', 'Categoría', 'Rollo', 'Ancho (cm)', 'Cantidad de rollos', 'Total kilos'],
        rows: rollRows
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
