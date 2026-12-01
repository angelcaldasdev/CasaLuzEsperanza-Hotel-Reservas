package com.luzhotel.backend.service;

import com.luzhotel.backend.entity.EstadoHabitacion;
import com.luzhotel.backend.entity.EstadoReserva;
import com.luzhotel.backend.entity.Habitacion;
import com.luzhotel.backend.entity.Huesped;
import com.luzhotel.backend.entity.Reserva;
import com.luzhotel.backend.entity.TipoHabitacion;
import com.luzhotel.backend.exception.ReglaNegocioException;
import com.luzhotel.backend.repository.HabitacionRepository;
import com.luzhotel.backend.repository.HuespedRepository;
import com.luzhotel.backend.repository.ReservaRepository;
import jakarta.annotation.PostConstruct;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservaService {

    private final HuespedRepository huespedRepository;
    private final HabitacionRepository habitacionRepository;
    private final ReservaRepository reservaRepository;

    public ReservaService(HuespedRepository huespedRepository,
                          HabitacionRepository habitacionRepository,
                          ReservaRepository reservaRepository) {
        this.huespedRepository = huespedRepository;
        this.habitacionRepository = habitacionRepository;
        this.reservaRepository = reservaRepository;
    }

    @PostConstruct
    @Transactional
    public void inicializarHabitacionesSiVacio() {
        if (habitacionRepository.count() == 0) {
            habitacionRepository.save(new Habitacion("101", TipoHabitacion.SIMPLE));
            habitacionRepository.save(new Habitacion("102", TipoHabitacion.SIMPLE));
            habitacionRepository.save(new Habitacion("103", TipoHabitacion.DOBLE));
            habitacionRepository.save(new Habitacion("104", TipoHabitacion.DOBLE));
            habitacionRepository.save(new Habitacion("201", TipoHabitacion.DOBLE));
            habitacionRepository.save(new Habitacion("202", TipoHabitacion.FAMILIAR));
            habitacionRepository.save(new Habitacion("301", TipoHabitacion.SUITE));
            habitacionRepository.save(new Habitacion("302", TipoHabitacion.SUITE));
        }
    }

    @Transactional
    public Huesped registrarHuesped(String nombreCompleto, String dni, String telefono, String correo) {
        Huesped nuevoHuesped = new Huesped(nombreCompleto, dni, telefono, correo);

        if (huespedRepository.findByDni(dni).isPresent()) {
            throw new ReglaNegocioException("Ya existe un huésped registrado con el DNI " + dni + ".");
        }
        return huespedRepository.save(nuevoHuesped);
    }

    @Transactional(readOnly = true)
    public Huesped buscarHuespedPorDni(String dni) {
        return huespedRepository.findByDni(dni).orElse(null);
    }

    @Transactional(readOnly = true)
    public List<Habitacion> obtenerHabitacionesDisponibles(LocalDate fechaEntrada,
                                                          LocalDate fechaSalida,
                                                          int cantidadPersonas) {
        if (fechaEntrada == null || fechaSalida == null || !fechaSalida.isAfter(fechaEntrada)) {
            throw new ReglaNegocioException("El rango de fechas no es válido.");
        }

        List<Habitacion> habitacionesLibres = new ArrayList<>();
        for (Habitacion habitacionActual : habitacionRepository.findAll()) {
            boolean tieneCapacidad = habitacionActual.getTipo().getCapacidadPersonas() >= cantidadPersonas;
            if (tieneCapacidad && !tieneCruceDeFechas(habitacionActual, fechaEntrada, fechaSalida)) {
                habitacionesLibres.add(habitacionActual);
            }
        }
        return habitacionesLibres;
    }

    @Transactional
    public Reserva crearReserva(String dni, String numeroHabitacion,
                                LocalDate fechaEntrada, LocalDate fechaSalida, int cantidadPersonas) {

        Huesped huespedReserva = huespedRepository.findByDni(dni)
                .orElseThrow(() -> new ReglaNegocioException(
                        "No existe un huésped registrado con el DNI " + dni + "."));

        if (reservaRepository.findFirstByHuespedDniAndEstado(dni, EstadoReserva.ACTIVA).isPresent()) {
            throw new ReglaNegocioException("El huésped ya tiene una reserva activa.");
        }

        Habitacion habitacionReserva = habitacionRepository.findByNumero(numeroHabitacion)
                .orElseThrow(() -> new ReglaNegocioException(
                        "La habitación " + numeroHabitacion + " no existe."));

        if (fechaEntrada != null && fechaSalida != null
                && tieneCruceDeFechas(habitacionReserva, fechaEntrada, fechaSalida)) {
            throw new ReglaNegocioException("La habitación " + numeroHabitacion
                    + " ya está reservada en esas fechas.");
        }

        String codigoReserva = String.format("RES-%04d", reservaRepository.count() + 1);

        Reserva nuevaReserva = new Reserva(codigoReserva, huespedReserva, habitacionReserva,
                fechaEntrada, fechaSalida, cantidadPersonas);

        Reserva guardada = reservaRepository.save(nuevaReserva);
        actualizarEstadoHabitacion(habitacionReserva);
        return guardada;
    }

    @Transactional
    public Reserva cancelarReserva(String codigoReserva) {
        Reserva reservaACancelar = obtenerReservaPorCodigo(codigoReserva);
        reservaACancelar.cancelar();

        Reserva actualizada = reservaRepository.save(reservaACancelar);
        actualizarEstadoHabitacion(reservaACancelar.getHabitacion());
        return actualizada;
    }

    @Transactional
    public Reserva finalizarReserva(String codigoReserva) {
        Reserva reservaAFinalizar = obtenerReservaPorCodigo(codigoReserva);
        reservaAFinalizar.finalizar();

        Reserva actualizada = reservaRepository.save(reservaAFinalizar);
        actualizarEstadoHabitacion(reservaAFinalizar.getHabitacion());
        return actualizada;
    }

    @Transactional(readOnly = true)
    public Reserva obtenerReservaPorCodigo(String codigoReserva) {
        return reservaRepository.findByCodigo(codigoReserva)
                .orElseThrow(() -> new ReglaNegocioException(
                        "No existe la reserva con código " + codigoReserva + "."));
    }

    @Transactional(readOnly = true)
    public Reserva buscarReservaActivaDeHuesped(String dni) {
        return reservaRepository.findFirstByHuespedDniAndEstado(dni, EstadoReserva.ACTIVA)
                .orElse(null);
    }

    private boolean tieneCruceDeFechas(Habitacion habitacion, LocalDate fechaEntrada, LocalDate fechaSalida) {
        List<Reserva> activas = reservaRepository.findByHabitacionAndEstado(habitacion, EstadoReserva.ACTIVA);
        for (Reserva reservaActual : activas) {
            if (reservaActual.seCruzaCon(fechaEntrada, fechaSalida)) {
                return true;
            }
        }
        return false;
    }

    private void actualizarEstadoHabitacion(Habitacion habitacion) {
        long activasCount = reservaRepository.countByHabitacionAndEstado(habitacion, EstadoReserva.ACTIVA);
        if (activasCount > 0) {
            habitacion.setEstado(EstadoHabitacion.RESERVADA);
        } else {
            habitacion.setEstado(EstadoHabitacion.DISPONIBLE);
        }
        habitacionRepository.save(habitacion);
    }

    @Transactional(readOnly = true)
    public List<Habitacion> getListaHabitaciones() {
        return habitacionRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Reserva> getListaReservas() {
        return reservaRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Huesped> getListaHuespedes() {
        return huespedRepository.findAll();
    }
}