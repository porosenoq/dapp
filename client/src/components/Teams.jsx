import { useState, useEffect, useCallback } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { usersApi, teamsApi, vehiclesApi, tasksApi } from '../api';
import { todayStr, avCol, uid, isMobile } from '../utils';
import { Avatar, useNotif, useConfirm, Modal, Spinner } from './UI';
import { useSocketEvent } from '../context/SocketContext';

// ── Drag member chip ──────────────────────────────────────────
function DragMember({ user, fromId, busy }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `member:${user._id}:${fromId}`,
    data: { type: 'member', userId: user._id, fromId },
    disabled: busy || isMobile(),
  });
  const [bg, tc] = avCol(user._id);
  return (
    <div ref={setNodeRef} {...listeners} {...attributes}
      className="drag-member"
      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 8px', borderBottom: '1px solid var(--border)', opacity: isDragging ? 0.3 : 1 }}>
      {!isMobile() && <span style={{ fontSize: 16, color: 'var(--text3)', lineHeight: 1 }}>⠿</span>}
      <div className="avatar" style={{ width: 26, height: 26, fontSize: 10, background: bg, color: tc }}>{user.fname[0]}{user.lname[0]}</div>
      <span style={{ fontSize: 13, fontWeight: 500, flex: 1 }}>{user.fname} {user.lname}</span>
    </div>
  );
}

// ── Droppable team zone ───────────────────────────────────────
function DroppableTeam({ id, children, style, onClick }) {
  const { isOver, setNodeRef } = useDroppable({ id });
  return (
    <div ref={setNodeRef} onClick={onClick}
      className={isOver ? 'drag-over' : ''}
      style={{ ...style, outline: isOver ? '2px solid var(--accent)' : style?.outline }}>
      {children}
    </div>
  );
}

// ── Droppable pool ────────────────────────────────────────────
function DroppablePool({ children }) {
  const { isOver, setNodeRef } = useDroppable({ id: 'pool' });
  return (
    <div ref={setNodeRef} className={`card ${isOver ? 'drag-over' : ''}`} style={{ transition: 'border-color .2s' }}>
      {children}
    </div>
  );
}

export default function Teams() {
  const [users,    setUsers]    = useState([]);
  const [teams,    setTeams]    = useState([]); // list of team objects
  const [vehicles, setVehicles] = useState([]);
  const [busyIds,  setBusyIds]  = useState(new Set());
  const [loading,  setLoading]  = useState(true);
  const [selTeam,  setSelTeam]  = useState(null); // mobile: selected team index
  const [newTeamModal, setNewTeamModal] = useState(false);
  const [ntVehicle, setNtVehicle] = useState('');
  const notif = useNotif();
  const { confirm, element: confirmEl } = useConfirm();
  const mob = isMobile();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const load = useCallback(async () => {
    const [u, t, v, activeTasks] = await Promise.all([
      usersApi.list(),
      teamsApi.get(todayStr()),
      vehiclesApi.list(),
      tasksApi.list({ status: 'active', date: todayStr() }),
    ]);
    setUsers(u.data.filter(x => x.role !== 'admin'));
    setTeams(t.data.list || []);
    setVehicles(v.data);
    const busy = new Set(activeTasks.data.map(t => t.teamId).filter(Boolean));
    setBusyIds(busy);
  }, []);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);
  useSocketEvent('teams:updated', useCallback(d => setTeams(d.list || []), []));
  useSocketEvent('task:created',  useCallback(() => load(), [load]));
  useSocketEvent('task:updated',  useCallback(() => load(), [load]));

  const save = useCallback(async (newList) => {
    setTeams(newList);
    try {
      await teamsApi.save(todayStr(), newList.map(t => ({
        ...t,
        members: t.members.map(m => m._id || m),
        vehicleId: t.vehicleId?._id || t.vehicleId || null,
      })));
    } catch {
      notif('❌', 'Грешка', 'Неуспешно запазване');
      load();
    }
  }, [load, notif]);

  const addTeam = (vehicleId = null) => {
    const vehicle = vehicleId ? vehicles.find(v => (v._id || v) === vehicleId) : null;
    const newTeam = { id: uid(), members: [], vehicleId: vehicle || null, confirmedAlone: false };
    save([newTeam, ...teams]);
  };

  const disbandTeam = async (idx) => {
    const team = teams[idx];
    if (busyIds.has(team.id)) return;
    const ok = await confirm(`Разформировай Екип ${idx + 1}? Членовете се връщат в наличните.`);
    if (!ok) return;
    save(teams.filter((_, i) => i !== idx));
    if (selTeam === idx) setSelTeam(null);
  };

  const resetTeams = async () => {
    const ok = await confirm('Нулирай всички свободни екипи?');
    if (!ok) return;
    save(teams.filter(t => busyIds.has(t.id)));
    setSelTeam(null);
  };

  // Mobile: add member to selected team
  const mobileAdd = (userId) => {
    if (selTeam === null) return;
    const newTeams = teams.map((t, i) => {
      if (i !== selTeam) return t;
      if (t.members.find(m => (m._id || m) === userId)) return t;
      return { ...t, members: [...t.members, users.find(u => u._id === userId)] };
    });
    save(newTeams);
  };

  const mobileRemove = (userId, teamIdx) => {
    const newTeams = teams.map((t, i) => {
      if (i !== teamIdx) return t;
      return { ...t, members: t.members.filter(m => (m._id || m) !== userId) };
    }).filter(t => t.members.length > 0 || t.vehicleId);
    save(newTeams);
    if (newTeams.length <= teamIdx) setSelTeam(null);
  };

  // dnd-kit drag end
  const handleDragEnd = ({ active, over }) => {
    if (!over) return;
    const { type, userId, fromId } = active.data.current;
    if (type !== 'member') return;

    const toId = over.id; // 'pool' or team.id
    if (toId === fromId) return;

    let newTeams = teams.map(t => ({ ...t, members: [...t.members] }));

    // Remove from source
    if (fromId !== 'pool') {
      const src = newTeams.find(t => t.id === fromId);
      if (src) src.members = src.members.filter(m => (m._id || m) !== userId);
    }

    // Add to destination
    if (toId !== 'pool') {
      const dst = newTeams.find(t => t.id === toId);
      if (dst && !dst.members.find(m => (m._id || m) === userId)) {
        dst.members.push(users.find(u => u._id === userId));
      }
    }

    save(newTeams);
  };

  if (loading) return <Spinner />;

  const assignedIds = new Set(teams.flatMap(t => t.members.map(m => m._id || m)));
  const availWorkers = users.filter(u => u.role === 'worker' && !assignedIds.has(u._id));
  const usedVehIds = new Set(teams.map(t => t.vehicleId?._id || t.vehicleId).filter(Boolean));

  const inner = (
    <>
      {/* Available workers */}
      <DroppablePool>
        <div className="card-hd">
          <div>
            <div className="card-title">Присъстващи работници</div>
            <div className="card-sub">{availWorkers.length} неразпределени</div>
          </div>
        </div>
        {mob && selTeam !== null && (
          <div style={{ padding: '8px 10px', background: 'var(--accent-bg)', borderRadius: 'var(--r-sm)', marginBottom: 8, fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>
            👇 Добавете към Екип {selTeam + 1}
          </div>
        )}
        {availWorkers.length === 0
          ? <div style={{ padding: '12px 0', textAlign: 'center', fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>✓ Всички разпределени</div>
          : availWorkers.map(u => mob ? (
            <div key={u._id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 8px', borderBottom: '1px solid var(--border)' }}>
              <div className="avatar" style={{ width: 28, height: 28, fontSize: 10, background: avCol(u._id)[0], color: avCol(u._id)[1], flexShrink: 0 }}>{u.fname[0]}{u.lname[0]}</div>
              <span style={{ fontSize: 13, fontWeight: 500, flex: 1 }}>{u.fname} {u.lname}</span>
              {selTeam !== null && <button className="btn btn-xs btn-primary" onClick={() => mobileAdd(u._id)}>+ Добави</button>}
            </div>
          ) : (
            <DragMember key={u._id} user={u} fromId="pool" busy={false} />
          ))
        }
      </DroppablePool>

      {/* Teams column */}
      <div>
        {/* Vehicle drop zone */}
        <div style={{ border: '2px dashed var(--border)', borderRadius: 'var(--r)', padding: 16, textAlign: 'center', marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: 'var(--text3)' }}>{mob ? '🚗 Добавете автомобил с бутона „+"' : '🚗 Влачете автомобил тук за нов екип'}</div>
        </div>

        {teams.length === 0 && (
          <div className="empty"><div className="empty-ico">👥</div><div className="empty-t">Няма екипи</div><div className="empty-d">Натиснете „+ Нов екип"</div></div>
        )}

        {teams.map((team, idx) => {
          const busy      = busyIds.has(team.id);
          const isSelected = mob && selTeam === idx;
          const alone     = !busy && team.members.length === 1 && !team.confirmedAlone;
          const border    = isSelected ? 'var(--accent)' : alone ? '#fca5a5' : busy ? '#fde68a' : 'var(--border)';
          const bg        = isSelected ? 'var(--accent-bg)' : alone ? '#fff5f5' : busy ? '#fffbeb' : 'var(--surface)';
          const vehicle   = team.vehicleId;

          return (
            <DroppableTeam key={team.id} id={team.id}
              onClick={mob && !busy ? () => setSelTeam(selTeam === idx ? null : idx) : undefined}
              style={{ border: `2px solid ${border}`, background: bg, borderRadius: 'var(--r)', padding: 16, marginBottom: 12, transition: 'border-color .2s,background .2s', cursor: mob && !busy ? 'pointer' : 'default' }}>
              <div className="card-hd" style={{ marginBottom: 4 }}>
                <div style={{ flex: 1 }}>
                  <div className="card-title">Екип {idx + 1} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text3)' }}>({team.members.length} чл.)</span></div>
                  {vehicle
                    ? <div className="card-sub" style={{ color: 'var(--accent)' }}>🚗 {vehicle.name}{vehicle.plate ? ` · ${vehicle.plate}` : ''}</div>
                    : <div className="card-sub" style={{ color: 'var(--text3)' }}>Без автомобил</div>}
                </div>
                {isSelected && <button className="btn btn-xs btn-primary" onClick={e => { e.stopPropagation(); setSelTeam(null); }}>✓ Готово</button>}
                {isSelected && !busy && <button className="btn btn-xs btn-red" onClick={e => { e.stopPropagation(); disbandTeam(idx); }} style={{ marginLeft: 4 }}>✕</button>}
                {!mob && !busy && <button className="btn btn-xs btn-red" onClick={() => disbandTeam(idx)}>✕ Разформировай</button>}
              </div>
              {mob && !busy && !isSelected && team.members.length === 0 && (
                <div style={{ fontSize: 11, color: 'var(--text3)', padding: '4px 0', textAlign: 'center' }}>Натиснете за да добавите хора</div>
              )}
              <div>
                {team.members.map(m => {
                  const u = m._id ? m : users.find(x => x._id === m);
                  if (!u) return null;
                  return mob ? (
                    <div key={u._id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                      <div className="avatar" style={{ width: 24, height: 24, fontSize: 10, background: avCol(u._id)[0], color: avCol(u._id)[1] }}>{u.fname[0]}{u.lname[0]}</div>
                      <span style={{ fontSize: 13, flex: 1 }}>{u.fname} {u.lname}</span>
                      {!busy && <button className="btn btn-xs btn-red" style={{ padding: '2px 6px' }} onClick={e => { e.stopPropagation(); mobileRemove(u._id, idx); }}>×</button>}
                    </div>
                  ) : (
                    <DragMember key={u._id} user={u} fromId={team.id} busy={busy} />
                  );
                })}
              </div>
              {busy && <div style={{ marginTop: 8, padding: '7px 10px', background: '#fef3c7', borderRadius: 'var(--r-sm)', fontSize: 12, fontWeight: 600, color: '#92400e' }}>⚡ На активна задача — заключен</div>}
              {alone && (
                <div style={{ marginTop: 8, padding: '8px 10px', background: '#fee2e2', borderRadius: 'var(--r-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#991b1b' }}>⚠️ Само 1 човек</span>
                  <button className="btn btn-xs" style={{ background: '#991b1b', color: '#fff', border: 'none' }}
                    onClick={() => save(teams.map((t, i) => i === idx ? { ...t, confirmedAlone: true } : t))}>
                    Остави сам
                  </button>
                </div>
              )}
            </DroppableTeam>
          );
        })}
      </div>

      {/* Vehicles column */}
      <div className="card">
        <div className="card-hd"><div className="card-title">Автомобили</div><div className="card-sub">{mob ? 'Натиснете + за нов екип' : 'Влачете към екипите'}</div></div>
        <div>
          {vehicles.map(v => {
            const used = usedVehIds.has(v._id);
            return (
              <div key={v._id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 6px', borderBottom: '1px solid var(--border)', opacity: used ? 0.45 : 1 }}>
                <span style={{ fontSize: 14 }}>{used ? '🔒' : '🚗'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{v.name}</div>
                  {v.plate && <div style={{ fontSize: 11, color: 'var(--text3)' }}>{v.plate}</div>}
                </div>
                {!used && <button className="btn btn-xs btn-ghost" style={{ fontSize: 16, padding: '2px 7px' }} onClick={() => addTeam(v._id)}>+</button>}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 4 }}>
        <div>
          <div className="pg-title">Екипи за деня</div>
          <div className="pg-sub">{new Date().toLocaleDateString('bg-BG', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {teams.length > 0 && <button className="btn btn-ghost btn-sm" onClick={resetTeams}>↺ Нулирай</button>}
          <button className="btn btn-primary" onClick={() => setNewTeamModal(true)}>+ Нов екип</button>
        </div>
      </div>

      {teams.length > 0 && (
        <div style={{ background: 'var(--amber-bg)', border: '1px solid #fde68a', borderRadius: 'var(--r-sm)', padding: '10px 16px', fontSize: 13, color: 'var(--amber)', marginBottom: 14 }}>
          {mob ? '💡 Натиснете екип за да добавите хора. Автомобилите се добавят с „+".' : '💡 Влачете служители между екипите или обратно в списъка.'}
        </div>
      )}

      <div className="g-teams">{inner}</div>

      {newTeamModal && (
        <Modal title="Нов екип" onClose={() => setNewTeamModal(false)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setNewTeamModal(false)}>Отказ</button>
            <button className="btn btn-primary" onClick={() => { addTeam(ntVehicle || null); setNewTeamModal(false); setNtVehicle(''); }}>Създай</button>
          </>}>
          <div className="fg">
            <label className="fl">Автомобил (по желание)</label>
            <select className="fs" value={ntVehicle} onChange={e => setNtVehicle(e.target.value)}>
              <option value="">— Без автомобил —</option>
              {vehicles.filter(v => !usedVehIds.has(v._id)).map(v => (
                <option key={v._id} value={v._id}>{v.name}{v.plate ? ` (${v.plate})` : ''}</option>
              ))}
            </select>
          </div>
        </Modal>
      )}
      {confirmEl}
    </DndContext>
  );
}
