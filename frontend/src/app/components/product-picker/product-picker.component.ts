import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CatalogoItem, catalogProductLabel } from '../../models/entrada.model';
import { filterProductsByName } from '../../utils/product-search';

@Component({
  selector: 'app-product-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-picker.component.html'
})
export class ProductPickerComponent implements OnChanges {
  @Input({ required: true }) inputId!: string;
  @Input() products: CatalogoItem[] = [];
  @Input() selectedProduct = '';
  @Input() excludedProducts: string[] = [];
  @Input() allowInactiveSelected = false;
  @Input() disabled = false;
  @Output() selectedProductChange = new EventEmitter<string>();

  search = '';
  dropdownOpen = false;
  activeIndex = -1;

  get filteredProducts(): CatalogoItem[] {
    return filterProductsByName(this.products, this.search);
  }

  get optionsId(): string {
    return `${this.inputId}-options`;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedProduct'] && !this.dropdownOpen) {
      this.search = this.selectedProduct;
    }
  }

  productLabel(product: CatalogoItem): string {
    return catalogProductLabel(product);
  }

  trackByProductId(_index: number, product: CatalogoItem): number {
    return product.id;
  }

  isSelectable(product: CatalogoItem): boolean {
    const label = this.productLabel(product);
    const activeOrCurrent = product.activo ||
      (this.allowInactiveSelected && label === this.selectedProduct);
    return activeOrCurrent && !this.excludedProducts.includes(label);
  }

  selectProduct(product: CatalogoItem): void {
    if (!this.isSelectable(product)) {
      return;
    }

    const label = this.productLabel(product);
    this.search = label;
    this.selectedProduct = label;
    this.selectedProductChange.emit(label);
    this.closeDropdown();
  }

  onSearch(): void {
    if (this.search !== this.selectedProduct) {
      this.selectedProductChange.emit('');
    }
    this.dropdownOpen = true;
    this.setFirstSelectable();
  }

  openDropdown(): void {
    if (this.selectedProduct && this.search === this.selectedProduct) {
      this.search = '';
    }
    this.dropdownOpen = true;
    this.setFirstSelectable();
  }

  closeDropdown(): void {
    this.dropdownOpen = false;
    this.activeIndex = -1;
    if (this.selectedProduct) {
      this.search = this.selectedProduct;
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.dropdownOpen) {
      event.preventDefault();
      this.closeDropdown();
      return;
    }

    if (event.key === 'Enter' && this.dropdownOpen) {
      event.preventDefault();
      const product = this.filteredProducts[this.activeIndex];
      if (product && this.isSelectable(product)) {
        this.selectProduct(product);
      }
      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }

    event.preventDefault();
    if (!this.dropdownOpen) {
      this.openDropdown();
      return;
    }

    const selectableIndexes = this.filteredProducts
      .map((product, index) => this.isSelectable(product) ? index : -1)
      .filter((index) => index >= 0);
    if (selectableIndexes.length === 0) {
      this.activeIndex = -1;
      return;
    }

    const currentIndex = selectableIndexes.indexOf(this.activeIndex);
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = currentIndex < 0
      ? (direction > 0 ? 0 : selectableIndexes.length - 1)
      : (currentIndex + direction + selectableIndexes.length) % selectableIndexes.length;
    this.activeIndex = selectableIndexes[nextIndex];
  }

  private setFirstSelectable(): void {
    this.activeIndex = this.filteredProducts.findIndex((product) => this.isSelectable(product));
  }
}
