import { useState, useCallback, createContext, useContext, useRef } from 'react';

// ── Modal ─────────────────────────────────────────────────────
export function Modal({ title, onClose, children, footer }) {
  return (
    <div className="modal-bg" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">{title}</div>
        {children}
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// ── Confirm modal ─────────────────────────────────────────────
export function ConfirmModal({ message, onConfirm, onCancel, danger = true }) {
  return (
    <div className="modal-bg">
      <div className="modal" style={{ maxWidth: 380 }}>
        <div className="modal-title">Потвърждение</div>
        <p style={{ fontSize: 14, color: 'var(--text2)' }}>{message}</p>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onCancel}>Отказ</button>
          <button className={`btn ${danger ? 'btn-red' : 'btn-primary'}`} onClick={onConfirm}>Потвърди</button>
        </div>
      </div>
    </div>
  );
}

// ── useConfirm hook ───────────────────────────────────────────
export function useConfirm() {
  const [state, setState] = useState(null);

  const confirm = useCallback((message) => new Promise(resolve => {
    setState({ message, resolve });
  }), []);

  const element = state ? (
    <ConfirmModal
      message={state.message}
      onConfirm={() => { state.resolve(true);  setState(null); }}
      onCancel={()  => { state.resolve(false); setState(null); }}
    />
  ) : null;

  return { confirm, element };
}

// ── Notifications ─────────────────────────────────────────────
const NotifContext = createContext(null);

export function NotifProvider({ children }) {
  const [notifs, setNotifs] = useState([]);

  const push = useCallback((icon, title, msg, type = '') => {
    const id = Math.random().toString(36).slice(2);
    setNotifs(n => [...n, { id, icon, title, msg, type }]);
    setTimeout(() => setNotifs(n => n.filter(x => x.id !== id)), 5000);
  }, []);

  return (
    <NotifContext.Provider value={push}>
      {children}
      <div id="notif-tray">
        {notifs.map(n => (
          <div key={n.id} className={`notif ${n.type}`}>
            <div style={{ fontSize: 16, flexShrink: 0 }}>{n.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{n.title}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 1 }}>{n.msg}</div>
            </div>
            <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', fontSize: 18 }}
              onClick={() => setNotifs(n2 => n2.filter(x => x.id !== n.id))}>×</button>
          </div>
        ))}
      </div>
    </NotifContext.Provider>
  );
}

export const useNotif = () => useContext(NotifContext);

// ── Avatar ────────────────────────────────────────────────────
import { avCol } from '../utils';
export function Avatar({ user, size = 32 }) {
  const [bg, tc] = avCol(user?._id || user?.id || '');
  const fs = Math.round(size * 0.35);
  return (
    <div className="avatar" style={{ width: size, height: size, fontSize: fs, background: bg, color: tc }}>
      {user?.fname?.[0]}{user?.lname?.[0]}
    </div>
  );
}

// ── Spinner ───────────────────────────────────────────────────
export function Spinner() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <div style={{ width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
