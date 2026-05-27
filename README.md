# Plateforme Médicale pour Stagiaires

Application web pour la gestion des stagiaires en médecine : patients, rapports, tâches, notes, forum (messages au superviseur) et notifications.

## Structure du projet

```
PyCharmMiscProject/
├── backend/                 # API FastAPI
│   ├── main.py              # Point d'entrée
│   ├── requirements.txt
│   └── app/
│       ├── database.py
│       ├── models/          # Modèles SQLAlchemy
│       ├── routes/          # Endpoints API
│       ├── schemas/         # Schémas Pydantic
│       └── utils/           # Sécurité (JWT, mots de passe)
├── frontend/                # Interface React (Vite)
│   ├── src/
│   │   ├── pages/           # Pages de l'application
│   │   ├── components/      # Composants réutilisables
│   │   └── services/        # Appels API (axios)
│   └── package.json
├── start.bat                # Démarre backend + frontend
├── start_all.bat            # Démarre dans 2 fenêtres séparées
└── check-setup.ps1          # Vérifie l'environnement
```

## Prérequis

- Python 3.10+
- Node.js 18+

## Installation

```powershell
# Backend
cd backend
pip install -r requirements.txt

# Frontend
cd frontend
npm install
```

## Démarrage

```powershell
# Option 1 : script automatique (racine du projet)
.\start.bat

# Option 2 : manuel
cd backend && python main.py
cd frontend && npm run dev
```

- **Frontend** : http://localhost:5173
- **API** : http://localhost:8000
- **Documentation API** : http://localhost:8000/docs

## Comptes de test

| Rôle      | Email                         | Mot de passe  |
|-----------|-------------------------------|---------------|
| Médecin   | dr.cardiologue@medical.com    | password123   |
| Stagiaire | ahmed.ali@medical.com         | password123   |

## Fonctionnalités principales

- **Authentification** — connexion / inscription (stagiaire ou médecin)
- **Patients & rapports** — gestion par le médecin
- **Tâches** — assignation et suivi des stagiaires
- **Notes** — prise de notes personnelles
- **Forum** — le stagiaire envoie une demande au Dr. Sophie Dupont ; notification automatique
- **Notifications** — cloche en temps réel pour le médecin
