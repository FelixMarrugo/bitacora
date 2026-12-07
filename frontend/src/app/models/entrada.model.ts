import { CategoriaRolloInventario } from './inventario.model';

export enum ProductCategory {
  MATERIA_PRIMA = 'MATERIA_PRIMA',
  ROLLO = 'ROLLO',
  INSUMO_ADICIONAL = 'INSUMO_ADICIONAL',
  BOLSA = 'BOLSA'
}

export interface EntradaProducto {
  producto: string;
  cantidad: number;
}

export interface EntradaBitacora {
  id?: number;
  fecha: string;
  proveedor: string;
  proveedorNit?: string | null;
  producto?: string | null;
  productos?: EntradaProducto[] | null;
  cantidad?: number | null;
  hora: string;
  ordenCompra?: string;
  yaIngresadoErp?: boolean;
  consecutivoErp?: string | null;
  numeroFacturas?: string | null;
  observaciones?: string;
}

export interface CatalogoItem {
  id: number;
  nombre: string;
  category: ProductCategory;
  anchoCm?: number | null;
  rollCategory?: CategoriaRolloInventario | null;
  unidad?: string | null;
  cantidadPorPaquete?: number | null;
  consumoPromedioSemanal?: number | null;
  activo: boolean;
  createdAt?: string | Date;
}

export function catalogProductLabel(product: CatalogoItem): string {
  if (product.category !== ProductCategory.ROLLO || !product.anchoCm) {
    return product.nombre;
  }
  const widthSuffix = ` - Rollo ${product.anchoCm} cm`;
  return product.nombre.endsWith(widthSuffix)
    ? product.nombre
    : `${product.nombre} (${product.anchoCm} cm)`;
}

export interface ProveedorCatalogoItem {
  id: number;
  nombre: string;
  nit: string;
  razonSocial: string;
  activo: boolean;
  createdAt?: string | Date;
}
