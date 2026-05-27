import { useEffect, useState, useCallback } from 'react';
import { patientService } from '../services/api';
import './Pages.css';

function getAgeFromDob(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age -= 1;
  return age;
}

function formatDateFr(dob) {
  if (!dob) return '—';
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return dob;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function getCardiacStatusSummary(patient) {
  const h = (patient.medical_history || '').toLowerCase();
  if (h.includes('hta') || h.includes('hypertension') || h.includes('tension')) {
    return 'Pathologie / facteur de risque : hypertension artérielle — suivi cardiovasculaire recommandé.';
  }
  if (h.includes('diab')) {
    return 'Comorbidité métabolique (diabète) : facteur de risque cardiovasculaire majeur, surveillance renforcée.';
  }
  if (h.includes('asthme')) {
    return 'Comorbidité respiratoire ; à intégrer dans l\'appréciation de l\'effort et du suivi global.';
  }
  if (h.includes('aucun') || h.includes('néant')) {
    return 'Antécédents cardiovasculaires : à préciser en consultation ; le suivi cible des facteurs de risque.';
  }
  return 'Patient pris en charge dans un contexte d\'affection ou de suivi cardiovasculaire (détails ci-dessous).';
}

export default function PatientsPage() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewPatient, setViewPatient] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGender, setFilterGender] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: '',
    contact: '',
    email: '',
    address: '',
    medical_history: '',
    allergies: '',
    current_medications: '',
  });

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserRole(user?.role || null);
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      const response = await patientService.getAll();
      setPatients(response.data);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  // Derived list: search + filter
  const filteredPatients = patients.filter((p) => {
    const name = `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase();
    const matchesSearch = searchTerm.trim() === '' || name.includes(searchTerm.toLowerCase()) || (p.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGender = !filterGender || (p.gender || '').toLowerCase() === filterGender.toLowerCase();
    return matchesSearch && matchesGender;
  });

  const totalPages = Math.max(1, Math.ceil(filteredPatients.length / pageSize));
  const pagedPatients = filteredPatients.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    // reset page when filters change
    setCurrentPage(1);
  }, [searchTerm, filterGender, pageSize]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // form submit guard: only medecin may create or update
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (userRole !== 'medecin') {
      alert("Seuls les médecins peuvent ajouter ou modifier des patients.");
      return;
    }
    try {
      if (editingId) {
        await patientService.update(editingId, formData);
        setEditingId(null);
      } else {
        await patientService.create(formData);
      }
      setFormData({
        first_name: '', last_name: '', date_of_birth: '', gender: '',
        contact: '', email: '', address: '', medical_history: '',
        allergies: '', current_medications: '',
      });
      setShowForm(false);
      loadPatients();
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr ?')) {
      try {
        await patientService.delete(id);
        setViewPatient((current) => (current?.id === id ? null : current));
        loadPatients();
      } catch (error) {
        console.error('Erreur:', error);
      }
    }
  };

  const handleView = async (id) => {
    try {
      const resp = await patientService.getOne(id);
      setViewPatient(resp.data || resp);
    } catch (err) {
      console.error('Erreur lors de la récupération du patient:', err);
      // Si la récupération échoue, on reste silencieux côté UX mais logue l'erreur
    }
  };

  const startEdit = (patient) => {
    setEditingId(patient.id);
    setFormData({
      first_name: patient.first_name || '',
      last_name: patient.last_name || '',
      date_of_birth: patient.date_of_birth || '',
      gender: patient.gender || '',
      contact: patient.contact || '',
      email: patient.email || '',
      address: patient.address || '',
      medical_history: patient.medical_history || '',
      allergies: patient.allergies || '',
      current_medications: patient.current_medications || '',
    });
    setShowForm(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({
      first_name: '', last_name: '', date_of_birth: '', gender: '',
      contact: '', email: '', address: '', medical_history: '',
      allergies: '', current_medications: '',
    });
    setShowForm(false);
  };

  const closeModal = useCallback(() => setViewPatient(null), []);

  useEffect(() => {
    if (!viewPatient) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewPatient, closeModal]);

  if (loading) return <div className="page-container"><div className="loading">Chargement...</div></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Gestion des patients</h1>
        {userRole === 'medecin' && (
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Annuler' : '➕ Ajouter un patient'}
          </button>
        )}
      </div>

      {showForm && (
        <div className="content-wrapper" style={{ marginBottom: '2rem' }}>
          <h2>{editingId ? 'Modifier le patient' : 'Nouveau patient'}</h2>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Prénom *</label>
                <input type="text" name="first_name" value={formData.first_name} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Nom *</label>
                <input type="text" name="last_name" value={formData.last_name} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Date de naissance *</label>
                <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Genre</label>
                <select name="gender" value={formData.gender} onChange={handleChange}>
                  <option value="">Sélectionner</option>
                  <option value="M">Masculin</option>
                  <option value="F">Féminin</option>
                </select>
              </div>
              <div className="form-group">
                <label>Contact</label>
                <input type="tel" name="contact" value={formData.contact} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Adresse</label>
                <textarea name="address" value={formData.address} onChange={handleChange} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Antécédents médicaux</label>
                <textarea name="medical_history" value={formData.medical_history} onChange={handleChange} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Allergies</label>
                <textarea name="allergies" value={formData.allergies} onChange={handleChange} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>Médicaments actuels</label>
                <textarea name="current_medications" value={formData.current_medications} onChange={handleChange} />
              </div>
            </div>
            <div className="button-group">
              <button type="submit" className="btn btn-primary">{editingId ? 'Mettre à jour' : 'Créer'}</button>
              {editingId && (
                <button type="button" className="btn btn-secondary" style={{ marginLeft: '0.5rem' }} onClick={cancelEdit}>Annuler</button>
              )}
            </div>
          </form>
        </div>
      )}

      <div className="content-wrapper">
        <div className="table-toolbar" style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Rechercher par nom ou email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '0.5rem', flex: 1 }}
          />
          <select value={filterGender} onChange={(e) => setFilterGender(e.target.value)} style={{ padding: '0.5rem' }}>
            <option value="">Toutes</option>
            <option value="M">Masculin</option>
            <option value="F">Féminin</option>
          </select>
          <select value={pageSize} onChange={(e) => setPageSize(parseInt(e.target.value, 10))} style={{ padding: '0.5rem' }}>
            <option value={5}>5 / page</option>
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
          </select>
        </div>

        {filteredPatients.length === 0 ? (
          <div className="empty-state">Aucun patient trouvé</div>
        ) : (
          <>
            <div className="table-container" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Prénom</th>
                    <th>Date de naissance</th>
                    <th>Âge</th>
                    <th>Genre</th>
                    <th>Email</th>
                    <th>Contact</th>
                    <th style={{ minWidth: '160px', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedPatients.map((patient) => (
                    <tr key={patient.id}>
                      <td>{patient.last_name}</td>
                      <td>{patient.first_name}</td>
                      <td>{patient.date_of_birth ? formatDateFr(patient.date_of_birth) : '—'}</td>
                      <td>{getAgeFromDob(patient.date_of_birth) != null ? `${getAgeFromDob(patient.date_of_birth)} ans` : '—'}</td>
                      <td>{patient.gender === 'M' ? 'M' : patient.gender === 'F' ? 'F' : '—'}</td>
                      <td>{patient.email}</td>
                      <td>{patient.contact}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Voir"
                          aria-label={`Voir ${patient.first_name} ${patient.last_name}`}
                          onClick={() => handleView(patient.id)}
                          style={{ padding: '6px 8px', fontSize: '1.1rem', marginRight: '0.5rem' }}
                        >
                          👁️
                        </button>
                        {userRole === 'medecin' && (
                          <>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Éditer"
                              aria-label={`Éditer ${patient.first_name} ${patient.last_name}`}
                              onClick={() => startEdit(patient)}
                              style={{ padding: '6px 8px', fontSize: '1.1rem', marginRight: '0.5rem' }}
                            >
                              ✏️
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Supprimer"
                              aria-label={`Supprimer ${patient.first_name} ${patient.last_name}`}
                              onClick={() => handleDelete(patient.id)}
                              style={{ padding: '6px 8px', fontSize: '1.1rem', color: '#fff', background: '#d9534f', border: 'none', borderRadius: '4px' }}
                            >
                              🗑️
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination" style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button className="btn" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>Préc</button>
              <span>Page {currentPage} / {totalPages}</span>
              <button className="btn" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Suiv</button>
            </div>
          </>
        )}
      </div>

      <div
        className={`modal patient-cardiac-modal${viewPatient ? ' active' : ''}`}
        onClick={closeModal}
        role="presentation"
        aria-hidden={!viewPatient}
      >
        {viewPatient && (
          <div
            className="modal-content patient-cardiac-modal__content"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="patient-cardiac-title"
          >
            <div className="modal-header patient-cardiac-modal__header">
              <div>
                <h2 id="patient-cardiac-title">Fiche cardiovasculaire</h2>
                <p className="patient-cardiac-modal__subtitle">
                  Suivi patient — pathologies et facteurs de risque cardiaques
                </p>
              </div>
              <button type="button" className="close-btn" onClick={closeModal} aria-label="Fermer">
                &times;
              </button>
            </div>

            <div className="patient-cardiac-modal__identity">
              <h3>
                {viewPatient.last_name} {viewPatient.first_name}
              </h3>
              <ul className="patient-cardiac-modal__meta">
                <li>
                  <span>Date de naissance</span>
                  {formatDateFr(viewPatient.date_of_birth)}
                </li>
                <li>
                  <span>Âge</span>
                  {getAgeFromDob(viewPatient.date_of_birth) != null
                    ? `${getAgeFromDob(viewPatient.date_of_birth)} ans`
                    : '—'}
                </li>
                <li>
                  <span>Genre</span>
                  {viewPatient.gender === 'M' ? 'Masculin' : viewPatient.gender === 'F' ? 'Féminin' : '—'}
                </li>
                <li>
                  <span>Contact</span>
                  {viewPatient.contact || '—'}
                </li>
                <li>
                  <span>Email</span>
                  {viewPatient.email || '—'}
                </li>
              </ul>
            </div>

            <section className="patient-cardiac-modal__section patient-cardiac-modal__section--state">
              <h4>État de suivi (cardiologie)</h4>
              <p className="patient-cardiac-modal__state-text">{getCardiacStatusSummary(viewPatient)}</p>
            </section>

            <section className="patient-cardiac-modal__section">
              <h4>Pathologie, antécédents & comorbidités</h4>
              <p className="patient-cardiac-modal__block">
                {viewPatient.medical_history?.trim() || "Non renseigné — à compléter lors de l'entretien clinique."}
              </p>
            </section>

            <div className="patient-cardiac-modal__grid">
              <section className="patient-cardiac-modal__section">
                <h4>Allergies (médicamenteuses, alimentaires…)</h4>
                <p className="patient-cardiac-modal__block">
                  {viewPatient.allergies?.trim() || 'Non renseigné'}
                </p>
              </section>
              <section className="patient-cardiac-modal__section">
                <h4>Traitement actuel (cardiaque & associé)</h4>
                <p className="patient-cardiac-modal__block">
                  {viewPatient.current_medications?.trim() || 'Non renseigné'}
                </p>
              </section>
            </div>

            {viewPatient.address?.trim() && (
              <section className="patient-cardiac-modal__section">
                <h4>Adresse</h4>
                <p className="patient-cardiac-modal__block">{viewPatient.address}</p>
              </section>
            )}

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
