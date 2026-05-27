import { useEffect, useState } from 'react';
import { forumService } from '../services/api';
import './Pages.css';

export default function ForumPage() {
  const [loading, setLoading] = useState(true);
  const [supervisors, setSupervisors] = useState([]);
  const [messageFormData, setMessageFormData] = useState({
    subject: '',
    message: '',
  });
  const [messageSuccess, setMessageSuccess] = useState(false);

  useEffect(() => {
    loadSupervisors();
  }, []);

  const loadSupervisors = async () => {
    try {
      const response = await forumService.getSupervisors();
      setSupervisors(response.data);
    } catch (error) {
      console.error('Erreur lors du chargement des superviseurs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMessageFormChange = (e) => {
    setMessageFormData({ ...messageFormData, [e.target.name]: e.target.value });
  };

  const handleSendMessageToSupervisor = async (e) => {
    e.preventDefault();
    if (!messageFormData.subject.trim() || !messageFormData.message.trim()) {
      alert('Veuillez remplir tous les champs');
      return;
    }
    try {
      await forumService.sendMessageToSupervisor({
        subject: messageFormData.subject,
        message: messageFormData.message,
      });
      setMessageFormData({ subject: '', message: '' });
      setMessageSuccess(true);
      setTimeout(() => setMessageSuccess(false), 3000);
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
      alert('Erreur lors de l\'envoi du message');
    }
  };

  if (loading) return <div className="page-container"><div className="loading">Chargement...</div></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>📧 Contacter le Médecin Superviseur</h1>
      </div>

      {messageSuccess && (
        <div style={{
          backgroundColor: '#d4edda',
          color: '#155724',
          padding: '1rem',
          borderRadius: '4px',
          marginBottom: '1rem',
          border: '1px solid #c3e6cb'
        }}>
          ✓ Message envoyé avec succès à {supervisors[0]?.full_name}!
        </div>
      )}

      {supervisors.length > 0 && (
        <div className="content-wrapper" style={{ backgroundColor: '#f0f7ff', borderLeft: '4px solid #007bff' }}>
          <h2>📧 Envoyer une demande au médecin superviseur</h2>
          <p style={{ color: '#666', marginBottom: '1rem' }}>
            <strong>Destinataire:</strong> {supervisors[0]?.full_name} ({supervisors[0]?.medical_specialty})<br/>
            <strong>Email:</strong> {supervisors[0]?.email}
          </p>
          <form onSubmit={handleSendMessageToSupervisor}>
            <div className="form-group">
              <label>Titre de la demande *</label>
              <input
                type="text"
                name="subject"
                value={messageFormData.subject}
                onChange={handleMessageFormChange}
                placeholder="Ex: Question sur un patient, Demande de conseil..."
                required
              />
            </div>
            <div className="form-group">
              <label>Contenu de la demande *</label>
              <textarea
                name="message"
                value={messageFormData.message}
                onChange={handleMessageFormChange}
                placeholder="Décrivez votre demande en détail..."
                required
                style={{ minHeight: '200px' }}
              />
            </div>
            <div className="button-group">
              <button type="submit" className="btn btn-primary">✉️ Envoyer la demande</button>
            </div>
          </form>
        </div>
      )}

      {supervisors.length === 0 && (
        <div style={{
          backgroundColor: '#fff3cd',
          color: '#856404',
          padding: '1rem',
          borderRadius: '4px',
          marginBottom: '1rem',
          border: '1px solid #ffeeba'
        }}>
          ⚠️ Aucun superviseur disponible pour le moment.
        </div>
      )}
    </div>
  );
}
