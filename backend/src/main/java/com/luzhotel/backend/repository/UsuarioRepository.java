package com.luzhotel.backend.repository;

import com.luzhotel.backend.entity.Usuario;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByCorreo(String correo);

    Optional<Usuario> findByTokenSesionHash(String tokenSesionHash);

    boolean existsByCorreo(String correo);
}