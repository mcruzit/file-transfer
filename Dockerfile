# Stage 1: Build & obfuscate frontend bundle
FROM node:26.4.0-alpine3.24 AS frontend-builder

WORKDIR /app

COPY package.json ./
RUN npm install

COPY build.js ./
COPY src ./src
COPY public ./public

RUN npm run build

# Stage 2: Build Rust signaling & static backend
FROM rust:1-slim-bookworm AS backend-builder

WORKDIR /usr/src/app

COPY backend/Cargo.toml backend/Cargo.lock* ./
RUN mkdir -p src && \
    echo "fn main() {}" > src/main.rs && \
    echo "" > src/lib.rs && \
    cargo build --release && \
    rm -rf src

COPY backend/src ./src
COPY backend/tests ./tests
RUN touch src/main.rs src/lib.rs && cargo build --release

# Stage 3: Minimal runtime image without Node.js
FROM debian:bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/* && \
    useradd --system --create-home --shell /usr/sbin/nologin appuser

WORKDIR /app

COPY --from=backend-builder /usr/src/app/target/release/file-local-transfer-backend /usr/local/bin/file-local-transfer-backend
COPY --from=frontend-builder --chown=appuser:appuser /app/public /app/public

USER appuser

ENV PORT=3000 \
    STATIC_DIR=/app/public \
    RUST_LOG=info

EXPOSE 3000

CMD ["file-local-transfer-backend"]
