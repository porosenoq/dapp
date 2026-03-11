import { useState, useEffect } from 'react';
import { tasksApi, vehiclesApi, barriersApi, attendanceApi } from '../api';
import { todayStr, fmtDateTime, BARRIER_LABELS, BARRIER_CLASS } from '../utils';
import { Spinner } from './UI';

export default function Dashboard() {
  const [tasks,    setTasks]    = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [barriers, setBarriers] = useState([]);
  const [att,      setAtt]      = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([
      tasksApi.list({ status: 'active' }),
      vehiclesApi.list(),
      barriersApi.list(),
      attendanceApi.get(todayStr()),
    ]).then(([t, v, b, a]) => {
      setTasks(t.data); setVehicles(v.data); setBarriers(b.data); setAtt(a.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  const presentCount = att.filter(a => a.present).length;
  const totalWorkers = att.length;
  const activeTasks  = tasks.filter(t => t.status === 'active').length;
  const totalDeployed = barriers.reduce((s, b) => s + (b.deployed || 0), 0);

  return (
    <div>
      <div className="pg-title">Табло</div>
      <div className="pg-sub">Преглед на операциите за деня</div>

      <div className="g4" style={{ marginBottom: 20 }}>
        {[
          { val: activeTasks,   lbl: 'Активни задачи',      hint: 'В момента' },
          { val: presentCount,  lbl: 'Присъстващи',         hint: `от ${totalWorkers} общо` },
          { val: totalDeployed, lbl: 'Прегради навън',       hint: 'разгърнати' },
          { val: vehicles.length, lbl: 'Автомобили',         hint: 'в системата' },
        ].map((s, i) => (
          <div key={i} className="stat">
            <div className="stat-val">{s.val}</div>
            <div className="stat-lbl">{s.lbl}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 1 }}>{s.hint}</div>
          </div>
        ))}
      </div>

      <div className="g2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-hd"><div className="card-title">Активни задачи</div></div>
          {tasks.length === 0
            ? <div className="empty"><div className="empty-ico">✅</div><div className="empty-t">Няма активни задачи</div></div>
            : tasks.slice(0, 6).map(t => (
              <div key={t._id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{t.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>
                  {t.members?.map(m => `${m.fname} ${m.lname}`).join(', ')}
                  {t.vehicleName && ` · 🚗 ${t.vehicleName}`}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{fmtDateTime(t.createdAt)}</div>
              </div>
            ))
          }
        </div>

        <div className="card">
          <div className="card-hd"><div className="card-title">Наличност на прегради</div></div>
          {barriers.map(b => {
            const avail = b.total - b.deployed;
            const pct = Math.round((avail / b.total) * 100);
            return (
              <div key={b._id} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span className={`btype-badge ${BARRIER_CLASS[b.type]}`}>{BARRIER_LABELS[b.type]}</span>
                  <span style={{ fontSize: 12, color: 'var(--text2)' }}>{avail}/{b.total} налични</span>
                </div>
                <div className="pb"><div className="pb-fill pb-blue" style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
