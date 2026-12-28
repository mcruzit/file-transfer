# 🚀 P2P Local Transfer (Rust + Vanilla JS)

Una aplicación web moderna y ultra-rápida para compartir archivos entre dispositivos en la misma red local mediante tecnología **WebRTC (P2P)**, con backend de señalización en **Rust (Axum + Tokio + WebSocket nativo)** y diseño **Obsidian Vault**.

Sin servidores intermediarios para tus datos: los archivos viajan directamente de dispositivo a dispositivo.

## ✨ Características Principales

*   **⚡ Transferencia P2P Real:** Los archivos no se suben a ningún servidor. La transferencia ocurre directamente entre navegadores vía WebRTC DataChannel.
*   **🦀 Backend Ultra-Ligero en Rust:** `axum 0.8` + `tokio` con WebSocket nativo (`/ws`), aislamiento estricto por sala, heartbeat Ping/Pong, reconexión automática en cliente y notificación instantánea de rechazo (`reject-connection`).
*   **🌐 Salas con QR y Código:** Genera y escanea códigos QR inline SVG para unirte desde el móvil, o introduce el código de 6 caracteres.
*   **📱 Multidispositivo:** Permite vincular múltiples equipos y enviar archivos o carpetas (streaming ZIP) a todos en simultáneo (Broadcast).
*   **🎨 Diseño Obsidian Vault:** Oscuro/Claro persistente, responsivo en escritorio (2 columnas) y móvil (flujo táctil), construido con Web Components y Shadow DOM.
*   **🐳 Docker Multi-Stage (3 etapas):** Node compila el frontend, Rust compila el binario y la imagen final (`debian:bookworm-slim`) corre sin Node.js y con usuario no-root.

## 🚀 Instalación y Uso (Docker)

### ⚙️ Configuración (`.env`)
Antes de iniciar, crea o edita `.env` (basado en `.env.example`):
*   `PORT`: Puerto interno de la aplicación (default `3000`).
*   `RUST_LOG`: Nivel de logs (`info`, `debug`, `warn`, `error`).
*   `EXTERNAL_IP`: IP local o pública del host (esencial para WebRTC/coturn).
*   `HTTP_PORT` / `HTTPS_PORT` / `COTURN_PORT`: Puertos expuestos en tu máquina.
*   `STUN_SERVER` / `TURN_SERVER` / `TURN_USERNAME` / `TURN_PASSWORD`: Configuración ICE.

### 1. 🛠️ Entorno de Desarrollo
Levanta `app` (backend Rust con `./public` montado) y `frontend-watcher` (Node recompilando `src/` → `public/js/bundle.js` en vivo):
```bash
make dev
```

### 2. 📦 Entorno de Producción
Construye y ejecuta la imagen limpia de 3 etapas sin Node.js ni volúmenes de código:
```bash
make prod
```

### 3. 🧪 Tests del Backend (Rust)
Ejecuta la suite de tests de integración (`GET /api/ice-servers`, estáticos, ciclo WS completo, `reject-connection` y aislamiento entre salas) dentro de Docker:
```bash
make test
```

### 4. 🧹 Limpieza Completa
```bash
make clean
```

## 🛠️ Tecnologías Utilizadas

*   **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules), Web Components (Shadow DOM), `esbuild`, `fflate`.
*   **Señalización:** WebSocket nativo (`/ws`) con reconexión exponencial automática.
*   **Transferencia:** WebRTC DataChannel binario + streaming ZIP y Service Worker.
*   **Backend:** Rust (`axum 0.8`, `tokio`, `tower-http`, `serde`, `tracing`).
*   **Infraestructura:** Docker Multi-Stage, Caddy & Coturn.
