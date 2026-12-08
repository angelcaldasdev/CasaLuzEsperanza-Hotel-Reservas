import { DecimalPipe } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Observable, retry } from 'rxjs';
import { Habitacion } from './models/habitacion.model';
import { HuespedPayload, ReservaPayload } from './models/reserva.model';
import { AuthService } from './services/auth.service';
import { HotelService } from './services/hotel.service';

/** Datos que se muestran en la ventana "Reserva confirmada". */
interface ReservaConfirmada {
  codigo: string | null;
  numero: Habitacion['numero'];
  tipo: string;
  entrada: string;
  salida: string;
  noches: number;
  total: number;
}

// Utilidades de fechas (formato yyyy-MM-dd en hora local, sin desfase de zona horaria)
const aTexto = (f: Date) =>
  `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
const sumarDias = (f: Date, dias: number) => {
  const copia = new Date(f);
  copia.setDate(copia.getDate() + dias);
  return copia;
};
const aFecha = (texto: string) => (texto ? new Date(`${texto}T00:00:00`) : null);

// Si Render está dormido, reintenta 3 veces cada 4 segundos antes de mostrar error
const REINTENTOS = { count: 3, delay: 4000 };

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DecimalPipe, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
  // Sin encapsulación: así :root, * y body de app.css sí se aplican a toda la página
  encapsulation: ViewEncapsulation.None
})
export class App implements OnInit, OnDestroy {
  private readonly hotelService = inject(HotelService);
  private readonly titleService = inject(Title);
  readonly auth = inject(AuthService);
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  // Estado de la pantalla
  readonly catalogo = signal<Habitacion[]>([]); // todas las habitaciones
  readonly habitaciones = signal<Habitacion[]>([]); // lo que se muestra (catálogo o búsqueda)
  readonly enBusqueda = signal(false);
  readonly cargando = signal(true);
  readonly despertando = signal(false); // true si el servidor tarda en responder
  readonly servidorListo = signal(false); // true cuando el servidor ya respondió
  readonly desdeCache = signal(false); // true si se muestran habitaciones guardadas en el navegador
  readonly error = signal<string | null>(null);
  readonly headerSolido = signal(false);
  readonly filtroTipo = signal('Todas');

  // Búsqueda
  readonly hoy = aTexto(new Date());
  readonly fechaEntrada = signal(this.hoy);
  readonly fechaSalida = signal(aTexto(sumarDias(new Date(), 2)));
  readonly cantidadPersonas = signal(2);

  // Reserva
  readonly habitacionSeleccionada = signal<Habitacion | null>(null);
  readonly reservando = signal(false);
  readonly errorReserva = signal<string | null>(null);
  readonly confirmada = signal<ReservaConfirmada | null>(null);

  // Inicio de sesión
  readonly modoAuth = signal<'entrar' | 'registro' | null>(null);
  readonly errorAuth = signal<string | null>(null);
  readonly enviandoAuth = signal(false);
  authNombre = '';
  authCorreo = '';
  authClave = '';
  readonly primerNombre = computed(() => (this.auth.usuario()?.nombreCompleto ?? '').split(' ')[0]);

  huespedNombre = '';
  huespedApellido = '';
  huespedDocumento = '';
  huespedEmail = '';
  huespedTelefono = '';

  readonly iconosPersonas: Record<string, number[]> = {
    Simple: [1],
    Doble: [1, 2],
    Familiar: [1, 2, 3, 4],
    Suite: [1, 2, 3]
  };

  readonly noches = computed(() => {
    const entrada = aFecha(this.fechaEntrada());
    const salida = aFecha(this.fechaSalida());
    return entrada && salida ? Math.max(0, Math.round((salida.getTime() - entrada.getTime()) / 86400000)) : 0;
  });

  readonly minSalida = computed(() => aTexto(sumarDias(aFecha(this.fechaEntrada()) ?? new Date(), 1)));
  readonly libresAhora = computed(() => this.catalogo().filter((h) => h.estado === 'Disponible').length);
  readonly tipos = computed(() => ['Todas', ...Array.from(new Set(this.habitaciones().map((h) => h.tipo)))]);

  readonly visibles = computed(() => {
    const tipo = this.filtroTipo();
    return tipo === 'Todas' ? this.habitaciones() : this.habitaciones().filter((h) => h.tipo === tipo);
  });

  readonly resumen = computed(() => {
    const n = this.visibles().length;
    if (!this.enBusqueda()) {
      return `${n} ${n === 1 ? 'habitación' : 'habitaciones'} en total`;
    }
    const p = this.cantidadPersonas();
    return `${n} ${n === 1 ? 'habitación libre' : 'habitaciones libres'} para ${p} ${p === 1 ? 'huésped' : 'huéspedes'}, del ${this.fechaCorta(this.fechaEntrada())} al ${this.fechaCorta(this.fechaSalida())}`;
  });

  ngOnInit(): void {
    this.titleService.setTitle('Casa Luz Esperanza | Hotel y reservas');
    this.establecerFavicon();
    this.restaurarCache();
    this.cargarHabitaciones();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizador();
  }

  // La cabecera se vuelve sólida al bajar la página
  @HostListener('window:scroll')
  alHacerScroll(): void {
    this.headerSolido.set(window.scrollY > 24);
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    this.habitacionSeleccionada.set(null);
    this.confirmada.set(null);
    this.cerrarAuth();
  }

  cargarHabitaciones(): void {
    this.consultar(
      this.hotelService.obtenerHabitaciones(),
      false,
      'No pudimos cargar las habitaciones. Revisa tu conexión e inténtalo de nuevo.'
    );
  }

  buscarDisponibles(): void {
    if (this.noches() < 1) {
      this.error.set('Elige una fecha de salida posterior a la de llegada.');
      return;
    }
    document.getElementById('habitaciones')?.scrollIntoView({ behavior: 'smooth' });
    this.consultar(
      this.hotelService.obtenerHabitacionesDisponibles(this.fechaEntrada(), this.fechaSalida(), this.cantidadPersonas()),
      true,
      'No pudimos consultar la disponibilidad. Inténtalo de nuevo.'
    );
  }

  /** Pide las habitaciones y, si el servidor está dormido, avisa y reintenta solo. */
  private consultar(origen: Observable<Habitacion[]>, esBusqueda: boolean, mensajeError: string): void {
    this.cargando.set(true);
    this.despertando.set(false);
    this.error.set(null);
    this.limpiarTemporizador();
    this.temporizador = setTimeout(() => this.despertando.set(true), 3500);

    origen.pipe(retry(REINTENTOS)).subscribe({
      next: (datos) => {
        if (!esBusqueda) {
          this.catalogo.set(datos);
          this.guardarCache(datos);
        }
        this.servidorListo.set(true);
        this.desdeCache.set(false);
        this.habitaciones.set(datos);
        this.enBusqueda.set(esBusqueda);
        this.filtroTipo.set('Todas');
        this.terminarCarga();
      },
      error: () => {
        this.error.set(mensajeError);
        this.terminarCarga();
      }
    });
  }

  /** Muestra al instante las últimas habitaciones guardadas mientras el servidor despierta. */
  private restaurarCache(): void {
    try {
      const guardado = localStorage.getItem('luz_catalogo');
      const datos = guardado ? (JSON.parse(guardado) as Habitacion[]) : [];
      if (Array.isArray(datos) && datos.length > 0) {
        this.catalogo.set(datos);
        this.habitaciones.set(datos);
        this.desdeCache.set(true);
      }
    } catch {
      // Sin almacenamiento disponible: se muestra la carga normal
    }
  }

  private guardarCache(datos: Habitacion[]): void {
    try {
      localStorage.setItem('luz_catalogo', JSON.stringify(datos));
    } catch {
      // Sin almacenamiento disponible: no pasa nada
    }
  }

  private terminarCarga(): void {
    this.cargando.set(false);
    this.despertando.set(false);
    this.limpiarTemporizador();
  }

  private limpiarTemporizador(): void {
    if (this.temporizador) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
  }

  cambiarEntrada(valor: string): void {
    this.fechaEntrada.set(valor);
    if (this.fechaSalida() <= valor) {
      this.fechaSalida.set(aTexto(sumarDias(aFecha(valor) ?? new Date(), 1)));
    }
  }

  cambiarPersonas(cambio: number): void {
    this.cantidadPersonas.update((n) => Math.min(8, Math.max(1, n + cambio)));
  }

  seleccionarHabitacion(habitacion: Habitacion): void {
    if (habitacion.estado !== 'Disponible') {
      return;
    }
    this.errorReserva.set(null);
    // Si hay sesión iniciada, el formulario se llena con los datos de la cuenta
    const usuario = this.auth.usuario();
    if (usuario && !this.huespedNombre && !this.huespedEmail) {
      const [nombre, ...resto] = usuario.nombreCompleto.split(' ');
      this.huespedNombre = nombre;
      this.huespedApellido = resto.join(' ');
      this.huespedEmail = usuario.correo;
    }
    this.habitacionSeleccionada.set(habitacion);
  }

  cerrarModal(): void {
    this.habitacionSeleccionada.set(null);
  }

  confirmarReserva(): void {
    const habitacion = this.habitacionSeleccionada();
    if (!habitacion || this.reservando()) {
      return;
    }

    const dni = this.huespedDocumento.trim();
    const huesped: HuespedPayload = {
      nombreCompleto: `${this.huespedNombre} ${this.huespedApellido}`.trim().replace(/\s+/g, ' '),
      dni,
      telefono: this.huespedTelefono.trim(),
      correo: this.huespedEmail.trim()
    };
    const payload: ReservaPayload = {
      dni,
      numeroHabitacion: habitacion.numero,
      fechaEntrada: this.fechaEntrada(),
      fechaSalida: this.fechaSalida(),
      cantidadPersonas: this.cantidadPersonas()
    };

    this.reservando.set(true);
    this.errorReserva.set(null);

    const reservar = (): void => {
      this.hotelService.crearReserva(payload).subscribe({
        next: (respuesta) => {
          const dato: unknown = respuesta;
          const codigo =
            dato && typeof dato === 'object' && 'codigo' in dato ? String((dato as { codigo: unknown }).codigo) : null;
          this.confirmada.set({
            codigo,
            numero: habitacion.numero,
            tipo: habitacion.tipo,
            entrada: this.fechaEntrada(),
            salida: this.fechaSalida(),
            noches: this.noches(),
            total: Number(habitacion.precioPorNoche) * this.noches()
          });
          this.reservando.set(false);
          this.habitacionSeleccionada.set(null);
          this.limpiarFormularioHuesped();
          // Refresca la lista para que la habitación reservada ya no aparezca libre
          if (this.enBusqueda()) {
            this.buscarDisponibles();
          } else {
            this.cargarHabitaciones();
          }
        },
        error: (err) => {
          this.reservando.set(false);
          this.errorReserva.set(
            err?.error?.message ||
              (err?.status === 0
                ? 'No pudimos conectar con el servidor. Inténtalo de nuevo en unos segundos.'
                : 'No se pudo registrar la reserva. Revisa tus datos y las fechas.')
          );
        }
      });
    };

    // Primero se registra al huésped (si el servicio lo ofrece) y luego se crea la reserva
    const servicio = this.hotelService as unknown as {
      registrarHuesped?: (datos: HuespedPayload) => Observable<unknown>;
    };
    if (typeof servicio.registrarHuesped === 'function') {
      servicio.registrarHuesped(huesped).subscribe({ next: () => reservar(), error: () => reservar() });
    } else {
      reservar();
    }
  }

  private limpiarFormularioHuesped(): void {
    this.huespedNombre = '';
    this.huespedApellido = '';
    this.huespedDocumento = '';
    this.huespedEmail = '';
    this.huespedTelefono = '';
  }

  abrirAuth(modo: 'entrar' | 'registro'): void {
    this.errorAuth.set(null);
    this.modoAuth.set(modo);
  }

  cerrarAuth(): void {
    this.modoAuth.set(null);
    this.authClave = '';
  }

  enviarAuth(): void {
    const modo = this.modoAuth();
    if (!modo || this.enviandoAuth()) {
      return;
    }
    this.enviandoAuth.set(true);
    this.errorAuth.set(null);

    const correo = this.authCorreo.trim();
    const peticion =
      modo === 'registro'
        ? this.auth.registrar({ nombreCompleto: this.authNombre.trim(), correo, clave: this.authClave })
        : this.auth.iniciarSesion({ correo, clave: this.authClave });

    peticion.subscribe({
      next: () => {
        this.enviandoAuth.set(false);
        this.authNombre = '';
        this.authCorreo = '';
        this.cerrarAuth();
      },
      error: (err) => {
        this.enviandoAuth.set(false);
        this.errorAuth.set(
          err?.error?.message ||
            (err?.status === 0
              ? 'No pudimos conectar con el servidor. Si estaba dormido, espera unos segundos e inténtalo de nuevo.'
              : 'No se pudo completar la operación. Inténtalo de nuevo.')
        );
      }
    });
  }

  cerrarSesion(): void {
    this.auth.cerrarSesion();
  }

  fechaCorta(texto: string): string {
    return aFecha(texto)?.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) ?? '';
  }

  descripcion(tipo: string): string {
    const mapa: Record<string, string> = {
      Simple: 'Un rincón sereno para viajar solo o hacer una escapada corta.',
      Doble: 'Luminosa y cómoda, pensada para descansar en pareja o con un acompañante.',
      Familiar: 'Amplia, para compartir en familia sin apretujarse.',
      Suite: 'Nuestra habitación más espaciosa, con los mejores detalles de la casa.'
    };
    return mapa[tipo] || 'Una estancia pensada para descansar con calma.';
  }

  capacidad(tipo: string): string {
    const personas = this.iconosPersonas[tipo]?.length;
    return personas ? `Hasta ${personas} ${personas === 1 ? 'huésped' : 'huéspedes'}` : 'Confort garantizado';
  }

  private establecerFavicon(): void {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#2a1b14"/><circle cx="32" cy="26" r="9" fill="#e2993a"/><path d="M16 46c4-7 10-10 16-10s12 3 16 10" stroke="#fbebd0" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`;
    const enlace: HTMLLinkElement = document.querySelector("link[rel~='icon']") || document.createElement('link');
    enlace.rel = 'icon';
    enlace.type = 'image/svg+xml';
    enlace.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    document.head.appendChild(enlace);
  }
}