FROM python:3.10-slim

# Create a user with limited permissions
RUN groupadd -r appuser && useradd -r -g appuser appuser

WORKDIR /app

COPY requirements.txt .

# Install dependencies with pinned versions
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copier le reste des fichiers
COPY --chown=appuser:appuser . .

# switch user
USER appuser

EXPOSE 8080

CMD ["python", "app.py"]
