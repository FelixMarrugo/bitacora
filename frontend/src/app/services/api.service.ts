import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CatalogoItem,
  EntradaBitacora,
  ProveedorCatalogoItem
} from '../models/entrada.model';
import { DashboardSummary, PurchaseOrderVerification } from '../models/api-response.model';
import {
  InsumoInventario,
  BolsaInventario,
  CategoriaRolloInventario,
  Inventario,
  InventarioRequest,
  ReporteInventario,
  RolloInventario
} from '../models/inventario.model';
import { MockDataService } from './mock-data.service';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  constructor(
    private readonly http: HttpClient,
    private readonly mockDataService: MockDataService
  ) {}

  getDashboard(): Observable<DashboardSummary> {
    if (environment.useMockData) {
      return this.mockDataService.getDashboard();
    }
    return this.http.get<DashboardSummary>(`${environment.apiUrl}/dashboard`);
  }

  getInventoryBags(activeOnly = true) {
    const params = activeOnly ? undefined : new HttpParams().set('activeOnly', 'false');
    return this.http.get<BolsaInventario[]>(`${environment.apiUrl}/inventory/catalog/bags`, { params });
  }

  getEntradas() {
    if (environment.useMockData) {
      return this.mockDataService.getEntradas();
    }
    return this.http.get<EntradaBitacora[]>(`${environment.apiUrl}/entries`);
  }

  getEntrada(id: number) {
    if (environment.useMockData) {
      return this.mockDataService.getEntrada(id);
    }
    return this.http.get<EntradaBitacora>(`${environment.apiUrl}/entries/${id}`);
  }

  createEntrada(payload: EntradaBitacora) {
    if (environment.useMockData) {
      return this.mockDataService.createEntrada(payload);
    }
    return this.http.post<EntradaBitacora>(`${environment.apiUrl}/entries`, payload);
  }

  updateEntrada(id: number, payload: Partial<EntradaBitacora>) {
    if (environment.useMockData) {
      return this.mockDataService.updateEntrada(id, payload);
    }
    return this.http.patch<EntradaBitacora>(`${environment.apiUrl}/entries/${id}`, payload);
  }

  deleteEntrada(id: number) {
    if (environment.useMockData) {
      return this.mockDataService.deleteEntrada(id);
    }
    return this.http.delete<{ deleted: boolean; id: number }>(`${environment.apiUrl}/entries/${id}`);
  }

  verifyPurchaseOrder(ordenCompra: string): Observable<PurchaseOrderVerification> {
    if (environment.useMockData) {
      return this.mockDataService.verifyPurchaseOrder(ordenCompra);
    }
    return this.http.get<PurchaseOrderVerification>(
      `${environment.apiUrl}/entries/verify-po/${encodeURIComponent(ordenCompra)}`
    );
  }

  getSuppliers(activeOnly = false) {
    if (environment.useMockData) {
      return this.mockDataService.getSuppliers(activeOnly);
    }
    return this.http.get<ProveedorCatalogoItem[]>(
      `${environment.apiUrl}/catalogs/suppliers${activeOnly ? '?active=true' : ''}`
    );
  }

  getProducts(activeOnly = false) {
    if (environment.useMockData) {
      return this.mockDataService.getProducts(activeOnly);
    }
    const params = activeOnly ? new HttpParams().set('active', 'true') : undefined;
    return this.http.get<CatalogoItem[]>(`${environment.apiUrl}/catalogs/products`, { params });
  }

  getEntryProducts(activeOnly = true) {
    return this.getProducts(activeOnly);
  }

  createSupplier(nit: string, razonSocial: string) {
    if (environment.useMockData) {
      return this.mockDataService.createSupplier(nit, razonSocial);
    }
    return this.http.post<ProveedorCatalogoItem>(`${environment.apiUrl}/catalogs/suppliers`, { nit, razonSocial });
  }

  updateSupplier(
    id: number,
    changes: Partial<Pick<ProveedorCatalogoItem, 'nit' | 'razonSocial' | 'activo'>>
  ) {
    if (environment.useMockData) {
      return this.mockDataService.updateSupplier(id, changes);
    }
    return this.http.patch<ProveedorCatalogoItem>(`${environment.apiUrl}/catalogs/suppliers/${id}`, changes);
  }

  createProduct(payload: Omit<CatalogoItem, 'id' | 'activo'>) {
    if (environment.useMockData) {
      return this.mockDataService.createProduct(payload);
    }
    return this.http.post<CatalogoItem>(`${environment.apiUrl}/catalogs/products`, payload);
  }

  updateProduct(
    id: number,
    changes: Partial<Pick<CatalogoItem, 'nombre' | 'category' | 'anchoCm' | 'rollCategory' | 'unidad' | 'cantidadPorPaquete' | 'consumoPromedioSemanal' | 'activo'>>
  ) {
    if (environment.useMockData) {
      return this.mockDataService.updateProduct(id, changes);
    }
    return this.http.patch<CatalogoItem>(`${environment.apiUrl}/catalogs/products/${id}`, changes);
  }

  getInventoryRolls(activeOnly = true) {
    const params = activeOnly ? undefined : new HttpParams().set('activeOnly', 'false');
    return this.http.get<RolloInventario[]>(`${environment.apiUrl}/inventory/catalog/rolls`, { params });
  }

  createInventoryRoll(
    nombre: string,
    anchoCm: number,
    category: CategoriaRolloInventario,
    consumoPromedioSemanal: number
  ) {
    return this.http.post<RolloInventario>(
      `${environment.apiUrl}/inventory/catalog/rolls`,
      { nombre, anchoCm, category, consumoPromedioSemanal }
    );
  }

  updateInventoryRoll(
    id: number,
    changes: Partial<Pick<RolloInventario, 'nombre' | 'anchoCm' | 'category' | 'consumoPromedioSemanal' | 'activo'>>
  ) {
    return this.http.patch<RolloInventario>(`${environment.apiUrl}/inventory/catalog/rolls/${id}`, changes);
  }

  getInventorySupplies(activeOnly = true) {
    const params = activeOnly ? undefined : new HttpParams().set('activeOnly', 'false');
    return this.http.get<InsumoInventario[]>(`${environment.apiUrl}/inventory/catalog/supplies`, { params });
  }

  createInventorySupply(nombre: string, unidad: string) {
    return this.http.post<InsumoInventario>(
      `${environment.apiUrl}/inventory/catalog/supplies`,
      { nombre, unidad }
    );
  }

  updateInventorySupply(
    id: number,
    changes: Partial<Pick<InsumoInventario, 'nombre' | 'unidad' | 'activo'>>
  ) {
    return this.http.patch<InsumoInventario>(
      `${environment.apiUrl}/inventory/catalog/supplies/${id}`,
      changes
    );
  }

  getInventories(from?: string, to?: string) {
    let params = new HttpParams();
    if (from) {
      params = params.set('from', from);
    }
    if (to) {
      params = params.set('to', to);
    }
    return this.http.get<Inventario[]>(`${environment.apiUrl}/inventory`, { params });
  }

  getInventory(id: number) {
    return this.http.get<Inventario>(`${environment.apiUrl}/inventory/${id}`);
  }

  createInventory(payload: InventarioRequest) {
    return this.http.post<Inventario>(`${environment.apiUrl}/inventory`, payload);
  }

  updateInventory(id: number, payload: Partial<InventarioRequest>) {
    return this.http.patch<Inventario>(`${environment.apiUrl}/inventory/${id}`, payload);
  }

  getInventoryReport(id: number) {
    return this.http.get<ReporteInventario>(`${environment.apiUrl}/inventory/${id}/report`);
  }
}
