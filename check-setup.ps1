#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Vérifier que la plateforme médicale est complètement configurée

.DESCRIPTION
    Ce script vérifie tous les éléments essentiels de la plateforme
#>

Write-Host "`n" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host " VÉRIFICATION DE LA PLATEFORME MÉDICALE" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan

# Couleurs
$Green = "Green"
$Red = "Red"
$Yellow = "Yellow"
$Cyan = "Cyan"

$allGood = $true

# 1. Vérifier Python
Write-Host "`n[1/5] Vérification de Python..." -ForegroundColor $Cyan
try {
    $pythonVersion = python --version 2>$null
    Write-Host "  ✓ Python installé: $pythonVersion" -ForegroundColor $Green
} catch {
    Write-Host "  ✗ Python non trouvé" -ForegroundColor $Red
    $allGood = $false
}

# 2. Vérifier Node.js
Write-Host "`n[2/5] Vérification de Node.js..." -ForegroundColor $Cyan
try {
    $nodeVersion = node --version 2>$null
    $npmVersion = npm --version 2>$null
    Write-Host "  ✓ Node.js installé: $nodeVersion" -ForegroundColor $Green
    Write-Host "  ✓ npm installé: $npmVersion" -ForegroundColor $Green
} catch {
    Write-Host "  ✗ Node.js/npm non trouvé" -ForegroundColor $Red
    $allGood = $false
}

# 3. Vérifier les dépendances Python
Write-Host "`n[3/5] Vérification des dépendances Python..." -ForegroundColor $Cyan
$requiredPythonPackages = @(
    "fastapi",
    "uvicorn",
    "sqlalchemy",
    "pydantic",
    "python-jose",
    "passlib",
    "bcrypt"
)

foreach ($package in $requiredPythonPackages) {
    try {
        $check = python -c "import $($package.replace('-','_'))" 2>$null
        Write-Host "  ✓ $package installé" -ForegroundColor $Green
    } catch {
        Write-Host "  ✗ $package NOT installé" -ForegroundColor $Red
        $allGood = $false
    }
}

# 4. Vérifier les fichiers et dossiers
Write-Host "`n[4/5] Vérification de la structure..." -ForegroundColor $Cyan
$essentialFiles = @(
    "backend/main.py",
    "backend/requirements.txt",
    "backend/app/database.py",
    "backend/app/routes/auth.py",
    "frontend/package.json",
    "frontend/src/App.jsx",
    "frontend/src/main.jsx",
    "README.md",
    "QUICKSTART.md"
)

foreach ($file in $essentialFiles) {
    if (Test-Path $file) {
        Write-Host "  ✓ Fichier trouvé: $file" -ForegroundColor $Green
    } else {
        Write-Host "  ✗ Fichier manquant: $file" -ForegroundColor $Red
        $allGood = $false
    }
}

# 5. Vérifier les ports disponibles
Write-Host "`n[5/5] Vérification des ports..." -ForegroundColor $Cyan
$port8000 = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
$port5173 = Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue

if ($port8000) {
    Write-Host "  ⚠ Port 8000 est actuellement utilisé" -ForegroundColor $Yellow
} else {
    Write-Host "  ✓ Port 8000 disponible" -ForegroundColor $Green
}

if ($port5173) {
    Write-Host "  ⚠ Port 5173 est actuellement utilisé" -ForegroundColor $Yellow
} else {
    Write-Host "  ✓ Port 5173 disponible" -ForegroundColor $Green
}

# Résumé
Write-Host "`n" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
if ($allGood) {
    Write-Host " ✓ TOUT EST PRÊT!" -ForegroundColor $Green
    Write-Host "=" * 60 -ForegroundColor Cyan
    Write-Host "`n🚀 Pour démarrer:

  Terminal 1 (Backend):
  cd backend
  python main.py

  Terminal 2 (Frontend):
  cd frontend
  npm run dev

Puis ouvrez: http://localhost:5173" -ForegroundColor $Green
} else {
    Write-Host " ✗ QUELQUES PROBLÈMES DÉTECTÉS" -ForegroundColor $Red
    Write-Host "=" * 60 -ForegroundColor $Cyan
    Write-Host "`nVeuillez corriger les éléments marqués ✗ ci-dessus" -ForegroundColor $Yellow
}

Write-Host "`n" -ForegroundColor Cyan
