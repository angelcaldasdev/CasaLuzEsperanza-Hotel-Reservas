package com.luzhotel.backend.repository;

import com.luzhotel.backend.entity.EstadoHabitacion;
import com.luzhotel.backend.entity.Habitacion;
import com.luzhotel.backend.entity.TipoHabitacion;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HabitacionRepository extends JpaRepository<Habitacion, Long> {

    Optional<Habitacion> findByNumero(String numero);

    List<Habitacion> findByEstado(EstadoHabitacion estado);

    List<Habitacion> findByTipo(TipoHabitacion tipo);
}