import React, { useEffect, useState } from 'react';
import { supervisorService } from '../services/api';
import './StagiairesManagementTable.css';

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function StagiairesManagementTable() {
  const [stagiaires, setStagiaires] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    loadStagiaires();
    const interval = setInterval(() => loadStagiaires(), 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      const payload = e.detail;
      if (!payload) return;
      if (payload.type === 'task_assigned' || payload.type === 'task_created') {
        loadStagiaires();
      }
    };
    window.addEventListener('notification:received', handler);
    return () => window.removeEventListener('notification:received', handler);
  }, []);

  const loadStagiaires = async () => {
    setLoading(true);
    try {
      const response = await supervisorService.getStagiairesFullList();
      let data = [];
      if (Array.isArray(response)) {
        data = response;
      } else if (response && Array.isArray(response.data)) {
        data = response.data;
      }
      setStagiaires(data);
      setLastUpdated(new Date());
      setErrorMessage('');
    } catch (error) {
      console.error('Erreur lors du chargement des stagiaires:', error);
      setErrorMessage('Erreur lors du chargement des stagiaires');
      setStagiaires([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const handleEdit = (stagiaire) => {
    setEditingId(stagiaire.stagiaire_id);
    setEditData({
      full_name: stagiaire.stagiaire_nom,
      email: stagiaire.stagiaire_email,
      medical_specialty: stagiaire.medical_specialty,
      mission_start_date: stagiaire.mission_start_date || '',
      mission_end_date: stagiaire.mission_end_date || '',
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  const handleSave = async () => {
    try {
      await supervisorService.updateStagiaire(editingId, editData);
      setSuccessMessage('Stagiaire mis à jour avec succès');
      setTimeout(() => setSuccessMessage(''), 3000);
      setEditingId(null);
      loadStagiaires();
    } catch (error) {
      console.error('Erreur lors de la mise à jour:', error);
      setErrorMessage('Erreur lors de la mise à jour du stagiaire');
    }
  };

  const handleDelete = async (stagiaire_id) => {
    if (window.confirm('Êtes-vous sûr de vouloir retirer ce stagiaire de la supervision ?')) {
      try {
        await supervisorService.removeStagiaire(stagiaire_id);
        setSuccessMessage('Stagiaire retiré avec succès');
        setTimeout(() => setSuccessMessage(''), 3000);
        loadStagiaires();
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        setErrorMessage('Erreur lors de la suppression du stagiaire');
      }
    }
  };

  const handleInputChange = (e, field) => {
    setEditData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  return (
    <div className="stagiaires-management">
      <div className="stagiaires-header">
        <div>
          <h2>Équipe de stagiaires</h2>
          <p className="stagiaires-subtitle">Supervision et suivi des missions</p>
        </div>
        <div className="stagiaires-header-meta">
          <span className="badge-total">{stagiaires.length}</span>
          <span className="badge-label">stagiaire{stagiaires.length !== 1 ? 's' : ''}</span>
          {lastUpdated && (
            <span className="last-updated">
              MAJ {new Date(lastUpdated).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      {successMessage && <div className="success-message">{successMessage}</div>}
      {errorMessage && <div className="error-message">{errorMessage}</div>}

      {loading ? (
        <div className="loading">Chargement des stagiaires…</div>
      ) : stagiaires.length === 0 ? (
        <div className="empty-state">
          <p>Aucun stagiaire trouvé</p>
          <p className="empty-hint">Les stagiaires de votre spécialité apparaîtront ici</p>
        </div>
      ) : (
        <div className="stagiaires-cards-grid">
          {stagiaires.map((stagiaire) => {
            const isEditing = editingId === stagiaire.stagiaire_id;
            const taskCount = stagiaire.tasks?.length || 0;
            const pendingTasks = stagiaire.tasks?.filter(
              (t) => t.task_status !== 'completed' && t.task_status !== 'cancelled'
            ).length || 0;

            return (
              <article
                key={stagiaire.stagiaire_id}
                className={`stagiaire-card ${isEditing ? 'stagiaire-card--editing' : ''}`}
              >
                <div className="stagiaire-card-header">
                  <div className="stagiaire-avatar" aria-hidden="true">
                    {getInitials(isEditing ? editData.full_name : stagiaire.stagiaire_nom)}
                  </div>
                  <div className="stagiaire-card-title">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editData.full_name}
                        onChange={(e) => handleInputChange(e, 'full_name')}
                        className="edit-input edit-input--title"
                        placeholder="Nom complet"
                      />
                    ) : (
                      <h3>{stagiaire.stagiaire_nom}</h3>
                    )}
                    <span className="stagiaire-id">#{stagiaire.stagiaire_id}</span>
                  </div>
                  <div className="stagiaire-task-pill" title="Tâches assignées">
                    {taskCount} tâche{taskCount !== 1 ? 's' : ''}
                    {pendingTasks > 0 && (
                      <span className="stagiaire-task-pill-pending">{pendingTasks} en cours</span>
                    )}
                  </div>
                </div>

                <div className="stagiaire-card-body">
                  <div className="stagiaire-field">
                    <span className="field-label">Email</span>
                    {isEditing ? (
                      <input
                        type="email"
                        value={editData.email}
                        onChange={(e) => handleInputChange(e, 'email')}
                        className="edit-input"
                      />
                    ) : (
                      <span className="field-value">{stagiaire.stagiaire_email}</span>
                    )}
                  </div>

                  <div className="stagiaire-field">
                    <span className="field-label">Spécialité</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editData.medical_specialty || ''}
                        onChange={(e) => handleInputChange(e, 'medical_specialty')}
                        className="edit-input"
                      />
                    ) : (
                      <span className="field-value specialty-tag">
                        {stagiaire.medical_specialty || '—'}
                      </span>
                    )}
                  </div>

                  <div className="stagiaire-dates">
                    <div className="stagiaire-field">
                      <span className="field-label">Début mission</span>
                      {isEditing ? (
                        <input
                          type="date"
                          value={editData.mission_start_date || ''}
                          onChange={(e) => handleInputChange(e, 'mission_start_date')}
                          className="edit-input"
                        />
                      ) : (
                        <span className="field-value">{formatDate(stagiaire.mission_start_date)}</span>
                      )}
                    </div>
                    <div className="stagiaire-field">
                      <span className="field-label">Fin mission</span>
                      {isEditing ? (
                        <input
                          type="date"
                          value={editData.mission_end_date || ''}
                          onChange={(e) => handleInputChange(e, 'mission_end_date')}
                          className="edit-input"
                        />
                      ) : (
                        <span className="field-value">{formatDate(stagiaire.mission_end_date)}</span>
                      )}
                    </div>
                  </div>

                  {taskCount > 0 && !isEditing && (
                    <div className="stagiaire-tasks-preview">
                      <span className="field-label">Tâches récentes</span>
                      <ul>
                        {stagiaire.tasks.slice(0, 3).map((task) => (
                          <li key={task.task_id}>
                            <span className="task-title">{task.task_title}</span>
                            <span className="task-meta">
                              {formatDate(task.task_due_date)} · {task.task_status || 'pending'}
                            </span>
                          </li>
                        ))}
                        {taskCount > 3 && (
                          <li className="tasks-more">+ {taskCount - 3} autre(s)</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="stagiaire-card-footer">
                  {isEditing ? (
                    <div className="action-buttons">
                      <button type="button" onClick={handleSave} className="action-btn save-btn">
                        Enregistrer
                      </button>
                      <button type="button" onClick={handleCancelEdit} className="action-btn cancel-btn">
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <div className="action-buttons">
                      <button
                        type="button"
                        onClick={() => handleEdit(stagiaire)}
                        className="action-btn edit-btn"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(stagiaire.stagiaire_id)}
                        className="action-btn delete-btn"
                      >
                        Retirer
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="stagiaires-footer">
        <button type="button" onClick={loadStagiaires} className="refresh-btn">
          Actualiser la liste
        </button>
      </div>
    </div>
  );
}
