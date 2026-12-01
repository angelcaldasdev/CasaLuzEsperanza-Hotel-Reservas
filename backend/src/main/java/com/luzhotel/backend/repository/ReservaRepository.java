package com.luzhotel.backend.repository;

import com.luzhotel.backend.entity.EstadoReserva;
import com.luzhotel.backend.entity.Habitacion;
import com.luzhotel.backend.entity.Reserva;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservaRepository extends JpaRepository<Reserva, Long> {

    Optional<Reserva> findByCodigo(String codigo);

    List<Reserva> findByHabitacionId(Long habitacionId);

    List<Reserva> findByEstado(EstadoReserva estado);

    @Query("""
            SELECT r FROM Reserva r
            WHERE r.habitacion = :habitacion
              AND r.estado = :estado
              AND r.fechaEntrada < :fechaSalida
              AND r.fechaSalida > :fechaEntrada
            """)
    List<Reserva> findReservasSolapadas(
            @Param("habitacion") Habitacion habitacion,
            @Param("estado") EstadoReserva estado,
            @Param("fechaEntrada") LocalDate fechaEntrada,
            @Param("fechaSalida") LocalDate fechaSalida
    );
    
    // En ReservaRepository
    List<Reserva> findByHabitacionAndEstado(Habitacion habitacion, EstadoReserva estado);

    Optional<Reserva> findFirstByHuespedDniAndEstado(String dni, EstadoReserva estado);

    long countByHabitacionAndEstado(Habitacion habitacion, EstadoReserva estado);
}