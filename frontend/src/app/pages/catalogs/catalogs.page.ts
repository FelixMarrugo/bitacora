import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { forkJoin } from 'rxjs';
import {
  CatalogoItem,
  ProductCategory,
  ProveedorCatalogoItem
} from '../../models/entrada.model';
import {
  CategoriaRolloInventario,
  CATEGORIAS_ROLLO_INVENTARIO
} from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';

type CatalogTab = 'suppliers' | 'products';
type CatalogModal = 'create-supplier' | 'edit-supplier' | 'create-product' | 'edit-product' | null;

@Component({
  selector: 'app-catalogs',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './catalogs.page.html'
})
export class CatalogsPage implements OnInit {
  readonly ProductCategory = ProductCategory;
  readonly productSections = [
    { category: ProductCategory.BOLSA, label: 'Bolsas' },
    { category: ProductCategory.INSUMO_ADICIONAL, label: 'Insumos adicionales' },
    { category: ProductCategory.ROLLO, label: 'Rollos' },
    { category: ProductCategory.MATERIA_PRIMA, label: 'Materia Prima' }
  ];
  readonly productCategories = Object.values(ProductCategory);
  readonly rollCategories = CATEGORIAS_ROLLO_INVENTARIO;

  suppliers: ProveedorCatalogoItem[] = [];
  products: CatalogoItem[] = [];
  activeTab: CatalogTab = 'suppliers';
  supplierSearch = '';
  productSearch = '';
  isLoading = true;
  isSaving = false;
  statusMessage = '';
  statusType: 'success' | 'error' = 'success';
  modalError = '';
  modal: CatalogModal = null;
  editingSupplier: ProveedorCatalogoItem | null = null;
  editingProduct: CatalogoItem | null = null;

  supplierNit = '';
  supplierRazonSocial = '';
  productName = '';
  productCategory = ProductCategory.MATERIA_PRIMA;
  productRollWidthCm = '';
  productRollCategory: CategoriaRolloInventario | '' = '';
  productWeeklyConsumption: number | null = null;
  productSupplyUnit = 'unidad';
  productBagQuantityPerPackage = '';

  constructor(private readonly apiService: ApiService) {}

  ngOnInit(): void {
    this.loadCatalogs();
  }

  get filteredSuppliers(): ProveedorCatalogoItem[] {
    const search = this.supplierSearch.trim().toLocaleLowerCase();
    if (!search) {
      return this.suppliers;
    }
    return this.suppliers.filter((item) =>
      `${item.nit} ${item.razonSocial} ${item.nombre}`.toLocaleLowerCase().includes(search)
    );
  }

  trackBySupplierId(_index: number, supplier: ProveedorCatalogoItem): number {
    return supplier.id;
  }

  trackByProductId(_index: number, product: CatalogoItem): number {
    return product.id;
  }

  trackByProductSection(
    _index: number,
    section: { category: ProductCategory; label: string }
  ): ProductCategory {
    return section.category;
  }

  get isEditingSupplier(): boolean {
    return this.modal === 'edit-supplier';
  }

  get isEditingProduct(): boolean {
    return this.modal === 'edit-product';
  }

  loadCatalogs(): void {
    this.isLoading = true;
    this.statusMessage = '';
    forkJoin({
      suppliers: this.apiService.getSuppliers(),
      products: this.apiService.getProducts()
    }).subscribe({
      next: ({ suppliers, products }) => {
        this.suppliers = suppliers;
        this.products = products;
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.showStatus(this.errorMessage(error), 'error');
        this.isLoading = false;
      }
    });
  }

  productsForCategory(category: ProductCategory): CatalogoItem[] {
    const search = this.productSearch.trim().toLocaleLowerCase();
    return this.products.filter((item) => {
      if (item.category !== category) {
        return false;
      }
      if (!search) {
        return true;
      }
      return `${item.nombre} ${this.productDetails(item)} ${this.productCategoryLabel(item.category)}`
        .toLocaleLowerCase()
        .includes(search);
    });
  }

  openCreateSupplier(): void {
    this.resetModalFields();
    this.modal = 'create-supplier';
  }

  openCreateProduct(): void {
    this.resetModalFields();
    this.modal = 'create-product';
  }

  beginSupplierEdit(item: ProveedorCatalogoItem): void {
    this.resetModalFields();
    this.editingSupplier = item;
    this.supplierNit = item.nit;
    this.supplierRazonSocial = item.razonSocial;
    this.modal = 'edit-supplier';
  }

  beginProductEdit(item: CatalogoItem): void {
    this.resetModalFields();
    this.editingProduct = item;
    this.productName = item.nombre;
    this.productCategory = item.category;
    this.productRollWidthCm = String(item.anchoCm ?? '');
    this.productRollCategory = item.rollCategory ?? '';
    this.productWeeklyConsumption = item.consumoPromedioSemanal ?? null;
    this.productSupplyUnit = item.unidad ?? '';
    this.productBagQuantityPerPackage = String(item.cantidadPorPaquete ?? '');
    this.modal = 'edit-product';
  }

  closeModal(): void {
    if (this.isSaving) {
      return;
    }
    this.modal = null;
    this.editingSupplier = null;
    this.editingProduct = null;
    this.modalError = '';
  }

  saveModal(): void {
    if (this.isSaving) {
      return;
    }
    this.modalError = '';
    if (this.modal === 'create-supplier' || this.modal === 'edit-supplier') {
      this.saveSupplier();
    } else if (this.modal === 'create-product' || this.modal === 'edit-product') {
      this.saveProduct();
    }
  }

  toggleSupplier(item: ProveedorCatalogoItem): void {
    this.apiService.updateSupplier(item.id, { activo: !item.activo }).subscribe({
      next: (updated) => {
        this.suppliers = this.suppliers.map((supplier) =>
          supplier.id === updated.id ? updated : supplier
        );
        this.showStatus(
          updated.activo ? 'Proveedor activado.' : 'Proveedor desactivado.',
          'success'
        );
      },
      error: (error: HttpErrorResponse) => this.showStatus(this.errorMessage(error), 'error')
    });
  }

  toggleProduct(item: CatalogoItem): void {
    this.apiService.updateProduct(item.id, { activo: !item.activo }).subscribe({
      next: (updated) => {
        this.products = this.products.map((product) =>
          product.id === updated.id ? updated : product
        );
        this.showStatus(
          updated.activo ? 'Producto activado.' : 'Producto desactivado.',
          'success'
        );
      },
      error: (error: HttpErrorResponse) => this.showStatus(this.errorMessage(error), 'error')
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

  productDetails(item: CatalogoItem): string {
    if (item.category === ProductCategory.MATERIA_PRIMA) {
      return item.unidad ? `Unidad de medida: ${item.unidad}` : 'Unidad de medida sin definir';
    }
    if (item.category === ProductCategory.ROLLO) {
      const widthSuffix = ` - Rollo ${item.anchoCm} cm`;
      const width = item.nombre.endsWith(widthSuffix) ? '' : `${item.anchoCm} cm · `;
      const consumption = item.consumoPromedioSemanal === null || item.consumoPromedioSemanal === undefined
        ? 'Consumo promedio semanal sin definir'
        : `Consumo promedio semanal: ${item.consumoPromedioSemanal}`;
      return `${width}${item.rollCategory ?? ''} · ${consumption}`.trim();
    }
    return item.category === ProductCategory.INSUMO_ADICIONAL
      ? `Unidad: ${item.unidad ?? 'unidad'}`
      : item.category === ProductCategory.BOLSA
        ? `${item.cantidadPorPaquete ?? 0} unidades por paquete`
        : '—';
  }

  private saveSupplier(): void {
    const nit = this.supplierNit.trim();
    const razonSocial = this.supplierRazonSocial.trim();
    if (!nit || !razonSocial) {
      this.modalError = 'El NIT y la razón social son obligatorios.';
      return;
    }

    this.isSaving = true;
    const request = this.editingSupplier
      ? this.apiService.updateSupplier(this.editingSupplier.id, { nit, razonSocial })
      : this.apiService.createSupplier(nit, razonSocial);
    request.subscribe({
      next: (supplier) => {
        this.suppliers = this.editingSupplier
          ? this.suppliers.map((item) => item.id === supplier.id ? supplier : item)
          : [...this.suppliers, supplier];
        this.isSaving = false;
        this.finishSave(this.editingSupplier ? 'Proveedor actualizado.' : 'Proveedor agregado.');
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        this.modalError = this.errorMessage(error);
      }
    });
  }

  private saveProduct(): void {
    const nombre = this.productName.trim();
    if (!nombre) {
      this.modalError = 'El nombre del producto es obligatorio.';
      return;
    }

    const category = this.productCategory;
    const details: Pick<CatalogoItem, 'anchoCm' | 'rollCategory' | 'unidad' | 'cantidadPorPaquete' | 'consumoPromedioSemanal'> = {};
    if (category === ProductCategory.MATERIA_PRIMA) {
      const unidad = this.productSupplyUnit.trim();
      if (unidad.length > 30) {
        this.modalError = 'La unidad de medida admite hasta 30 caracteres.';
        return;
      }
      if (unidad) {
        details.unidad = unidad;
      }
    } else if (category === ProductCategory.ROLLO) {
      const anchoCm = Number(this.productRollWidthCm);
      if (!Number.isInteger(anchoCm) || anchoCm < 1 || anchoCm > 999 || !this.productRollCategory) {
        this.modalError = 'Para un rollo, ingresa un ancho entre 1 y 999 cm y selecciona su grupo.';
        return;
      }
      const consumoPromedioSemanal = this.productWeeklyConsumption;
      if (
        consumoPromedioSemanal === null ||
        !Number.isFinite(consumoPromedioSemanal) ||
        consumoPromedioSemanal < 0 ||
        consumoPromedioSemanal > 999999999.999 ||
        Number(consumoPromedioSemanal.toFixed(3)) !== consumoPromedioSemanal
      ) {
        this.modalError = 'El consumo promedio semanal debe ser un número entre 0 y 999999999.999, con hasta 3 decimales.';
        return;
      }
      details.anchoCm = anchoCm;
      details.rollCategory = this.productRollCategory;
      details.consumoPromedioSemanal = consumoPromedioSemanal;
    } else if (category === ProductCategory.INSUMO_ADICIONAL) {
      const unidad = this.productSupplyUnit.trim();
      if (!unidad || unidad.length > 30) {
        this.modalError = 'La unidad del insumo es obligatoria y admite hasta 30 caracteres.';
        return;
      }
      details.unidad = unidad;
    } else if (category === ProductCategory.BOLSA) {
      const cantidadPorPaquete = Number(this.productBagQuantityPerPackage);
      if (!Number.isInteger(cantidadPorPaquete) || cantidadPorPaquete < 1 || cantidadPorPaquete > 2147483647) {
        this.modalError = 'La cantidad de bolsas por paquete debe ser un entero positivo.';
        return;
      }
      details.cantidadPorPaquete = cantidadPorPaquete;
    }

    this.isSaving = true;
    const request = this.editingProduct
      ? this.apiService.updateProduct(this.editingProduct.id, { nombre, category, ...details })
      : this.apiService.createProduct({ nombre, category, ...details });
    request.subscribe({
      next: (product) => {
        this.products = this.editingProduct
          ? this.products.map((item) => item.id === product.id ? product : item)
          : [...this.products, product];
        this.isSaving = false;
        this.finishSave(this.editingProduct ? 'Producto actualizado.' : 'Producto agregado.');
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving = false;
        this.modalError = this.errorMessage(error);
      }
    });
  }

  private finishSave(message: string): void {
    this.modal = null;
    this.editingSupplier = null;
    this.editingProduct = null;
    this.showStatus(message, 'success');
  }

  private resetModalFields(): void {
    this.modalError = '';
    this.editingSupplier = null;
    this.editingProduct = null;
    this.supplierNit = '';
    this.supplierRazonSocial = '';
    this.productName = '';
    this.productCategory = ProductCategory.MATERIA_PRIMA;
    this.productRollWidthCm = '';
    this.productRollCategory = '';
    this.productWeeklyConsumption = null;
    this.productSupplyUnit = 'unidad';
    this.productBagQuantityPerPackage = '';
  }

  private showStatus(message: string, type: 'success' | 'error'): void {
    this.statusMessage = message;
    this.statusType = type;
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      if (Array.isArray(message)) {
        return message.join(' ');
      }
      if (typeof message === 'string') {
        return message;
      }
    }
    return error instanceof Error && error.message
      ? error.message
      : 'No se pudo completar la operación del catálogo.';
  }
}
