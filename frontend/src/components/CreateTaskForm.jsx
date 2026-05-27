import { useState, useEffect } from 'react';
import { taskService, supervisorService } from '../services/api';
import './CreateTaskForm.css';

export default function CreateTaskForm({ onTaskCreated, stagiaires = [] }) {
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [localStagiaires, setLocalStagiaires] = useState(stagiaires);

  const [formData, setFormData] = useState({
    assigned_to: '',
    title: '',
    description: '',
    priority: 'medium',
    due_date: '',
  });

  useEffect(() => {
    // Si pas de stagiaires fournis, les charger
    if (localStagiaires.length === 0) {
      loadStagiaires();
    } else {
      setLocalStagiaires(stagiaires);
    }
  }, [stagiaires]);

  const loadStagiaires = async () => {
    try {
      const response = await supervisorService.getStagiairesFullList();
      const data = Array.isArray(response) ? response : (response.data || []);
      setLocalStagiaires(data);
    } catch (err) {
      console.error('Erreur lors du chargement des stagiaires:', err);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.assigned_to) {
      setError('Sélectionnez un stagiaire');
      return;
    }

    setLoading(true);
    try {
      // Convert assigned_to to integer
      const taskDataToSend = {
        ...formData,
        assigned_to: parseInt(formData.assigned_to, 10)
      };

      await taskService.create(taskDataToSend);
      setSuccess('✅ Tâche créée avec succès! Le stagiaire a reçu une notification.');
      setFormData({
        assigned_to: '',
        title: '',
        description: '',
        priority: 'medium',
        due_date: '',
      });

      setTimeout(() => {
        setShowForm(false);
        setSuccess('');
        if (onTaskCreated) {
          onTaskCreated();
        }
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la création de la tâche');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-task-container">
      {!showForm ? (
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
          style={{ marginBottom: '1.5rem' }}
        >
          ➕ Créer une tâche pour un stagiaire
        </button>
      ) : (
        <div className="task-form-modal">
          <div className="modal-overlay" onClick={() => setShowForm(false)}></div>
          <div className="modal-content">
            <div className="modal-header">
              <h2>Créer une nouvelle tâche</h2>
              <button
                className="close-btn"
                onClick={() => setShowForm(false)}
              >
                ✕
              </button>
            </div>

            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-message">{success}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>👨‍🎓 Stagiaire visé *</label>
                <select
                  name="assigned_to"
                  value={formData.assigned_to}
                  onChange={handleChange}
                  required
                >
                  <option value="">-- Sélectionnez un stagiaire --</option>
                  {localStagiaires.map(stagiaire => (
                    <option key={stagiaire.stagiaire_id} value={stagiaire.stagiaire_id}>
                      {stagiaire.stagiaire_nom} ({stagiaire.stagiaire_email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Titre de la tâche *</label>
                <input
                  type="text"
                  name="title"
                  placeholder="Ex: Rédiger un rapport médical"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label> Contenu / Description</label>
                <textarea
                  name="description"
                  placeholder="Détails de la tâche..."
                  value={formData.description}
                  onChange={handleChange}
                  rows="4"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>⚡ Priorité</label>
                  <select name="priority" value={formData.priority} onChange={handleChange}>
                    <option value="low">🟢 Basse</option>
                    <option value="medium">🟡 Moyenne</option>
                    <option value="high">🔴 Haute</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>📅 Date limite *</label>
                  <input
                    type="date"
                    name="due_date"
                    value={formData.due_date}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? '⏳ Création...' : '✅ Créer la tâche'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


    </div>
  );
}




