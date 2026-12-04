import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import Swal from 'sweetalert2';
import { ProductPickerComponent } from '../../components/product-picker/product-picker.component';
import {
  catalogProductLabel,
  CatalogoItem,
  EntradaBitacora,
  EntradaProducto,
  ProductCategory,
  ProveedorCatalogoItem
} from '../../models/entrada.model';
import { ApiService } from '../../services/api.service';
import { filterSuppliersByName } from '../../utils/supplier-search';
import { isValidQuantity } from '../../utils/quantity';
import { getEntrySaveErrorMessage } from '../../utils/entry-save-error';

@Component({
  selector: 'app-edit-entry',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, ProductPickerComponent, RouterLink],
  templateUrl: './edit-entry.page.html'
})
export class EditEntryPage implements OnInit {
  entry: EntradaBitacora = {
    fecha: '',
    proveedor: '',
    proveedorNit: '',
    producto: '',
    productos: [],
    cantidad: 0,
    hora: '',
    ordenCompra: '',
    yaIngresadoErp: false,
    consecutivoErp: '',
    numeroFacturas: '',
    observaciones: ''
  };

  isLoading = true;
  isSaving = false;
  notFound = false;
  loadError = false;
  statusMessage = '';
  private originalErpStatus = false;
  private originalConsecutivoErp: string | null = null;
  private originalNumeroFacturas: string | null = null;
  suppliers: ProveedorCatalogoItem[] = [];
  products: CatalogoItem[] = [];
  supplierSearch = '';
  supplierDropdownOpen = false;
  activeSupplierIndex = -1;

  get filteredSuppliers(): ProveedorCatalogoItem[] {
    return filterSuppliersByName(this.suppliers, this.supplierSearch);
  }

  get requiresErpDetails(): boolean {
    const currentConsecutive = this.entry.consecutivoErp?.trim() || null;
    const currentInvoices = this.entry.numeroFacturas?.trim() || null;
    const detailsChanged =
      currentConsecutive !== this.originalConsecutivoErp ||
      currentInvoices !== this.originalNumeroFacturas;

    return !!this.entry.yaIngresadoErp && (
      !this.originalErpStatus ||
      detailsChanged ||
      !!currentConsecutive ||
      !!currentInvoices
    );
  }

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.loadCatalogs();
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.isLoading = false;
      this.notFound = true;
      return;
    }

    this.apiService.getEntrada(id).subscribe({
      next: (entry) => {
        this.isLoading = false;
        if (!entry?.id) {
          this.notFound = true;
          return;
        }

        this.entry = {
          ...entry,
          productos: this.getProductLines(entry),
          producto: entry.producto ?? '',
          proveedorNit: entry.proveedorNit ?? '',
          cantidad: Number(entry.cantidad ?? 0),
          yaIngresadoErp: !!entry.yaIngresadoErp,
          consecutivoErp: entry.consecutivoErp ?? '',
          numeroFacturas: entry.numeroFacturas ?? ''
        };
        this.originalErpStatus = this.entry.yaIngresadoErp ?? false;
        this.originalConsecutivoErp = this.entry.consecutivoErp?.trim() || null;
        this.originalNumeroFacturas = this.entry.numeroFacturas?.trim() || null;
        this.supplierSearch = this.entry.proveedor;
        this.ensureCurrentCatalogValues();
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        if (error.status === 404) {
          this.notFound = true;
          return;
        }

        this.loadError = true;
        this.statusMessage = 'No se pudo cargar la entrada. Compruebe la conexión e intente nuevamente.';
      }
    });
  }

  private loadCatalogs(): void {
    this.apiService.getSuppliers().subscribe({
      next: (suppliers) => {
        this.suppliers = suppliers;
        this.ensureCurrentCatalogValues();
      },
      error: () => this.statusMessage = 'No se pudieron cargar las opciones de proveedores.'
    });
    this.apiService.getEntryProducts(false).subscribe({
      next: (products) => {
        this.products = products;
        this.ensureCurrentCatalogValues();
      },
      error: () => this.statusMessage = 'No se pudieron cargar las opciones de productos.'
    });
  }

  private getProductLines(entry: EntradaBitacora): EntradaProducto[] {
    if (entry.productos?.length) {
      return entry.productos.map((item) => ({ ...item, cantidad: Number(item.cantidad) }));
    }

    return entry.producto
      ? [{ producto: entry.producto, cantidad: Number(entry.cantidad ?? 0) }]
      : [];
  }

  private ensureCurrentCatalogValues(): void {
    const currentSupplier = this.suppliers.find((item) => item.razonSocial === this.entry.proveedor);
    if (currentSupplier && !this.entry.proveedorNit) {
      this.entry.proveedorNit = currentSupplier.nit;
    }
    if (this.entry.proveedor && !currentSupplier) {
      this.suppliers = [...this.suppliers, {
        id: 0,
        nombre: this.entry.proveedor,
        nit: this.entry.proveedorNit ?? '',
        razonSocial: this.entry.proveedor,
        activo: false
      }];
    }

    const additionalProducts = (this.entry.productos ?? [])
      .filter((line) => !this.products.some((item) => this.productLabel(item) === line.producto))
      .map((line) => ({
        id: 0,
        nombre: line.producto,
        category: ProductCategory.MATERIA_PRIMA,
        activo: false
      }));
    this.products = [...this.products, ...additionalProducts];
  }

  addProductLine(): void {
    this.entry.productos?.push({ producto: '', cantidad: 1 });
  }

  removeProductLine(index: number): void {
    this.entry.productos?.splice(index, 1);
  }

  productLabel(product: CatalogoItem): string {
    return catalogProductLabel(product);
  }

  otherProductNames(currentIndex: number): string[] {
    return (this.entry.productos ?? [])
      .filter((_, index) => index !== currentIndex)
      .map((item) => item.producto);
  }

  selectSupplier(razonSocial: string): void {
    const supplier = this.suppliers.find((item) => item.razonSocial === razonSocial);
    if (!supplier || !this.isSupplierSelectable(supplier)) {
      return;
    }

    this.entry.proveedor = razonSocial;
    this.entry.proveedorNit = supplier.nit ?? '';
    this.supplierSearch = razonSocial;
    this.closeSupplierDropdown();
  }

  onSupplierSearch(): void {
    if (this.entry.proveedor !== this.supplierSearch) {
      this.entry.proveedor = '';
      this.entry.proveedorNit = '';
    }
    this.supplierDropdownOpen = true;
    this.setFirstSelectableSupplier();
  }

  openSupplierDropdown(): void {
    if (this.entry.proveedor && this.supplierSearch === this.entry.proveedor) {
      this.supplierSearch = '';
    }
    this.supplierDropdownOpen = true;
    this.setFirstSelectableSupplier();
  }

  closeSupplierDropdown(): void {
    this.supplierDropdownOpen = false;
    this.activeSupplierIndex = -1;
    if (this.entry.proveedor) {
      this.supplierSearch = this.entry.proveedor;
    }
  }

  isSupplierSelectable(supplier: ProveedorCatalogoItem): boolean {
    return supplier.activo || supplier.razonSocial === this.entry.proveedor;
  }

  onSupplierKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.supplierDropdownOpen) {
      event.preventDefault();
      this.closeSupplierDropdown();
      return;
    }

    if (event.key === 'Enter' && this.supplierDropdownOpen) {
      event.preventDefault();
      const supplier = this.filteredSuppliers[this.activeSupplierIndex];
      if (supplier && this.isSupplierSelectable(supplier)) {
        this.selectSupplier(supplier.razonSocial);
      }
      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }

    event.preventDefault();
    if (!this.supplierDropdownOpen) {
      this.openSupplierDropdown();
      return;
    }

    const selectableIndexes = this.filteredSuppliers
      .map((supplier, index) => this.isSupplierSelectable(supplier) ? index : -1)
      .filter((index) => index >= 0);
    if (selectableIndexes.length === 0) {
      this.activeSupplierIndex = -1;
      return;
    }

    const currentIndex = selectableIndexes.indexOf(this.activeSupplierIndex);
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = currentIndex < 0
      ? (direction > 0 ? 0 : selectableIndexes.length - 1)
      : (currentIndex + direction + selectableIndexes.length) % selectableIndexes.length;
    this.activeSupplierIndex = selectableIndexes[nextIndex];
  }

  private setFirstSelectableSupplier(): void {
    this.activeSupplierIndex = this.filteredSuppliers.findIndex((supplier) =>
      this.isSupplierSelectable(supplier)
    );
  }

  verifyOrder(): void {
    const orderNumber = this.entry.ordenCompra?.trim();
    if (!orderNumber) {
      this.statusMessage = 'Ingrese un número de orden de compra para validar.';
      return;
    }

    this.apiService.verifyPurchaseOrder(orderNumber).subscribe({
      next: (response) => {
        this.entry.yaIngresadoErp = response.yaIngresadoErp;
        this.statusMessage = response.message;
      },
      error: () => {
        this.statusMessage = 'No se pudo verificar la orden de compra.';
      }
    });
  }

  save(): void {
    if (!this.entry.id) {
      this.notFound = true;
      return;
    }

    const products = this.entry.productos ?? [];
    if (
      !this.entry.fecha ||
      !this.entry.proveedor.trim() ||
      !this.entry.hora ||
      (this.requiresErpDetails &&
        (!this.entry.consecutivoErp?.trim() || !this.entry.numeroFacturas?.trim())) ||
      products.length === 0 ||
      products.some((item) =>
        !item.producto.trim() ||
        !isValidQuantity(item.cantidad)
      ) ||
      new Set(products.map((item) => item.producto.toLocaleLowerCase())).size !== products.length
    ) {
      this.statusMessage = this.requiresErpDetails &&
        (!this.entry.consecutivoErp?.trim() || !this.entry.numeroFacturas?.trim())
        ? 'Complete el consecutivo de entrada al ERP y el número de facturas.'
        : 'Complete fecha, proveedor, hora y al menos un producto con cantidad válida.';
      return;
    }

    this.isSaving = true;
    this.statusMessage = '';
    this.apiService.updateEntrada(this.entry.id, {
      fecha: this.entry.fecha,
      proveedor: this.entry.proveedor,
      proveedorNit: this.entry.proveedorNit,
      hora: this.entry.hora,
      ordenCompra: this.entry.ordenCompra,
      yaIngresadoErp: this.entry.yaIngresadoErp,
      consecutivoErp: this.entry.consecutivoErp?.trim() || null,
      numeroFacturas: this.entry.numeroFacturas?.trim() || null,
      observaciones: this.entry.observaciones,
      productos: products.map((item) => ({
        producto: item.producto,
        cantidad: Number(item.cantidad)
      }))
    }).subscribe({
      next: () => {
        this.isSaving = false;
        void Swal.fire({
          icon: 'success',
          title: 'Cambios actualizados',
          text: 'La entrada se actualizó correctamente.',
          timer: 1500,
          timerProgressBar: true,
          showConfirmButton: false
        }).then(() => this.router.navigateByUrl('/entradas'));
      },
      error: (error: unknown) => {
        this.isSaving = false;
        this.statusMessage = getEntrySaveErrorMessage(error, 'update');
        void Swal.fire({
          icon: 'error',
          title: 'No se pudo actualizar',
          text: this.statusMessage,
          confirmButtonText: 'Entendido'
        });
      }
    });
  }

  cancel(): void {
    this.router.navigateByUrl('/entradas');
  }
}
