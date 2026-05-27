import React from 'react';
import './TaskHistoryModal.css';

// Stub modal - reverted to lightweight version to avoid breaking changes.
export default function TaskHistoryModal({ visible, onClose, stagiaire, tasks = [] }) {
  if (!visible) return null;
  return (
    <div className="thm-overlay">
      <div className="thm-modal">
        <div className="thm-header">
          <h3>Historique des tâches — {stagiaire?.stagiaire_nom || 'Stagiaire'}</h3>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="thm-body">
          {tasks.length === 0 ? (
            <div>Aucune tâche.</div>
          ) : (
            <ul>
              {tasks.map(t => (
                <li key={t.task_id || t.id}>{t.task_title || t.title}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="thm-footer">
          <button onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
}


