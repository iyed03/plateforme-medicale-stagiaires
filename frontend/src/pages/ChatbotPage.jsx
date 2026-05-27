import { useEffect, useState } from 'react';
import { chatbotService } from '../services/api';
import './Pages.css';

export default function ChatbotPage() {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const response = await chatbotService.getConversations();
      setConversations(response.data);
      if (response.data.length > 0) {
        selectConversation(response.data[0].id);
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectConversation = async (conversationId) => {
    setSelectedConversation(conversationId);
    try {
      const response = await chatbotService.getMessages(conversationId);
      setMessages(response.data);
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const createNewConversation = async () => {
    try {
      const response = await chatbotService.createConversation();
      setConversations([...conversations, response.data]);
      selectConversation(response.data.id);
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedConversation) return;

    const userMessage = messageInput;
    setMessageInput('');

    try {
      const response = await chatbotService.sendMessage(selectedConversation, userMessage);
      // Charger tous les messages à nouveau pour voir les deux (user et bot)
      const messagesResponse = await chatbotService.getMessages(selectedConversation);
      setMessages(messagesResponse.data);
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  if (loading) return <div className="page-container"><div className="loading">Chargement...</div></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>🤖 Chatbot Médical</h1>
        <p>Assistant IA pour vos questions médicales</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', gap: '2rem', minHeight: '600px' }}>
        <div className="content-wrapper" style={{ padding: '1rem' }}>
          <h3>Conversations</h3>
          <button className="btn btn-primary" onClick={createNewConversation} style={{ width: '100%', marginBottom: '1rem' }}>
            ➕ Nouvelle
          </button>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {conversations.map(conv => (
              <button
                key={conv.id}
                className={`btn ${selectedConversation === conv.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => selectConversation(conv.id)}
                style={{ textAlign: 'left', justifyContent: 'flex-start' }}
              >
                {conv.topic ? conv.topic : `Conv. ${conv.id}`}
              </button>
            ))}
          </div>
        </div>

        <div className="content-wrapper" style={{ display: 'flex', flexDirection: 'column', padding: '1rem' }}>
          {selectedConversation ? (
            <>
              <div style={{ flex: 1, overflowY: 'auto', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {messages.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#999', marginTop: '2rem' }}>
                    Commencez une conversation en posant une question...
                  </div>
                ) : (
                  messages.map((msg, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          maxWidth: '70%',
                          padding: '1rem',
                          borderRadius: '8px',
                          background: msg.sender === 'user' ? '#667eea' : '#f0f0f0',
                          color: msg.sender === 'user' ? 'white' : '#333',
                          whiteSpace: 'pre-wrap',
                          wordWrap: 'break-word',
                        }}
                      >
                        {msg.message}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={sendMessage} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Posez votre question..."
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem',
                  }}
                />
                <button type="submit" className="btn btn-primary">
                  Envoyer
                </button>
              </form>
            </>
          ) : (
            <div style={{ textAlign: 'center', color: '#999' }}>
              Créez une nouvelle conversation pour commencer
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
