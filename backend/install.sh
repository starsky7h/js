#!/bin/bash

# Installation script for WSL/Linux

echo "=== Jira Metrics Backend Installation ==="
echo ""

# Check if running in WSL
if grep -qi microsoft /proc/version; then
    echo "✓ Detected WSL environment"
else
    echo "✓ Detected Linux environment"
fi

echo ""
echo "Step 1: Installing system dependencies..."
echo "This requires sudo password."
echo ""

sudo apt-get update
sudo apt-get install -y python3-dev build-essential libpq-dev

echo ""
echo "Step 2: Creating virtual environment..."
python3 -m venv venv

echo ""
echo "Step 3: Activating virtual environment..."
source venv/bin/activate

echo ""
echo "Step 4: Upgrading pip..."
pip install --upgrade pip setuptools wheel

echo ""
echo "Step 5: Installing Python dependencies..."
pip install -r requirements.txt

echo ""
echo "=== Installation Complete! ==="
echo ""
echo "Next steps:"
echo "1. Activate virtual environment: source venv/bin/activate"
echo "2. Copy .env.example to .env: cp .env.example .env"
echo "3. Edit .env with your configuration"
echo "4. Generate encryption key:"
echo "   python -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\""
echo "5. Run migrations: alembic upgrade head"
echo "6. Start server: python run.py"
echo ""
