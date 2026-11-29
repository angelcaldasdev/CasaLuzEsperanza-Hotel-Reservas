package com.luzhotel.backend.entity;

import com.luzhotel.backend.exception.ReglaNegocioException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

@Entity
@Table(name = "huespedes")
public class Huesped {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nombre_completo", nullable = false, length = 120)
    private String nombreCompleto;

    @Column(name = "dni", nullable = false, unique = true, length = 8)
    private String dni;

    @Column(name = "telefono", nullable = false, length = 9)
    private String telefono;

    @Column(name = "correo", nullable = false, length = 120)
    private String correo;

    protected Huesped() {
    }

    public Huesped(String nombreCompleto, String dni, String telefono, String correo) {
        validarNombre(nombreCompleto);
        if (!esDniValido(dni)) {
            throw new ReglaNegocioException("El DNI debe tener exactamente 8 dígitos numéricos.");
        }
        validarTelefono(telefono);
        validarCorreo(correo);

        this.nombreCompleto = nombreCompleto.trim();
        this.dni = dni;
        this.telefono = telefono;
        this.correo = correo.trim();
    }

    public static boolean esDniValido(String dniAValidar) {
        return dniAValidar != null && dniAValidar.matches("\\d{8}");
    }

    private static void validarNombre(String nombreAValidar) {
        if (nombreAValidar == null || nombreAValidar.trim().length() < 3) {
            throw new ReglaNegocioException("El nombre debe tener al menos 3 caracteres.");
        }
    }

    private static void validarTelefono(String telefonoAValidar) {
        if (telefonoAValidar == null || !telefonoAValidar.matches("9\\d{8}")) {
            throw new ReglaNegocioException("El teléfono debe tener 9 dígitos y empezar con 9.");
        }
    }

    private static void validarCorreo(String correoAValidar) {
        if (correoAValidar == null
                || !correoAValidar.trim().matches("^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$")) {
            throw new ReglaNegocioException("El correo electrónico no tiene un formato válido.");
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNombreCompleto() {
        return nombreCompleto;
    }

    public void setNombreCompleto(String nombreCompleto) {
        validarNombre(nombreCompleto);
        this.nombreCompleto = nombreCompleto.trim();
    }

    public String getDni() {
        return dni;
    }

    public void setDni(String dni) {
        if (!esDniValido(dni)) {
            throw new ReglaNegocioException("El DNI debe tener exactamente 8 dígitos numéricos.");
        }
        this.dni = dni;
    }

    public String getTelefono() {
        return telefono;
    }

    public void setTelefono(String telefono) {
        validarTelefono(telefono);
        this.telefono = telefono;
    }

    public String getCorreo() {
        return correo;
    }

    public void setCorreo(String correo) {
        validarCorreo(correo);
        this.correo = correo.trim();
    }

    @Override
    public boolean equals(Object otroObjeto) {
        if (this == otroObjeto) return true;
        if (!(otroObjeto instanceof Huesped otroHuesped)) return false;
        return Objects.equals(dni, otroHuesped.dni);
    }

    @Override
    public int hashCode() {
        return Objects.hash(dni);
    }

    @Override
    public String toString() {
        return nombreCompleto + " (DNI: " + dni + ")";
    }
}