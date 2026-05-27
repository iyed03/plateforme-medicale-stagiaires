import { useEffect, useState } from 'react';
import { authService, supervisorService } from '../services/api';
import StagiairesManagementTable from '../components/StagiairesManagementTable';
import CreateTaskForm from '../components/CreateTaskForm';
import './Pages.css';

export default function Dashboard({ user }) {
  const [stats, setStats] = useState({
    patients: 0,
    reports: 0,
    tasks: 0,
  });
  const [supervisedStagiaires, setSupervisedStagiaires] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    // Charger les stats depuis l'API
    setStats({
      patients: 5,
      reports: 12,
      tasks: 3,
    });

    // Charger les stagiaires supervisés si le médecin
    if (user?.role === 'supervisor' || user?.role === 'medecin') {
      loadStagiaires();
    }
  }, [user, refreshKey]);

  const loadStagiaires = async () => {
    try {
      const response = await supervisorService.getStagiairesFullList();
      const data = Array.isArray(response) ? response : (response.data || []);
      setSupervisedStagiaires(data);
    } catch (error) {
      console.error('Erreur lors du chargement des stagiaires:', error);
    }
  };

  const handleTaskCreated = () => {
    loadStagiaires();
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Tableau de bord</h1>
        <p>Bienvenue, {user?.full_name} 👋</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>👥 Patients</h3>
          <p className="stat-number">{stats.patients}</p>
          <small>Patients gérés</small>
        </div>
        <div className="stat-card">
          <h3>📋 Rapports</h3>
          <p className="stat-number">{stats.reports}</p>
          <small>Rapports créés</small>
        </div>
        <div className="stat-card">
          <h3>✅ Tâches</h3>
          <p className="stat-number">{stats.tasks}</p>
          <small>Tâches assignées</small>
        </div>
      </div>

      <div className="dashboard-section">
        <h2>Accès rapide</h2>
        <div className="quick-links">
          <a href="/patients" className="quick-link">
            <span>👥</span>
            <span>Gérer les patients</span>
          </a>
          <a href="/reports" className="quick-link">
            <span>📋</span>
            <span>Créer un rapport</span>
          </a>
          <a href="/forum" className="quick-link">
            <span>💬</span>
            <span>Forum</span>
          </a>
          <a href="/chatbot" className="quick-link">
            <span>🤖</span>
            <span>Assistant IA</span>
          </a>
        </div>
      </div>

      {(user?.role === 'supervisor' || user?.role === 'medecin') && (
        <>
          <div className="dashboard-section">
            <h2>📋 Gérer les tâches</h2>
            <CreateTaskForm
              onTaskCreated={handleTaskCreated}
              stagiaires={supervisedStagiaires}
            />
          </div>

          <div className="dashboard-section">
            <StagiairesManagementTable />
          </div>
        </>
      )}
    </div>
  );
}