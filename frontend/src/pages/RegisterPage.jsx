import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/api';
import './AuthPages.css';

export default function RegisterPage({ onRegister }) {
  const [formData, setFormData] = useState({
    email: '',
    fullName: '',
    password: '',
    role: 'stagiaire',
    medical_specialty: ''
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await authService.register(
        formData.email,
        formData.fullName,
        formData.password,
        formData.role,
        formData.medical_specialty || null
      );
      localStorage.setItem('token', response.data.access_token || 'mock_token');
      localStorage.setItem('user', JSON.stringify(response.data));
      onRegister(response.data);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de l\'inscription');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>🏥 Inscription</h2>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="fullName"
            placeholder="Nom Complet"
            value={formData.fullName}
            onChange={handleChange}
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Mot de passe"
            value={formData.password}
            onChange={handleChange}
            required
          />
          <select
            name="role"
            value={formData.role}
            onChange={handleChange}
            required
          >
            <option value="stagiaire">Stagiaire</option>
            <option value="medecin">Médecin</option>
          </select>
           <input
             type="text"
             name="medical_specialty"
             placeholder="Spécialité médicale (ex: Cardiologie)"
             value={formData.medical_specialty}
             onChange={handleChange}
             required={formData.role === 'stagiaire'}
           />
          <button type="submit">S'inscrire</button>
        </form>
        <p>Déjà inscrit ? <a href="/login">Se connecter</a></p>
      </div>
    </div>
  );
}
