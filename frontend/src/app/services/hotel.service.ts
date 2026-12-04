import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Habitacion } from '../models/habitacion.model';
import { HuespedPayload, ReservaItem, ReservaPayload } from '../models/reserva.model';

@Injectable({
  providedIn: 'root'
})
export class HotelService {

  private readonly baseUrl = 'https://luzhotel.onrender.com/api';

  constructor(private http: HttpClient) {}

  obtenerHabitaciones(): Observable<Habitacion[]> {
    return this.http.get<Habitacion[]>(`${this.baseUrl}/habitaciones`);
  }

  obtenerHabitacionesDisponibles(
    fechaEntrada: string,
    fechaSalida: string,
    cantidadPersonas: number
  ): Observable<Habitacion[]> {
    const params = new HttpParams()
      .set('fechaEntrada', fechaEntrada)
      .set('fechaSalida', fechaSalida)
      .set('cantidadPersonas', cantidadPersonas.toString());

    return this.http.get<Habitacion[]>(`${this.baseUrl}/habitaciones/disponibles`, { params });
  }

  buscarHuespedPorDni(dni: string): Observable<HuespedPayload> {
    return this.http.get<HuespedPayload>(`${this.baseUrl}/huespedes/${dni}`);
  }

  registrarHuesped(huesped: HuespedPayload): Observable<HuespedPayload> {
    return this.http.post<HuespedPayload>(`${this.baseUrl}/huespedes`, huesped);
  }

  crearReserva(reserva: ReservaPayload): Observable<ReservaItem> {
    return this.http.post<ReservaItem>(`${this.baseUrl}/reservas`, reserva);
  }

  obtenerReservas(): Observable<ReservaItem[]> {
    return this.http.get<ReservaItem[]>(`${this.baseUrl}/reservas`);
  }

  finalizarReserva(codigo: string): Observable<ReservaItem> {
    return this.http.patch<ReservaItem>(`${this.baseUrl}/reservas/${codigo}/finalizar`, {});
  }

  cancelarReserva(codigo: string): Observable<ReservaItem> {
    return this.http.patch<ReservaItem>(`${this.baseUrl}/reservas/${codigo}/cancelar`, {});
  }
}