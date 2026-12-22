import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';
import { environment } from '../../../environments/environment';

interface NavLink {
  label: string;
  route: string;
  exact: boolean;
  icon: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  @Output() collapseChange = new EventEmitter<boolean>();

  isMenuOpen = false;
  isHelpOpen = false;
  isMoreOpen = false;
  isCollapsed = false;
  globalSearch = '';

  readonly environmentMode = environment.useMockData ? 'Modo prueba' : 'API';
  readonly operationLinks: NavLink[] = [
    { label: 'Dashboard', route: '/dashboard', exact: true, icon: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z' },
    { label: 'Entradas', route: '/entradas', exact: false, icon: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5' },
    { label: 'Inventario', route: '/inventario', exact: false, icon: 'M4 19V5m0 14h16M8 16v-5m5 5V7m5 9v-3' }
  ];
  readonly managementLinks: NavLink[] = [
    { label: 'Catálogos', route: '/catalogos', exact: true, icon: 'M4 5h16v14H4zM8 9h8M8 13h8' },
    { label: 'Informes', route: '/informes', exact: true, icon: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5' }
  ];
  readonly mobileLinks: NavLink[] = this.operationLinks;

  private readonly titles: Record<string, string> = {
    dashboard: 'Dashboard',
    entradas: 'Entradas',
    inventario: 'Inventario',
    catalogos: 'Catálogos',
    informes: 'Informes',
    usuarios: 'Usuarios'
  };

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
    readonly themeService: ThemeService
  ) {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) this.isMoreOpen = false;
    });
  }

  get displayName(): string {
    const user = this.authService.getCurrentUser();
    return user ? `${user.firstName} ${user.lastName}`.trim() || user.username : '';
  }

  get currentUsername(): string {
    return this.authService.getCurrentUser()?.username ?? '';
  }

  get activeTitle(): string {
    const segment = this.router.url.split('?')[0].split('/').filter(Boolean)[0] ?? 'dashboard';
    return this.titles[segment] ?? 'Bitácora';
  }

  get breadcrumb(): string {
    return this.activeTitle === 'Dashboard' ? 'Operación' : 'Bitácora';
  }

  toggleCollapsed(): void {
    this.isCollapsed = !this.isCollapsed;
    this.collapseChange.emit(this.isCollapsed);
  }

  runGlobalSearch(): void {
    const query = this.globalSearch.trim();
    if (!query) return;
    void this.router.navigate(['/entradas'], { queryParams: { q: query } });
  }

  openMobileSearch(): void {
    void this.router.navigate(['/entradas'], { queryParams: { focusSearch: '1' } });
  }

  openMobileFilters(): void {
    void this.router.navigate(['/dashboard'], { queryParams: { openFilters: '1' } });
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  closeMenu(): void {
    this.isMenuOpen = false;
  }

  toggleHelp(): void {
    this.closeMenu();
    this.isHelpOpen = !this.isHelpOpen;
  }

  toggleTheme(): void {
    this.themeService.toggle();
  }

  closeHelp(): void {
    this.isHelpOpen = false;
  }

  @HostListener('document:keydown.escape')
  closeOverlays(): void {
    this.closeMenu();
    this.closeHelp();
    this.isMoreOpen = false;
  }

  logout(): void {
    this.closeMenu();
    this.authService.clearSession();
    void this.router.navigateByUrl('/login');
  }
}
