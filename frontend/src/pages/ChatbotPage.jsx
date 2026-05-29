import { useEffect, useRef, useState } from 'react';
import { chatbotService } from '../services/api';
import './Pages.css';

export default function ChatbotPage() {
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    chatbotService
      .getStatus()
      .then((res) => setAiEnabled(res.data.ai_enabled))
      .catch(console.error)
      .finally(() => setStatusLoading(false));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const clearConversation = () => setMessages([]);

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
        { role: 'assistant', content: response.data.reply },
      ]);
    } catch (error) {
      console.error('Erreur:', error);
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content:
            "Erreur de connexion au serveur. Vérifiez que le backend tourne sur http://localhost:8000",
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
          Assistant général —{' '}
          <strong>{aiEnabled ? 'Mode IA actif' : 'Mode local (clé API manquante)'}</strong>
        </p>
      </div>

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
              Posez une question médicale pour commencer…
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
                </div>
              </div>
            ))
          )}
          {loading && (
            <div style={{ color: '#999', fontStyle: 'italic' }}>Réflexion en cours…</div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={sendMessage} style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder="Posez votre question..."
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
