import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of } from 'rxjs';
import {
  CatalogoItem,
  EntradaBitacora,
  ProveedorCatalogoItem,
  ProductCategory
} from '../../models/entrada.model';
import { ApiService } from '../../services/api.service';
import { BitacoraPage } from './bitacora.page';

describe('BitacoraPage', () => {
  const suppliers: ProveedorCatalogoItem[] = [
    { id: 1, nombre: 'Proveedor A', nit: '123', razonSocial: 'Proveedor A', activo: true }
  ];
  const products: CatalogoItem[] = [
    { id: 1, nombre: 'Producto A', category: ProductCategory.MATERIA_PRIMA, activo: true }
  ];
  let capturedPayload: EntradaBitacora | undefined;

  beforeEach(async () => {
    capturedPayload = undefined;
    await TestBed.configureTestingModule({
      imports: [BitacoraPage],
      providers: [
        provideRouter([]),
        {
          provide: ApiService,
          useValue: {
            getSuppliers: () => of(suppliers),
            getEntryProducts: () => of(products),
            createEntrada: (payload: EntradaBitacora) => {
              capturedPayload = payload;
              return NEVER;
            }
          }
        }
      ]
    }).compileComponents();
  });

  it('omits empty legacy product fields when submitting product lines', () => {
    const fixture = TestBed.createComponent(BitacoraPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();

    page.entry.proveedor = 'Proveedor A';
    page.entry.productos = [{ producto: 'Producto A', cantidad: 2 }];
    page.submit();

    expect(capturedPayload).toBeDefined();
    expect(capturedPayload?.producto).toBeUndefined();
    expect(capturedPayload?.cantidad).toBeUndefined();
    expect(capturedPayload?.productos).toEqual([{ producto: 'Producto A', cantidad: 2 }]);
  });
});
