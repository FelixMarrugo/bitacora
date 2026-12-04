import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let loginRequestCount: number;

  beforeEach(async () => {
    loginRequestCount = 0;
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            login: () => {
              loginRequestCount += 1;
              return { subscribe: () => undefined };
            },
            saveSession: () => undefined
          }
        }
      ]
    }).compileComponents();
  });

  it('starts with blank username and password fields', () => {
    const fixture = TestBed.createComponent(LoginPage);
    const page = fixture.componentInstance;

    expect(page.username).toBe('');
    expect(page.password).toBe('');
  });

  it('clears credentials when the login page is entered or left', () => {
    const fixture = TestBed.createComponent(LoginPage);
    const page = fixture.componentInstance;
    page.username = 'operador';
    page.password = 'secreto';
    page.errorMessage = 'Error de acceso';

    page.ionViewWillLeave();

    expect(page.username).toBe('');
    expect(page.password).toBe('');
    expect(page.errorMessage).toBe('');

    page.username = 'otro usuario';
    page.password = 'otra clave';
    page.ionViewWillEnter();

    expect(page.username).toBe('');
    expect(page.password).toBe('');
  });

  it('asks for a username instead of sending an empty login request', () => {
    const fixture = TestBed.createComponent(LoginPage);
    const page = fixture.componentInstance;

    page.login();

    expect(page.errorMessage).toBe('Ingresa tu usuario para continuar.');
    expect(loginRequestCount).toBe(0);
  });

  it('asks for a password before sending the login request', () => {
    const fixture = TestBed.createComponent(LoginPage);
    const page = fixture.componentInstance;
    page.username = 'operador';

    page.login();

    expect(page.errorMessage).toBe('Ingresa tu contraseña para continuar.');
    expect(loginRequestCount).toBe(0);
  });
});
