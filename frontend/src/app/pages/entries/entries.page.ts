import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActionSheetController, AlertController, IonicModule } from '@ionic/angular/lazy';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { ellipsisVertical } from 'ionicons/icons';
import Swal from 'sweetalert2';
import { EntradaBitacora, EntradaProducto } from '../../models/entrada.model';
import { ApiService } from '../../services/api.service';
import { sumQuantities } from '../../utils/quantity';

addIcons({ 'ellipsis-vertical': ellipsisVertical });

@Component({
  selector: 'app-entries',
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule],
  templateUrl: './entries.page.html'
})
export class EntriesPage {
  entries: EntradaBitacora[] = [];
  filteredEntries: EntradaBitacora[] = [];
  entrySearch = '';
  erpFilter: 'all' | 'entered' | 'pending' = 'all';
  dateFrom = '';
  dateTo = '';
  isLoadingEntries = true;
  filterMessage = '';
  readonly expandedEntries = signal<Set<number | string>>(new Set());

  constructor(
    private readonly apiService: ApiService,
    private readonly router: Router,
    private readonly actionSheetController: ActionSheetController,
    private readonly alertController: AlertController
  ) {}

  ionViewWillEnter(): void {
    this.loadEntries();
  }

  get visibleEntries(): EntradaBitacora[] {
    const searchTerm = this.entrySearch.trim().toLocaleLowerCase();

    return this.filteredEntries.filter((entry) => {
      const matchesSearch = `${entry.proveedor} ${entry.proveedorNit ?? ''} ${this.productSummary(entry)} ${entry.ordenCompra ?? ''} ${entry.consecutivoErp ?? ''} ${entry.numeroFacturas ?? ''}`
        .toLocaleLowerCase()
        .includes(searchTerm);
      const matchesErp = this.erpFilter === 'all'
        || Boolean(entry.yaIngresadoErp) === (this.erpFilter === 'entered');
      return matchesSearch && matchesErp;
    });
  }

  get summary() {
    const visibleEntries = this.visibleEntries;
    const enErp = visibleEntries.filter((entry) => Boolean(entry.yaIngresadoErp)).length;

    return {
      entradas: visibleEntries.length,
      pendientes: visibleEntries.length - enErp,
      enErp
    };
  }

  trackByEntryId(index: number, entry: EntradaBitacora): number | string {
    return entry.id ?? `${entry.fecha}-${entry.proveedor}-${index}`;
  }

  isProductsExpanded(entry: EntradaBitacora, index: number): boolean {
    return this.expandedEntries().has(this.trackByEntryId(index, entry));
  }

  toggleProducts(entry: EntradaBitacora, index: number): void {
    const key = this.trackByEntryId(index, entry);
    const expanded = new Set(this.expandedEntries());
    if (expanded.has(key)) {
      expanded.delete(key);
    } else {
      expanded.add(key);
    }
    this.expandedEntries.set(expanded);
  }

  trackByProductLine(index: number, item: EntradaProducto): string {
    return `${item.producto}-${index}`;
  }

  productSummary(entry: EntradaBitacora): string {
    return this.productLines(entry)
      .map((item) => `${item.producto} (${item.cantidad})`)
      .join(', ');
  }

  productLines(entry: EntradaBitacora): EntradaProducto[] {
    if (entry.productos?.length) {
      return entry.productos;
    }
    return entry.producto
      ? [{ producto: entry.producto, cantidad: Number(entry.cantidad ?? 0) }]
      : [];
  }

  totalQuantity(entry: EntradaBitacora): number {
    return sumQuantities(this.productLines(entry).map((item) => item.cantidad));
  }

  private getCurrentMonthRange(): { from: string; to: string } {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    return {
      from: this.toLocalDate(firstDay),
      to: this.toLocalDate(lastDay)
    };
  }

  private toLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadEntries(): void {
    this.isLoadingEntries = true;
    this.apiService.getEntradas().subscribe({
      next: (entries) => {
        this.isLoadingEntries = false;
        this.expandedEntries.set(new Set());
        this.entries = [...entries].sort((a, b) => b.fecha.localeCompare(a.fecha));
        this.filterEntries();
      },
      error: () => {
        this.isLoadingEntries = false;
        this.entries = [];
        this.filteredEntries = [];
        this.filterMessage = 'No se pudieron cargar las entradas. Revisa tu conexión e intenta nuevamente.';
      }
    });
  }

  applyFilter(): void {
    if (this.dateFrom && this.dateTo && this.dateFrom > this.dateTo) {
      this.filterMessage = 'La fecha inicial no puede ser posterior a la fecha final.';
      return;
    }
    this.filterMessage = '';
    this.filterEntries();
  }

  resetFilter(): void {
    const currentMonth = this.getCurrentMonthRange();
    this.dateFrom = currentMonth.from;
    this.dateTo = currentMonth.to;
    this.filterMessage = '';
    this.entrySearch = '';
    this.erpFilter = 'all';
    this.filterEntries();
  }

  private filterEntries(): void {
    this.filteredEntries = this.entries.filter((entry) => {
      const itemDate = entry.fecha ?? '';
      return (!this.dateFrom || itemDate >= this.dateFrom)
        && (!this.dateTo || itemDate <= this.dateTo);
    });
  }

  openCreateForm(): void {
    this.router.navigateByUrl('/bitacora');
  }

  openEditForm(entry: EntradaBitacora): void {
    if (!entry.id) {
      return;
    }

    void Swal.fire({
      icon: 'question',
      title: 'Editar entrada',
      text: `¿Deseas editar la orden ${entry.ordenCompra || `#${entry.id}`}?`,
      showCancelButton: true,
      confirmButtonText: 'Sí, editar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.router.navigate(['/editar', entry.id]);
      }
    });
  }

  deleteEntry(id: number): void {
    if (!id) {
      return;
    }

    void Swal.fire({
      icon: 'warning',
      title: '¿Eliminar entrada?',
      text: 'Esta acción no se puede deshacer.',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: 'var(--theme-danger)'
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this.performDeleteEntry(id);
    });
  }

  async openMobileEntryActions(entry: EntradaBitacora): Promise<void> {
    const actionSheet = await this.actionSheetController.create({
      buttons: [
        { text: 'Editar', role: 'edit' },
        { text: 'Eliminar', role: 'destructive' },
        { text: 'Cancelar', role: 'cancel' }
      ]
    });

    await actionSheet.present();
    const { role } = await actionSheet.onDidDismiss();

    if (role === 'edit') {
      this.openEditForm(entry);
    } else if (role === 'destructive' && entry.id) {
      await this.confirmMobileDelete(entry.id);
    }
  }

  private async confirmMobileDelete(id: number): Promise<void> {
    const alert = await this.alertController.create({
      header: '¿Eliminar entrada?',
      message: 'Esta acción no se puede deshacer.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'confirm' }
      ]
    });

    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role === 'confirm') {
      this.performDeleteEntry(id);
    }
  }

  private performDeleteEntry(id: number): void {
    this.apiService.deleteEntrada(id).subscribe({
      next: () => {
        this.loadEntries();
        void Swal.fire({
          icon: 'success',
          title: 'Entrada eliminada',
          text: 'La entrada se eliminó correctamente.',
          timer: 1500,
          timerProgressBar: true,
          showConfirmButton: false
        });
      },
      error: () => {
        void Swal.fire({
          icon: 'error',
          title: 'No se pudo eliminar',
          text: 'Ocurrió un error al eliminar la entrada.',
          confirmButtonText: 'Entendido'
        });
      }
    });
  }
}
