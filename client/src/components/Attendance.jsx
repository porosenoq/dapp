import { useState, useEffect, useCallback } from 'react';
import { usersApi, attendanceApi } from '../api';
import { todayStr } from '../utils';
import { Avatar, useNotif, Spinner } from './UI';
import { useSocketEvent } from '../context/SocketContext';

export default function Attendance() {
  const [users,   setUsers]   = useState([]);
  const [att,     setAtt]     = useState({}); // { userId: bool }
  const [loading, setLoading] = useState(true);
  const notif = useNotif();

  const load = useCallback(async () => {
    const [u, a] = await Promise.all([usersApi.list(), attendanceApi.get(todayStr())]);
    setUsers(u.data.filter(x => x.role !== 'admin'));
    const map = {};
    a.data.forEach(r => { map[r.userId?._id || r.userId] = r.present; });
    setAtt(map);
  }, []);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);

  useSocketEvent('attendance:updated', useCallback(() => load(), [load]));
  useSocketEvent('attendance:bulk',    useCallback(() => load(), [load]));

  const toggle = async (userId) => {
    const next = !att[userId];
    setAtt(a => ({ ...a, [userId]: next }));
    try {
      await attendanceApi.set({ userId, present: next, date: todayStr() });
    } catch {
      setAtt(a => ({ ...a, [userId]: !next }));
      notif('❌', 'Грешка', 'Неуспешна промяна');
    }
  };

  const markAll = async (present) => {
    const records = users.map(u => ({ userId: u._id, present }));
    const newMap = {};
    users.forEach(u => { newMap[u._id] = present; });
    setAtt(newMap);
    try {
      await attendanceApi.bulk({ records, date: todayStr() });
      notif('✅', present ? 'Всички присъстват' : 'Всички отсъстват', '');
    } catch {
      notif('❌', 'Грешка', 'Неуспешно');
    }
  };

  if (loading) return <Spinner />;

  const dispatchers = users.filter(u => u.role === 'dispatcher');
  const workers     = users.filter(u => u.role === 'worker');
  const present     = users.filter(u => att[u._id]).length;

  const PCard = ({ u }) => (
    <div className={`pcard ${att[u._id] ? 'present' : 'absent'}`} onClick={() => toggle(u._id)}>
      <Avatar user={u} size={34} />
      <div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{u.fname} {u.lname}</div>
        <div style={{ fontSize: 11, color: att[u._id] ? 'var(--green)' : 'var(--text3)' }}>
          {att[u._id] ? '● Присъства' : '○ Отсъства'}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 4 }}>
        <div><div className="pg-title">Присъствие</div></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => markAll(false)}>✕ Всички отсъстват</button>
          <button className="btn btn-green btn-sm" onClick={() => markAll(true)}>✓ Всички присъстват</button>
        </div>
      </div>
      <div className="pg-sub">Натиснете карта за превключване на присъствие</div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Общо присъствие</span>
          <span style={{ fontSize: 13, color: 'var(--text2)' }}>{present}/{users.length}</span>
        </div>
        <div className="pb"><div className="pb-fill pb-green" style={{ width: `${users.length ? (present / users.length) * 100 : 0}%` }} /></div>
      </div>

      {dispatchers.length > 0 && <>
        <div className="section-lbl">Диспечери</div>
        <div className="ppl-grid">{dispatchers.map(u => <PCard key={u._id} u={u} />)}</div>
      </>}
      <div className="section-lbl">Работници</div>
      <div className="ppl-grid">{workers.map(u => <PCard key={u._id} u={u} />)}</div>
    </div>
  );
}
