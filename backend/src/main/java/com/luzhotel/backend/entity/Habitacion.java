package com.luzhotel.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

@Entity
@Table(name = "habitaciones")
public class Habitacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "numero", nullable = false, unique = true, length = 20)
    private String numero;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false, length = 30)
    private TipoHabitacion tipo;

    @Column(name = "precio_por_noche", nullable = false)
    private double precioPorNoche;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    private EstadoHabitacion estado;

    protected Habitacion() {
    }

    public Habitacion(String numero, TipoHabitacion tipo) {
        if (numero == null || numero.trim().isEmpty()) {
            throw new IllegalArgumentException("La habitación debe tener un número.");
        }
        if (tipo == null) {
            throw new IllegalArgumentException("La habitación debe tener un tipo.");
        }
        this.numero = numero.trim();
        this.tipo = tipo;
        this.precioPorNoche = tipo.getPrecioBasePorNoche();
        this.estado = EstadoHabitacion.DISPONIBLE;
    }

    public boolean estaDisponible() {
        return estado == EstadoHabitacion.DISPONIBLE;
    }

    public void marcarComoReservada() {
        this.estado = EstadoHabitacion.RESERVADA;
    }

    public void marcarComoDisponible() {
        this.estado = EstadoHabitacion.DISPONIBLE;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNumero() {
        return numero;
    }

    public void setNumero(String numero) {
        this.numero = numero;
    }

    public TipoHabitacion getTipo() {
        return tipo;
    }

    public void setTipo(TipoHabitacion getTipo) {
        this.tipo = tipo;
    }

    public double getPrecioPorNoche() {
        return precioPorNoche;
    }

    public void setPrecioPorNoche(double precioPorNoche) {
        if (precioPorNoche <= 0) {
            throw new IllegalArgumentException("El precio por noche debe ser mayor a 0.");
        }
        this.precioPorNoche = precioPorNoche;
    }

    public EstadoHabitacion getEstado() {
        return estado;
    }

    public void setEstado(EstadoHabitacion estado) {
        this.estado = estado;
    }

    @Override
    public String toString() {
        return "Hab. " + numero + " | " + tipo + " | S/ "
                + String.format("%.2f", precioPorNoche) + " | " + estado;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Habitacion other)) return false;
        return id != null && Objects.equals(id, other.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}