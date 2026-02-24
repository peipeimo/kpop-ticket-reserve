# --- Stage 1: Build Frontend ---
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY kpop-frontend/package*.json ./
RUN npm ci
COPY kpop-frontend/ ./
# The API URL will be set at build time via ARG
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

# --- Stage 2: Backend + Serve Frontend ---
FROM python:3.12-slim
WORKDIR /app

# Install poetry
RUN pip install poetry && poetry config virtualenvs.create false

# Install backend dependencies
COPY kpop-backend/pyproject.toml kpop-backend/poetry.lock* ./
RUN poetry install --no-root --no-interaction

# Copy backend code
COPY kpop-backend/app ./app

# Copy built frontend
COPY --from=frontend-build /app/frontend/dist ./static

# Expose port (Cloud Run uses PORT env var, default 8080)
ENV PORT=8080
EXPOSE ${PORT}

# Start the server - serve frontend static files + API
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
