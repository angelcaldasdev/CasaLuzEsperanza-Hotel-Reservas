import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Habitacion } from '../models/habitacion.model';

@Injectable({
  providedIn: 'root'
})
export class HotelService {

  private readonly baseUrl = 'http://localhost:8080/api';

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
}