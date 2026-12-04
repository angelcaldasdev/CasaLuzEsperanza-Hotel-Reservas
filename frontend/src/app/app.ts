import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelService } from './services/hotel.service';
import { Habitacion } from './models/habitacion.model';
import { ReservaItem } from './models/reserva.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private hotelService = inject(HotelService);

  habitaciones = signal<Habitacion[]>([]);
  reservas = signal<ReservaItem[]>([]);
  cargando = signal<boolean>(false);
  enviandoReserva = signal<boolean>(false);
  errorMensaje = signal<string>('');
  exitoMensaje = signal<string>('');
  filtroActivo = signal<boolean>(false);
  habitacionSeleccionada = signal<Habitacion | null>(null);

  fechaEntrada = '';
  fechaSalida = '';
  cantidadPersonas = 1;

  nombreCompleto = '';
  dni = '';
  telefono = '';
  correo = '';

  totalHabitaciones = computed(() => this.habitaciones().length);
  habitacionesDisponiblesCount = computed(
    () => this.habitaciones().filter((h) => h.estado === 'Disponible').length
  );
  reservasActivasCount = computed(
    () =>
      this.reservas().filter((r) => r.estado === 'Activa' || r.estado === 'Confirmada').length
  );

  nochesEstimadas = computed(() => {
    if (!this.fechaEntrada || !this.fechaSalida) return 0;
    const inicio = new Date(`${this.fechaEntrada}T00:00:00`);
    const fin = new Date(`${this.fechaSalida}T00:00:00`);
    const diffDias = Math.round((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24));
    return diffDias > 0 ? diffDias : 0;
  });

  montoEstimado = computed(() => {
    const hab = this.habitacionSeleccionada();
    const noches = this.nochesEstimadas();
    if (!hab || noches <= 0) return 0;
    return hab.precioPorNoche * noches;
  });

  ngOnInit(): void {
    this.cargarTodasLasHabitaciones();
    this.cargarReservas();
  }

  capacidadPorTipo(tipo: string): string {
    const normalizado = tipo.toLowerCase();
    if (normalizado.includes('simple')) return 'Hasta 1 huésped';
    if (normalizado.includes('doble')) return 'Hasta 2 huéspedes';
    if (normalizado.includes('familiar')) return 'Hasta 4 huéspedes';
    if (normalizado.includes('suite')) return 'Hasta 4 huéspedes';
    return 'Estándar';
  }

  cargarTodasLasHabitaciones(): void {
    this.cargando.set(true);
    this.errorMensaje.set('');
    this.filtroActivo.set(false);

    this.hotelService.obtenerHabitaciones().subscribe({
      next: (data) => {
        this.habitaciones.set(data);
        this.cargando.set(false);
      },
      error: () => {
        this.errorMensaje.set('No se pudo conectar con el servidor de Luz Hotel (puerto 8080).');
        this.cargando.set(false);
      }
    });
  }

  cargarReservas(): void {
    this.hotelService.obtenerReservas().subscribe({
      next: (data) => this.reservas.set(data),
      error: () => {}
    });
  }

  obtenerMonto(res: ReservaItem): number | null {
    return res.montoTotal ?? res.total ?? res.precioTotal ?? null;
  }

  buscarDisponibles(): void {
    if (!this.fechaEntrada || !this.fechaSalida) {
      this.errorMensaje.set('Selecciona la fecha de entrada y la fecha de salida.');
      return;
    }

    this.cargando.set(true);
    this.errorMensaje.set('');
    this.filtroActivo.set(true);

    this.hotelService
      .obtenerHabitacionesDisponibles(this.fechaEntrada, this.fechaSalida, this.cantidadPersonas)
      .subscribe({
        next: (data) => {
          this.habitaciones.set(data);
          this.cargando.set(false);
        },
        error: () => {
          this.errorMensaje.set('Revisa que las fechas sean válidas (salida posterior a entrada).');
          this.cargando.set(false);
        }
      });
  }

  seleccionarHabitacion(hab: Habitacion): void {
    this.errorMensaje.set('');
    this.exitoMensaje.set('');
    this.habitacionSeleccionada.set(hab);
  }

  cerrarFormularioReserva(): void {
    this.habitacionSeleccionada.set(null);
  }

  confirmarReserva(): void {
    const hab = this.habitacionSeleccionada();
    if (!hab) return;

    if (!this.fechaEntrada || !this.fechaSalida || !this.dni.trim() || !this.nombreCompleto.trim()) {
      this.errorMensaje.set('Completa fechas, DNI y nombre completo para realizar la reserva.');
      return;
    }

    this.enviandoReserva.set(true);
    this.errorMensaje.set('');
    this.exitoMensaje.set('');

    const dniLimpio = this.dni.trim();

    this.hotelService.buscarHuespedPorDni(dniLimpio).subscribe({
      next: () => this.enviarCreacionReserva(hab.numero, dniLimpio),
      error: (err) => {
        if (err.status === 404) {
          this.hotelService
            .registrarHuesped({
              nombreCompleto: this.nombreCompleto.trim(),
              dni: dniLimpio,
              telefono: this.telefono.trim(),
              correo: this.correo.trim()
            })
            .subscribe({
              next: () => this.enviarCreacionReserva(hab.numero, dniLimpio),
              error: (e) => {
                this.enviandoReserva.set(false);
                this.errorMensaje.set(
                  e?.error?.message || 'No se pudo registrar el huésped. Verifica DNI, teléfono y correo.'
                );
              }
            });
        } else {
          this.enviandoReserva.set(false);
          this.errorMensaje.set('Error al consultar los datos del huésped.');
        }
      }
    });
  }

  private enviarCreacionReserva(numeroHabitacion: string, dni: string): void {
    this.hotelService
      .crearReserva({
        dni,
        numeroHabitacion,
        fechaEntrada: this.fechaEntrada,
        fechaSalida: this.fechaSalida,
        cantidadPersonas: this.cantidadPersonas
      })
      .subscribe({
        next: (res) => {
          this.enviandoReserva.set(false);
          this.habitacionSeleccionada.set(null);
          const monto = this.obtenerMonto(res);
          const detalleMonto = monto !== null ? ` — Total: S/ ${monto}` : '';
          this.exitoMensaje.set(
            `¡Reserva confirmada! Código: ${res.codigo ?? 'generado'}${detalleMonto}`
          );
          this.cargarTodasLasHabitaciones();
          this.cargarReservas();
        },
        error: (e) => {
          this.enviandoReserva.set(false);
          this.errorMensaje.set(
            e?.error?.message || 'No se pudo crear la reserva. Revisa disponibilidad o reglas de negocio.'
          );
        }
      });
  }

  finalizarReserva(codigo?: string): void {
    if (!codigo) return;
    this.errorMensaje.set('');
    this.hotelService.finalizarReserva(codigo).subscribe({
      next: () => {
        this.exitoMensaje.set(`Reserva ${codigo} finalizada.`);
        this.cargarTodasLasHabitaciones();
        this.cargarReservas();
      },
      error: () => this.errorMensaje.set(`No se pudo finalizar la reserva ${codigo}.`)
    });
  }

  cancelarReserva(codigo?: string): void {
    if (!codigo) return;
    this.errorMensaje.set('');
    this.hotelService.cancelarReserva(codigo).subscribe({
      next: () => {
        this.exitoMensaje.set(`Reserva ${codigo} cancelada.`);
        this.cargarTodasLasHabitaciones();
        this.cargarReservas();
      },
      error: () => this.errorMensaje.set(`No se pudo cancelar la reserva ${codigo}.`)
    });
  }
}