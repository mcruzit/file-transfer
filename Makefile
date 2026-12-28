.PHONY: help dev prod test clean

help:
	@echo "Comandos disponibles:"
	@echo "  make dev      - Iniciar el entorno de desarrollo (backend Rust + frontend-watcher)"
	@echo "  make prod     - Iniciar el entorno de producción (contenedor limpio sin Node.js)"
	@echo "  make test     - Ejecutar tests unitarios y de integración del backend Rust"
	@echo "  make clean    - Detener servicios, borrar volúmenes docker y limpiar archivos compilados"

dev:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build

prod:
	docker compose up -d --build

test:
	docker run --rm -e CARGO_TARGET_DIR=/tmp/cargo-target -v "$(CURDIR)/backend:/usr/src/app" -w /usr/src/app rust:1-slim-bookworm cargo test

clean:
	docker compose down -v
	rm -rf node_modules backend/target public/js/bundle.js public/js/bundle.js.map
