import { useEffect, useState } from 'react';
import { notificationService } from '../services/api';
import './Pages.css';

export default function NotificationsPage({ user }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all'); // all, read, unread
  const [sortBy, setSortBy] = useState('recent'); // recent, oldest

  useEffect(() => {
    loadNotifications();
    // Recharger chaque 30 secondes
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const response = await notificationService.getAll();
      let data = Array.isArray(response) ? response : (response.data || []);

      // Appliquer les filtres
      if (filter === 'read') {
        data = data.filter(n => n.is_read);
      } else if (filter === 'unread') {
        data = data.filter(n => !n.is_read);
      }

      // Appliquer le tri
      if (sortBy === 'recent') {
        data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      } else if (sortBy === 'oldest') {
        data.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      }

      setNotifications(data);
    } catch (error) {
      console.error('Erreur lors du chargement:', error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await notificationService.markAsRead(notificationId);
      loadNotifications();
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      loadNotifications();
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const handleDelete = async (notificationId) => {
    try {
      await notificationService.delete(notificationId);
      loadNotifications();
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      'task': '📌',
      'complaint': '⚠️',
      'request': '❓',
      'assignment': '📋',
      'other': 'ℹ️'
    };
    return icons[type] || 'ℹ️';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const totalCount = notifications.length;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>🔔 Historique des Notifications</h1>
        <p>Vous avez {unreadCount} notification{unreadCount !== 1 ? 's' : ''} non lue{unreadCount !== 1 ? 's' : ''}</p>
      </div>

      {/* Contrôles */}
      <div className="dashboard-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setFilter('all'); loadNotifications(); }}
            >
              Tous ({totalCount})
            </button>
            <button
              className={`btn ${filter === 'unread' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setFilter('unread'); loadNotifications(); }}
            >
              Non lues ({unreadCount})
            </button>
            <button
              className={`btn ${filter === 'read' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setFilter('read'); loadNotifications(); }}
            >
              Lues ({totalCount - unreadCount})
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {unreadCount > 0 && (
              <button
                className="btn btn-primary"
                onClick={handleMarkAllAsRead}
              >
                ✓ Tout marquer comme lu
              </button>
            )}
            <select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); loadNotifications(); }}
              style={{
                padding: '0.5rem',
                borderRadius: '4px',
                border: '1px solid #ddd',
                fontFamily: 'inherit'
              }}
            >
              <option value="recent">Plus récentes</option>
              <option value="oldest">Plus anciennes</option>
            </select>
          </div>
        </div>
      </div>

      {/* Liste des notifications */}
      <div className="dashboard-section">
        {loading ? (
          <div className="loading">Chargement des notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">
            <p>Aucune notification</p>
            {filter !== 'all' && (
              <button
                className="btn btn-secondary"
                onClick={() => { setFilter('all'); loadNotifications(); }}
              >
                Afficher toutes les notifications
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {notifications.map(notif => (
              <div
                key={notif.id}
                style={{
                  padding: '1.5rem',
                  borderRadius: '8px',
                  border: `2px solid ${notif.is_read ? '#eee' : '#667eea'}`,
                  background: notif.is_read ? '#f9f9f9' : '#f0f4ff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  transition: 'all 0.3s'
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '1.5rem' }}>
                      {getNotificationIcon(notif.notification_type)}
                    </span>
                    <h3 style={{ margin: 0, color: '#333' }}>
                      {notif.title}
                      {!notif.is_read && (
                        <span style={{
                          display: 'inline-block',
                          background: '#667eea',
                          color: 'white',
                          fontSize: '0.75rem',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          marginLeft: '0.5rem'
                        }}>
                          Nouveau
                        </span>
                      )}
                    </h3>
                  </div>
                  <p style={{ margin: '0.5rem 0', color: '#555' }}>
                    {notif.message}
                  </p>
                  <small style={{ color: '#999' }}>
                    {formatDate(notif.created_at)}
                  </small>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                  {!notif.is_read && (
                    <button
                      className="btn btn-secondary"
                      onClick={() => handleMarkAsRead(notif.id)}
                      style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                      title="Marquer comme lu"
                    >
                      ✓ Lire
                    </button>
                  )}
                  <button
                    className="btn btn-danger"
                    onClick={() => handleDelete(notif.id)}
                    style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    title="Supprimer"
                  >
                    🗑️ Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

