import React, { useEffect, useState } from 'react';
import { supervisorService } from '../services/api';
import './StagiairesManagementTable.css';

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
    // Poll every 10 seconds to reflect new registrations in real-time
    const interval = setInterval(() => {
      loadStagiaires();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      // Si notification liée aux tâches est reçue, rafraîchir la liste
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

      // Handle different response formats
      let data = [];
      if (Array.isArray(response)) {
        data = response;
      } else if (response && Array.isArray(response.data)) {
        data = response.data;
      }

      setStagiaires(data);
      setLastUpdated(new Date());
      setErrorMessage('');
      console.log('✅ Stagiaires chargés:', data.length);
    } catch (error) {
      console.error('❌ Erreur lors du chargement des stagiaires:', error);
      setErrorMessage('Erreur lors du chargement des stagiaires');
      setStagiaires([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const handleEdit = (stagiaire) => {
    setEditingId(stagiaire.stagiaire_id);
    setEditData({
      full_name: stagiaire.stagiaire_nom,
      email: stagiaire.stagiaire_email,
      medical_specialty: stagiaire.medical_specialty,
      mission_start_date: stagiaire.mission_start_date,
      mission_end_date: stagiaire.mission_end_date
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  const handleSave = async () => {
    try {
      await supervisorService.updateStagiaire(editingId, editData);
      setSuccessMessage('✅ Stagiaire mis à jour avec succès!');
      setTimeout(() => setSuccessMessage(''), 3000);
      setEditingId(null);
      loadStagiaires();
    } catch (error) {
      console.error('Erreur lors de la mise à jour:', error);
      setErrorMessage('❌ Erreur lors de la mise à jour du stagiaire');
    }
  };

  const handleDelete = async (stagiaire_id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce stagiaire?')) {
      try {
        await supervisorService.removeStagiaire(stagiaire_id);
        setSuccessMessage('✅ Stagiaire supprimé avec succès!');
        setTimeout(() => setSuccessMessage(''), 3000);
        loadStagiaires();
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        setErrorMessage('❌ Erreur lors de la suppression du stagiaire');
      }
    }
  };

  const handleInputChange = (e, field) => {
    setEditData(prev => ({
      ...prev,
      [field]: e.target.value
    }));
  };

  return (
    <div className="stagiaires-management">
      <div className="last-updated">{lastUpdated ? `Dernière mise à jour: ${new Date(lastUpdated).toLocaleTimeString('fr-FR')}` : ''}</div>
      {successMessage && <div className="success-message">{successMessage}</div>}
      {errorMessage && <div className="error-message">{errorMessage}</div>}

      <div className="stagiaires-header">
        <h2>📋 Gestion des Stagiaires</h2>
        <p>Total: <span className="badge-total">{stagiaires.length}</span> stagiaires</p>
      </div>

      {loading ? (
        <div className="loading">Chargement des stagiaires...</div>
      ) : stagiaires.length === 0 ? (
        <div className="empty-state">
          <p>Aucun stagiaire trouvé.</p>
          <p className="empty-hint">Commencez par ajouter des stagiaires de même spécialité</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="stagiaires-management-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nom Complet</th>
                <th>Email</th>
                <th>Spécialité</th>
                <th>Date Début</th>
                <th>Date Fin</th>
                <th>Tâches</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {stagiaires.map(stagiaire => (
                <tr key={stagiaire.stagiaire_id} className={editingId === stagiaire.stagiaire_id ? 'editing' : ''}>
                  <td className="id-cell">{stagiaire.stagiaire_id}</td>
                  
                  <td className="name-cell">
                    {editingId === stagiaire.stagiaire_id ? (
                      <input
                        type="text"
                        value={editData.full_name}
                        onChange={(e) => handleInputChange(e, 'full_name')}
                        className="edit-input"
                      />
                    ) : (
                      stagiaire.stagiaire_nom
                    )}
                  </td>
                  
                  <td className="email-cell">
                    {editingId === stagiaire.stagiaire_id ? (
                      <input
                        type="email"
                        value={editData.email}
                        onChange={(e) => handleInputChange(e, 'email')}
                        className="edit-input"
                      />
                    ) : (
                      stagiaire.stagiaire_email
                    )}
                  </td>
                  
                  <td className="specialty-cell">
                    {editingId === stagiaire.stagiaire_id ? (
                      <input
                        type="text"
                        value={editData.medical_specialty}
                        onChange={(e) => handleInputChange(e, 'medical_specialty')}
                        className="edit-input"
                      />
                    ) : (
                      stagiaire.medical_specialty || '-'
                    )}
                  </td>
                  
                  <td className="date-cell">
                    {editingId === stagiaire.stagiaire_id ? (
                      <input
                        type="date"
                        value={editData.mission_start_date || ''}
                        onChange={(e) => handleInputChange(e, 'mission_start_date')}
                        className="edit-input"
                      />
                    ) : (
                      formatDate(stagiaire.mission_start_date)
                    )}
                  </td>
                  
                  <td className="date-cell">
                    {editingId === stagiaire.stagiaire_id ? (
                      <input
                        type="date"
                        value={editData.mission_end_date || ''}
                        onChange={(e) => handleInputChange(e, 'mission_end_date')}
                        className="edit-input"
                      />
                    ) : (
                      formatDate(stagiaire.mission_end_date)
                    )}
                  </td>
                  
                  <td className="tasks-cell">
                    <span className="task-badge">{stagiaire.tasks.length}</span>
                    {stagiaire.tasks.length > 0 && (
                      <div className="task-tooltip">
                        {stagiaire.tasks.map((task, idx) => (
                          <div key={idx} className="task-item">
                            📌 {task.task_title}
                            <small>({formatDate(task.task_due_date)})</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  
                  <td className="actions-cell">
                    {editingId === stagiaire.stagiaire_id ? (
                      <div className="action-buttons">
                        <button
                          onClick={handleSave}
                          className="action-btn save-btn"
                          title="Enregistrer"
                        >
                          💾 Enregistrer
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="action-btn cancel-btn"
                          title="Annuler"
                        >
                          ❌ Annuler
                        </button>
                      </div>
                    ) : (
                      <div className="action-buttons">
                        <button
                          onClick={() => handleEdit(stagiaire)}
                          className="action-btn edit-btn"
                          title="Modifier"
                        >
                          ✏️ Modifier
                        </button>
                        <button
                          onClick={() => handleDelete(stagiaire.stagiaire_id)}
                          className="action-btn delete-btn"
                          title="Supprimer"
                        >
                          🗑️ Supprimer
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="stagiaires-footer">
        <button onClick={loadStagiaires} className="refresh-btn">
          🔄 Actualiser la liste
        </button>
      </div>
    </div>
  );
}
