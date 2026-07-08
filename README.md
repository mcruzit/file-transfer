# 🚀 P2P Local Transfer (Vanilla JS)

Una aplicación web moderna y ultra-rápida para compartir archivos entre dispositivos en la misma red local mediante tecnología **WebRTC (P2P)**. 

Sin servidores intermediarios para tus datos: los archivos viajan directamente de computadora a computadora.

![Aesthetic](https://img.shields.io/badge/Aesthetics-Glassmorphism-blueviolet)
![Tech](https://img.shields.io/badge/Tech-Vanilla_JS_&_Web_Components-yellow)
![Status](https://img.shields.io/badge/Status-Funcional-green)

## ✨ Características Principales

*   **⚡ Transferencia P2P Real:** Los archivos no se suben a ningún servidor. La transferencia ocurre directamente entre los navegadores.
*   **🌐 Descubrimiento Automático:** No necesitas escribir IPs. La app detecta otros dispositivos conectados a la misma red de WiFi.
*   **📱 Multidispositivo:** Permite vincular múltiples computadoras y enviar archivos a todas en simultáneo (Broadcast).
*   **🛠️ Web Components:** Desarrollado con Custom Elements y Shadow DOM (Vanilla JS puro).
*   **🎨 Diseño Premium:** Interfaz oscura con estética *Glassmorphism*, animaciones fluidas y responsiva.
*   **🐳 Docker Ready:** Instalación instantánea con un solo comando.

## 🚀 Instalación y Uso (Docker)

La aplicación soporta entornos de desarrollo y producción mediante Docker Compose.

### ⚙️ Configuración (.env)
Antes de iniciar, puedes configurar los puertos e IPs creando/editando tu archivo `.env` (basado en `.env.example`):
*   `NODE_ENV`: Modo de ejecución (`development` o `production`).
*   `EXTERNAL_IP`: IP local o pública de tu máquina host (esencial para WebRTC/coturn).
*   `PORT`: Puerto interno de la aplicación.
*   `HTTP_PORT` / `HTTPS_PORT` / `COTURN_PORT`: Puertos expuestos en tu máquina local.

---

### 1. 🛠️ Entorno de Desarrollo (con Watcher)
Utiliza montajes de volumen para reflejar cambios del host en tiempo real y ejecuta un watcher que recompila el bundle del frontend automáticamente.

*   **Usando Makefile:**
    ```bash
    make dev
    ```
*   **O mediante Docker Compose directamente:**
    ```bash
    docker compose up --build
    ```
*   *Nota:* Este modo utiliza `docker-compose.override.yml` de forma automática.

### 2. 📦 Entorno de Producción (Servicios Limpios)
Ejecuta la aplicación de forma aislada, utilizando únicamente el código compilado dentro de la imagen. No expone carpetas del host ni depende de `node_modules` locales (gracias al `.dockerignore` y a la ausencia de volumen de código en este entorno).

*   **Usando Makefile:**
    ```bash
    make prod
    ```
*   **O mediante Docker Compose directamente:**
    ```bash
    docker compose -f docker-compose.yml up --build
    ```

### 3. 🧹 Limpieza Completa (Servicios y Docker Volumes)
Si deseas borrar todos los contenedores, limpiar los volúmenes del sistema (incluyendo caché de Caddy y el volumen anónimo de `node_modules`), y remover archivos compilados locales:

*   **Usando Makefile:**
    ```bash
    make clean
    ```

---

### 🌐 Acceso a la Aplicación
1.  **En la computadora principal:** Accede a `http://localhost:3000` (o al puerto que hayas configurado en `HTTP_PORT` a través de Caddy).
2.  La terminal te mostrará tu IP local detectada (ej: `http://192.168.1.15:3000`).
3.  **En el segundo dispositivo:** Ingresa la IP local en el navegador para iniciar la transferencia P2P.

## 📖 Instrucciones de Uso

1.  Abre la aplicación en todos los dispositivos que quieras conectar.
2.  Verás que aparecen los nombres de los otros dispositivos detectados.
3.  Haz clic en **"Vincular"** para establecer el canal seguro entre dispositivos.
4.  Arrastra y suelta (Drag & Drop) un archivo en la zona de transferencia.
5.  El archivo se transmitirá automáticamente a todos los dispositivos que tengas vinculados.
6.  Una vez finalizado, haz clic en **"Descargar"** en la lista de transferencias para guardar el archivo.

## 🛠️ Tecnologías Utilizadas

*   **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules).
*   **Web Components:** Shadow DOM para modularidad de UI.
*   **WebRTC:** DataChannel para transferencia de datos binarios P2P.
*   **Backend (Signaling):** Node.js + Socket.io (solo para el "apretón de manos" inicial).
*   **Infraestructura:** Docker & Docker Compose.

## ⚠️ Notas Técnicas
*   Para que funcione, ambos dispositivos **deben estar en la misma red local (WiFi/Ethernet)**.
*   WebRTC requiere que los navegadores puedan comunicarse entre sí. En algunas redes corporativas muy restrictivas, podría requerir configuración adicional de STUN/TURN (por defecto usamos Google STUN).

---
Desarrollado con ❤️ para transferencia de archivos rápida y privada.
