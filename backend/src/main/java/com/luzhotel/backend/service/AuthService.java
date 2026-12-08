package com.luzhotel.backend.service;

import com.luzhotel.backend.entity.Usuario;
import com.luzhotel.backend.repository.UsuarioRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Registro, inicio y cierre de sesión de usuarios. */
@Service
public class AuthService {

    private static final long DIAS_DE_SESION = 7;

    public record DatosRegistro(String nombreCompleto, String correo, String clave) {}
    public record DatosLogin(String correo, String clave) {}
    public record SesionRespuesta(String token, String nombreCompleto, String correo) {}

    /** Credenciales o sesión inválidas (se responde con HTTP 401). */
    public static class CredencialesInvalidas extends RuntimeException {
        public CredencialesInvalidas(String mensaje) { super(mensaje); }
    }

    private final UsuarioRepository repositorio;
    private final BCryptPasswordEncoder cifrador = new BCryptPasswordEncoder();
    private final SecureRandom azar = new SecureRandom();

    public AuthService(UsuarioRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional
    public SesionRespuesta registrar(DatosRegistro datos) {
        String nombre = datos.nombreCompleto() == null ? "" : datos.nombreCompleto().trim().replaceAll("\\s+", " ");
        String correo = normalizarCorreo(datos.correo());
        String clave = datos.clave() == null ? "" : datos.clave();

        if (nombre.length() < 3 || nombre.length() > 100) {
            throw new IllegalArgumentException("El nombre debe tener entre 3 y 100 caracteres.");
        }
        if (!correo.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$") || correo.length() > 120) {
            throw new IllegalArgumentException("Escribe un correo válido.");
        }
        if (clave.length() < 8 || clave.length() > 72) {
            throw new IllegalArgumentException("La contraseña debe tener entre 8 y 72 caracteres.");
        }
        if (repositorio.existsByCorreo(correo)) {
            throw new IllegalArgumentException("Ya existe una cuenta con ese correo.");
        }

        Usuario usuario = new Usuario();
        usuario.setNombreCompleto(nombre);
        usuario.setCorreo(correo);
        usuario.setClaveCifrada(cifrador.encode(clave));
        return abrirSesion(repositorio.save(usuario));
    }

    @Transactional
    public SesionRespuesta iniciarSesion(DatosLogin datos) {
        String clave = datos.clave() == null ? "" : datos.clave();
        // Mismo mensaje si falla el correo o la clave, para no revelar qué correos existen
        Usuario usuario = repositorio.findByCorreo(normalizarCorreo(datos.correo()))
                .filter(u -> cifrador.matches(clave, u.getClaveCifrada()))
                .orElseThrow(() -> new CredencialesInvalidas("Correo o contraseña incorrectos."));
        return abrirSesion(usuario);
    }

    @Transactional(readOnly = true)
    public Usuario usuarioDeSesion(String cabeceraAuthorization) {
        if (cabeceraAuthorization == null || !cabeceraAuthorization.startsWith("Bearer ")) {
            throw new CredencialesInvalidas("Sesión no válida.");
        }
        String token = cabeceraAuthorization.substring(7).trim();
        Usuario usuario = repositorio.findByTokenSesionHash(huella(token))
                .orElseThrow(() -> new CredencialesInvalidas("Sesión no válida."));
        if (usuario.getTokenExpiraEn() == null || usuario.getTokenExpiraEn().isBefore(LocalDateTime.now())) {
            throw new CredencialesInvalidas("Tu sesión venció. Inicia sesión de nuevo.");
        }
        return usuario;
    }

    @Transactional
    public void cerrarSesion(String cabeceraAuthorization) {
        Usuario usuario = usuarioDeSesion(cabeceraAuthorization);
        usuario.setTokenSesionHash(null);
        usuario.setTokenExpiraEn(null);
        repositorio.save(usuario);
    }

    private SesionRespuesta abrirSesion(Usuario usuario) {
        byte[] bytes = new byte[32];
        azar.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        usuario.setTokenSesionHash(huella(token));
        usuario.setTokenExpiraEn(LocalDateTime.now().plusDays(DIAS_DE_SESION));
        repositorio.save(usuario);
        return new SesionRespuesta(token, usuario.getNombreCompleto(), usuario.getCorreo());
    }

    private String normalizarCorreo(String correo) {
        return correo == null ? "" : correo.trim().toLowerCase();
    }

    private String huella(String token) {
        try {
            byte[] resumen = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resumen);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}