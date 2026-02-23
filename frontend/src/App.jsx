import { useState, useEffect, useRef } from 'react';
import { generateSessionId, formatTime } from './utils';
import './App.css';

const API_BASE_URL = 'http://localhost:3001/api';

function App() {
  const [sessionId, setSessionId] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionsList, setSessionsList] = useState([]); // Store history list
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Initial Load
  useEffect(() => {
    // 1. Fetch the list of all sessions
    fetchSessionsList();

    // 2. Load active session or create new
    let storedSessionId = localStorage.getItem('chat_sessionId');
    if (!storedSessionId) {
      storedSessionId = generateSessionId();
      localStorage.setItem('chat_sessionId', storedSessionId);
    }
    setSessionId(storedSessionId);
    loadConversationHistory(storedSessionId);
  }, []);

  // --- API CALLS ---

  const fetchSessionsList = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/sessions`);
      if (response.ok) {
        const data = await response.json();
        setSessionsList(data);
      }
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  };

  const loadConversationHistory = async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/conversations/${id}`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (error) {
      console.error('Error fetching conversation history:', error);
    }
  };

  const handleDeleteSession = async (e, idToDelete) => {
    e.stopPropagation(); // Stop click from triggering "Switch Session"
    if (!window.confirm("Are you sure you want to delete this chat?")) return;

    try {
      const response = await fetch(`${API_BASE_URL}/sessions/${idToDelete}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        // Remove from UI list
        setSessionsList((prev) => prev.filter((session) => session.sessionId !== idToDelete));
        
        // If we deleted the CURRENT session, create a new one
        if (idToDelete === sessionId) {
          handleNewChat();
        }
      }
    } catch (error) {
      console.error('Error deleting session:', error);
    }
  };

  // --- HANDLERS ---

  const handleSwitchSession = (id) => {
    setSessionId(id);
    localStorage.setItem('chat_sessionId', id);
    loadConversationHistory(id);
  };

  const handleNewChat = () => {
    const newSessionId = generateSessionId();
    localStorage.setItem('chat_sessionId', newSessionId);
    setSessionId(newSessionId);
    setMessages([]);
    fetchSessionsList(); // Refresh list to show the old one in history
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessageText = inputValue.trim();
    setInputValue('');
    setIsLoading(true);

    const tempUserMessage = { role: 'user', content: userMessageText, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, tempUserMessage]);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, message: userMessageText })
      });

      const data = await response.json();
      if (response.ok) {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.reply, created_at: new Date().toISOString() }]);
        fetchSessionsList(); // Update timestamps in sidebar
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-layout">
      {/* SIDEBAR: HISTORY */}
      <div className="sidebar">
        <button onClick={handleNewChat} className="new-chat-btn full-width">
          + New Chat
        </button>
        <div className="sessions-list">
          <h3>History</h3>
          {sessionsList.map((session) => (
            <div 
              key={session.sessionId} 
              className={`session-item ${session.sessionId === sessionId ? 'active' : ''}`}
              onClick={() => handleSwitchSession(session.sessionId)}
            >
              <div className="session-info">
                <span className="session-id">Chat {session.sessionId.substring(0, 6)}</span>
                <span className="session-date">{new Date(session.lastUpdated).toLocaleDateString()}</span>
              </div>
              <button 
                className="delete-btn" 
                onClick={(e) => handleDeleteSession(e, session.sessionId)}
                title="Delete Chat"
              >
                🗑️
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* MAIN CHAT AREA */}
      <div className="chat-container">
        <div className="chat-header">
          <h2>Product Support</h2>
          <span className="timestamp">Session ID: {sessionId.substring(0, 8)}...</span>
        </div>

        <div className="chat-messages">
          {messages.length === 0 && <div className="empty-state">Start a new conversation!</div>}
          
          {messages.map((msg, index) => (
            <div key={index} className={`message-wrapper ${msg.role}`}>
              <div className="message-bubble">{msg.content}</div>
              <span className="timestamp">{formatTime(msg.created_at)}</span>
            </div>
          ))}
          {isLoading && <div className="loading-indicator">Assistant is typing...</div>}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSendMessage} className="chat-input-area">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask a question..."
            className="chat-input"
            disabled={isLoading}
          />
          <button type="submit" className="send-btn" disabled={isLoading || !inputValue.trim()}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;