export interface HuespedPayload {
  nombreCompleto: string;
  dni: string;
  telefono: string;
  correo: string;
}

export interface ReservaPayload {
  dni: string;
  numeroHabitacion: string;
  fechaEntrada: string;
  fechaSalida: string;
  cantidadPersonas: number;
}

export interface ReservaItem {
  id?: number;
  codigo?: string;
  estado?: string;
  fechaEntrada?: string;
  fechaSalida?: string;
  cantidadPersonas?: number;
  montoTotal?: number;
  total?: number;
  precioTotal?: number;
  habitacion?: {
    numero?: string;
    tipo?: string;
  };
  huesped?: {
    dni?: string;
    nombreCompleto?: string;
  };
}