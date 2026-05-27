import './App.css';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Dashboard from './pages/Dashboard';
import PatientsPage from './pages/PatientsPage';
import ReportsPage from './pages/ReportsPage';
import TasksPage from './pages/TasksPage';
import ForumPage from './pages/ForumPage';
import ChatbotPage from './pages/ChatbotPage';
import NotesPage from './pages/NotesPage';
import NotificationsPage from './pages/NotificationsPage';
import Navbar from './components/Navbar';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (token && storedUser) {
      setIsAuthenticated(true);
      setUser(JSON.parse(storedUser));
    }
  }, []);

  return (
    <Router>
      {isAuthenticated && <Navbar user={user} onLogout={() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsAuthenticated(false);
        setUser(null);
      }} />}
      
      <Routes>
        <Route 
          path="/login" 
          element={!isAuthenticated ? <LoginPage onLogin={(user) => {
            setIsAuthenticated(true);
            setUser(user);
          }} /> : <Navigate to="/dashboard" />} 
        />
        <Route 
          path="/register" 
          element={!isAuthenticated ? <RegisterPage onRegister={(user) => {
            setIsAuthenticated(true);
            setUser(user);
          }} /> : <Navigate to="/dashboard" />} 
        />
        
        {isAuthenticated ? (
          <>
            <Route path="/dashboard" element={<Dashboard user={user} />} />
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/reports" element={<ReportsPage user={user} />} />
            <Route path="/tasks" element={<TasksPage user={user} />} />
            <Route path="/forum" element={<ForumPage />} />
            <Route path="/chatbot" element={<ChatbotPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/notifications" element={<NotificationsPage user={user} />} />
            <Route path="/" element={<Navigate to="/dashboard" />} />
          </>
        ) : (
          <Route path="/" element={<Navigate to="/login" />} />
        )}
      </Routes>
    </Router>
  );
}

export default App;

