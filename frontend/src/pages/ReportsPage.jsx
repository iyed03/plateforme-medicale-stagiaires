import { useEffect, useState, useCallback } from 'react';
import { reportService, patientService } from '../services/api';
import './Pages.css';

function formatDateFr(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function ReportsPage({ user }) {
  const [reports, setReports] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewReport, setViewReport] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    patient_id: '',
    title: '',
    diagnosis: '',
    symptoms: '',
    treatment: '',
    notes: '',
    report_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [reportsResponse, patientsResponse] = await Promise.all([
        reportService.getAll(),
        patientService.getAll()
      ]);
      setReports(reportsResponse.data);
      setPatients(patientsResponse.data);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    // Validation
    if (!formData.patient_id || !formData.title) {
      setError('Veuillez remplir les champs obligatoires (Patient et Titre)');
      setSubmitting(false);
      return;
    }

    if (patients.length === 0) {
      setError('❌ Aucun patient disponible. Veuillez créer un patient d\'abord.');
      setSubmitting(false);
      return;
    }

    try {
      // Convertir patient_id en entier
      const dataToSend = {
        ...formData,
        patient_id: parseInt(formData.patient_id, 10)
      };

      console.log('📤 Envoi des données:', dataToSend);

      const response = await reportService.create(dataToSend);
      console.log('✅ Rapport créé:', response.data);

      setSuccess('✅ Rapport créé avec succès!');
      setFormData({
        patient_id: '', title: '', diagnosis: '', symptoms: '',
        treatment: '', notes: '', report_date: new Date().toISOString().split('T')[0],
      });
      setShowForm(false);

      // Recharger les données
      setTimeout(() => {
        loadData();
        setSuccess(null);
      }, 1500);
    } catch (error) {
      console.error('❌ Erreur lors de la création du rapport:', error);
      const errorMsg = error.response?.data?.detail || error.response?.data?.message || error.message || 'Erreur lors de la création du rapport';
      setError(`❌ ${errorMsg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr ?')) {
      try {
        await reportService.delete(id);
        setViewReport((r) => (r?.id === id ? null : r));
        loadData();
      } catch (error) {
        console.error('Erreur:', error);
      }
    }
  };

  const closeModal = useCallback(() => setViewReport(null), []);

  useEffect(() => {
    if (!viewReport) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewReport, closeModal]);

  if (loading) return <div className="page-container"><div className="loading">Chargement...</div></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Rapports médicaux</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setShowForm(!showForm);
            setError(null);
            setSuccess(null);
          }}
        >
          {showForm ? 'Annuler' : '📋 Créer un rapport'}
        </button>
      </div>

      {success && <div className="success-message">{success}</div>}
      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <div className="content-wrapper" style={{ marginBottom: '2rem' }}>
          <h2>Nouveau rapport</h2>

          {patients.length === 0 ? (
            <div className="error-message">
              ⚠️ Aucun patient disponible. Veuillez créer un patient d'abord via la page Patients.
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Patient * ({patients.length} disponible{patients.length > 1 ? 's' : ''})</label>
                <select
                  name="patient_id"
                  value={formData.patient_id}
                  onChange={handleChange}
                  required
                  disabled={submitting}
                >
                  <option value="">Sélectionner un patient</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Date du rapport *</label>
                <input
                  type="date"
                  name="report_date"
                  value={formData.report_date}
                  onChange={handleChange}
                  required
                  disabled={submitting}
                />
              </div>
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
              <div className="form-group">
                <label>Symptômes</label>
                <textarea
                  name="symptoms"
                  value={formData.symptoms}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
              <div className="form-group">
                <label>Diagnostic</label>
                <textarea
                  name="diagnosis"
                  value={formData.diagnosis}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
              <div className="form-group">
                <label>Traitement</label>
                <textarea
                  name="treatment"
                  value={formData.treatment}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
              <div className="button-group">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? '⏳ Création en cours...' : 'Créer'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="content-wrapper">
        <h2 style={{ marginTop: 0 }}>📜 Historique des rapports ({reports.length})</h2>
        {reports.length === 0 ? (
          <div className="empty-state">Aucun rapport créé</div>
        ) : (
          <div className="table-container">
            <table className="reports-history-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Titre</th>
                  <th>Patient</th>
                  <th>Date du rapport</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(report => {
                  const patient = patients.find(p => p.id === report.patient_id);
                  return (
                    <tr key={report.id}>
                      <td className="id-cell">#{report.id}</td>
                      <td className="title-cell">
                        <strong>{report.title}</strong>
                      </td>
                      <td className="assignee-cell">
                        {patient ? `${patient.first_name} ${patient.last_name}` : 'N/A'}
                      </td>
                      <td className="date-cell">
                        {new Date(report.report_date).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit'
                        })}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', marginRight: '0.5rem' }}
                          onClick={() => setViewReport({ report, patient })}
                        >
                          👁️ Voir
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                          onClick={() => handleDelete(report.id)}
                        >
                          🗑️ Supprimer
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div
        className={`modal patient-cardiac-modal${viewReport ? ' active' : ''}`}
        onClick={closeModal}
        role="presentation"
        aria-hidden={!viewReport}
      >
        {viewReport && (
          <div
            className="modal-content patient-cardiac-modal__content report-detail-modal__content"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-detail-title"
          >
            <div className="modal-header patient-cardiac-modal__header">
              <div>
                <h2 id="report-detail-title">Rapport médical</h2>
                <p className="patient-cardiac-modal__subtitle">
                  Cardiologie — synthèse clinique
                </p>
              </div>
              <button type="button" className="close-btn" onClick={closeModal} aria-label="Fermer">
                &times;
              </button>
            </div>

            <p className="report-detail-modal__title-line">
              <strong>{viewReport.report.title}</strong>
            </p>

            <ul className="report-detail-modal__meta">
              <li>
                <span>Date du rapport</span>
                {formatDateFr(viewReport.report.report_date)}
              </li>
              <li>
                <span>Patient</span>
                {viewReport.patient
                  ? `${viewReport.patient.last_name} ${viewReport.patient.first_name} (n°${viewReport.patient.id})`
                  : '—'}
              </li>
            </ul>

            <section className="patient-cardiac-modal__section">
              <h4>Symptômes</h4>
              <p className="patient-cardiac-modal__block">
                {viewReport.report.symptoms?.trim() || '—'}
              </p>
            </section>

            <section className="patient-cardiac-modal__section">
              <h4>Diagnostic</h4>
              <p className="patient-cardiac-modal__block">
                {viewReport.report.diagnosis?.trim() || '—'}
              </p>
            </section>

            <section className="patient-cardiac-modal__section">
              <h4>Traitement & conduite à tenir</h4>
              <p className="patient-cardiac-modal__block">
                {viewReport.report.treatment?.trim() || '—'}
              </p>
            </section>

            <section className="patient-cardiac-modal__section">
              <h4>Notes & suivi</h4>
              <p className="patient-cardiac-modal__block">
                {viewReport.report.notes?.trim() || '—'}
              </p>
            </section>

            <div className="patient-cardiac-modal__footer">
              <button type="button" className="btn btn-primary" onClick={closeModal}>
                Fermer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
