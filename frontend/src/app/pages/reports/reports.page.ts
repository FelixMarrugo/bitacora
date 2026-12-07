import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { forkJoin } from 'rxjs';
import {
  CatalogoItem,
  EntradaBitacora,
  EntradaProducto,
  ProductCategory,
  ProveedorCatalogoItem
} from '../../models/entrada.model';
import { Inventario } from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';
import { ExcelExportService } from '../../services/excel-export.service';

type ReportTab = 'suppliers' | 'products' | 'entries' | 'inventories';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './reports.page.html'
})
export class ReportsPage implements OnInit {
  readonly ProductCategory = ProductCategory;
  readonly tabs: { id: ReportTab; label: string }[] = [
    { id: 'suppliers', label: 'Proveedores' },
    { id: 'products', label: 'Productos' },
    { id: 'entries', label: 'Entradas' },
    { id: 'inventories', label: 'Inventarios' }
  ];

  activeTab: ReportTab = 'suppliers';
  suppliers: ProveedorCatalogoItem[] = [];
  products: CatalogoItem[] = [];
  entries: EntradaBitacora[] = [];
  isLoading = true;
  isSearchingInventories = false;
  statusMessage = '';
  statusType: 'success' | 'error' | 'info' = 'info';

  entryDateFrom = '';
  entryDateTo = '';
  entrySupplier = '';
  entryProduct = '';
  entryErpStatus: 'all' | 'entered' | 'pending' = 'all';
  inventoryDate = '';
  inventoryOptions: Inventario[] = [];
  selectedInventoryId: number | null = null;
  isDownloadingInventory = false;
  dataLoadFailed = false;
  private inventoryLookupRequestId = 0;

  constructor(
    private readonly apiService: ApiService,
    private readonly excelExport: ExcelExportService
  ) {}

  ngOnInit(): void {
    this.loadReportData();
  }

  get entryDateRangeInvalid(): boolean {
    return Boolean(this.entryDateFrom && this.entryDateTo && this.entryDateFrom > this.entryDateTo);
  }

  get filteredEntries(): EntradaBitacora[] {
    return this.entries.filter((entry) => {
      const matchesFrom = !this.entryDateFrom || entry.fecha >= this.entryDateFrom;
      const matchesTo = !this.entryDateTo || entry.fecha <= this.entryDateTo;
      const matchesSupplier = !this.entrySupplier || this.normalize(entry.proveedor) === this.normalize(this.entrySupplier);
      const matchesProduct = !this.entryProduct
        || this.productLines(entry).some((line) => this.normalize(line.producto) === this.normalize(this.entryProduct));
      const matchesStatus = this.entryErpStatus === 'all'
        || Boolean(entry.yaIngresadoErp) === (this.entryErpStatus === 'entered');
      return matchesFrom && matchesTo && matchesSupplier && matchesProduct && matchesStatus;
    });
  }

  get entryProductOptions(): string[] {
    const names = this.products.map((product) => product.nombre);
    for (const entry of this.entries) {
      names.push(...this.productLines(entry).map((line) => line.producto));
    }
    return [...new Set(names.map((name) => name.trim()).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }

  loadReportData(): void {
    this.isLoading = true;
    this.dataLoadFailed = false;
    this.statusMessage = '';
    forkJoin({
      suppliers: this.apiService.getSuppliers(),
      products: this.apiService.getProducts(),
      entries: this.apiService.getEntradas()
    }).subscribe({
      next: ({ suppliers, products, entries }) => {
        this.suppliers = suppliers;
        this.products = products;
        this.entries = entries;
        this.isLoading = false;
        this.dataLoadFailed = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.dataLoadFailed = true;
        this.setStatus(this.errorMessage(error), 'error');
      }
    });
  }

  downloadSuppliers(): void {
    if (!this.suppliers.length) {
      this.setStatus('No hay proveedores para exportar.', 'info');
      return;
    }
    this.excelExport.download(`proveedores_${this.fileDate()}`, [{
      name: 'Proveedores',
      rows: this.suppliers.map((supplier) => ({
        ID: supplier.id,
        Nombre: supplier.nombre,
        'Razón social': supplier.razonSocial,
        NIT: supplier.nit,
        Estado: supplier.activo ? 'Activo' : 'Inactivo',
        'Fecha de creación': this.dateValue(supplier.createdAt)
      }))
    }]);
    this.setStatus('Se descargó el informe de proveedores.', 'success');
  }

  downloadProducts(): void {
    if (!this.products.length) {
      this.setStatus('No hay productos para exportar.', 'info');
      return;
    }
    this.excelExport.download(`productos_${this.fileDate()}`, [{
      name: 'Productos',
      rows: this.products.map((product) => ({
        ID: product.id,
        Nombre: product.nombre,
        Unidad: product.unidad ?? '',
        Categoría: this.productCategoryLabel(product.category),
        'Ancho (cm)': product.anchoCm ?? '',
        'Categoría de rollo': product.rollCategory ?? '',
        'Consumo promedio semanal': product.consumoPromedioSemanal ?? '',
        'Cantidad por paquete': product.cantidadPorPaquete ?? '',
        Estado: product.activo ? 'Activo' : 'Inactivo',
        'Fecha de creación': this.dateValue(product.createdAt)
      }))
    }]);
    this.setStatus('Se descargó el informe de productos.', 'success');
  }

  downloadEntries(): void {
    if (this.entryDateRangeInvalid) {
      this.setStatus('La fecha inicial no puede ser posterior a la fecha final.', 'error');
      return;
    }
    const entries = this.filteredEntries;
    if (!entries.length) {
      this.setStatus('No hay entradas que coincidan con los filtros seleccionados.', 'info');
      return;
    }
    this.excelExport.download(`entradas_${this.fileDate()}`, [{
      name: 'Entradas',
      rows: entries.flatMap((entry) => {
        const products = this.productLines(entry);
        const rows = products.length ? products : [{ producto: '', cantidad: 0 }];
        return rows.map((line) => ({
          'ID entrada': entry.id ?? '',
          Fecha: entry.fecha,
          Hora: entry.hora,
          Proveedor: entry.proveedor,
          NIT: entry.proveedorNit ?? '',
          Producto: line.producto,
          Cantidad: Number(line.cantidad),
          'Orden de compra': entry.ordenCompra ?? '',
          Estado: entry.yaIngresadoErp ? 'Ingresada al ERP' : 'Pendiente',
          'Consecutivo de entrada al ERP': entry.consecutivoErp ?? '',
          'Número de facturas': entry.numeroFacturas ?? '',
          Observaciones: entry.observaciones ?? ''
        }));
      })
    }]);
    this.setStatus(`Se descargó el informe de ${entries.length} entradas.`, 'success');
  }

  onInventoryDateChange(date: string): void {
    const requestId = ++this.inventoryLookupRequestId;
    this.inventoryOptions = [];
    this.selectedInventoryId = null;
    this.statusMessage = '';

    if (!date) {
      this.isSearchingInventories = false;
      return;
    }

    this.isSearchingInventories = true;
    this.apiService.getInventories(date, date).subscribe({
      next: (inventories) => {
        if (requestId !== this.inventoryLookupRequestId) {
          return;
        }
        this.inventoryOptions = inventories;
        this.isSearchingInventories = false;
        if (!inventories.length) {
          this.setStatus('No se encontraron inventarios para esa fecha.', 'info');
        }
      },
      error: (error: HttpErrorResponse) => {
        if (requestId !== this.inventoryLookupRequestId) {
          return;
        }
        this.isSearchingInventories = false;
        this.setStatus(this.errorMessage(error), 'error');
      }
    });
  }

  downloadSelectedInventory(): void {
    const inventory = this.inventoryOptions.find((option) => option.id === this.selectedInventoryId);
    if (!inventory) {
      this.setStatus('Selecciona el inventario que deseas descargar.', 'error');
      return;
    }

    this.isDownloadingInventory = true;
    this.apiService.getInventoryReport(inventory.id).subscribe({
      next: (fullReport) => {
        this.excelExport.downloadInventoryReports(
          [fullReport],
          `inventario_${fullReport.id}_${fullReport.fecha}`
        );
        this.isDownloadingInventory = false;
        this.setStatus(`Se descargó el inventario #${inventory.id}.`, 'success');
      },
      error: (error: HttpErrorResponse) => {
        this.isDownloadingInventory = false;
        this.setStatus(this.errorMessage(error), 'error');
      }
    });
  }

  productCategoryLabel(category: ProductCategory): string {
    switch (category) {
      case ProductCategory.MATERIA_PRIMA:
        return 'Materia Prima';
      case ProductCategory.ROLLO:
        return 'Rollos';
      case ProductCategory.INSUMO_ADICIONAL:
        return 'Insumos adicionales';
      case ProductCategory.BOLSA:
        return 'Bolsas';
    }
  }

  private productLines(entry: EntradaBitacora): EntradaProducto[] {
    if (entry.productos?.length) {
      return entry.productos;
    }
    return entry.producto
      ? [{ producto: entry.producto, cantidad: Number(entry.cantidad ?? 0) }]
      : [];
  }

  private normalize(value: string | null | undefined): string {
    return (value ?? '').trim().toLocaleLowerCase();
  }

  private dateValue(value: string | Date | undefined): string {
    if (!value) {
      return '';
    }
    return value instanceof Date ? value.toISOString() : value;
  }

  private fileDate(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private setStatus(message: string, type: 'success' | 'error' | 'info'): void {
    this.statusMessage = message;
    this.statusType = type;
  }

  private errorMessage(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (Array.isArray(message)) {
      return message.join(' ');
    }
    return typeof message === 'string' ? message : 'No se pudo completar la descarga del informe.';
  }
}
