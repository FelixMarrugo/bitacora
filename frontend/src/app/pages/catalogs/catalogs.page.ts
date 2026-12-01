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

@Component({
  selector: 'app-catalogs',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './catalogs.page.html'
})
export class CatalogsPage implements OnInit {
  readonly ProductCategory = ProductCategory;
  suppliers: ProveedorCatalogoItem[] = [];
  products: CatalogoItem[] = [];
  readonly productCategories = Object.values(ProductCategory);
  readonly rollCategories = CATEGORIAS_ROLLO_INVENTARIO;
  supplierNit = '';
  supplierRazonSocial = '';
  productName = '';
  productCategory = ProductCategory.MATERIA_PRIMA;
  productRollWidthCm = '';
  productRollCategory: CategoriaRolloInventario | '' = '';
  productSupplyUnit = 'unidad';
  editingSupplierId: number | null = null;
  editingProductId: number | null = null;
  supplierEditNit = '';
  supplierEditRazonSocial = '';
  productEditName = '';
  productEditRollWidthCm = '';
  productEditRollCategory = CategoriaRolloInventario.PAN_MASA;
  productEditSupplyUnit = '';
  isLoading = true;
  statusMessage = '';

  constructor(private readonly apiService: ApiService) {}

  ngOnInit(): void {
    this.loadCatalogs();
  }

  loadCatalogs(): void {
    this.isLoading = true;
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
        this.statusMessage = this.errorMessage(error);
        this.isLoading = false;
      }
    });
  }

  addSupplier(): void {
    const nit = this.supplierNit.trim();
    const razonSocial = this.supplierRazonSocial.trim();
    if (!nit || !razonSocial) {
      this.statusMessage = 'El NIT y la razón social son obligatorios.';
      return;
    }

    this.apiService.createSupplier(nit, razonSocial).subscribe({
      next: () => {
        this.supplierNit = '';
        this.supplierRazonSocial = '';
        this.statusMessage = 'Proveedor agregado.';
        this.loadCatalogs();
      },
      error: (error: HttpErrorResponse) => this.statusMessage = this.errorMessage(error)
    });
  }

  addProduct(): void {
    const nombre = this.productName.trim();
    if (!nombre) {
      this.statusMessage = 'El nombre del producto es obligatorio.';
      return;
    }

    const payload: Omit<CatalogoItem, 'id' | 'activo'> = {
      nombre,
      category: this.productCategory
    };
    if (this.productCategory === ProductCategory.ROLLO) {
      const anchoCm = Number(this.productRollWidthCm);
      if (!Number.isInteger(anchoCm) || anchoCm < 1 || anchoCm > 999 || !this.productRollCategory) {
        this.statusMessage = 'Para un rollo, ingresa una medida entre 1 y 999 cm y selecciona su grupo.';
        return;
      }
      payload.anchoCm = anchoCm;
      payload.rollCategory = this.productRollCategory;
    } else if (this.productCategory === ProductCategory.INSUMO_ADICIONAL) {
      const unidad = this.productSupplyUnit.trim();
      if (!unidad || unidad.length > 30) {
        this.statusMessage = 'La unidad del insumo es obligatoria y admite hasta 30 caracteres.';
        return;
      }
      payload.unidad = unidad;
    }

    this.apiService.createProduct(payload).subscribe({
      next: () => {
        this.productName = '';
        this.productCategory = ProductCategory.MATERIA_PRIMA;
        this.productRollWidthCm = '';
        this.productRollCategory = '';
        this.productSupplyUnit = 'unidad';
        this.statusMessage = 'Producto agregado.';
        this.loadCatalogs();
      },
      error: (error: HttpErrorResponse) => this.statusMessage = this.errorMessage(error)
    });
  }

  beginSupplierEdit(item: ProveedorCatalogoItem): void {
    this.editingSupplierId = item.id;
    this.supplierEditNit = item.nit;
    this.supplierEditRazonSocial = item.razonSocial;
  }

  saveSupplierEdit(item: ProveedorCatalogoItem): void {
    const nit = this.supplierEditNit.trim();
    const razonSocial = this.supplierEditRazonSocial.trim();
    if (!nit || !razonSocial) {
      this.statusMessage = 'El NIT y la razón social son obligatorios.';
      return;
    }

    this.apiService.updateSupplier(item.id, { nit, razonSocial }).subscribe({
      next: () => {
        this.editingSupplierId = null;
        this.statusMessage = 'Proveedor actualizado.';
        this.loadCatalogs();
      },
      error: (error: HttpErrorResponse) => this.statusMessage = this.errorMessage(error)
    });
  }

  toggleSupplier(item: ProveedorCatalogoItem): void {
    this.apiService.updateSupplier(item.id, { activo: !item.activo }).subscribe({
      next: () => {
        this.statusMessage = item.activo ? 'Proveedor desactivado.' : 'Proveedor activado.';
        this.loadCatalogs();
      },
      error: (error: HttpErrorResponse) => this.statusMessage = this.errorMessage(error)
    });
  }

  beginProductEdit(item: CatalogoItem): void {
    this.editingProductId = item.id;
    this.productEditName = item.nombre;
    this.productEditRollWidthCm = String(item.anchoCm ?? '');
    this.productEditRollCategory = item.rollCategory ?? CategoriaRolloInventario.PAN_MASA;
    this.productEditSupplyUnit = item.unidad ?? '';
  }

  saveProductEdit(item: CatalogoItem): void {
    const nombre = this.productEditName.trim();
    if (!nombre) {
      this.statusMessage = 'El nombre del producto es obligatorio.';
      return;
    }

    const changes: Partial<Pick<CatalogoItem, 'nombre' | 'anchoCm' | 'rollCategory' | 'unidad'>> = {
      nombre
    };
    if (item.category === ProductCategory.ROLLO) {
      const anchoCm = Number(this.productEditRollWidthCm);
      if (!Number.isInteger(anchoCm) || anchoCm < 1 || anchoCm > 999) {
        this.statusMessage = 'La medida del rollo debe ser un entero entre 1 y 999 cm.';
        return;
      }
      changes.anchoCm = anchoCm;
      changes.rollCategory = this.productEditRollCategory;
    } else if (item.category === ProductCategory.INSUMO_ADICIONAL) {
      const unidad = this.productEditSupplyUnit.trim();
      if (!unidad || unidad.length > 30) {
        this.statusMessage = 'La unidad del insumo es obligatoria y admite hasta 30 caracteres.';
        return;
      }
      changes.unidad = unidad;
    }

    this.apiService.updateProduct(item.id, changes).subscribe({
      next: () => {
        this.editingProductId = null;
        this.statusMessage = 'Producto actualizado.';
        this.loadCatalogs();
      },
      error: (error: HttpErrorResponse) => this.statusMessage = this.errorMessage(error)
    });
  }

  toggleProduct(item: CatalogoItem): void {
    this.apiService.updateProduct(item.id, { activo: !item.activo }).subscribe({
      next: () => {
        this.statusMessage = item.activo ? 'Producto desactivado.' : 'Producto activado.';
        this.loadCatalogs();
      },
      error: (error: HttpErrorResponse) => this.statusMessage = this.errorMessage(error)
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
    }
  }

  productDetails(item: CatalogoItem): string {
    if (item.category === ProductCategory.ROLLO) {
      const widthSuffix = ` - Rollo ${item.anchoCm} cm`;
      return `${item.nombre.endsWith(widthSuffix) ? '' : `${item.anchoCm} cm · `}${item.rollCategory}`;
    }
    return item.category === ProductCategory.INSUMO_ADICIONAL
      ? `Unidad: ${item.unidad}`
      : '—';
  }

  cancelSupplierEdit(): void {
    this.editingSupplierId = null;
  }

  cancelProductEdit(): void {
    this.editingProductId = null;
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
