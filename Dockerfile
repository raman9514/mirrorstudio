# Mirror Studio — Reproducible Build & Test Image (Linux x64)
# Builds the Linux .deb and .zip release artifacts inside a clean container.
# Note: Electron desktop apps run natively on the host OS; this Dockerfile is
# intended for CI, automated testing, and producing Linux distributables.

FROM node:22-bookworm

# Install packaging dependencies required by @electron-forge/maker-deb and maker-zip
RUN apt-get update && apt-get install -y --no-install-recommends \
    dpkg \
    fakeroot \
    zip \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install npm dependencies first for better layer caching
COPY package.json package-lock.json ./
RUN npm ci

# Copy application source and assets
COPY forge.config.js ./
COPY assets ./assets
COPY src ./src
COPY tests ./tests

# Run unit and integration tests during image build
RUN npm run test:all

# Default command: build Linux x64 distributables (.deb and .zip) into /app/out/make
CMD ["npm", "run", "make:linux"]
