package com.luzhotel.backend.controller;

import com.luzhotel.backend.entity.Habitacion;
import com.luzhotel.backend.entity.Huesped;
import com.luzhotel.backend.entity.Reserva;
import com.luzhotel.backend.service.ReservaService;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {
    "http://localhost:4200",
    "https://angelcaldasdev.github.io"
})

public class HotelController {

    private final ReservaService reservaService;

    public HotelController(ReservaService reservaService) {
        this.reservaService = reservaService;
    }

    @GetMapping("/habitaciones")
    public List<Habitacion> listarHabitaciones() {
        return reservaService.getListaHabitaciones();
    }

    @GetMapping("/habitaciones/disponibles")
    public List<Habitacion> listarDisponibles(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaEntrada,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaSalida,
            @RequestParam(defaultValue = "1") int cantidadPersonas) {
        return reservaService.obtenerHabitacionesDisponibles(fechaEntrada, fechaSalida, cantidadPersonas);
    }

    @PostMapping("/huespedes")
    public ResponseEntity<Huesped> registrarHuesped(@RequestBody Map<String, String> body) {
        Huesped creado = reservaService.registrarHuesped(
                body.get("nombreCompleto"),
                body.get("dni"),
                body.get("telefono"),
                body.get("correo")
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @GetMapping("/huespedes/{dni}")
    public ResponseEntity<Huesped> buscarHuesped(@PathVariable String dni) {
        Huesped huesped = reservaService.buscarHuespedPorDni(dni);
        if (huesped == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(huesped);
    }

    @GetMapping("/reservas")
    public List<Reserva> listarReservas() {
        return reservaService.getListaReservas();
    }

    @GetMapping("/reservas/{codigo}")
    public Reserva obtenerReserva(@PathVariable String codigo) {
        return reservaService.obtenerReservaPorCodigo(codigo);
    }

    @PostMapping("/reservas")
    public ResponseEntity<Reserva> crearReserva(@RequestBody Map<String, Object> body) {
        String dni = (String) body.get("dni");
        String numeroHabitacion = (String) body.get("numeroHabitacion");
        LocalDate fechaEntrada = LocalDate.parse((String) body.get("fechaEntrada"));
        LocalDate fechaSalida = LocalDate.parse((String) body.get("fechaSalida"));
        int cantidadPersonas = ((Number) body.get("cantidadPersonas")).intValue();

        Reserva creada = reservaService.crearReserva(
                dni, numeroHabitacion, fechaEntrada, fechaSalida, cantidadPersonas
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    @PatchMapping("/reservas/{codigo}/cancelar")
    public Reserva cancelarReserva(@PathVariable String codigo) {
        return reservaService.cancelarReserva(codigo);
    }

    @PatchMapping("/reservas/{codigo}/finalizar")
    public Reserva finalizarReserva(@PathVariable String codigo) {
        return reservaService.finalizarReserva(codigo);
    }
}