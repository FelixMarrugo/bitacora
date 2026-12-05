import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import {
  CategoriaRolloInventario,
  CATEGORIAS_ROLLO_INVENTARIO,
  BolsaInventario,
  InsumoInventario,
  Inventario,
  InventarioRequest,
  LineaBolsaInventario,
  LineaInsumoInventario,
  LineaRolloInventario,
  RolloInventario
} from '../../models/inventario.model';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-inventory-form',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, RouterLink],
  templateUrl: './inventory-form.page.html'
})
export class InventoryFormPage implements OnInit {
  inventoryId: number | null = null;
  fecha = this.today();
  readonly rollCategories = CATEGORIAS_ROLLO_INVENTARIO;
  rolls: RolloInventario[] = [];
  supplies: InsumoInventario[] = [];
  bags: BolsaInventario[] = [];
  rollLines: LineaRolloInventario[] = [];
  supplyLines: LineaInsumoInventario[] = [];
  bagLines: LineaBolsaInventario[] = [];
  originalRollIds = new Set<number>();
  originalSupplyIds = new Set<number>();
  originalBagIds = new Set<number>();
  isLoading = true;
  isSubmitting = false;
  statusMessage = '';

  constructor(
    private readonly apiService: ApiService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.inventoryId = id ? Number(id) : null;

    if (this.inventoryId) {
      forkJoin({
        rolls: this.apiService.getInventoryRolls(false),
        supplies: this.apiService.getInventorySupplies(false),
        bags: this.apiService.getInventoryBags(false),
        inventory: this.apiService.getInventory(this.inventoryId)
      }).subscribe({
        next: ({ rolls, supplies, bags, inventory }) => {
          this.setCatalogs(rolls, supplies, bags);
          this.setInventory(inventory);
          this.isLoading = false;
        },
        error: (error: HttpErrorResponse) => this.failLoading(error)
      });
      return;
    }

    forkJoin({
      rolls: this.apiService.getInventoryRolls(),
      supplies: this.apiService.getInventorySupplies(),
      bags: this.apiService.getInventoryBags()
    }).subscribe({
      next: ({ rolls, supplies, bags }) => {
        this.setCatalogs(rolls, supplies, bags);
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => this.failLoading(error)
    });
  }

  get totalRollKg(): number {
    return this.rollLines.reduce((total, line) => total + this.lineTotalKg(line), 0);
  }

  get totalBagPackages(): number {
    return this.bagLines.reduce((total, line) => total + Number(line.quantity || 0), 0);
  }

  get totalBagUnits(): number {
    return this.bagLines.reduce((total, line) => total + this.bagLineUnits(line), 0);
  }

  get hasActiveBags(): boolean {
    return this.bags.some((bag) => bag.activo);
  }

  addRollLine(category: CategoriaRolloInventario): void {
    const roll = this.rolls.find((item) => item.activo && item.category === category);
    if (!roll) {
      this.statusMessage = `Agrega o activa un producto de ${category} en Catálogos antes de continuar.`;
      return;
    }
    this.rollLines.push({
      rollId: roll.id,
      rollCategory: category,
      weightKg: 0,
      quantity: 1
    });
    this.statusMessage = '';
  }

  rollLinesFor(category: CategoriaRolloInventario): LineaRolloInventario[] {
    return this.rollLines.filter((line) => this.categoryForLine(line) === category);
  }

  hasActiveRolls(category: CategoriaRolloInventario): boolean {
    return this.rolls.some((roll) => roll.activo && roll.category === category);
  }

  totalRollKgFor(category: CategoriaRolloInventario): number {
    return this.rollLinesFor(category).reduce((total, line) => total + this.lineTotalKg(line), 0);
  }

  removeRollLine(line: LineaRolloInventario): void {
    const index = this.rollLines.indexOf(line);
    if (index >= 0) {
      this.rollLines.splice(index, 1);
    }
  }

  addSupplyLine(): void {
    const supply = this.supplies.find((item) => item.activo);
    if (!supply) {
      this.statusMessage = 'Agrega o activa un insumo en Catálogos antes de continuar.';
      return;
    }
    this.supplyLines.push({ supplyId: supply.id, quantity: 1 });
    this.statusMessage = '';
  }

  addBagLine(): void {
    const bag = this.bags.find((item) => item.activo);
    if (!bag) {
      this.statusMessage = 'Agrega o activa una bolsa en Catálogos antes de continuar.';
      return;
    }
    this.bagLines.push({ bagId: bag.id, cantidadPorPaquete: bag.cantidadPorPaquete, quantity: 1 });
    this.statusMessage = '';
  }

  bagOptionsFor(line: LineaBolsaInventario): BolsaInventario[] {
    const options = this.bags.filter((item) => item.activo || item.id === line.bagId);
    if (!options.some((item) => item.id === line.bagId)) {
      options.push({
        id: line.bagId,
        nombre: line.bagName ?? `Bolsa ${line.bagId}`,
        cantidadPorPaquete: line.cantidadPorPaquete ?? 0,
        activo: false
      });
    }
    return options;
  }

  bagLabel(bag: BolsaInventario): string {
    return `${bag.nombre} (${bag.cantidadPorPaquete} unidades/paquete)${bag.activo ? '' : ' (inactiva)'}`;
  }

  onBagSelectionChange(line: LineaBolsaInventario): void {
    const bag = this.bags.find((item) => item.id === Number(line.bagId));
    if (bag) {
      line.bagName = bag.nombre;
      line.cantidadPorPaquete = bag.cantidadPorPaquete;
    }
  }

  bagLineUnits(line: LineaBolsaInventario): number {
    const countPerPackage = line.cantidadPorPaquete ??
      this.bags.find((bag) => bag.id === Number(line.bagId))?.cantidadPorPaquete ??
      0;
    return Number(line.quantity || 0) * countPerPackage;
  }

  removeBagLine(line: LineaBolsaInventario): void {
    const index = this.bagLines.indexOf(line);
    if (index >= 0) {
      this.bagLines.splice(index, 1);
    }
  }

  removeSupplyLine(index: number): void {
    this.supplyLines.splice(index, 1);
  }

  rollOptionsFor(
    line: LineaRolloInventario,
    category: CategoriaRolloInventario
  ): RolloInventario[] {
    return this.rolls.filter((item) =>
      (item.activo && item.category === category) || item.id === line.rollId
    );
  }

  rollLabel(roll: RolloInventario): string {
    const widthSuffix = ` - Rollo ${roll.anchoCm} cm`;
    const name = roll.nombre.endsWith(widthSuffix)
      ? roll.nombre
      : `${roll.nombre} ${roll.anchoCm} cm`;
    return `${name}${roll.activo ? '' : ' (inactivo)'}`;
  }

  onRollSelectionChange(line: LineaRolloInventario): void {
    const roll = this.rolls.find((item) => item.id === Number(line.rollId));
    if (roll) {
      line.rollCategory = roll.category;
    }
  }

  supplyOptionsFor(line: LineaInsumoInventario): InsumoInventario[] {
    return this.supplies.filter((item) => item.activo || item.id === line.supplyId);
  }

  lineTotalKg(line: LineaRolloInventario): number {
    return Number(line.weightKg || 0) * Number(line.quantity || 0);
  }

  submit(): void {
    this.statusMessage = '';
    if (!this.fecha) {
      this.statusMessage = 'Selecciona la fecha del inventario.';
      return;
    }
    if (this.rollLines.length === 0 && this.supplyLines.length === 0 && this.bagLines.length === 0) {
      this.statusMessage = 'Agrega al menos un rollo, una bolsa o un insumo.';
      return;
    }
    if (this.rollLines.some((line) =>
      !this.isSelectableRoll(line.rollId) ||
      !this.isPositiveDecimal(line.weightKg) ||
      !Number.isInteger(Number(line.quantity)) ||
      Number(line.quantity) <= 0 ||
      Number(line.quantity) > 2147483647
    )) {
      this.statusMessage = 'Revisa los rollos: selecciona un tipo, ingresa peso positivo con hasta 3 decimales y una cantidad entera entre 1 y 2.147.483.647.';
      return;
    }
    if (this.supplyLines.some((line) =>
      !this.isSelectableSupply(line.supplyId) ||
      !this.isPositiveDecimal(line.quantity)
    )) {
      this.statusMessage = 'Revisa los insumos: selecciona un insumo e ingresa una cantidad positiva con hasta 3 decimales.';
      return;
    }
    if (this.bagLines.some((line) =>
      !this.isSelectableBag(line.bagId) ||
      !Number.isInteger(Number(line.quantity)) ||
      Number(line.quantity) <= 0 ||
      Number(line.quantity) > 2147483647
    )) {
      this.statusMessage = 'Revisa las bolsas: selecciona una bolsa e ingresa una cantidad entera de paquetes mayor que cero.';
      return;
    }

    const payload: InventarioRequest = {
      fecha: this.fecha,
      rollLines: this.rollLines.map(({ rollId, weightKg, quantity }) => ({
        rollId,
        weightKg: Number(weightKg),
        quantity: Number(quantity)
      })),
      supplyLines: this.supplyLines.map(({ supplyId, quantity }) => ({
        supplyId,
        quantity: Number(quantity)
      })),
      bagLines: this.bagLines.map(({ bagId, quantity }) => ({
        bagId,
        quantity: Number(quantity)
      }))
    };

    this.isSubmitting = true;
    const inventoryId = this.inventoryId;
    const isEditing = inventoryId !== null;
    const request = inventoryId !== null
      ? this.apiService.updateInventory(inventoryId, payload)
      : this.apiService.createInventory(payload);
    void Swal.fire({
      title: isEditing ? 'Actualizando inventario' : 'Guardando inventario',
      text: isEditing ? 'Estamos aplicando los cambios.' : 'Estamos guardando el nuevo conteo.',
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading()
    });
    request.subscribe({
      next: () => {
        this.isSubmitting = false;
        void Swal.fire({
          icon: 'success',
          title: isEditing ? 'Inventario actualizado' : 'Inventario guardado',
          text: isEditing
            ? 'Los cambios del inventario se actualizaron correctamente.'
            : 'El nuevo inventario se guardó correctamente.',
          timer: 1600,
          timerProgressBar: true,
          showConfirmButton: false
        }).then(() => this.router.navigateByUrl('/inventario'));
      },
      error: (error: HttpErrorResponse) => {
        this.isSubmitting = false;
        this.statusMessage = this.errorMessage(error);
        void Swal.fire({
          icon: 'error',
          title: isEditing ? 'No se pudo actualizar' : 'No se pudo guardar',
          text: this.statusMessage,
          confirmButtonText: 'Entendido'
        });
      }
    });
  }

  private setCatalogs(
    rolls: RolloInventario[],
    supplies: InsumoInventario[],
    bags: BolsaInventario[]
  ): void {
    this.rolls = rolls;
    this.supplies = supplies;
    this.bags = bags;
  }

  private setInventory(inventory: Inventario): void {
    this.fecha = inventory.fecha.slice(0, 10);
    this.rollLines = inventory.rollLines.map((line) => ({
      id: line.id,
      rollId: line.rollId,
      rollCategory: line.rollCategory ?? this.rolls.find((roll) => roll.id === line.rollId)?.category,
      weightKg: Number(line.weightKg),
      quantity: line.quantity
    }));
    this.supplyLines = inventory.supplyLines.map((line) => ({
      supplyId: line.supplyId,
      quantity: Number(line.quantity)
    }));
    this.bagLines = inventory.bagLines.map((line) => ({
      id: line.id,
      bagId: line.bagId,
      bagName: line.bagName,
      cantidadPorPaquete: line.cantidadPorPaquete,
      quantity: line.quantity,
      legacyRollWeightKg: line.legacyRollWeightKg
    }));
    this.originalRollIds = new Set(this.rollLines.map((line) => line.rollId));
    this.originalSupplyIds = new Set(this.supplyLines.map((line) => line.supplyId));
    this.originalBagIds = new Set(this.bagLines.map((line) => line.bagId));
  }

  private categoryForLine(line: LineaRolloInventario): CategoriaRolloInventario {
    return line.rollCategory ??
      this.rolls.find((roll) => roll.id === line.rollId)?.category ??
      CategoriaRolloInventario.PAN_MASA;
  }

  private isSelectableRoll(id: number): boolean {
    const roll = this.rolls.find((item) => item.id === Number(id));
    return !!roll && (roll.activo || this.originalRollIds.has(roll.id));
  }

  private isSelectableSupply(id: number): boolean {
    const supply = this.supplies.find((item) => item.id === Number(id));
    return !!supply && (supply.activo || this.originalSupplyIds.has(supply.id));
  }

  private isSelectableBag(id: number): boolean {
    const bag = this.bags.find((item) => item.id === Number(id));
    return !!bag && (bag.activo || this.originalBagIds.has(bag.id));
  }

  private isPositiveDecimal(value: number): boolean {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) &&
      numericValue > 0 &&
      numericValue <= 999999999.999 &&
      Number(numericValue.toFixed(3)) === numericValue;
  }

  private failLoading(error: HttpErrorResponse): void {
    this.statusMessage = this.errorMessage(error);
    this.isLoading = false;
  }

  private errorMessage(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (Array.isArray(message)) {
      return message.join(' ');
    }
    return typeof message === 'string' ? message : 'No se pudo completar la operación del inventario.';
  }

  private today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }
}
