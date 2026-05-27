import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../services/api';
import './NotificationBell.css';

export default function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showPanel, setShowPanel] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadNotifications();
    // Recharger les notifications chaque 30 secondes
    const interval = setInterval(loadNotifications, 30000);
    // WebSocket connection for real-time notifications
    let ws;
    const token = localStorage.getItem('token');
    if (token) {
      try {
        ws = new WebSocket(`ws://localhost:8000/api/notifications/ws/notifications?token=${token}`);
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            // Recharger immédiatement les notifications
            loadNotifications();
            // Dispatcher un event global pour que d'autres composants (ex: table des stagiaires) se rafraîchissent
            window.dispatchEvent(new CustomEvent('notification:received', { detail: data }));
          } catch (e) {
            console.error('Invalid WS message', e);
          }
        };
        ws.onopen = () => console.log('WS notifications connected');
        ws.onclose = () => console.log('WS notifications disconnected');
        ws.onerror = (e) => console.error('WS error', e);
      } catch (e) {
        console.error('Erreur WebSocket:', e);
      }
    }
    return () => {
      clearInterval(interval);
      if (ws) try { ws.close(); } catch (e) {}
    };
  }, []);

  const loadNotifications = async () => {
    try {
      const countResponse = await notificationService.getUnreadCount();
      setUnreadCount(countResponse.data.unread_count);
      
      const notificationsResponse = await notificationService.getAll();
      setNotifications(notificationsResponse.data.slice(0, 5)); // Dernières 5
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await notificationService.markAsRead(notificationId);
      loadNotifications();
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      loadNotifications();
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const handleDelete = async (notificationId) => {
    try {
      await notificationService.delete(notificationId);
      loadNotifications();
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const handleViewAll = () => {
    setShowPanel(false);
    navigate('/notifications');
  };

  return (
    <div className="notification-bell-container">
      <button 
        className="bell-button"
        onClick={() => setShowPanel(!showPanel)}
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {showPanel && (
        <div className="notification-panel">
          <div className="panel-header">
            <h3>🔔 Notifications ({unreadCount})</h3>
            {unreadCount > 0 && (
              <button 
                className="mark-all-btn"
                onClick={handleMarkAllAsRead}
              >
                Tout marquer comme lu
              </button>
            )}
          </div>

          <div className="notifications-list">
            {notifications.length === 0 ? (
              <div className="empty-notifications">
                ✓ Aucune notification
              </div>
            ) : (
              notifications.map(notif => (
                <div 
                  key={notif.id} 
                  className={`notification-item ${notif.is_read ? 'read' : 'unread'}`}
                >
                  <div className="notif-content">
                    <div className="notif-icon">
                      {notif.notification_type === 'task' && '📌'}
                      {notif.notification_type === 'complaint' && '⚠️'}
                      {notif.notification_type === 'request' && '❓'}
                      {notif.notification_type === 'other' && 'ℹ️'}
                    </div>
                    <div className="notif-text">
                      <p className="notif-title">{notif.title}</p>
                      <p className="notif-message">{notif.message}</p>
                      <small className="notif-time">
                        {new Date(notif.created_at).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </small>
                    </div>
                  </div>
                  <div className="notif-actions">
                    {!notif.is_read && (
                      <button
                        className="read-btn"
                        onClick={() => handleMarkAsRead(notif.id)}
                        title="Marquer comme lu"
                      >
                        ✓
                      </button>
                    )}
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(notif.id)}
                      title="Supprimer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="panel-footer">
              <button
                className="view-all-btn"
                onClick={handleViewAll}
              >
                Voir toutes les notifications →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
