import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Habitacion } from './models/habitacion.model';
import {
  HuespedPayload,
  ReservaItem,
  ReservaPayload
} from './models/reserva.model';
import { HotelService } from './services/hotel.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private readonly hotelService = inject(HotelService);
  private readonly titleService = inject(Title);

  readonly habitaciones = signal<Habitacion[]>([]);
  readonly cargando = signal<boolean>(true);
  readonly error = signal<string | null>(null);
  readonly mensajeExito = signal<string | null>(null);

  readonly fechaEntrada = signal<string>('2026-12-10');
  readonly fechaSalida = signal<string>('2026-12-12');
  readonly cantidadPersonas = signal<number>(2);
  readonly filtroTipo = signal<string>('Todas');

  readonly habitacionSeleccionada = signal<Habitacion | null>(null);
  readonly reservando = signal<boolean>(false);

  huespedNombre = '';
  huespedApellido = '';
  huespedDocumento = '';
  huespedEmail = '';
  huespedTelefono = '';

  readonly totalHabitaciones = computed(() => this.habitaciones().length);

  readonly disponiblesCount = computed(
    () => this.habitaciones().filter((h) => h.estado === 'Disponible').length
  );

  readonly reservasActivasCount = computed(
    () => this.habitaciones().filter((h) => h.estado !== 'Disponible').length
  );

  readonly tiposDisponibles = computed(() => {
    const tipos = new Set(this.habitaciones().map((h) => h.tipo));
    return ['Todas', ...Array.from(tipos)];
  });

  readonly habitacionesFiltradas = computed(() => {
    const tipo = this.filtroTipo();
    if (tipo === 'Todas') {
      return this.habitaciones();
    }
    return this.habitaciones().filter((h) => h.tipo === tipo);
  });

  ngOnInit(): void {
    this.titleService.setTitle('Casa Luz Esperanza | Hotel & Reservas');
    this.establecerFavicon();
    this.cargarHabitaciones();
  }

  private establecerFavicon(): void {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#172336"/><circle cx="32" cy="24" r="9" fill="#d4a038"/><path d="M16 44c4-7 10-10 16-10s12 3 16 10" stroke="#f7f3eb" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`;
    const link: HTMLLinkElement =
      document.querySelector("link[rel~='icon']") || document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    document.head.appendChild(link);
  }

  cargarHabitaciones(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.hotelService.obtenerHabitaciones().subscribe({
      next: (data) => {
        this.habitaciones.set(data);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(
          'No se pudieron cargar las habitaciones desde el servidor. Si el servicio estuvo inactivo, reintenta en unos segundos.'
        );
        this.cargando.set(false);
      }
    });
  }

  buscarDisponibles(): void {
    if (!this.fechaEntrada() || !this.fechaSalida()) {
      this.error.set('Selecciona una fecha de entrada y una fecha de salida.');
      return;
    }

    if (this.fechaSalida() <= this.fechaEntrada()) {
      this.error.set('La fecha de salida debe ser posterior a la fecha de entrada.');
      return;
    }

    this.cargando.set(true);
    this.error.set(null);
    this.mensajeExito.set(null);

    this.hotelService
      .obtenerHabitacionesDisponibles(
        this.fechaEntrada(),
        this.fechaSalida(),
        this.cantidadPersonas()
      )
      .subscribe({
        next: (data) => {
          this.habitaciones.set(data);
          this.cargando.set(false);
        },
        error: () => {
          this.error.set('No fue posible consultar la disponibilidad para esas fechas.');
          this.cargando.set(false);
        }
      });
  }

  seleccionarHabitacion(habitacion: Habitacion): void {
    if (habitacion.estado !== 'Disponible') {
      return;
    }
    this.habitacionSeleccionada.set(habitacion);
    this.mensajeExito.set(null);
    this.error.set(null);
  }

  cerrarModalReserva(): void {
    this.habitacionSeleccionada.set(null);
  }

  confirmarReserva(event: Event): void {
    event.preventDefault();
    const habitacion = this.habitacionSeleccionada();
    if (!habitacion) {
      return;
    }

    const huesped: HuespedPayload = {
      nombre: this.huespedNombre.trim(),
      apellido: this.huespedApellido.trim(),
      documento: this.huespedDocumento.trim(),
      email: this.huespedEmail.trim(),
      telefono: this.huespedTelefono.trim()
    };

    const item: ReservaItem = {
      habitacionId: habitacion.id,
      fechaEntrada: this.fechaEntrada(),
      fechaSalida: this.fechaSalida()
    };

    const payload: ReservaPayload = {
      huesped,
      items: [item]
    };

    this.reservando.set(true);
    this.error.set(null);

    this.hotelService.crearReserva(payload).subscribe({
      next: () => {
        this.reservando.set(false);
        this.habitacionSeleccionada.set(null);
        this.limpiarFormularioHuesped();
        this.mensajeExito.set(
          `Reserva confirmada en Casa Luz Esperanza para la Habitación ${habitacion.numero}.`
        );
        this.cargarHabitaciones();
      },
      error: () => {
        this.reservando.set(false);
        this.error.set('No se pudo registrar la reserva. Verifica los datos del huésped.');
      }
    });
  }

  private limpiarFormularioHuesped(): void {
    this.huespedNombre = '';
    this.huespedApellido = '';
    this.huespedDocumento = '';
    this.huespedEmail = '';
    this.huespedTelefono = '';
  }

  obtenerDescripcionTipo(tipo: string): string {
    const mapa: Record<string, string> = {
      Simple: 'Ambiente sereno ideal para viajeros individuales o escapadas breves.',
      Doble: 'Espacio luminoso con descanso superior para parejas o dos huéspedes.',
      Familiar: 'Amplia distribución pensada para compartir en familia con total comodidad.',
      Suite: 'Nuestra categoría más exclusiva con mayor amplitud y detalles de hospitalidad.'
    };
    return mapa[tipo] || 'Estancia diseñada para el descanso y la tranquilidad en Casa Luz Esperanza.';
  }

  obtenerCapacidadEstimada(tipo: string): string {
    const mapa: Record<string, string> = {
      Simple: 'Hasta 1 huésped',
      Doble: 'Hasta 2 huéspedes',
      Familiar: 'Hasta 4 huéspedes',
      Suite: 'Hasta 3 huéspedes'
    };
    return mapa[tipo] || 'Confort garantizado';
  }
}