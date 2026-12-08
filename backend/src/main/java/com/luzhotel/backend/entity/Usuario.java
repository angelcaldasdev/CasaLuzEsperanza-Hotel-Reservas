package com.luzhotel.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/** Cuenta de usuario para iniciar sesión (tabla usuarios). */
@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombreCompleto;

    @Column(nullable = false, unique = true, length = 120)
    private String correo;

    /** Contraseña cifrada con BCrypt: la contraseña real nunca se guarda. */
    @Column(nullable = false, length = 100)
    private String claveCifrada;

    /** Huella SHA-256 del token de sesión (el token real solo lo conoce el navegador). */
    @Column(unique = true, length = 64)
    private String tokenSesionHash;

    private LocalDateTime tokenExpiraEn;

    public Long getId() { return id; }
    public String getNombreCompleto() { return nombreCompleto; }
    public void setNombreCompleto(String nombreCompleto) { this.nombreCompleto = nombreCompleto; }
    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }
    public String getClaveCifrada() { return claveCifrada; }
    public void setClaveCifrada(String claveCifrada) { this.claveCifrada = claveCifrada; }
    public String getTokenSesionHash() { return tokenSesionHash; }
    public void setTokenSesionHash(String tokenSesionHash) { this.tokenSesionHash = tokenSesionHash; }
    public LocalDateTime getTokenExpiraEn() { return tokenExpiraEn; }
    public void setTokenExpiraEn(LocalDateTime tokenExpiraEn) { this.tokenExpiraEn = tokenExpiraEn; }
}