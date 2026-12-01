package com.luzhotel.backend.repository;

import com.luzhotel.backend.entity.Huesped;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HuespedRepository extends JpaRepository<Huesped, Long> {

    Optional<Huesped> findByDni(String dni);

    Optional<Huesped> findByCorreo(String correo);
}