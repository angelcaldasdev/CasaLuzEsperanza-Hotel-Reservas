# Luz Hotel — Sistema Full Stack de Gestión y Reservas

Aplicación web Full Stack para la gestión de habitaciones, huéspedes y reservas de **Luz Hotel**, desarrollada con **Java, Spring Boot, Spring Data JPA, MySQL** en el backend y **Angular + TypeScript** en el frontend.

---

## Arquitectura y Stack Tecnológico

### Backend (`/backend`)
* **Lenguaje:** Java 21+ (ejecutado con JDK 26)
* **Framework:** Spring Boot 4.2.0
* **Persistencia:** Spring Data JPA / Hibernate 7
* **Base de datos:** MySQL 8 (`luzhotel_db`)
* **Configuración:** Perfiles de Spring (`application-local.properties` excluido de Git mediante `.gitignore`, con plantilla `application-local.properties.example`)

### Frontend (`/frontend`) *(Próxima fase)*
* **Framework:** Angular + TypeScript

---

## Estructura del Proyecto Backend

```text
backend/src/main/java/com/luzhotel/backend/
├── BackendApplication.java        # Punto de entrada Spring Boot
├── controller/
│   └── HotelController.java       # Endpoints REST (/api/...)
├── entity/
│   ├── EstadoHabitacion.java      # DISPONIBLE, RESERVADA
│   ├── EstadoReserva.java         # ACTIVA, CANCELADA, FINALIZADA
│   ├── Habitacion.java            # Entidad JPA (tabla habitaciones)
│   ├── Huesped.java               # Entidad JPA (tabla huespedes)
│   ├── Reserva.java               # Entidad JPA (tabla reservas)
│   └── TipoHabitacion.java        # SIMPLE, DOBLE, FAMILIAR, SUITE
├── exception/
│   └── ReglaNegocioException.java # Validaciones de reglas de negocio
├── repository/
│   ├── HabitacionRepository.java  # Spring Data JPA
│   ├── HuespedRepository.java     # Spring Data JPA
│   └── ReservaRepository.java     # Spring Data JPA + consultas JPQL
└── service/
    └── ReservaService.java        # Lógica de negocio y transacciones (@Transactional)
```

## Reglas de Negocio Implementadas

* **Catálogo inicial:** Carga automática de 8 habitaciones (`101` a `302`) si la base de datos inicia vacía.
* **Validación de huéspedes:** DNI único de 8 dígitos numéricos, teléfono celular de 9 dígitos que inicia en `9`, nombre mínimo de 3 caracteres y formato válido de correo electrónico.
* **Control de reservas:**
  * Máximo una reserva `ACTIVA` por huésped.
  * Prevención de cruce de fechas por habitación (el día de salida queda disponible para un nuevo ingreso).
  * Cálculo automático de noches y monto total según la tarifa vigente de la habitación.
  * Trazabilidad completa: las reservas nunca se eliminan, cambian de estado (`ACTIVA` → `CANCELADA` o `FINALIZADA`) y actualizan automáticamente la disponibilidad de la habitación dentro de una transacción.

---

## Endpoints REST Disponibles (`/api`)

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/habitaciones` | Lista todas las habitaciones del hotel |
| `GET` | `/api/habitaciones/disponibles` | Filtra habitaciones disponibles por `fechaEntrada`, `fechaSalida` y `cantidadPersonas` |
| `POST` | `/api/huespedes` | Registra un nuevo huésped |
| `GET` | `/api/huespedes/{dni}` | Busca un huésped por su DNI |
| `GET` | `/api/reservas` | Lista todas las reservas registradas |
| `GET` | `/api/reservas/{codigo}` | Consulta una reserva por su código (ej. `RES-0001`) |
| `POST` | `/api/reservas` | Crea una nueva reserva validando disponibilidad y reglas |
| `PATCH` | `/api/reservas/{codigo}/cancelar` | Cancela una reserva activa y libera la habitación |
| `PATCH` | `/api/reservas/{codigo}/finalizar` | Finaliza una reserva activa y libera la habitación |

---

## Configuración y Ejecución Local

1. **Crear la base de datos y usuario en MySQL:**
   * `CREATE DATABASE luzhotel_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
   * `CREATE USER 'luzhotel_app'@'localhost' IDENTIFIED BY 'tu_clave_segura';`
   * `GRANT ALL PRIVILEGES ON luzhotel_db.* TO 'luzhotel_app'@'localhost';`
   * `FLUSH PRIVILEGES;`

2. **Configurar credenciales locales:**
   * Copia `backend/src/main/resources/application-local.properties.example` como `application-local.properties` y completa tus credenciales locales de MySQL.

3. **Ejecutar el backend:**
   * Entra a la carpeta `backend` y ejecuta `./mvnw spring-boot:run` (o ejecuta `BackendApplication.java` desde NetBeans).
   * La API quedará disponible en `http://localhost:8080`.

---

## Hoja de Ruta (Roadmap)

- [x] **Fase 1 (Base REST):** Proyecto Spring Boot, entidades JPA, repositorios, servicio transaccional y API REST conectada a MySQL.
- [ ] **Fase 1.5:** Manejo global de excepciones (`@RestControllerAdvice`) y pruebas automatizadas del servicio/controlador.
- [ ] **Fase 2:** Frontend base en Angular + TypeScript mostrando catálogo de habitaciones y búsqueda de disponibilidad.
- [ ] **Fase 3:** Flujo completo de reservas desde la web hacia MySQL.
- [ ] **Fase 4:** Panel de administración con autenticación y Spring Security.
- [ ] **Fase 5:** Diseño visual de **Luz Hotel**, capturas y despliegue.