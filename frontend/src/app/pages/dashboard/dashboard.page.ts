import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { EntradaBitacora, EntradaProducto } from '../../models/entrada.model';
import { ApiService } from '../../services/api.service';

interface MonthlyEntryCount {
  key: string;
  label: string;
  count: number;
  height: number;
}

interface SupplierEntryCount {
  name: string;
  count: number;
  width: number;
}

interface ProductQuantity {
  name: string;
  quantity: number;
  width: number;
}

interface EntryProductDetail {
  entryId?: number;
  date: string;
  supplier: string;
  products: EntryProductLine[];
}

interface EntryProductLine {
  product: string;
  quantity: number;
  width: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, IonicModule, RouterLink],
  templateUrl: './dashboard.page.html'
})
export class DashboardPage implements OnInit {
  entries: EntradaBitacora[] = [];
  isLoading = true;
  statusMessage = '';
  selectedMonth: string | null = null;
  selectedSupplier: string | null = null;
  selectedProduct: string | null = null;

  constructor(private readonly apiService: ApiService) {}

  ngOnInit(): void {
    this.loadEntries();
  }

  get totalEntries(): number {
    return this.filteredEntries.length;
  }

  get pendingEntries(): number {
    return this.filteredEntries.filter((entry) => !entry.yaIngresadoErp).length;
  }

  get enteredEntries(): number {
    return this.totalEntries - this.pendingEntries;
  }

  get hasActiveFilters(): boolean {
    return Boolean(this.selectedMonth || this.selectedSupplier || this.selectedProduct);
  }

  get selectedMonthLabel(): string {
    const month = this.monthlyEntries.find((item) => item.key === this.selectedMonth);
    return month ? `${month.label} ${month.key.slice(0, 4)}` : this.selectedMonth ?? '';
  }

  get monthlyEntries(): MonthlyEntryCount[] {
    const counts = new Map<string, number>();
    for (const entry of this.entriesForMonths) {
      const month = entry.fecha?.slice(0, 7);
      if (month) {
        counts.set(month, (counts.get(month) ?? 0) + 1);
      }
    }

    const current = new Date();
    const months: Omit<MonthlyEntryCount, 'height'>[] = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(current.getFullYear(), current.getMonth() - offset, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(date).replace('.', ''),
        count: counts.get(key) ?? 0
      });
    }

    const maxCount = Math.max(1, ...months.map((month) => month.count));
    return months.map((month) => ({
      ...month,
      height: month.count ? Math.max(8, (month.count / maxCount) * 100) : 0
    }));
  }

  get supplierEntries(): SupplierEntryCount[] {
    const counts = new Map<string, number>();
    for (const entry of this.entriesForSuppliers) {
      const name = this.supplierName(entry);
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }

    const suppliers = [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const maxCount = Math.max(1, ...suppliers.map((supplier) => supplier.count));
    return suppliers.map((supplier) => ({
      ...supplier,
      width: Math.max(6, (supplier.count / maxCount) * 100)
    }));
  }

  get productQuantities(): ProductQuantity[] {
    const quantities = new Map<string, number>();
    for (const entry of this.entriesForProducts) {
      for (const product of this.productLines(entry)) {
        const name = product.producto.trim();
        const quantity = Number(product.cantidad);
        if (name && Number.isFinite(quantity)) {
          quantities.set(name, (quantities.get(name) ?? 0) + quantity);
        }
      }
    }

    const topProducts = [...quantities.entries()]
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
      .slice(0, 5);
    const maxQuantity = Math.max(1, ...topProducts.map((product) => product.quantity));
    return topProducts.map((product) => ({
      ...product,
      width: (product.quantity / maxQuantity) * 100
    }));
  }

  get entriesForMonths(): EntradaBitacora[] {
    return this.entries.filter((entry) => {
      const matchesSupplier = !this.selectedSupplier || this.supplierName(entry) === this.selectedSupplier;
      return matchesSupplier && this.matchesSelectedProduct(entry);
    });
  }

  get entriesForSuppliers(): EntradaBitacora[] {
    return this.entries.filter((entry) => {
      const matchesMonth = !this.selectedMonth || entry.fecha?.slice(0, 7) === this.selectedMonth;
      return matchesMonth && this.matchesSelectedProduct(entry);
    });
  }

  get entriesForProducts(): EntradaBitacora[] {
    return this.entries.filter((entry) => {
      const matchesMonth = !this.selectedMonth || entry.fecha?.slice(0, 7) === this.selectedMonth;
      const matchesSupplier = !this.selectedSupplier || this.supplierName(entry) === this.selectedSupplier;
      return matchesMonth && matchesSupplier;
    });
  }

  get filteredEntries(): EntradaBitacora[] {
    return this.entries.filter((entry) => {
      const matchesMonth = !this.selectedMonth || entry.fecha?.slice(0, 7) === this.selectedMonth;
      const matchesSupplier = !this.selectedSupplier || this.supplierName(entry) === this.selectedSupplier;
      return matchesMonth && matchesSupplier && this.matchesSelectedProduct(entry);
    });
  }

  get entryProductDetails(): EntryProductDetail[] {
    const details = this.filteredEntries
      .map((entry) => ({
        entryId: entry.id,
        date: entry.fecha,
        supplier: this.supplierName(entry),
        products: this.productLines(entry)
          .filter((product) => !this.selectedProduct || product.producto.trim() === this.selectedProduct)
          .map((product) => ({
            product: product.producto.trim(),
            quantity: Number(product.cantidad),
            width: 0
          }))
          .filter((product) => product.product && Number.isFinite(product.quantity))
      }))
      .filter((detail) => detail.products.length > 0);
    details.sort((a, b) => b.date.localeCompare(a.date) || (b.entryId ?? 0) - (a.entryId ?? 0));
    const maxQuantity = Math.max(1, ...details.flatMap((detail) => detail.products.map((product) => product.quantity)));
    return details.map((detail) => ({
      ...detail,
      products: detail.products.map((product) => ({
        ...product,
        width: (product.quantity / maxQuantity) * 100
      }))
    }));
  }

  get enteredPercent(): number {
    return this.totalEntries ? Math.round((this.enteredEntries / this.totalEntries) * 100) : 0;
  }

  get pendingPercent(): number {
    return this.totalEntries ? 100 - this.enteredPercent : 0;
  }

  toggleMonth(month: string): void {
    this.selectedMonth = this.selectedMonth === month ? null : month;
  }

  toggleSupplier(supplier: string): void {
    this.selectedSupplier = this.selectedSupplier === supplier ? null : supplier;
  }

  toggleProduct(product: string): void {
    this.selectedProduct = this.selectedProduct === product ? null : product;
  }

  clearFilters(): void {
    this.selectedMonth = null;
    this.selectedSupplier = null;
    this.selectedProduct = null;
  }

  private supplierName(entry: EntradaBitacora): string {
    return entry.proveedor?.trim() || 'Sin proveedor';
  }

  private productLines(entry: EntradaBitacora): EntradaProducto[] {
    if (entry.productos?.length) {
      return entry.productos;
    }
    return entry.producto
      ? [{ producto: entry.producto, cantidad: Number(entry.cantidad ?? 0) }]
      : [];
  }

  private matchesSelectedProduct(entry: EntradaBitacora): boolean {
    return !this.selectedProduct
      || this.productLines(entry).some((product) => product.producto.trim() === this.selectedProduct);
  }

  loadEntries(): void {
    this.isLoading = true;
    this.statusMessage = '';
    this.apiService.getEntradas().subscribe({
      next: (entries) => {
        this.entries = entries;
        this.isLoading = false;
      },
      error: () => {
        this.entries = [];
        this.isLoading = false;
        this.statusMessage = 'No se pudieron cargar las métricas. Revisa tu conexión e intenta nuevamente.';
      }
    });
  }
}
