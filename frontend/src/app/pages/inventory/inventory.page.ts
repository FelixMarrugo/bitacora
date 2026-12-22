import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import Swal from 'sweetalert2';
import {
  CategoriaRolloInventario,
  CATEGORIAS_ROLLO_INVENTARIO,
  Inventario
} from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';
import { ExcelExportService } from '../../services/excel-export.service';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, RouterLink],
  templateUrl: './inventory.page.html'
})
export class InventoryPage implements OnInit {
  inventories: Inventario[] = [];
  readonly rollCategories = CATEGORIAS_ROLLO_INVENTARIO;
  from = '';
  to = '';
  isLoading = true;
  statusMessage = '';
  expandedInventoryIds = new Set<number>();
  exportingInventoryIds = new Set<number>();

  constructor(
    private readonly apiService: ApiService,
    private readonly excelExport: ExcelExportService
  ) {}

  ngOnInit(): void {
    this.loadInventories();
  }

  trackByInventoryId(_index: number, inventory: Inventario): number {
    return inventory.id;
  }

  trackByBagLineId(index: number, line: Inventario['bagLines'][number]): number | string {
    return line.id ?? `${line.bagId}-${index}`;
  }

  loadInventories(): void {
    if (this.from && this.to && this.from > this.to) {
      this.statusMessage = 'La fecha inicial no puede ser posterior a la fecha final.';
      return;
    }

    this.isLoading = true;
    this.statusMessage = '';
    this.apiService.getInventories(this.from || undefined, this.to || undefined).subscribe({
      next: (inventories) => {
        this.inventories = inventories;
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.statusMessage = this.errorMessage(error);
        this.isLoading = false;
      }
    });
  }

  totalRollKg(inventory: Inventario): number {
    return Number(inventory.rollLines.reduce(
      (total, line) => total + Number(line.weightKg) * Number(line.quantity),
      0
    ).toFixed(2));
  }

  responsibleName(inventory: Inventario): string {
    return inventory.createdByName?.trim() || inventory.createdByUsername;
  }

  totalRollQuantity(inventory: Inventario): number {
    return inventory.rollLines.reduce((total, line) => total + Number(line.quantity), 0);
  }

  totalRollQuantityForCategory(
    inventory: Inventario,
    category: CategoriaRolloInventario
  ): number {
    return inventory.rollLines
      .filter((line) => line.rollCategory === category)
      .reduce((total, line) => total + Number(line.quantity), 0);
  }

  totalBagPackages(inventory: Inventario): number {
    return inventory.bagLines.reduce((total, line) => total + Number(line.quantity), 0);
  }

  totalBagUnits(inventory: Inventario): number {
    return inventory.bagLines.reduce(
      (total, line) => total + Number(line.quantity) * Number(line.cantidadPorPaquete ?? 0),
      0
    );
  }

  totalRollKgForCategory(
    inventory: Inventario,
    category: CategoriaRolloInventario
  ): number {
    return Number(inventory.rollLines
      .filter((line) => line.rollCategory === category)
      .reduce(
        (total, line) => total + Number(line.weightKg) * Number(line.quantity),
        0
      ).toFixed(2));
  }

  toggleSummary(inventoryId: number): void {
    const expandedIds = new Set(this.expandedInventoryIds);
    if (expandedIds.has(inventoryId)) {
      expandedIds.delete(inventoryId);
    } else {
      expandedIds.add(inventoryId);
    }
    this.expandedInventoryIds = expandedIds;
  }

  isSummaryExpanded(inventoryId: number): boolean {
    return this.expandedInventoryIds.has(inventoryId);
  }

  isExporting(inventoryId: number): boolean {
    return this.exportingInventoryIds.has(inventoryId);
  }

  downloadInventory(inventory: Inventario): void {
    this.exportingInventoryIds = new Set(this.exportingInventoryIds).add(inventory.id);
    this.apiService.getInventoryReport(inventory.id).subscribe({
      next: (report) => {
        this.excelExport.downloadInventoryReports(
          [report],
          `inventario_${report.id}_${report.fecha}`
        );
        this.exportingInventoryIds.delete(inventory.id);
        this.exportingInventoryIds = new Set(this.exportingInventoryIds);
        Swal.fire({
          icon: 'success',
          title: 'Excel descargado',
          text: `Se descargó la información del inventario #${inventory.id}.`,
          timer: 1800,
          showConfirmButton: false
        });
      },
      error: (error: HttpErrorResponse) => {
        this.exportingInventoryIds.delete(inventory.id);
        this.exportingInventoryIds = new Set(this.exportingInventoryIds);
        Swal.fire({
          icon: 'error',
          title: 'No se pudo exportar',
          text: this.errorMessage(error)
        });
      }
    });
  }

  private errorMessage(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (Array.isArray(message)) {
      return message.join(' ');
    }
    return typeof message === 'string' ? message : 'No se pudieron cargar los inventarios.';
  }
}
