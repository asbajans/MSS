#!/bin/sh
set -e

# Auto-seed database & media from Excel on first boot if DB does not exist
if [ ! -f "${DATA_DIR:-/app/data}/saatci.db" ]; then
  echo "[entrypoint] First boot detected — running Excel migration importer..."
  node /app/scripts/import-excel.mjs || echo "[entrypoint] Warning: importer exited non-zero; check logs."
fi

echo "[entrypoint] Starting Saatçi Dental Multi-Domain Platform on port ${PORT:-3000}..."
exec node /app/server.js
