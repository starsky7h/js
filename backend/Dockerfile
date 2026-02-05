"""
Requirements:
- Use Python 3.11 slim base for minimal footprint.
- Install gcc for compiling native extensions (asyncpg, pydantic-core).
- Install Python dependencies and copy application code.
- Run backend via run.py on port 8000.
"""
FROM python:3.11-slim

WORKDIR /app

# Install build dependencies for native extensions
RUN apt-get update && \
    apt-get install -y gcc libpq-dev && \
    rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port
EXPOSE 8000

# Run application
CMD ["python", "run.py"]
