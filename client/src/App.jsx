import { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { NotifProvider } from './components/UI';
import Login      from './components/Login';
import Dashboard  from './components/Dashboard';
import Attendance from './components/Attendance';
import Schedule   from './components/Schedule';
import Teams      from './components/Teams';
import Dispatch   from './components/Dispatch';
import Tasks      from './components/Tasks';
import Barriers   from './components/Barriers';
import Vehicles   from './components/Vehicles';
import Admin      from './components/Admin';

const ROLE_LABEL = { admin: 'Администратор', dispatcher: 'Диспечер', worker: 'Работник' };

const NAV_DISPATCHER = [
  { id: 'dashboard',  label: 'Табло' },
  { id: 'attendance', label: 'Присъствие' },
  { id: 'schedule',   label: 'График' },
  { id: 'teams',      label: 'Екипи' },
  { id: 'dispatch',   label: 'Изпращане' },
  { id: 'tasks',      label: 'Задачи' },
  { id: 'barriers',   label: 'Прегради' },
  { id: 'vehicles',   label: 'Автомобили' },
];
const NAV_ADMIN   = [{ id: 'admin', label: 'Администрация' }];
const NAV_WORKER  = [{ id: 'tasks', label: 'Моята задача' }];

function AppShell() {
  const { user, logout } = useAuth();
  const [section, setSection] = useState(user.role === 'worker' ? 'tasks' : user.role === 'admin' ? 'admin' : 'dashboard');

  const navItems = user.role === 'admin' ? NAV_ADMIN : user.role === 'worker' ? NAV_WORKER : [...NAV_DISPATCHER, ...NAV_ADMIN];

  const renderSection = () => {
    switch (section) {
      case 'dashboard':  return <Dashboard />;
      case 'attendance': return <Attendance />;
      case 'schedule':   return <Schedule />;
      case 'teams':      return <Teams />;
      case 'dispatch':   return <Dispatch onNavigate={setSection} />;
      case 'tasks':      return <Tasks />;
      case 'barriers':   return <Barriers />;
      case 'vehicles':   return <Vehicles />;
      case 'admin':      return <Admin />;
      default:           return <Dashboard />;
    }
  };

  return (
    <div className="app-shell">
      <div className="topbar">
        <div className="topbar-logo">Ops<span>Desk</span></div>
        <div className="topbar-right">
          <div className="user-chip">
            <span>{user.fname} {user.lname}</span>
            <span className={`role-tag ${user.role}`}>{ROLE_LABEL[user.role]}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Изход</button>
        </div>
      </div>
      <nav className="nav">
        {navItems.map(item => (
          <button key={item.id} className={`nav-btn ${section === item.id ? 'active' : ''}`}
            onClick={() => setSection(item.id)}>
            {item.label}
          </button>
        ))}
      </nav>
      <main className="main" style={{ animation: 'fadeIn .18s ease' }}>
        {renderSection()}
      </main>
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 18, fontWeight: 700 }}>Ops<span style={{ color: 'var(--accent)' }}>Desk</span></div>
    </div>
  );

  return (
    <NotifProvider>
      {user ? <AppShell /> : <Login />}
    </NotifProvider>
  );
}
