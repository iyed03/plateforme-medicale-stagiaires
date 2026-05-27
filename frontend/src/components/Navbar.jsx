import { Link, useNavigate } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import './Navbar.css';

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  const isProfessional = user?.role === 'supervisor' || user?.role === 'medecin';

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <h1>🏥 Plateforme Médicale</h1>
      </div>
      <ul className="navbar-menu">
        <li><Link to="/dashboard">Tableau de bord</Link></li>
        {/* Patients visible for all users, professionals keep their specialised links */}
        <li><Link to="/patients">Patients</Link></li>
        {!isProfessional && (
          <>
            <li><Link to="/reports">Rapports</Link></li>
            <li><Link to="/forum">Forum</Link></li>
            <li><Link to="/chatbot">Chatbot</Link></li>
            <li><Link to="/notes">Mes notes</Link></li>
          </>
        )}
          
        {isProfessional && (
          <>
            <li><Link to="/tasks">Tâches</Link></li>
            <li><Link to="/forum">Forum</Link></li>
            <li><Link to="/chatbot">Chatbot</Link></li>
          </>
        )}
      </ul>
      <div className="navbar-user">
        <NotificationBell />
        <Link to="/notifications" className="notifications-link" title="Voir toutes les notifications">
          📬 Notifications
        </Link>
        <span>{user?.full_name}</span>
        <button onClick={handleLogout}>Déconnexion</button>
      </div>
    </nav>
  );
}


