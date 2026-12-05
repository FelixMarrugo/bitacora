import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { of } from 'rxjs';
import Swal, { SweetAlertResult } from 'sweetalert2';
import { BolsaInventario, Inventario } from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';
import { InventoryFormPage } from './inventory-form.page';

describe('InventoryFormPage bags', () => {
  const bags: BolsaInventario[] = [
    { id: 5, nombre: 'Bolsa para pan', cantidadPorPaquete: 10, activo: true }
  ];
  let apiService: jasmine.SpyObj<ApiService>;
  beforeEach(async () => {
    apiService = jasmine.createSpyObj<ApiService>('ApiService', [
      'getInventoryRolls',
      'getInventorySupplies',
      'getInventoryBags',
      'getInventory',
      'createInventory'
    ]);
    apiService.getInventoryRolls.and.returnValue(of([]));
    apiService.getInventorySupplies.and.returnValue(of([]));
    apiService.getInventoryBags.and.returnValue(of(bags));
    apiService.createInventory.and.returnValue(of({} as Inventario));
    await TestBed.configureTestingModule({
      imports: [InventoryFormPage],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: apiService },
        { provide: NavController, useValue: jasmine.createSpyObj('NavController', ['navigateRoot', 'navigateBack']) },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } }
      ]
    }).compileComponents();
  });

  it('calculates total bag units from package quantity and catalog configuration', () => {
    const fixture = TestBed.createComponent(InventoryFormPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;

    page.addBagLine();
    page.bagLines[0].quantity = 3;

    expect(page.totalBagPackages).toBe(3);
    expect(page.bagLineUnits(page.bagLines[0])).toBe(30);
    expect(page.totalBagUnits).toBe(30);
  });

  it('submits bag package counts separately from roll and supply lines', () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({
      isConfirmed: true,
      isDenied: false,
      isDismissed: false
    } as SweetAlertResult));
    spyOn(TestBed.inject(Router), 'navigateByUrl').and.returnValue(Promise.resolve(true));
    const fixture = TestBed.createComponent(InventoryFormPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.addBagLine();
    page.bagLines[0].quantity = 4;

    page.submit();

    expect(apiService.createInventory).toHaveBeenCalledWith(jasmine.objectContaining({
      bagLines: [{ bagId: 5, quantity: 4 }],
      rollLines: [],
      supplyLines: []
    }));
  });

  it('does not allow saving a bag line when its catalog item is missing', () => {
    const fixture = TestBed.createComponent(InventoryFormPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.originalBagIds.add(99);
    page.bagLines = [{ bagId: 99, quantity: 1 }];

    page.submit();

    expect(page.statusMessage).toContain('Revisa las bolsas');
    expect(apiService.createInventory).not.toHaveBeenCalled();
  });

  it('does not submit a bag package quantity above the database integer limit', () => {
    const fixture = TestBed.createComponent(InventoryFormPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.bagLines = [{ bagId: 5, quantity: 2147483648 }];

    page.submit();

    expect(page.statusMessage).toContain('cantidad entera');
    expect(apiService.createInventory).not.toHaveBeenCalled();
  });
});
