#!/bin/bash
set -e

echo "Starting ETL GUI Application..."

# Start FastAPI backend in background
cd /app/backend
echo "Starting FastAPI backend on port 8000..."
python -m uvicorn main:app --host 0.0.0.0 --port 8000 &

# Wait for backend to start
sleep 3

# Start Nginx in foreground
echo "Starting Nginx on port 80..."
nginx -g 'daemon off;'
