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
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-inventory-form',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, RouterLink],
  templateUrl: './inventory-form.page.html'
})
export class InventoryFormPage implements OnInit {
  readonly steps = ['Datos', 'Rollos', 'Bolsas', 'Insumos', 'Revisar'];
  currentStep = 0;
  activeRollCategory = CategoriaRolloInventario.PAN_MASA;
  rollSearch = '';
  rollDropdownOpen = false;
  activeRollIndex = -1;
  bagSearch = '';
  bagDropdownOpen = false;
  activeBagIndex = -1;
  supplySearch = '';
  supplyDropdownOpen = false;
  activeSupplyIndex = -1;
  quickRollId: number | null = null;
  quickWeightKg: number | null = null;
  quickRollQuantity = 1;
  quickBagId: number | null = null;
  quickBagQuantity = 1;
  quickSupplyId: number | null = null;
  quickSupplyQuantity = 1;
  editingRollLine: LineaRolloInventario | null = null;
  editingBagLine: LineaBolsaInventario | null = null;
  editingSupplyLine: LineaInsumoInventario | null = null;
  private readonly draftKey = 'bitacora-inventory-draft';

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
    private readonly router: Router,
    private readonly authService: AuthService
  ) {}

  get responsibleName(): string {
    const user = this.authService.getCurrentUser();
    if (!user) return 'Usuario no identificado';
    return `${user.firstName} ${user.lastName}`.trim() || user.username;
  }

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

  goToStep(step: number): void {
    if (step >= 0 && step < this.steps.length) {
      this.currentStep = step;
    }
  }

  previousStep(): void {
    if (this.currentStep > 0) {
      this.currentStep--;
    }
  }

  nextStep(): void {
    if (this.currentStep === 0 && !this.fecha) {
      this.statusMessage = 'Selecciona la fecha del inventario.';
      return;
    }
    if (this.currentStep < this.steps.length - 1) {
      this.currentStep++;
      this.statusMessage = '';
    }
  }

  selectRollCategory(category: CategoriaRolloInventario): void {
    this.activeRollCategory = category;
    this.rollSearch = '';
    this.quickRollId = null;
    this.closeRollDropdown();
  }

  shortCategory(category: CategoriaRolloInventario): string {
    return category.replace('Rollos ', '');
  }

  filteredRolls(): RolloInventario[] {
    const query = this.rollSearch.trim().toLowerCase();
    return this.rolls.filter((roll) => {
      if (!roll.activo) return false;
      if (roll.category !== this.activeRollCategory) return false;
      if (!query) return true;
      return `${roll.nombre} ${roll.anchoCm} ${roll.category}`.toLowerCase().includes(query);
    });
  }

  openRollDropdown(): void {
    if (this.quickRollId) {
      const selected = this.rolls.find((roll) => roll.id === this.quickRollId);
      if (selected && this.rollSearch === this.rollLabel(selected)) {
        this.rollSearch = '';
      }
    }
    this.rollDropdownOpen = true;
    this.activeRollIndex = 0;
  }

  closeRollDropdown(): void {
    this.rollDropdownOpen = false;
    this.activeRollIndex = -1;
    if (this.quickRollId) {
      const selected = this.rolls.find((roll) => roll.id === this.quickRollId);
      if (selected) this.rollSearch = this.rollLabel(selected);
    }
  }

  onRollSearch(): void {
    this.quickRollId = null;
    this.rollDropdownOpen = true;
    this.activeRollIndex = 0;
  }

  selectQuickRoll(roll: RolloInventario): void {
    if (roll.category !== this.activeRollCategory) return;
    this.quickRollId = roll.id;
    this.rollSearch = this.rollLabel(roll);
    this.closeRollDropdown();
  }

  onRollKeydown(event: KeyboardEvent): void {
    const options = this.filteredRolls();
    if (event.key === 'Escape') {
      this.closeRollDropdown();
      return;
    }
    if (event.key === 'Enter' && this.rollDropdownOpen && options[this.activeRollIndex]) {
      event.preventDefault();
      this.selectQuickRoll(options[this.activeRollIndex]);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!options.length) return;
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      this.activeRollIndex = (this.activeRollIndex + direction + options.length) % options.length;
    }
  }

  filteredBags(): BolsaInventario[] {
    const query = this.bagSearch.trim().toLowerCase();
    return this.bags.filter((bag) => bag.activo && (!query || bag.nombre.toLowerCase().includes(query)));
  }

  openBagDropdown(): void {
    if (this.quickBagId) {
      const selected = this.bags.find((bag) => bag.id === this.quickBagId);
      if (selected && this.bagSearch === this.bagLabel(selected)) {
        this.bagSearch = '';
      }
    }
    this.bagDropdownOpen = true;
    this.activeBagIndex = 0;
  }

  closeBagDropdown(): void {
    this.bagDropdownOpen = false;
    this.activeBagIndex = -1;
    if (this.quickBagId) {
      const selected = this.bags.find((bag) => bag.id === this.quickBagId);
      if (selected) this.bagSearch = this.bagLabel(selected);
    }
  }

  onBagSearch(): void {
    this.quickBagId = null;
    this.bagDropdownOpen = true;
    this.activeBagIndex = 0;
  }

  selectQuickBag(bag: BolsaInventario): void {
    this.quickBagId = bag.id;
    this.bagSearch = this.bagLabel(bag);
    this.closeBagDropdown();
  }

  onBagKeydown(event: KeyboardEvent): void {
    const options = this.filteredBags();
    if (event.key === 'Escape') {
      this.closeBagDropdown();
      return;
    }
    if (event.key === 'Enter' && this.bagDropdownOpen && options[this.activeBagIndex]) {
      event.preventDefault();
      this.selectQuickBag(options[this.activeBagIndex]);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!options.length) return;
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      this.activeBagIndex = (this.activeBagIndex + direction + options.length) % options.length;
    }
  }

  filteredSupplies(): InsumoInventario[] {
    const query = this.supplySearch.trim().toLowerCase();
    return this.supplies.filter((supply) =>
      supply.activo && (!query || `${supply.nombre} ${supply.unidad}`.toLowerCase().includes(query))
    );
  }

  openSupplyDropdown(): void {
    if (this.quickSupplyId) {
      const selected = this.supplies.find((supply) => supply.id === this.quickSupplyId);
      if (selected && this.supplySearch === `${selected.nombre} (${selected.unidad})`) {
        this.supplySearch = '';
      }
    }
    this.supplyDropdownOpen = true;
    this.activeSupplyIndex = 0;
  }

  closeSupplyDropdown(): void {
    this.supplyDropdownOpen = false;
    this.activeSupplyIndex = -1;
    if (this.quickSupplyId) {
      const selected = this.supplies.find((supply) => supply.id === this.quickSupplyId);
      if (selected) this.supplySearch = `${selected.nombre} (${selected.unidad})`;
    }
  }

  onSupplySearch(): void {
    this.quickSupplyId = null;
    this.supplyDropdownOpen = true;
    this.activeSupplyIndex = 0;
  }

  selectQuickSupply(supply: InsumoInventario): void {
    this.quickSupplyId = supply.id;
    this.supplySearch = `${supply.nombre} (${supply.unidad})`;
    this.closeSupplyDropdown();
  }

  onSupplyKeydown(event: KeyboardEvent): void {
    const options = this.filteredSupplies();
    if (event.key === 'Escape') {
      this.closeSupplyDropdown();
      return;
    }
    if (event.key === 'Enter' && this.supplyDropdownOpen && options[this.activeSupplyIndex]) {
      event.preventDefault();
      this.selectQuickSupply(options[this.activeSupplyIndex]);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!options.length) return;
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      this.activeSupplyIndex = (this.activeSupplyIndex + direction + options.length) % options.length;
    }
  }

  quickRollTotal(): number {
    return Number((Number(this.quickWeightKg || 0) * Number(this.quickRollQuantity || 0)).toFixed(2));
  }

  quickBagUnits(): number {
    if (!this.quickBagId) return 0;
    const bag = this.bags.find((item) => item.id === this.quickBagId);
    return Number(this.quickBagQuantity || 0) * Number(bag?.cantidadPorPaquete || 0);
  }

  addQuickRoll(): void {
    const roll = this.rolls.find((item) => item.id === this.quickRollId);
    const weight = Number(this.quickWeightKg);
    const quantity = Number(this.quickRollQuantity);
    if (!roll || !Number.isFinite(weight) || weight <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
      this.statusMessage = 'Selecciona un rollo e ingresa peso positivo y cantidad entera mayor que cero.';
      return;
    }
    if (this.editingRollLine) {
      this.editingRollLine.rollId = roll.id;
      this.editingRollLine.rollCategory = roll.category;
      this.editingRollLine.rollName = this.rollLabel(roll);
      this.editingRollLine.weightKg = weight;
      this.editingRollLine.quantity = quantity;
      this.editingRollLine = null;
      void Swal.fire({ icon: 'info', title: 'Actualizando', timer: 900, showConfirmButton: false });
    } else {
      this.rollLines.push({
        rollId: roll.id,
        rollCategory: roll.category,
        rollName: this.rollLabel(roll),
        weightKg: weight,
        quantity
      });
      void Swal.fire({ icon: 'success', title: 'Agregado', timer: 900, showConfirmButton: false });
    }
    this.resetQuickRoll();
    this.statusMessage = '';
    this.saveDraft();
  }

  editQuickRoll(line: LineaRolloInventario): void {
    this.editingRollLine = line;
    this.activeRollCategory = this.categoryForLine(line);
    this.quickRollId = line.rollId;
    this.quickWeightKg = Number(line.weightKg);
    this.quickRollQuantity = Number(line.quantity);
    this.rollSearch = this.rollName(line);
    this.scrollToEntryForm('roll-entry-form');
  }

  cancelQuickRollEdit(): void {
    this.editingRollLine = null;
    this.resetQuickRoll();
  }

  private resetQuickRoll(): void {
    this.quickRollId = null;
    this.quickWeightKg = null;
    this.quickRollQuantity = 1;
  }

  addQuickBag(): void {
    const bag = this.bags.find((item) => item.id === this.quickBagId);
    const quantity = Number(this.quickBagQuantity);
    if (!bag || !Number.isInteger(quantity) || quantity <= 0) {
      this.statusMessage = 'Selecciona una bolsa e ingresa una cantidad entera de paquetes mayor que cero.';
      return;
    }
    if (this.editingBagLine) {
      this.editingBagLine.bagId = bag.id;
      this.editingBagLine.bagName = bag.nombre;
      this.editingBagLine.cantidadPorPaquete = bag.cantidadPorPaquete;
      this.editingBagLine.quantity = quantity;
      this.editingBagLine = null;
      void Swal.fire({ icon: 'info', title: 'Actualizando', timer: 900, showConfirmButton: false });
    } else {
      this.bagLines.push({
        bagId: bag.id,
        bagName: bag.nombre,
        cantidadPorPaquete: bag.cantidadPorPaquete,
        quantity
      });
      void Swal.fire({ icon: 'success', title: 'Agregado', timer: 900, showConfirmButton: false });
    }
    this.quickBagId = null;
    this.quickBagQuantity = 1;
    this.statusMessage = '';
    this.saveDraft();
  }

  editQuickBag(line: LineaBolsaInventario): void {
    this.editingBagLine = line;
    this.quickBagId = line.bagId;
    this.quickBagQuantity = Number(line.quantity);
    this.bagSearch = this.bagName(line.bagId);
    const bag = this.bags.find((item) => item.id === line.bagId);
    if (bag) this.bagSearch = this.bagLabel(bag);
    this.scrollToEntryForm('bag-entry-form');
  }

  cancelQuickBagEdit(): void {
    this.editingBagLine = null;
    this.quickBagId = null;
    this.quickBagQuantity = 1;
  }

  addQuickSupply(): void {
    const supply = this.supplies.find((item) => item.id === this.quickSupplyId);
    const quantity = Number(this.quickSupplyQuantity);
    if (!supply || !Number.isFinite(quantity) || quantity <= 0) {
      this.statusMessage = 'Selecciona un insumo e ingresa una cantidad mayor que cero.';
      return;
    }
    if (this.editingSupplyLine) {
      this.editingSupplyLine.supplyId = supply.id;
      this.editingSupplyLine.supplyName = supply.nombre;
      this.editingSupplyLine.unit = supply.unidad;
      this.editingSupplyLine.quantity = quantity;
      this.editingSupplyLine = null;
      void Swal.fire({ icon: 'info', title: 'Actualizando', timer: 900, showConfirmButton: false });
    } else {
      this.supplyLines.push({ supplyId: supply.id, supplyName: supply.nombre, unit: supply.unidad, quantity });
      void Swal.fire({ icon: 'success', title: 'Agregado', timer: 900, showConfirmButton: false });
    }
    this.quickSupplyId = null;
    this.quickSupplyQuantity = 1;
    this.statusMessage = '';
    this.saveDraft();
  }

  editQuickSupply(line: LineaInsumoInventario): void {
    this.editingSupplyLine = line;
    this.quickSupplyId = line.supplyId;
    this.quickSupplyQuantity = Number(line.quantity);
    const supply = this.supplies.find((item) => item.id === line.supplyId);
    this.supplySearch = supply ? `${supply.nombre} (${supply.unidad})` : this.supplyName(line.supplyId);
    this.scrollToEntryForm('supply-entry-form');
  }

  cancelQuickSupplyEdit(): void {
    this.editingSupplyLine = null;
    this.quickSupplyId = null;
    this.quickSupplyQuantity = 1;
  }

  private scrollToEntryForm(elementId: string): void {
    setTimeout(() => {
      const form = document.getElementById(elementId);
      form?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (elementId === 'roll-entry-form') {
        document.getElementById('roll-weight')?.focus({ preventScroll: true });
      } else {
        form?.querySelector<HTMLElement>('select, input')?.focus({ preventScroll: true });
      }
    });
  }

  rollName(line: LineaRolloInventario): string {
    const roll = this.rolls.find((item) => item.id === line.rollId);
    return line.rollName || (roll ? this.rollLabel(roll) : `Rollo ${line.rollId}`);
  }

  bagName(id: number): string {
    return this.bags.find((bag) => bag.id === id)?.nombre || `Bolsa ${id}`;
  }

  supplyName(id: number): string {
    return this.supplies.find((supply) => supply.id === id)?.nombre || `Insumo ${id}`;
  }

  supplyUnit(id: number): string {
    return this.supplies.find((supply) => supply.id === id)?.unidad || '';
  }

  bagUnitsPerPackage(line: LineaBolsaInventario): number {
    return line.cantidadPorPaquete ??
      this.bags.find((bag) => bag.id === line.bagId)?.cantidadPorPaquete ??
      0;
  }

  saveDraft(): void {
    if (this.inventoryId !== null) return;
    try {
      localStorage.setItem(this.draftKey, JSON.stringify({
        fecha: this.fecha,
        rollLines: this.rollLines,
        bagLines: this.bagLines,
        supplyLines: this.supplyLines
      }));
    } catch {
      // Private browsing or storage restrictions should not block the count.
    }
  }

  clearDraft(): void {
    try {
      localStorage.removeItem(this.draftKey);
    } catch {
      // Storage may be unavailable.
    }
  }

  get totalRollKg(): number {
    return Number(this.rollLines.reduce((total, line) => total + this.lineTotalKg(line), 0).toFixed(2));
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
    return Number(this.rollLinesFor(category).reduce((total, line) => total + this.lineTotalKg(line), 0).toFixed(2));
  }

  removeRollLine(line: LineaRolloInventario): void {
    const index = this.rollLines.indexOf(line);
    if (index >= 0) {
      this.rollLines.splice(index, 1);
      this.saveDraft();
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
      this.saveDraft();
    }
  }

  removeSupplyLine(index: number): void {
    this.supplyLines.splice(index, 1);
    this.saveDraft();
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
        this.clearDraft();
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
    if (this.inventoryId === null) {
      this.restoreDraft();
    }
  }

  private restoreDraft(): void {
    try {
      const rawDraft = localStorage.getItem(this.draftKey);
      if (!rawDraft) return;
      const draft = JSON.parse(rawDraft) as {
        fecha?: string;
        rollLines?: LineaRolloInventario[];
        bagLines?: LineaBolsaInventario[];
        supplyLines?: LineaInsumoInventario[];
      };
      if (draft.fecha) this.fecha = draft.fecha;
      if (Array.isArray(draft.rollLines)) this.rollLines = draft.rollLines;
      if (Array.isArray(draft.bagLines)) this.bagLines = draft.bagLines;
      if (Array.isArray(draft.supplyLines)) this.supplyLines = draft.supplyLines;
    } catch {
      this.clearDraft();
    }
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
