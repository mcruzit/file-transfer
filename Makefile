.PHONY: help dev prod clean

help:
	@echo "Comandos disponibles:"
	@echo "  make dev      - Iniciar el entorno de desarrollo (con watcher y volúmenes montados)"
	@echo "  make prod     - Iniciar el entorno de producción (limpio, sin dependencias locales)"
	@echo "  make clean    - Detener servicios, borrar volúmenes docker y limpiar archivos compilados/dependencias"

dev:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build

prod:
	docker compose up -d --build

clean:
	docker compose down -v
	rm -rf node_modules public/js/bundle.js public/js/bundle.js.map
