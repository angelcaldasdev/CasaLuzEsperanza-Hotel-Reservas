import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelService } from './services/hotel.service';
import { Habitacion } from './models/habitacion.model';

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
  cargando = signal<boolean>(false);
  errorMensaje = signal<string>('');
  filtroActivo = signal<boolean>(false);

  fechaEntrada = '';
  fechaSalida = '';
  cantidadPersonas = 1;

  ngOnInit(): void {
    this.cargarTodasLasHabitaciones();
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
}