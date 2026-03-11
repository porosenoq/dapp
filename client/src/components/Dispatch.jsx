import { useState, useEffect, useCallback, useRef } from 'react';
import { teamsApi, tasksApi, vehiclesApi } from '../api';
import { todayStr, fmtDateTime } from '../utils';
import { useNotif, Spinner } from './UI';
import { useSocketEvent } from '../context/SocketContext';

function DispatchMap({ lat, lng, onMapClick }) {
  const mapRef = useRef(null);
  const instanceRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!window.L || instanceRef.current) return;
    const map = window.L.map(mapRef.current).setView([42.698, 23.322], 12);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
    map.on('click', e => onMapClick(e.latlng.lat, e.latlng.lng));
    instanceRef.current = map;
    return () => { map.remove(); instanceRef.current = null; };
  }, []);

  useEffect(() => {
    const map = instanceRef.current;
    if (!map || !window.L) return;
    if (markerRef.current) markerRef.current.remove();
    if (lat && lng) {
      markerRef.current = window.L.marker([lat, lng]).addTo(map);
      map.setView([lat, lng], 14);
    }
  }, [lat, lng]);

  return <div ref={mapRef} id="dispatch-map" />;
}

export default function Dispatch({ onNavigate }) {
  const [teams,    setTeams]    = useState([]);
  const [todayTasks, setTodayTasks] = useState([]);
  const [busyIds,  setBusyIds]  = useState(new Set());
  const [selTeam,  setSelTeam]  = useState(null);
  const [title,    setTitle]    = useState('');
  const [notes,    setNotes]    = useState('');
  const [address,  setAddress]  = useState('');
  const [lat,      setLat]      = useState(null);
  const [lng,      setLng]      = useState(null);
  const [geoStatus, setGeoStatus] = useState('');
  const [loading,  setLoading]  = useState(true);
  const [sending,  setSending]  = useState(false);
  const geoTimer = useRef(null);
  const notif = useNotif();

  const load = useCallback(async () => {
    const [t, tasks] = await Promise.all([
      teamsApi.get(todayStr()),
      tasksApi.list({ date: todayStr() }),
    ]);
    const list = t.data.list || [];
    setTeams(list);
    setTodayTasks(tasks.data);
    const busy = new Set(tasks.data.filter(x => x.status === 'active').map(x => x.teamId));
    setBusyIds(busy);
  }, []);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);
  useSocketEvent('teams:updated', useCallback(() => load(), [load]));
  useSocketEvent('task:created',  useCallback(() => load(), [load]));
  useSocketEvent('task:updated',  useCallback(() => load(), [load]));

  const geocode = (addr) => {
    clearTimeout(geoTimer.current);
    if (!addr) return;
    setGeoStatus('Търся адрес...');
    geoTimer.current = setTimeout(async () => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addr)}&limit=1`);
        const d = await r.json();
        if (d[0]) { setLat(+d[0].lat); setLng(+d[0].lon); setGeoStatus('✓ Намерен'); }
        else setGeoStatus('Не е намерен');
      } catch { setGeoStatus('Грешка'); }
    }, 800);
  };

  const dispatch = async () => {
    if (!selTeam) return notif('⚠️', 'Изберете екип', '', 'nt-warn');
    if (!title.trim()) return notif('⚠️', 'Въведете наименование', '', 'nt-warn');
    const team = teams.find(t => t.id === selTeam);
    if (!team) return;
    setSending(true);
    try {
      await tasksApi.create({
        title: title.trim(), notes, address, lat, lng,
        teamId: team.id,
        members: team.members.map(m => m._id || m),
        vehicleId: team.vehicleId?._id || team.vehicleId || null,
        vehicleName: team.vehicleId?.name || '',
        date: todayStr(),
      });
      notif('🚀', 'Изпратено!', title, 'nt-ok');
      setTitle(''); setNotes(''); setAddress(''); setLat(null); setLng(null); setSelTeam(null);
      load();
    } catch (e) {
      notif('❌', 'Грешка', e.response?.data?.message || 'Неуспешно');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="pg-title">Изпращане</div>
      <div className="pg-sub">Изпратете сформиран екип на задача</div>
      <div className="g2" style={{ alignItems: 'start' }}>
        <div>
          <div className="card" style={{ marginBottom: 14 }}>
            <div className="card-hd"><div className="card-title">1 — Изберете екип</div></div>
            {teams.length === 0
              ? <div style={{ fontSize: 13, color: 'var(--text2)' }}>Няма сформирани екипи. <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('teams')}>Отиди към Екипи →</button></div>
              : teams.map((team, idx) => {
                const busy = busyIds.has(team.id);
                const sel  = selTeam === team.id;
                return (
                  <div key={team.id} onClick={() => !busy && setSelTeam(sel ? null : team.id)}
                    style={{ border: `2px solid ${sel ? 'var(--accent)' : busy ? '#fde68a' : 'var(--border)'}`, borderRadius: 'var(--r-sm)', padding: '10px 12px', marginBottom: 8, cursor: busy ? 'default' : 'pointer', background: sel ? 'var(--accent-bg)' : busy ? '#fffbeb' : 'var(--surface)', transition: 'all .15s' }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>Екип {idx + 1} {busy && <span style={{ fontSize: 11, color: 'var(--amber)' }}>⚡ На задача</span>}</div>
                    <div style={{ fontSize: 12, color: 'var(--text2)' }}>
                      {team.members.map(m => `${m.fname || ''} ${m.lname || ''}`.trim()).join(', ') || 'Без членове'}
                      {team.vehicleId && ` · 🚗 ${team.vehicleId.name}`}
                    </div>
                  </div>
                );
              })
            }
          </div>
          <div className="card">
            <div className="card-hd"><div className="card-title">2 — Детайли</div></div>
            <div className="fg">
              <label className="fl">Наименование *</label>
              <input className="fi" value={title} onChange={e => setTitle(e.target.value)} placeholder="напр. Монтаж — Северна порта" />
            </div>
            <div className="fg">
              <label className="fl">Бележки</label>
              <textarea className="ft" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Специфични инструкции..." />
            </div>
            <div className="fr">
              <div className="fg">
                <label className="fl">Адрес</label>
                <input className="fi" value={address} onChange={e => { setAddress(e.target.value); geocode(e.target.value); }} placeholder="Улица и номер..." />
              </div>
              <div className="fg">
                <label className="fl">Координати</label>
                <input className="fi" value={lat && lng ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : ''} readOnly placeholder="Попълва се автоматично" />
              </div>
            </div>
            {geoStatus && <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 10 }}>{geoStatus}</div>}
            <DispatchMap lat={lat} lng={lng} onMapClick={(la, lo) => { setLat(la); setLng(lo); }} />
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 14 }}>Натиснете картата за маркер</div>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={dispatch} disabled={sending}>
              {sending ? 'Изпращане...' : '🚀 Изпрати екипа'}
            </button>
          </div>
        </div>
        <div className="card">
          <div className="card-hd">
            <div><div className="card-title">Днешни изпращания</div><div className="card-sub">{todayTasks.length} задачи</div></div>
          </div>
          {todayTasks.length === 0
            ? <div className="empty"><div className="empty-ico">📋</div><div className="empty-t">Няма изпращания днес</div></div>
            : todayTasks.map(t => (
              <div key={t._id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{t.title}</div>
                  <span className={`tstatus ${t.status}`}>{t.status === 'active' ? 'Активна' : t.status === 'done' ? 'Завършена' : 'Архивирана'}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>
                  {t.members?.map(m => `${m.fname} ${m.lname}`).join(', ')}
                  {t.vehicleName && ` · 🚗 ${t.vehicleName}`}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{fmtDateTime(t.createdAt)}</div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}
