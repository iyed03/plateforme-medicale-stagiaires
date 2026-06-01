import { useEffect, useRef, useState } from 'react';
import { chatbotService } from '../services/api';
import './Pages.css';

export default function ChatbotPage() {
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [ragEnabled, setRagEnabled] = useState(false);
  const [documentsCount, setDocumentsCount] = useState(0);
  const [documents, setDocuments] = useState([]);
  const [statusLoading, setStatusLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef(null);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const canManageDocuments = user?.role === 'medecin';

  const loadStatus = async () => {
    const res = await chatbotService.getStatus();
    setAiEnabled(res.data.ai_enabled);
    setRagEnabled(res.data.rag_enabled);
    setDocumentsCount(res.data.documents_count ?? 0);
  };

  const loadDocuments = async () => {
    try {
      const res = await chatbotService.listDocuments();
      setDocuments(res.data || []);
    } catch {
      setDocuments([]);
    }
  };

  useEffect(() => {
    Promise.all([loadStatus(), loadDocuments()])
      .catch(console.error)
      .finally(() => setStatusLoading(false));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const clearConversation = () => setMessages([]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await chatbotService.uploadDocument(file);
      await loadStatus();
      await loadDocuments();
      e.target.value = '';
    } catch (err) {
      alert(err.response?.data?.detail || 'Erreur lors de l\'upload');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (filename) => {
    if (!window.confirm(`Supprimer « ${filename} » ?`)) return;
    try {
      await chatbotService.deleteDocument(filename);
      await loadStatus();
      await loadDocuments();
    } catch (err) {
      alert(err.response?.data?.detail || 'Erreur lors de la suppression');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    const text = messageInput.trim();
    if (!text || loading) return;

    const userMsg = { role: 'user', content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setMessageInput('');
    setLoading(true);

    try {
      const history = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const response = await chatbotService.ask(text, history);
      setAiEnabled(response.data.ai_enabled);
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content: response.data.reply,
          sources: response.data.sources || [],
        },
      ]);
    } catch (error) {
      console.error('Erreur:', error);
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content:
            'Erreur de connexion au serveur. Vérifiez que le backend tourne sur http://localhost:8000',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (statusLoading) {
    return (
      <div className="page-container">
        <div className="loading">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>🤖 Chatbot Médical</h1>
        <p>
          {ragEnabled ? (
            <>
              Mode <strong>RAG</strong> — réponses basées sur{' '}
              <strong>{documentsCount} document{documentsCount !== 1 ? 's' : ''}</strong>
              {aiEnabled ? ' · IA Groq active' : ' · clé API manquante'}
            </>
          ) : (
            <>
              Assistant général —{' '}
              <strong>{aiEnabled ? 'Mode IA actif' : 'Mode local (clé API manquante)'}</strong>
            </>
          )}
        </p>
      </div>

      {ragEnabled && (
        <div className="content-wrapper" style={{ marginBottom: '1rem', padding: '1rem' }}>
          <h3 style={{ marginTop: 0 }}>📚 Base documentaire</h3>
          <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
            Le chatbot répond uniquement à partir de ces fichiers (.txt, .md ou .pdf).
            {!canManageDocuments && (
              <span style={{ display: 'block', marginTop: '0.35rem' }}>
                Seul un médecin peut ajouter ou supprimer des documents.
              </span>
            )}
          </p>
          {documents.length > 0 ? (
            <ul style={{ margin: '0 0 1rem', paddingLeft: '1.25rem' }}>
              {documents.map((doc) => (
                <li key={doc.filename} style={{ marginBottom: '0.35rem' }}>
                  {doc.filename}
                  {canManageDocuments && (
                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(doc.filename)}
                      style={{
                        marginLeft: '0.5rem',
                        fontSize: '0.8rem',
                        color: '#dc2626',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      supprimer
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: '#999' }}>Aucun document — ajoutez-en un ci-dessous.</p>
          )}
          {canManageDocuments && (
            <label className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-block' }}>
              {uploading ? 'Envoi…' : 'Ajouter un document (.txt, .md, .pdf)'}
              <input
                type="file"
                accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"
                onChange={handleUpload}
                disabled={uploading}
                style={{ display: 'none' }}
              />
            </label>
          )}
        </div>
      )}

      <div
        className="content-wrapper"
        style={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '500px',
          padding: '1rem',
        }}
      >
        <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={clearConversation}
            disabled={messages.length === 0}
          >
            Effacer la conversation
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            marginBottom: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            minHeight: '400px',
          }}
        >
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#999', marginTop: '2rem' }}>
              {ragEnabled
                ? 'Posez une question sur le contenu de vos documents…'
                : 'Posez une question médicale pour commencer…'}
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    maxWidth: '75%',
                    padding: '1rem',
                    borderRadius: '8px',
                    background: msg.role === 'user' ? '#667eea' : '#f0f0f0',
                    color: msg.role === 'user' ? 'white' : '#333',
                    whiteSpace: 'pre-wrap',
                    wordWrap: 'break-word',
                  }}
                >
                  {msg.content}
                  {msg.sources?.length > 0 && (
                    <div
                      style={{
                        marginTop: '0.75rem',
                        paddingTop: '0.5rem',
                        borderTop: '1px solid #ddd',
                        fontSize: '0.8rem',
                        color: '#666',
                      }}
                    >
                      Sources : {msg.sources.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div style={{ color: '#999', fontStyle: 'italic' }}>Recherche dans les documents…</div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={sendMessage} style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder={
              ragEnabled
                ? 'Question sur vos documents…'
                : 'Posez votre question...'
            }
            disabled={loading}
            style={{
              flex: 1,
              padding: '0.75rem',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '1rem',
            }}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            Envoyer
          </button>
        </form>
      </div>
    </div>
  );
}
