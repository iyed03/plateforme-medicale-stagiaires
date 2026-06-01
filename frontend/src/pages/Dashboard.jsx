import { useEffect, useState } from 'react';
import {
  patientService,
  reportService,
  taskService,
} from '../services/api';
import StagiairesManagementTable from '../components/StagiairesManagementTable';
import './Pages.css';

export default function Dashboard({ user }) {
  const [stats, setStats] = useState({
    patients: 0,
    reports: 0,
    tasks: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  const isMedecin = user?.role === 'supervisor' || user?.role === 'medecin';

  useEffect(() => {
    loadStats();
  }, [user, isMedecin]);

  const loadStats = async () => {
    setStatsLoading(true);
    try {
      const [patientsRes, reportsRes] = await Promise.all([
        patientService.getAll(),
        reportService.getAll(),
      ]);

      const patients = patientsRes.data || [];
      const reports = reportsRes.data || [];

      let tasksCount = 0;
      if (isMedecin) {
        const tasksRes = await taskService.getAll();
        const tasks = tasksRes.data || [];
        tasksCount = tasks.filter(
          (t) => Number(t.created_by) === Number(user.id)
        ).length;
      } else {
        const tasksRes = await taskService.getMyTasks();
        tasksCount = (tasksRes.data || []).length;
      }

      setStats({
        patients: patients.length,
        reports: reports.length,
        tasks: tasksCount,
      });
    } catch (error) {
      console.error('Erreur lors du chargement des statistiques:', error);
    } finally {
      setStatsLoading(false);
    }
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
          <p className="stat-number">{statsLoading ? '…' : stats.patients}</p>
          <small>Patients enregistrés</small>
        </div>
        <div className="stat-card">
          <h3>📋 Rapports</h3>
          <p className="stat-number">{statsLoading ? '…' : stats.reports}</p>
          <small>{isMedecin ? 'Rapports créés' : 'Mes rapports'}</small>
        </div>
        <div className="stat-card">
          <h3>✅ Tâches</h3>
          <p className="stat-number">{statsLoading ? '…' : stats.tasks}</p>
          <small>{isMedecin ? 'Tâches que j\'ai assignées' : 'Tâches assignées'}</small>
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

      {isMedecin && (
        <div className="dashboard-section">
          <StagiairesManagementTable />
        </div>
      )}
    </div>
  );
}