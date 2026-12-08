package com.luzhotel.backend.controller;

import com.luzhotel.backend.entity.Usuario;
import com.luzhotel.backend.service.AuthService;
import com.luzhotel.backend.service.AuthService.CredencialesInvalidas;
import com.luzhotel.backend.service.AuthService.DatosLogin;
import com.luzhotel.backend.service.AuthService.DatosRegistro;
import com.luzhotel.backend.service.AuthService.SesionRespuesta;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints de cuentas: /api/auth/registro, /login, /me y /logout. */
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {"http://localhost:4200", "https://angelcaldasdev.github.io"})
public class AuthController {

    private final AuthService servicio;

    public AuthController(AuthService servicio) {
        this.servicio = servicio;
    }

    @PostMapping("/registro")
    public SesionRespuesta registro(@RequestBody DatosRegistro datos) {
        return servicio.registrar(datos);
    }

    @PostMapping("/login")
    public SesionRespuesta login(@RequestBody DatosLogin datos) {
        return servicio.iniciarSesion(datos);
    }

    @GetMapping("/me")
    public Map<String, String> me(@RequestHeader(value = "Authorization", required = false) String autorizacion) {
        Usuario usuario = servicio.usuarioDeSesion(autorizacion);
        return Map.of("nombreCompleto", usuario.getNombreCompleto(), "correo", usuario.getCorreo());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader(value = "Authorization", required = false) String autorizacion) {
        servicio.cerrarSesion(autorizacion);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> datosInvalidos(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    }

    @ExceptionHandler(CredencialesInvalidas.class)
    public ResponseEntity<Map<String, String>> noAutorizado(CredencialesInvalidas e) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", e.getMessage()));
    }
}