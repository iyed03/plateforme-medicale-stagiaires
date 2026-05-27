#!/usr/bin/env pwsh
# Script de démarrage complet de la plateforme médicale

Write-Host "`n════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "🏥 PLATEFORME MÉDICALE - DÉMARRAGE COMPLET" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════════════════════════`n" -ForegroundColor Cyan

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendPath = Join-Path $projectRoot "backend"
$frontendPath = Join-Path $projectRoot "frontend"

# Vérification des chemins
Write-Host "📋 Vérification des répertoires..." -ForegroundColor Blue
if (-not (Test-Path $backendPath)) {
    Write-Host "❌ Répertoire backend non trouvé!" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path $frontendPath)) {
    Write-Host "❌ Répertoire frontend non trouvé!" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Répertoires trouvés`n" -ForegroundColor Green

# Vérification Python
Write-Host "📋 Vérification de Python..." -ForegroundColor Blue
$pythonCheck = python --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Python installé: $pythonCheck`n" -ForegroundColor Green
} else {
    Write-Host "❌ Python n'est pas trouvé!" -ForegroundColor Red
    exit 1
}

# Vérification Node.js
Write-Host "📋 Vérification de Node.js..." -ForegroundColor Blue
$nodeCheck = node --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Node.js installé: $nodeCheck`n" -ForegroundColor Green
} else {
    Write-Host "❌ Node.js n'est pas trouvé!" -ForegroundColor Red
    exit 1
}

# Démarrage du backend
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Yellow
Write-Host "🚀 Démarrage du BACKEND (PORT 8000)" -ForegroundColor Yellow
Write-Host "════════════════════════════════════════════════════════════`n" -ForegroundColor Yellow

$backendProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendPath'; python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000" -PassThru
Write-Host "✅ Backend lancé (PID: $($backendProcess.Id))" -ForegroundColor Green

# Attendre que le backend démarre
Write-Host "⏳ Attente du démarrage du backend..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

# Vérifier que le backend est actif
$backendReady = $false
for ($i = 0; $i -lt 10; $i++) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            $backendReady = $true
            break
        }
    } catch {
        Start-Sleep -Seconds 1
    }
}

if ($backendReady) {
    Write-Host "✅ Backend est prêt! (http://localhost:8000)`n" -ForegroundColor Green
} else {
    Write-Host "⚠️ Backend n'a pas répondu (vérifiez les erreurs en haut)`n" -ForegroundColor Yellow
}

# Démarrage du frontend
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Magenta
Write-Host "🎨 Démarrage du FRONTEND (PORT 5173)" -ForegroundColor Magenta
Write-Host "════════════════════════════════════════════════════════════`n" -ForegroundColor Magenta

$frontendProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendPath'; npm run dev" -PassThru
Write-Host "✅ Frontend lancé (PID: $($frontendProcess.Id))" -ForegroundColor Green

# Attendre le démarrage du frontend
Start-Sleep -Seconds 3

# Affichage final
Write-Host "`n════════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "✅ TOUS LES SERVICES SONT DÉMARRÉS!" -ForegroundColor Green
Write-Host "════════════════════════════════════════════════════════════`n" -ForegroundColor Green

Write-Host "📱 Accédez à l'application:" -ForegroundColor Cyan
Write-Host "   🌐 Frontend:               http://localhost:5173" -ForegroundColor Blue
Write-Host "   🛠️  API Backend:             http://localhost:8000" -ForegroundColor Blue
Write-Host "   📖 Documentation Swagger: http://localhost:8000/docs" -ForegroundColor Blue
Write-Host "`n"

Write-Host "📊 Identifiants de connexion:" -ForegroundColor Cyan
Write-Host "   Email:    dr.cardiologue@medical.com" -ForegroundColor Blue
Write-Host "   Password: password123" -ForegroundColor Blue
Write-Host "`n"

Write-Host "⏹️  Pour arrêter:" -ForegroundColor Yellow
Write-Host "   - Fermez les deux fenêtres PowerShell" -ForegroundColor Yellow
Write-Host "   - OU Appuyez sur Ctrl+C dans chaque fenêtre" -ForegroundColor Yellow
Write-Host "`n"

Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "Appuyez sur une touche pour quitter ce message..." -ForegroundColor Green
Read-Host

