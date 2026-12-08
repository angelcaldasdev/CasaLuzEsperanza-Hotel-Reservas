import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

export interface Sesion {
  token: string;
  nombreCompleto: string;
  correo: string;
}

export interface DatosRegistro {
  nombreCompleto: string;
  correo: string;
  clave: string;
}

export interface DatosLogin {
  correo: string;
  clave: string;
}

const CLAVE_ALMACEN = 'luz_sesion';

/** Maneja la cuenta del usuario: registro, inicio y cierre de sesión. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly urlBase =
    window.location.hostname === 'localhost'
      ? 'http://localhost:8080/api/auth'
      : 'https://luzhotel.onrender.com/api/auth';

  private readonly sesion = signal<Sesion | null>(this.leerSesion());

  /** Datos del usuario con sesión iniciada (o null). */
  readonly usuario = computed(() => this.sesion());

  constructor() {
    this.validarSesion();
  }

  registrar(datos: DatosRegistro): Observable<Sesion> {
    return this.http.post<Sesion>(`${this.urlBase}/registro`, datos).pipe(tap((s) => this.guardar(s)));
  }

  iniciarSesion(datos: DatosLogin): Observable<Sesion> {
    return this.http.post<Sesion>(`${this.urlBase}/login`, datos).pipe(tap((s) => this.guardar(s)));
  }

  cerrarSesion(): void {
    const actual = this.sesion();
    this.limpiar();
    if (actual) {
      this.http
        .post<void>(`${this.urlBase}/logout`, null, { headers: { Authorization: `Bearer ${actual.token}` } })
        .subscribe({ error: () => undefined });
    }
  }

  /** Confirma en segundo plano que la sesión guardada sigue vigente. */
  private validarSesion(): void {
    const actual = this.sesion();
    if (!actual) {
      return;
    }
    this.http.get(`${this.urlBase}/me`, { headers: { Authorization: `Bearer ${actual.token}` } }).subscribe({
      error: (err) => {
        if (err?.status === 401) {
          this.limpiar();
        }
      }
    });
  }

  private guardar(sesion: Sesion): void {
    this.sesion.set(sesion);
    try {
      localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(sesion));
    } catch {
      // Sin almacenamiento: la sesión dura mientras la pestaña esté abierta
    }
  }

  private limpiar(): void {
    this.sesion.set(null);
    try {
      localStorage.removeItem(CLAVE_ALMACEN);
    } catch {
      // Sin almacenamiento disponible
    }
  }

  private leerSesion(): Sesion | null {
    try {
      const guardada = localStorage.getItem(CLAVE_ALMACEN);
      return guardada ? (JSON.parse(guardada) as Sesion) : null;
    } catch {
      return null;
    }
  }
}