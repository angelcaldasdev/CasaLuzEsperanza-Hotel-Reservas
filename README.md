# Casa Luz Esperanza | Hotel y reservas

Aplicación web Full Stack para la gestión de habitaciones, huéspedes y reservas de Casa Luz Esperanza, desarrollada con Java, Spring Boot, Spring Data JPA y TiDB Cloud / MySQL en el backend, y Angular + TypeScript en el frontend, con despliegue en Render y GitHub Pages.

## Enlaces en producción

- **Frontend (GitHub Pages):** https://angelcaldasdev.github.io/CasaLuzEsperanza-Hotel-Reservas/
- **Backend API (Render):** https://luzhotel.onrender.com/api
- **Base de datos en la nube:** TiDB Cloud (`luzhotel_db` vía JDBC + SSL)

> **Nota:** el backend corre en el plan gratuito de Render, que se duerme tras unos 15 minutos sin visitas. El arranque del backend toma cerca de 85 segundos, así que la primera carga puede tardar más de un minuto; la página muestra las últimas habitaciones guardadas, avisa que el servidor está despertando y reintenta sola.

## Arquitectura y stack tecnológico

### Backend (`/backend`)
- **Lenguaje:** Java 21+ (desarrollo local con JDK 26 / contenedor con `eclipse-temurin:21`)
- **Framework:** Spring Boot 4.2.0
- **Persistencia:** Spring Data JPA / Hibernate 7
- **Base de datos:** TiDB Cloud (producción) y MySQL 8 (`luzhotel_db` en local)
- **Cuentas de usuario:** contraseñas cifradas con BCrypt (`spring-security-crypto`) y sesiones con token aleatorio de 7 días, guardado en la base de datos solo como huella SHA-256
- **Contenedor y despliegue:** Dockerfile multi-etapa desplegado en Render
- **Configuración:** perfiles de Spring (`application-local.properties` excluido de Git, con plantilla `application-local.properties.example`) y variables de entorno en producción

### Frontend (`/frontend`)
- **Framework:** Angular (componentes standalone y signals) + TypeScript
- **Estilos:** CSS propio en `src/app/app.css` (sin encapsulación, para que las variables y el reset apliquen a toda la página)
- **Tipografía:** Fraunces (títulos) y Figtree (texto), desde Google Fonts
- **Integración:** consumo de la API REST (`https://luzhotel.onrender.com/api`) con CORS configurado para `http://localhost:4200` y `https://angelcaldasdev.github.io`
- **Despliegue:** compilación de producción publicada en la rama `gh-pages` (GitHub Pages, origen `gh-pages` / `root`)

## Diseño de la interfaz

El rediseño busca una experiencia cálida, limpia y fácil para quien reserva:

- **Paleta cálida:** nogal, vino, ámbar y arena, con acentos en salvia para el estado "Disponible".
- **Hero con arco y sol:** ilustración SVG propia, igual que el logo; el sol sale una sola vez al cargar.
- **Buscador:** fechas de llegada y salida, selector de huéspedes y conteo de noches. Si eliges una llegada posterior a la salida, la salida se ajusta sola.
- **Tarjetas por categoría:** Simple, Doble, Familiar y Suite con su propio color, capacidad, precio por noche y total de la estadía.
- **Reserva guiada:** ventana con validación clara (DNI de 8 números, celular de 9 que empieza con 9, correo válido) y confirmación con el código de reserva.
- **Carga resiliente:** muestra al instante las últimas habitaciones guardadas en el navegador, aviso de "servidor despertando", 3 reintentos automáticos y el botón Reservar bloqueado hasta que el servidor responda.
- **Cuentas de usuario:** botón "Iniciar sesión" en la cabecera con ventana para entrar o crear cuenta; con la sesión iniciada se muestra "Hola, Nombre" y el formulario de reserva se llena con los datos de la cuenta.
- **Accesible y responsive:** foco visible, cierre con `Esc`, adaptado a móvil y respeta "reducir movimiento".

## Estructura del proyecto

### Backend
```
backend/src/main/java/com/luzhotel/backend/
├── BackendApplication.java        # Punto de entrada Spring Boot
├── controller/
│   ├── HotelController.java       # Endpoints REST (/api/...)
│   └── AuthController.java        # Cuentas: registro, login, sesión y logout (/api/auth/...)
├── entity/
│   ├── EstadoHabitacion.java      # DISPONIBLE, RESERVADA
│   ├── EstadoReserva.java         # ACTIVA, CANCELADA, FINALIZADA
│   ├── Habitacion.java            # Entidad JPA (tabla habitaciones)
│   ├── Huesped.java               # Entidad JPA (tabla huespedes)
│   ├── Reserva.java               # Entidad JPA (tabla reservas)
│   ├── TipoHabitacion.java        # SIMPLE, DOBLE, FAMILIAR, SUITE
│   └── Usuario.java               # Entidad JPA (tabla usuarios)
├── exception/
│   └── ReglaNegocioException.java # Validaciones de reglas de negocio
├── repository/
│   ├── HabitacionRepository.java  # Spring Data JPA
│   ├── HuespedRepository.java     # Spring Data JPA
│   ├── ReservaRepository.java     # Spring Data JPA + consultas JPQL
│   └── UsuarioRepository.java     # Spring Data JPA (cuentas y sesiones)
└── service/
    ├── ReservaService.java        # Lógica de negocio y transacciones (@Transactional)
    └── AuthService.java           # Registro, login y sesiones de usuario
```

### Frontend
```
frontend/src/app/
├── app.ts                         # Componente principal (estado con signals, reservas)
├── app.html                       # Plantilla: cabecera, hero, buscador, habitaciones, modales
├── app.css                        # Estilos y variables de diseño
├── models/
│   ├── habitacion.model.ts
│   └── reserva.model.ts
└── services/
    ├── hotel.service.ts           # Llamadas a la API REST
    └── auth.service.ts            # Cuenta del usuario: registro, login y sesión
```

## Reglas de negocio implementadas

- **Catálogo inicial:** carga automática de 8 habitaciones (101 a 302) si la base de datos inicia vacía.
- **Validación de huéspedes:** DNI único de 8 dígitos numéricos, teléfono celular de 9 dígitos que inicia en 9, nombre mínimo de 3 caracteres y formato válido de correo electrónico.
- **Control de reservas:**
  - Máximo una reserva `ACTIVA` por huésped.
  - Prevención de cruce de fechas por habitación (el día de salida queda disponible para un nuevo ingreso).
  - Cálculo automático de noches y monto total según la tarifa vigente de la habitación.
- **Trazabilidad completa:** las reservas nunca se eliminan, cambian de estado (`ACTIVA` → `CANCELADA` o `FINALIZADA`) y actualizan la disponibilidad de la habitación dentro de una transacción.

## Cuentas e inicio de sesión

- **Registro:** nombre de 3 a 100 caracteres, correo válido y único, contraseña de 8 a 72 caracteres.
- **Contraseñas:** nunca se guardan en texto plano; se cifran con BCrypt.
- **Sesión:** al registrarse o iniciar sesión se entrega un token aleatorio válido por 7 días; la base de datos solo guarda su huella SHA-256. Iniciar sesión en otro dispositivo cierra la sesión anterior.
- **Seguridad del login:** si falla el correo o la contraseña se responde el mismo mensaje, para no revelar qué correos tienen cuenta.
- **Tabla `usuarios`:** se crea con Hibernate (`ddl-auto=update`); si está en `none`, créala a mano en TiDB.

## Endpoints REST disponibles (`/api`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/habitaciones` | Lista todas las habitaciones del hotel |
| GET | `/api/habitaciones/disponibles` | Filtra habitaciones disponibles por `fechaEntrada`, `fechaSalida` y `cantidadPersonas` |
| POST | `/api/huespedes` | Registra un nuevo huésped |
| GET | `/api/huespedes/{dni}` | Busca un huésped por su DNI |
| GET | `/api/reservas` | Lista todas las reservas registradas |
| GET | `/api/reservas/{codigo}` | Consulta una reserva por su código (ej. `RES-0001`) |
| POST | `/api/reservas` | Crea una nueva reserva validando disponibilidad y reglas |
| PATCH | `/api/reservas/{codigo}/cancelar` | Cancela una reserva activa y libera la habitación |
| PATCH | `/api/reservas/{codigo}/finalizar` | Finaliza una reserva activa y libera la habitación |
| POST | `/api/auth/registro` | Crea una cuenta y abre sesión (devuelve el token) |
| POST | `/api/auth/login` | Inicia sesión con correo y contraseña (devuelve el token) |
| GET | `/api/auth/me` | Datos de la cuenta con sesión iniciada (`Authorization: Bearer <token>`) |
| POST | `/api/auth/logout` | Cierra la sesión actual |

## Configuración y ejecución local

1. **Crear la base de datos y el usuario en MySQL:**
   ```sql
   CREATE DATABASE luzhotel_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'luzhotel_app'@'localhost' IDENTIFIED BY 'tu_clave_segura';
   GRANT ALL PRIVILEGES ON luzhotel_db.* TO 'luzhotel_app'@'localhost';
   FLUSH PRIVILEGES;
   ```
2. **Configurar credenciales locales:** copia `backend/src/main/resources/application-local.properties.example` como `application-local.properties` y completa tus credenciales de MySQL.
3. **Ejecutar el backend:** entra a `backend` y ejecuta `./mvnw spring-boot:run` (o ejecuta `BackendApplication.java` desde NetBeans). La API queda en `http://localhost:8080`.
4. **Ejecutar el frontend:** entra a `frontend`, instala dependencias con `npm install` y ejecuta `npx ng serve`. Ábrelo en `http://localhost:4200`.

> El frontend se ve con `ng serve`; abrir `app.html` directamente (por ejemplo con Live Server) muestra la plantilla sin procesar.

## Despliegue del frontend (GitHub Pages)

El código se trabaja siempre en `main`. La rama `gh-pages` solo guarda la versión compilada y la genera el comando de publicación. Desde la carpeta `frontend`:

```bash
# En Git Bash (Windows), MSYS_NO_PATHCONV evita que "/" del base-href se convierta en una ruta de Windows
MSYS_NO_PATHCONV=1 npx ng build --configuration production --base-href "/CasaLuzEsperanza-Hotel-Reservas/"
npx angular-cli-ghpages --dir=dist/frontend/browser
```

En GitHub: **Settings → Pages → Deploy from a branch → `gh-pages` / `(root)`**.

## Servidor siempre despierto (opcional)

Para evitar la espera inicial del plan gratuito de Render, crea un monitor gratuito (por ejemplo en UptimeRobot o cron-job.org) que visite `https://luzhotel.onrender.com/api/habitaciones` cada 10 minutos.

## Hoja de ruta (Roadmap)

- [x] **Fase 1 (Base REST):** proyecto Spring Boot, entidades JPA, repositorios, servicio transaccional y API REST conectada a base de datos.
- [ ] **Fase 1.5:** manejo global de excepciones (`@RestControllerAdvice`) y pruebas automatizadas del servicio/controlador.
- [x] **Fase 2:** frontend base en Angular + TypeScript con catálogo de habitaciones y búsqueda de disponibilidad.
- [x] **Fase 3:** flujo completo de reservas desde la web hacia la base de datos.
- [x] **Fase 4a:** cuentas de usuario con registro, inicio de sesión y sesión de 7 días.
- [ ] **Fase 4b:** panel de administración con roles y Spring Security completo.
- [x] **Fase 5:** identidad visual de Casa Luz Esperanza y despliegue en la nube (Render + TiDB Cloud + GitHub Pages).
- [ ] **Siguiente:** reducir el tiempo de arranque del backend en Render, fotos reales de las habitaciones, "Mis reservas" ligadas a la cuenta y consulta de reservas por código desde la web.