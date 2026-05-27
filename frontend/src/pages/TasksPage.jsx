import React, { useEffect, useState } from 'react';
import { taskService, supervisorService } from '../services/api';
import CreateTaskForm from '../components/CreateTaskForm';
import './Pages.css';

export default function TasksPage({ user }) {
  const [supervisedStagiaires, setSupervisedStagiaires] = useState([]);
  const [createdTasks, setCreatedTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (user?.role === 'medecin' || user?.role === 'supervisor') {
      loadStagiaires();
      loadCreatedTasks();
    }
  }, [user, refreshKey]);

  const loadStagiaires = async () => {
    try {
      const response = await supervisorService.getStagiairesFullList();
      const data = Array.isArray(response) ? response : (response.data || []);
      console.log('✅ Stagiaires chargés:', data.length);
      setSupervisedStagiaires(data);
    } catch (error) {
      console.error('Erreur lors du chargement des stagiaires:', error);
      setSupervisedStagiaires([]);
    }
  };

  const loadCreatedTasks = async () => {
    setLoading(true);
    try {
      const response = await taskService.getAll();
      let data = Array.isArray(response) ? response : (response.data || []);

      // Vérifier le format de la réponse
      if (!Array.isArray(data)) {
        console.warn('Format de réponse inattendu:', data);
        data = [];
      }

      // Trier par date décroissante (plus récentes en premier)
      const sorted = data.sort((a, b) => {
        try {
          const dateA = new Date(b.created_at || 0);
          const dateB = new Date(a.created_at || 0);
          return dateA - dateB;
        } catch {
          return 0;
        }
      });

      console.log('✅ Tâches chargées:', sorted.length);
      setCreatedTasks(sorted);
    } catch (error) {
      console.error('Erreur lors du chargement des tâches:', error);
      setCreatedTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskCreated = () => {
    setRefreshKey(prev => prev + 1);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const getPriorityBadge = (priority) => {
    const badges = {
      'low': '🟢 Basse',
      'medium': '🟡 Moyenne',
      'high': '🔴 Haute'
    };
    return badges[priority] || priority;
  };

  const getStatusBadge = (status) => {
    const badges = {
      'pending': '⏳ En attente',
      'in_progress': '🔄 En cours',
      'completed': '✅ Complétée',
      'cancelled': '❌ Annulée'
    };
    return badges[status] || status;
  };

  if (user?.role !== 'medecin' && user?.role !== 'supervisor') {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Tâches</h1>
        </div>
        <div className="content-wrapper">
          <p>❌ Accès réservé aux médecins et superviseurs.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>📋 Gestion des Tâches</h1>
        <p>Créez et supervisez les tâches des stagiaires</p>
      </div>

      {/* Section Création de Tâche */}
      <div className="dashboard-section">
        <h2>➕ Créer une nouvelle tâche</h2>
        <CreateTaskForm
          onTaskCreated={handleTaskCreated}
          stagiaires={supervisedStagiaires}
        />
      </div>

      {/* Section Historique des Tâches */}
      <div className="dashboard-section">
        <h2>📜 Historique des tâches créées</h2>

        {loading ? (
          <div className="loading">Chargement des tâches...</div>
        ) : createdTasks.length === 0 ? (
          <div className="empty-state">
            <p>Aucune tâche créée pour le moment.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="tasks-history-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Titre</th>
                  <th>Assignée à</th>
                  <th>Priorité</th>
                  <th>Statut</th>
                  <th>Date Limite</th>
                  <th>Créée le</th>
                </tr>
              </thead>
              <tbody>
                {createdTasks.map(task => (
                  <tr key={task.id}>
                    <td className="id-cell">{task.id}</td>
                    <td className="title-cell">{task.title}</td>
                    <td className="assignee-cell">
                      {supervisedStagiaires.find(s =>
                        s.tasks?.some(t => t.task_id === task.id)
                      )?.stagiaire_nom || 'Inconnu'}
                    </td>
                    <td className="priority-cell">{getPriorityBadge(task.priority)}</td>
                    <td className="status-cell">{getStatusBadge(task.status)}</td>
                    <td className="date-cell">{formatDate(task.due_date)}</td>
                    <td className="created-cell">{formatDate(task.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section Résumé des Stagiaires Supervisés */}
      <div className="dashboard-section">
        <h2>👥 Stagiaires Supervisés ({supervisedStagiaires.length})</h2>

        {supervisedStagiaires.length === 0 ? (
          <div className="empty-state">
            <p>Aucun stagiaire supervisé pour le moment.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="stagiaires-summary-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Spécialité</th>
                  <th>Tâches Assignées</th>
                  <th>Tâches Complétées</th>
                </tr>
              </thead>
              <tbody>
                {supervisedStagiaires.map(stagiaire => {
                  const total = stagiaire.tasks.length;
                  const completed = stagiaire.tasks.filter(t => t.task_status === 'completed').length;
                  return (
                    <tr key={stagiaire.stagiaire_id}>
                      <td className="name-cell">{stagiaire.stagiaire_nom}</td>
                      <td className="email-cell">{stagiaire.stagiaire_email}</td>
                      <td className="specialty-cell">{stagiaire.medical_specialty || '-'}</td>
                      <td className="count-cell">{total}</td>
                      <td className="progress-cell">
                        {total === 0 ? '-' : `${completed}/${total}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
