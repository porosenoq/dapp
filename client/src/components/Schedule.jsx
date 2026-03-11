import { useState, useEffect, useCallback } from 'react';
import { usersApi, scheduleApi } from '../api';
import { useNotif, Spinner } from './UI';
import { SHIFT_CODES } from '../utils';

const MONTH_NAMES = ['Януари','Февруари','Март','Април','Май','Юни','Юли','Август','Септември','Октомври','Ноември','Декември'];

export default function Schedule() {
  const today   = new Date();
  const [year,  setYear]  = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [users, setUsers] = useState([]);
  const [data,  setData]  = useState({}); // {userId: {day: code}}
  const [loading, setLoading] = useState(true);
  const [picker, setPicker]   = useState(null); // {userId, day}
  const notif = useNotif();

  const load = useCallback(async () => {
    const [u, s] = await Promise.all([usersApi.list(), scheduleApi.get(year, month)]);
    setUsers(u.data.filter(x => x.role === 'worker' || x.role === 'dispatcher'));
    setData(s.data);
  }, [year, month]);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const setCode = async (userId, day, code) => {
    setData(d => ({ ...d, [userId]: { ...(d[userId] || {}), [day]: code } }));
    setPicker(null);
    try {
      await scheduleApi.setDay(userId, year, month, day, code);
    } catch {
      notif('❌', 'Грешка', 'Неуспешно запазване');
    }
  };

  const applyToday = async () => {
    try {
      const { data: r } = await scheduleApi.applyToday();
      notif('✅', 'Приложено', `Присъствието е обновено за ${r.applied} служители`, 'nt-ok');
    } catch {
      notif('❌', 'Грешка', 'Неуспешно');
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 4 }}>
        <div className="pg-title">График</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); }}>← Предишен</button>
          <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 600, fontSize: 14, minWidth: 130, textAlign: 'center' }}>{MONTH_NAMES[month]} {year}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); }}>Следващ →</button>
        </div>
        <button className="btn btn-primary btn-sm" onClick={applyToday}>📋 Приложи за днес</button>
      </div>
      <div className="pg-sub">Натиснете клетка за да изберете смяна. Промените се записват автоматично.</div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
        {Object.entries(SHIFT_CODES).map(([code, s]) => (
          <span key={code} style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: s.bg, color: s.color }}>{code} — {s.label}</span>
        ))}
        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: 'var(--surface2)', color: 'var(--text3)' }}>(празно) — Почивен</span>
      </div>

      <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--r)', background: 'var(--surface)', position: 'relative' }}>
        <table style={{ borderCollapse: 'collapse', minWidth: '100%' }}>
          <thead>
            <tr>
              <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text2)', borderBottom: '1px solid var(--border)', position: 'sticky', left: 0, background: 'var(--surface)', zIndex: 2, minWidth: 140 }}>Служител</th>
              {days.map(d => {
                const dow = new Date(year, month, d).getDay();
                const isWe = dow === 0 || dow === 6;
                const isToday = year === today.getFullYear() && month === today.getMonth() && d === today.getDate();
                return (
                  <th key={d} style={{ padding: '6px 4px', fontSize: 11, fontWeight: 700, textAlign: 'center', borderBottom: '1px solid var(--border)', color: isWe ? 'var(--text3)' : 'var(--text2)', minWidth: 32, background: isToday ? 'var(--accent-bg)' : '' }}>
                    {d}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id}>
                <td style={{ padding: '6px 12px', fontSize: 12, fontWeight: 600, borderBottom: '1px solid var(--border)', position: 'sticky', left: 0, background: 'var(--surface)', zIndex: 1, whiteSpace: 'nowrap' }}>
                  {u.fname} {u.lname}
                </td>
                {days.map(d => {
                  const code = data[u._id]?.[d];
                  const s = code ? SHIFT_CODES[code] : null;
                  const dow = new Date(year, month, d).getDay();
                  const isWe = dow === 0 || dow === 6;
                  return (
                    <td key={d} onClick={() => setPicker({ userId: u._id, day: d })}
                      style={{ padding: 2, textAlign: 'center', borderBottom: '1px solid var(--border)', cursor: 'pointer', background: s ? s.bg : isWe ? '#f5f4f0' : '', minWidth: 32 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: s ? s.color : isWe ? 'var(--text3)' : 'transparent' }}>
                        {code || '·'}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Shift picker */}
      {picker && (
        <div className="modal-bg" onClick={() => setPicker(null)}>
          <div className="modal" style={{ maxWidth: 280 }} onClick={e => e.stopPropagation()}>
            <div className="modal-title" style={{ fontSize: 14 }}>Избери смяна</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Object.entries(SHIFT_CODES).map(([code, s]) => (
                <button key={code} className="btn btn-ghost" style={{ justifyContent: 'flex-start', background: s.bg, color: s.color, border: 'none' }}
                  onClick={() => setCode(picker.userId, picker.day, code)}>
                  <span style={{ fontFamily: "'DM Mono',monospace", fontWeight: 700, minWidth: 20 }}>{code}</span>
                  <span style={{ fontSize: 12 }}>{s.label}</span>
                </button>
              ))}
              <button className="btn btn-ghost" style={{ justifyContent: 'flex-start' }}
                onClick={() => setCode(picker.userId, picker.day, null)}>
                ✕ Изчисти (почивен)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
