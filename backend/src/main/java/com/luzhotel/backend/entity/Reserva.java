package com.luzhotel.backend.entity;

import com.luzhotel.backend.exception.ReglaNegocioException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Objects;

@Entity
@Table(name = "reservas")
public class Reserva {

    private static final DateTimeFormatter FORMATO_FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo", nullable = false, unique = true, length = 30)
    private String codigo;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "huesped_id", nullable = false)
    private Huesped huesped;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "habitacion_id", nullable = false)
    private Habitacion habitacion;

    @Column(name = "fecha_entrada", nullable = false)
    private LocalDate fechaEntrada;

    @Column(name = "fecha_salida", nullable = false)
    private LocalDate fechaSalida;

    @Column(name = "cantidad_personas", nullable = false)
    private int cantidadPersonas;

    @Column(name = "total_pagar", nullable = false)
    private double totalPagar;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    private EstadoReserva estado;

    protected Reserva() {
    }

    public Reserva(String codigo, Huesped huesped, Habitacion habitacion,
                   LocalDate fechaEntrada, LocalDate fechaSalida, int cantidadPersonas) {

        if (codigo == null || codigo.trim().isEmpty()) {
            throw new ReglaNegocioException("La reserva debe tener un código.");
        }
        if (huesped == null) {
            throw new ReglaNegocioException("La reserva debe tener un huésped.");
        }
        if (habitacion == null) {
            throw new ReglaNegocioException("La reserva debe tener una habitación.");
        }
        if (fechaEntrada == null || fechaSalida == null) {
            throw new ReglaNegocioException("Debe indicar la fecha de entrada y la de salida.");
        }
        if (fechaEntrada.isBefore(LocalDate.now())) {
            throw new ReglaNegocioException("La fecha de entrada no puede ser anterior a hoy.");
        }
        if (!fechaSalida.isAfter(fechaEntrada)) {
            throw new ReglaNegocioException("La fecha de salida debe ser posterior a la fecha de entrada.");
        }
        if (cantidadPersonas < 1 || cantidadPersonas > habitacion.getTipo().getCapacidadPersonas()) {
            throw new ReglaNegocioException("La habitación " + habitacion.getNumero()
                    + " admite de 1 a " + habitacion.getTipo().getCapacidadPersonas() + " persona(s).");
        }

        this.codigo = codigo.trim();
        this.huesped = huesped;
        this.habitacion = habitacion;
        this.fechaEntrada = fechaEntrada;
        this.fechaSalida = fechaSalida;
        this.cantidadPersonas = cantidadPersonas;
        this.estado = EstadoReserva.ACTIVA;
        this.totalPagar = calcularNoches() * habitacion.getPrecioPorNoche();
    }

    public int calcularNoches() {
        return (int) ChronoUnit.DAYS.between(fechaEntrada, fechaSalida);
    }

    public boolean estaActiva() {
        return estado == EstadoReserva.ACTIVA;
    }

    public boolean seCruzaCon(LocalDate otraEntrada, LocalDate otraSalida) {
        return otraEntrada.isBefore(fechaSalida) && otraSalida.isAfter(fechaEntrada);
    }

    public void cancelar() {
        if (!estaActiva()) {
            throw new ReglaNegocioException("Solo se puede cancelar una reserva activa. Estado actual: " + estado);
        }
        this.estado = EstadoReserva.CANCELADA;
    }

    public void finalizar() {
        if (!estaActiva()) {
            throw new ReglaNegocioException("Solo se puede finalizar una reserva activa. Estado actual: " + estado);
        }
        this.estado = EstadoReserva.FINALIZADA;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCodigo() {
        return codigo;
    }

    public Huesped getHuesped() {
        return huesped;
    }

    public Habitacion getHabitacion() {
        return habitacion;
    }

    public LocalDate getFechaEntrada() {
        return fechaEntrada;
    }

    public LocalDate getFechaSalida() {
        return fechaSalida;
    }

    public int getCantidadPersonas() {
        return cantidadPersonas;
    }

    public double getTotalPagar() {
        return totalPagar;
    }

    public EstadoReserva getEstado() {
        return estado;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Reserva other)) return false;
        return Objects.equals(codigo, other.codigo);
    }

    @Override
    public int hashCode() {
        return Objects.hash(codigo);
    }

    @Override
    public String toString() {
        return codigo + " | " + huesped.getNombreCompleto()
                + " | Hab. " + habitacion.getNumero()
                + " | " + fechaEntrada.format(FORMATO_FECHA) + " al " + fechaSalida.format(FORMATO_FECHA)
                + " | " + calcularNoches() + " noche(s)"
                + " | S/ " + String.format("%.2f", totalPagar)
                + " | " + estado;
    }
}