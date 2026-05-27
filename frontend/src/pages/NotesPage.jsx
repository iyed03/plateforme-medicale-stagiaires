import { useEffect, useState } from 'react';
import { noteService } from '../services/api';
import './Pages.css';

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'study',
    is_private: 1,
  });

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      const response = await noteService.getAll();
      setNotes(response.data);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (checked ? 0 : 1) : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    // Validation
    if (!formData.title || !formData.content) {
      setError('❌ Veuillez remplir les champs obligatoires (Titre et Contenu)');
      setSubmitting(false);
      return;
    }

    try {
      console.log('📤 Envoi des données:', formData);

      if (selectedNote) {
        await noteService.update(selectedNote.id, formData);
        console.log('✅ Note mise à jour');
        setSuccess('✅ Note mise à jour avec succès!');
      } else {
        const response = await noteService.create(formData);
        console.log('✅ Note créée:', response.data);
        setSuccess('✅ Note créée avec succès!');
      }

      setFormData({ title: '', content: '', category: 'study', is_private: 1 });
      setShowForm(false);
      setSelectedNote(null);

      // Recharger les données
      setTimeout(() => {
        loadNotes();
        setSuccess(null);
      }, 1500);
    } catch (error) {
      console.error('❌ Erreur:', error);
      const errorMsg = error.response?.data?.detail || error.response?.data?.message || error.message || 'Erreur lors de la création de la note';
      setError(`❌ ${errorMsg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (note) => {
    setSelectedNote(note);
    setFormData({
      title: note.title,
      content: note.content,
      category: note.category,
      is_private: note.is_private,
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr ?')) {
      try {
        await noteService.delete(id);
        loadNotes();
      } catch (error) {
        console.error('Erreur:', error);
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setSelectedNote(null);
    setFormData({ title: '', content: '', category: 'study', is_private: 1 });
  };

  if (loading) return <div className="page-container"><div className="loading">Chargement...</div></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Mes notes personnelles</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setShowForm(true);
            setSelectedNote(null);
            setError(null);
            setSuccess(null);
          }}
        >
          {showForm ? 'Annuler' : '📒 Nouvelle note'}
        </button>
      </div>

      {success && <div className="success-message">{success}</div>}
      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <div className="content-wrapper" style={{ marginBottom: '2rem' }}>
          <h2>{selectedNote ? 'Modifier la note' : 'Nouvelle note'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Titre *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                disabled={submitting}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Catégorie</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  disabled={submitting}
                >
                  <option value="study">📚 Étude</option>
                  <option value="reflection">💭 Réflexion</option>
                  <option value="case_analysis">🔬 Analyse de cas</option>
                  <option value="other">📝 Autre</option>
                </select>
              </div>
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    name="is_private"
                    checked={formData.is_private === 1}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {' '}🔒 Privée
                </label>
              </div>
            </div>
            <div className="form-group">
              <label>Contenu *</label>
              <textarea
                name="content"
                value={formData.content}
                onChange={handleChange}
                required
                style={{ minHeight: '200px' }}
                disabled={submitting}
              />
            </div>
            <div className="button-group">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? '⏳ En cours...' : (selectedNote ? 'Mettre à jour' : 'Créer')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCancel}
                disabled={submitting}
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Vue en cartes */}
      <div className="content-wrapper" style={{ marginBottom: '2rem' }}>
        <h2 style={{ marginTop: 0 }}>📇 Aperçu des notes</h2>
        {notes.length === 0 ? (
          <div className="empty-state">Aucune note</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1.5rem' }}>
            {notes.map(note => (
              <div
                key={note.id}
                style={{
                  background: '#f9f9f9',
                  padding: '1.5rem',
                  borderRadius: '8px',
                  border: '1px solid #ddd',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <h3 style={{ margin: '0 0 0.5rem 0', color: '#333' }}>{note.title}</h3>
                <p style={{ margin: '0.5rem 0', color: '#666', fontSize: '0.9rem' }}>
                  📁 {note.category} {note.is_private === 1 && '🔒 Privée'}
                </p>
                <p style={{ margin: '1rem 0', color: '#555', flex: 1, whiteSpace: 'pre-wrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {note.content.substring(0, 100)}...
                </p>
                <p style={{ margin: '0.5rem 0', color: '#999', fontSize: '0.85rem' }}>
                  {new Date(note.created_at).toLocaleDateString('fr-FR')}
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                  <button className="btn btn-secondary" onClick={() => handleEdit(note)} style={{ flex: 1 }}>Éditer</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(note.id)} style={{ flex: 1 }}>Supprimer</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tableau d'historique des notes */}
      <div className="content-wrapper">
        <h2 style={{ marginTop: 0 }}>📜 Historique des notes ({notes.length})</h2>
        {notes.length === 0 ? (
          <div className="empty-state">Aucune note créée</div>
        ) : (
          <div className="table-container">
            <table className="notes-history-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Titre</th>
                  <th>Catégorie</th>
                  <th>Type</th>
                  <th>Date de création</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {notes.map(note => (
                  <tr key={note.id}>
                    <td className="id-cell">#{note.id}</td>
                    <td className="title-cell">
                      <strong>{note.title}</strong>
                      <br />
                      <span style={{ color: '#999', fontSize: '0.85rem' }}>
                        {note.content.substring(0, 60)}...
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {note.category === 'study' && '📚 Étude'}
                      {note.category === 'reflection' && '💭 Réflexion'}
                      {note.category === 'case_analysis' && '🔬 Analyse de cas'}
                      {note.category === 'other' && '📝 Autre'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {note.is_private === 1 ? '🔒 Privée' : '🌍 Publique'}
                    </td>
                    <td className="date-cell">
                      {new Date(note.created_at).toLocaleDateString('fr-FR', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit'
                      })}
                      <br />
                      <span style={{ fontSize: '0.8rem', color: '#bbb' }}>
                        {new Date(note.created_at).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleEdit(note)}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', marginRight: '0.5rem' }}
                      >
                        ✏️ Éditer
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleDelete(note.id)}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                      >
                        🗑️ Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
