import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import Swal from 'sweetalert2';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule],
  templateUrl: './login.page.html'
})
export class LoginPage {
  username = '';
  password = '';
  isLoading = false;
  errorMessage = '';

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

  ionViewWillEnter(): void {
    this.clearCredentials();
  }

  ionViewWillLeave(): void {
    this.clearCredentials();
  }

  login(): void {
    this.errorMessage = '';
    if (!this.username.trim()) {
      this.errorMessage = 'Ingresa tu usuario para continuar.';
      return;
    }
    if (!this.password) {
      this.errorMessage = 'Ingresa tu contraseña para continuar.';
      return;
    }

    this.isLoading = true;

    this.authService.login({ username: this.username, password: this.password }).subscribe({
      next: ({ access_token, user }) => {
        this.clearCredentials();
        this.authService.saveSession(access_token, user);
        const username = user.username;
        void Swal.fire({
          icon: 'success',
          title: `¡Bienvenido, ${username}!`,
          text: 'Has iniciado sesión correctamente.',
          timer: 1500,
          timerProgressBar: true,
          showConfirmButton: false
        }).then(() => this.router.navigateByUrl('/dashboard'));
      },
      error: () => {
        this.errorMessage = 'Credenciales inválidas. Intenta de nuevo.';
        this.isLoading = false;
        void Swal.fire({
          icon: 'error',
          title: 'No se pudo iniciar sesión',
          text: this.errorMessage,
          confirmButtonText: 'Entendido'
        });
      },
      complete: () => {
        this.isLoading = false;
      }
    });
  }

  private clearCredentials(): void {
    this.username = '';
    this.password = '';
    this.errorMessage = '';
  }
}
