import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  CatalogoItem,
  EntradaBitacora,
  ProductCategory,
  ProveedorCatalogoItem
} from '../models/entrada.model';
import { DashboardSummary, PurchaseOrderVerification } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class MockDataService {
  private readonly storageKey = 'bitacora.mock.entries';
  private readonly supplierStorageKey = 'bitacora.mock.suppliers';
  private readonly productStorageKey = 'bitacora.mock.products';
  private nextId = 1;
  private nextSupplierId = 1;
  private nextProductId = 1;

  constructor() {
    this.initializeEntries();
    this.initializeCatalogs();
  }

  getDashboard(): Observable<DashboardSummary> {
    const monthEntries = this.getEntries().filter((entry) => this.isInCurrentMonth(entry.fecha));
    const supplierCounts = new Map<string, number>();

    for (const entry of monthEntries) {
      supplierCounts.set(entry.proveedor, (supplierCounts.get(entry.proveedor) ?? 0) + 1);
    }

    const mostActiveSupplier = [...supplierCounts.entries()]
      .sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Sin registros';

    return of({
      totalEntradas: monthEntries.length,
      pendientes: monthEntries.filter((entry) => !entry.yaIngresadoErp).length,
      enErp: monthEntries.filter((entry) => !!entry.yaIngresadoErp).length,
      proveedorMasActivo: mostActiveSupplier
    });
  }

  getEntradas(): Observable<EntradaBitacora[]> {
    return of(this.getEntries());
  }

  getSuppliers(activeOnly = false): Observable<ProveedorCatalogoItem[]> {
    const suppliers = this.readSuppliers() ?? [];
    return of(suppliers.filter((item) => !activeOnly || item.activo));
  }

  getProducts(activeOnly = false): Observable<CatalogoItem[]> {
    const products = this.readCatalog(this.productStorageKey) ?? [];
    return of(products.filter((item) => !activeOnly || item.activo));
  }

  createSupplier(nit: string, razonSocial: string): Observable<ProveedorCatalogoItem> {
    const cleanNit = nit.trim();
    const cleanName = razonSocial.trim();
    const suppliers = this.readSuppliers() ?? [];
    if (!cleanNit || !this.normalizeNit(cleanNit) || !cleanName) {
      return throwError(() => new Error('El NIT y la razón social son obligatorios.'));
    }
    if (suppliers.some((item) =>
      this.normalizeNit(item.nit) === this.normalizeNit(cleanNit) ||
      item.razonSocial.toLocaleLowerCase() === cleanName.toLocaleLowerCase()
    )) {
      return throwError(() => new Error('Ya existe un proveedor con ese NIT o razón social.'));
    }

    const supplier: ProveedorCatalogoItem = {
      id: this.nextSupplierId++,
      nombre: cleanName,
      nit: cleanNit,
      razonSocial: cleanName,
      activo: true
    };
    suppliers.push(supplier);
    this.saveSuppliers(suppliers);
    return of({ ...supplier });
  }

  updateSupplier(
    id: number,
    changes: Partial<Pick<ProveedorCatalogoItem, 'nit' | 'razonSocial' | 'activo'>>
  ): Observable<ProveedorCatalogoItem> {
    const suppliers = this.readSuppliers() ?? [];
    const index = suppliers.findIndex((item) => item.id === id);
    if (index < 0) {
      return throwError(() => new Error('No se encontró el proveedor.'));
    }

    const nit = changes.nit?.trim();
    const razonSocial = changes.razonSocial?.trim();
    if ((changes.nit !== undefined && !nit) || (changes.razonSocial !== undefined && !razonSocial)) {
      return throwError(() => new Error('El NIT y la razón social son obligatorios.'));
    }
    if (suppliers.some((item) =>
      item.id !== id && (
        (!!nit && this.normalizeNit(item.nit) === this.normalizeNit(nit)) ||
        (!!razonSocial && item.razonSocial.toLocaleLowerCase() === razonSocial.toLocaleLowerCase())
      )
    )) {
      return throwError(() => new Error('Ya existe un proveedor con ese NIT o razón social.'));
    }

    suppliers[index] = {
      ...suppliers[index],
      ...(nit && { nit }),
      ...(razonSocial && { nombre: razonSocial, razonSocial }),
      ...(changes.activo !== undefined && { activo: changes.activo })
    };
    this.saveSuppliers(suppliers);
    return of({ ...suppliers[index] });
  }

  createProduct(payload: Omit<CatalogoItem, 'id' | 'activo'>): Observable<CatalogoItem> {
    const nombre = payload.nombre.trim();
    const products = this.readCatalog(this.productStorageKey) ?? [];
    if (!nombre) {
      return throwError(() => new Error('El nombre es obligatorio.'));
    }
    if (payload.category === ProductCategory.ROLLO && !this.isValidWeeklyConsumption(payload.consumoPromedioSemanal)) {
      return throwError(() => new Error(
        'El consumo promedio semanal del rollo debe ser un número entre 0 y 999999999.999, con hasta 3 decimales.'
      ));
    }
    const rawMaterialUnit = payload.category === ProductCategory.MATERIA_PRIMA
      ? payload.unidad?.trim()
      : undefined;
    if (rawMaterialUnit && rawMaterialUnit.length > 30) {
      return throwError(() => new Error('La unidad de medida de la materia prima admite hasta 30 caracteres.'));
    }
    if (products.some((item) =>
      item.category === payload.category &&
      item.nombre.toLocaleLowerCase() === nombre.toLocaleLowerCase() &&
      (payload.category !== ProductCategory.ROLLO || item.anchoCm === payload.anchoCm)
    )) {
      return throwError(() => new Error('Ya existe un producto con ese nombre y categoría.'));
    }

    const product: CatalogoItem = {
      ...payload,
      id: this.nextProductId++,
      nombre,
      ...(payload.category === ProductCategory.MATERIA_PRIMA && { unidad: rawMaterialUnit || null }),
      activo: true
    };
    products.push(product);
    this.saveCatalog(this.productStorageKey, products);
    return of({ ...product });
  }

  updateProduct(
    id: number,
    changes: Partial<Pick<CatalogoItem, 'nombre' | 'category' | 'anchoCm' | 'rollCategory' | 'unidad' | 'cantidadPorPaquete' | 'consumoPromedioSemanal' | 'activo'>>
  ): Observable<CatalogoItem> {
    const products = this.readCatalog(this.productStorageKey) ?? [];
    const index = products.findIndex((item) => item.id === id);
    if (index < 0) {
      return throwError(() => new Error('No se encontró el producto.'));
    }

    const current = products[index];
    const nombre = changes.nombre?.trim() ?? current.nombre;
    const category = changes.category ?? current.category;
    const categoryChanged = category !== current.category;
    const anchoCm = category === ProductCategory.ROLLO
      ? changes.anchoCm ?? (categoryChanged ? undefined : current.anchoCm)
      : null;
    const rollCategory = category === ProductCategory.ROLLO
      ? changes.rollCategory ?? (categoryChanged ? undefined : current.rollCategory)
      : null;
    const unidad = category === ProductCategory.MATERIA_PRIMA ||
      category === ProductCategory.INSUMO_ADICIONAL
      ? changes.unidad?.trim() ?? (categoryChanged ? undefined : current.unidad)
      : null;
    const cantidadPorPaquete = category === ProductCategory.BOLSA
      ? changes.cantidadPorPaquete ?? (categoryChanged ? undefined : current.cantidadPorPaquete)
      : null;
    const consumoPromedioSemanal = category === ProductCategory.ROLLO
      ? changes.consumoPromedioSemanal ?? (categoryChanged ? undefined : current.consumoPromedioSemanal)
      : null;
    if (category === ProductCategory.ROLLO && (
      !Number.isInteger(anchoCm) ||
      Number(anchoCm) < 1 ||
      Number(anchoCm) > 999 ||
      !rollCategory
    )) {
      return throwError(() => new Error('El rollo requiere un ancho y un grupo válidos.'));
    }
    if (category === ProductCategory.INSUMO_ADICIONAL && (
      !unidad || unidad.length > 30
    )) {
      return throwError(() => new Error('El insumo requiere una unidad de hasta 30 caracteres.'));
    }
    if (category === ProductCategory.MATERIA_PRIMA && unidad && unidad.length > 30) {
      return throwError(() => new Error('La unidad de medida de la materia prima admite hasta 30 caracteres.'));
    }
    if (category === ProductCategory.BOLSA && (
      !Number.isInteger(cantidadPorPaquete) ||
      Number(cantidadPorPaquete) < 1 ||
      Number(cantidadPorPaquete) > 2147483647
    )) {
      return throwError(() => new Error('La bolsa requiere una cantidad entera positiva por paquete.'));
    }
    if (
      category === ProductCategory.ROLLO &&
      ((categoryChanged && !this.isValidWeeklyConsumption(consumoPromedioSemanal)) ||
        consumoPromedioSemanal !== undefined &&
          consumoPromedioSemanal !== null &&
          !this.isValidWeeklyConsumption(consumoPromedioSemanal))
    ) {
      return throwError(() => new Error(
        'El consumo promedio semanal del rollo debe ser un número entre 0 y 999999999.999, con hasta 3 decimales.'
      ));
    }
    if (products.some((item) =>
      item.id !== id &&
      item.category === category &&
      item.nombre.toLocaleLowerCase() === nombre.toLocaleLowerCase() &&
      (category !== ProductCategory.ROLLO || item.anchoCm === anchoCm)
    )) {
      return throwError(() => new Error('Ya existe un producto con ese nombre y categoría.'));
    }

    products[index] = {
      ...current,
      ...changes,
      nombre,
      category,
      anchoCm,
      rollCategory,
      unidad,
      cantidadPorPaquete,
      consumoPromedioSemanal,
      ...(changes.activo !== undefined && { activo: changes.activo })
    };
    this.saveCatalog(this.productStorageKey, products);
    return of({ ...products[index] });
  }

  getEntrada(id: number): Observable<EntradaBitacora> {
    const entry = this.getEntries().find((item) => item.id === id);
    return of(entry ? this.copyEntry(entry) : ({} as EntradaBitacora));
  }

  createEntrada(payload: EntradaBitacora): Observable<EntradaBitacora> {
    const entries = this.getEntries();
    const created = this.normalizeEntry({ ...payload, id: this.nextId++ });
    if (created.yaIngresadoErp && !this.hasErpDetails(created)) {
      return throwError(() => new Error(
        'Para marcar la entrada como ingresada al ERP, complete el consecutivo y el número de facturas.'
      ));
    }

    entries.push(created);
    this.saveEntries(entries);
    return of(this.copyEntry(created));
  }

  updateEntrada(id: number, payload: Partial<EntradaBitacora>): Observable<EntradaBitacora> {
    const entries = this.getEntries();
    const index = entries.findIndex((entry) => entry.id === id);
    if (index < 0) {
      return of({} as EntradaBitacora);
    }

    const current = entries[index];
    const updated = this.normalizeEntry({ ...current, ...payload, id });
    const erpDetailsChanged =
      this.normalizeErpDetail(updated.consecutivoErp) !== this.normalizeErpDetail(current.consecutivoErp) ||
      this.normalizeErpDetail(updated.numeroFacturas) !== this.normalizeErpDetail(current.numeroFacturas);
    if (
      updated.yaIngresadoErp &&
      (!current.yaIngresadoErp || erpDetailsChanged) &&
      !this.hasErpDetails(updated)
    ) {
      return throwError(() => new Error(
        'Para marcar la entrada como ingresada al ERP, complete el consecutivo y el número de facturas.'
      ));
    }

    entries[index] = updated;
    this.saveEntries(entries);
    return of(this.copyEntry(entries[index]));
  }

  deleteEntrada(id: number): Observable<{ deleted: boolean; id: number }> {
    const entries = this.getEntries();
    const remaining = entries.filter((entry) => entry.id !== id);
    const deleted = remaining.length !== entries.length;
    this.saveEntries(remaining);
    return of({ deleted, id });
  }

  verifyPurchaseOrder(ordenCompra: string): Observable<PurchaseOrderVerification> {
    const matchedEntry = this.getEntries().find((entry) => entry.ordenCompra === ordenCompra);
    const yaIngresadoErp = !!matchedEntry?.yaIngresadoErp;

    return of({
      valid: !!matchedEntry,
      yaIngresadoErp,
      message: matchedEntry
        ? yaIngresadoErp ? 'La orden ya fue ingresada al ERP.' : 'La orden existe, pero está pendiente de ingreso al ERP.'
        : 'No se encontró la orden de compra.'
    });
  }

  private initializeEntries(): void {
    const storedEntries = this.readStoredEntries();
    if (storedEntries) {
      const entriesWithProducts = storedEntries.map((entry) => ({
        ...entry,
        producto: entry.producto || `Producto de prueba ${entry.id ?? ''}`.trim()
      }));
      this.saveEntries(entriesWithProducts);
      this.nextId = Math.max(0, ...storedEntries.map((entry) => entry.id ?? 0)) + 1;
      return;
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const date = (day: number, monthOffset = 0): string => {
      const value = new Date(year, month + monthOffset, day);
      return this.toLocalDate(value);
    };

    const sampleEntries: EntradaBitacora[] = [
      { id: 1, fecha: date(2), proveedor: 'Distribuidora Andina', producto: 'Arroz premium 25 kg', cantidad: 120, hora: '08:15', ordenCompra: 'OC-2026-001', yaIngresadoErp: true, observaciones: 'Recepción completa' },
      { id: 2, fecha: date(4), proveedor: 'Logística Central', producto: 'Aceite vegetal 5 L', cantidad: 75, hora: '09:40', ordenCompra: 'OC-2026-002', yaIngresadoErp: false, observaciones: 'Pendiente de validación' },
      { id: 3, fecha: date(7), proveedor: 'Distribuidora Andina', producto: 'Azúcar blanca 10 kg', cantidad: 210, hora: '10:20', ordenCompra: 'OC-2026-003', yaIngresadoErp: true, observaciones: '' },
      { id: 4, fecha: date(10), proveedor: 'Empaques del Norte', producto: 'Cajas corrugadas', cantidad: 48, hora: '11:05', ordenCompra: 'OC-2026-004', yaIngresadoErp: false, observaciones: 'Entrega parcial' },
      { id: 5, fecha: date(14), proveedor: 'Logística Central', producto: 'Harina de trigo 20 kg', cantidad: 96, hora: '13:30', ordenCompra: 'OC-2026-005', yaIngresadoErp: true, observaciones: '' },
      { id: 6, fecha: date(18), proveedor: 'Distribuidora Andina', producto: 'Leche UHT 1 L', cantidad: 135, hora: '15:10', ordenCompra: 'OC-2026-006', yaIngresadoErp: false, observaciones: 'Revisar lote' },
      { id: 7, fecha: date(20, -1), proveedor: 'Empaques del Norte', producto: 'Bolsas industriales', cantidad: 60, hora: '08:50', ordenCompra: 'OC-2026-007', yaIngresadoErp: true, observaciones: 'Registro de mes anterior' }
    ];

    this.nextId = sampleEntries.length + 1;
    this.saveEntries(sampleEntries);
  }

  private initializeCatalogs(): void {
    const entries = this.getEntries();
    const suppliers = this.readSuppliers()
      ?? this.uniqueNames(entries.map((entry) => entry.proveedor))
        .map((item) => ({ ...item, nit: '', razonSocial: item.nombre }));
    const products = this.readCatalog(this.productStorageKey, false)
      ?? this.uniqueNames(entries.flatMap((entry) =>
        entry.productos?.map((item) => item.producto) ?? (entry.producto ? [entry.producto] : [])
      ));

    this.saveSuppliers(suppliers);
    this.saveCatalog(this.productStorageKey, products);
    this.nextSupplierId = Math.max(0, ...suppliers.map((item) => item.id)) + 1;
    this.nextProductId = Math.max(0, ...products.map((item) => item.id)) + 1;
  }

  private uniqueNames(names: string[]): CatalogoItem[] {
    return [...new Set(names.map((name) => name.trim()).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b))
      .map((nombre, index) => ({
        id: index + 1,
        nombre,
        category: ProductCategory.MATERIA_PRIMA,
        activo: true
      }));
  }

  private readCatalog(storageKey: string, useDefault = true): CatalogoItem[] | null {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const items = JSON.parse(stored) as Array<Partial<CatalogoItem> & {
        id: number;
        nombre: string;
        activo?: boolean;
      }>;
      return items.map((item) => ({
        id: item.id,
        nombre: item.nombre,
        category: item.category ?? ProductCategory.MATERIA_PRIMA,
        anchoCm: item.anchoCm ?? null,
        rollCategory: item.rollCategory ?? null,
        unidad: item.unidad ?? null,
        consumoPromedioSemanal: item.consumoPromedioSemanal ?? null,
        activo: item.activo ?? true
      }));
    }
    return useDefault ? [] : null;
  }

  private readSuppliers(): ProveedorCatalogoItem[] | null {
    const stored = localStorage.getItem(this.supplierStorageKey);
    if (!stored) {
      return null;
    }

    const items = JSON.parse(stored) as Array<Partial<ProveedorCatalogoItem> & {
      id: number;
      nombre: string;
      activo?: boolean;
    }>;
    return items.map((item) => {
      const razonSocial = item.razonSocial?.trim() || item.nombre;
      return {
        id: item.id,
        nombre: razonSocial,
        nit: item.nit?.trim() ?? '',
        razonSocial,
        activo: item.activo ?? true
      };
    });
  }

  private saveSuppliers(suppliers: ProveedorCatalogoItem[]): void {
    localStorage.setItem(this.supplierStorageKey, JSON.stringify(suppliers));
  }

  private normalizeNit(value: string): string {
    return value.toLocaleLowerCase().replace(/[\s.-]/g, '');
  }

  private saveCatalog(storageKey: string, items: CatalogoItem[]): void {
    localStorage.setItem(storageKey, JSON.stringify(items));
  }

  private normalizeEntry(entry: EntradaBitacora): EntradaBitacora {
    const normalizedEntry: EntradaBitacora = {
      ...entry,
      ...(entry.consecutivoErp !== undefined && {
        consecutivoErp: this.normalizeErpDetail(entry.consecutivoErp)
      }),
      ...(entry.numeroFacturas !== undefined && {
        numeroFacturas: this.normalizeErpDetail(entry.numeroFacturas)
      })
    };
    if (!entry.productos?.length) {
      return normalizedEntry;
    }

    const productos = entry.productos.map((item) => ({ ...item }));
    return {
      ...normalizedEntry,
      productos,
      producto: productos.map((item) => item.producto).join(', '),
      cantidad: productos.reduce((total, item) => total + Number(item.cantidad), 0)
    };
  }

  private normalizeErpDetail(value?: string | null): string | null {
    return value?.trim() || null;
  }

  private hasErpDetails(entry: EntradaBitacora): boolean {
    return !!this.normalizeErpDetail(entry.consecutivoErp) &&
      !!this.normalizeErpDetail(entry.numeroFacturas);
  }

  private copyEntry(entry: EntradaBitacora): EntradaBitacora {
    return {
      ...entry,
      productos: entry.productos?.map((item) => ({ ...item }))
    };
  }

  private getEntries(): EntradaBitacora[] {
    return this.readStoredEntries() ?? [];
  }

  private readStoredEntries(): EntradaBitacora[] | null {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) as EntradaBitacora[] : null;
    } catch {
      return null;
    }
  }

  private saveEntries(entries: EntradaBitacora[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(entries));
  }

  private isInCurrentMonth(date: string): boolean {
    const value = new Date(`${date}T00:00:00`);
    const now = new Date();
    return value.getFullYear() === now.getFullYear() && value.getMonth() === now.getMonth();
  }

  private isValidWeeklyConsumption(value: number | null | undefined): value is number {
    return value !== null &&
      value !== undefined &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= 999999999.999 &&
      Number(value.toFixed(3)) === value;
  }

  private toLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
