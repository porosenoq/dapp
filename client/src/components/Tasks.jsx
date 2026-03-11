import { useState, useEffect, useCallback } from 'react';
import { tasksApi } from '../api';
import { todayStr, fmtDateTime } from '../utils';
import { useNotif, useConfirm, Spinner } from './UI';
import { useSocketEvent } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

const STATUS_LABEL = { active: 'Активна', done: 'Завършена', archived: 'Архивирана' };

function TaskCard({ task, onStatusChange, onDelete, isWorker }) {
  return (
    <div className="tcard">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 14, fontWeight: 600 }}>{task.title}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>
            {task.members?.map(m => `${m.fname} ${m.lname}`).join(', ')}
            {task.vehicleName && ` · 🚗 ${task.vehicleName}`}
          </div>
          {task.address && <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>📍 {task.address}</div>}
          {task.notes && <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>{task.notes}</div>}
          <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{fmtDateTime(task.createdAt)}</div>
        </div>
        <span className={`tstatus ${task.status}`}>{STATUS_LABEL[task.status]}</span>
      </div>
      {!isWorker && (
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {task.status === 'active' && (
            <button className="btn btn-green btn-sm" onClick={() => onStatusChange(task._id, 'done')}>✓ Завърши</button>
          )}
          {task.status === 'done' && (
            <button className="btn btn-ghost btn-sm" onClick={() => onStatusChange(task._id, 'archived')}>Архивирай</button>
          )}
          {task.status === 'archived' && (
            <button className="btn btn-ghost btn-sm" onClick={() => onStatusChange(task._id, 'active')}>↩ Активирай</button>
          )}
          <button className="btn btn-red btn-sm" onClick={() => onDelete(task._id)}>✕</button>
        </div>
      )}
    </div>
  );
}

export default function Tasks() {
  const { user } = useAuth();
  const [tab,    setTab]    = useState('active');
  const [tasks,  setTasks]  = useState([]);
  const [loading, setLoading] = useState(true);
  const notif = useNotif();
  const { confirm, element: confirmEl } = useConfirm();
  const isWorker = user.role === 'worker';

  const load = useCallback(async () => {
    const params = isWorker ? {} : {};
    const { data } = await tasksApi.list(params);
    setTasks(data);
  }, [isWorker]);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);
  useSocketEvent('task:created', useCallback(() => load(), [load]));
  useSocketEvent('task:updated', useCallback(() => load(), [load]));
  useSocketEvent('task:deleted', useCallback(() => load(), [load]));

  const setStatus = async (id, status) => {
    try {
      await tasksApi.setStatus(id, status);
      load();
    } catch { notif('❌', 'Грешка', 'Неуспешна промяна'); }
  };

  const deleteTask = async (id) => {
    const ok = await confirm('Изтрий тази задача?');
    if (!ok) return;
    try { await tasksApi.remove(id); load(); }
    catch { notif('❌', 'Грешка', 'Неуспешно изтриване'); }
  };

  if (loading) return <Spinner />;

  if (isWorker) {
    const myTask = tasks.find(t => t.status === 'active');
    return (
      <div>
        <div className="pg-title">Моята задача</div>
        {!myTask
          ? <div className="empty"><div className="empty-ico">☀️</div><div className="empty-t">Няма активна задача</div><div className="empty-d">Ще се появи тук след като диспечер ви изпрати</div></div>
          : <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r)', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
            <div style={{ background: 'var(--accent)', color: '#fff', padding: 20, borderRadius: 'var(--r) var(--r) 0 0' }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 18, fontWeight: 700 }}>{myTask.title}</div>
              <div style={{ fontSize: 13, opacity: .85, marginTop: 4 }}>{fmtDateTime(myTask.createdAt)}</div>
            </div>
            <div style={{ padding: 20 }}>
              {myTask.address && <div style={{ marginBottom: 12 }}><span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase' }}>Адрес</span><div style={{ marginTop: 4 }}>{myTask.address}</div></div>}
              {myTask.notes && <div style={{ marginBottom: 12 }}><span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase' }}>Инструкции</span><div style={{ marginTop: 4, fontSize: 13 }}>{myTask.notes}</div></div>}
              {myTask.vehicleName && <div><span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase' }}>Автомобил</span><div style={{ marginTop: 4 }}>🚗 {myTask.vehicleName}</div></div>}
            </div>
          </div>
        }
      </div>
    );
  }

  const today = todayStr();
  const filtered = {
    active:  tasks.filter(t => t.status === 'active'),
    done:    tasks.filter(t => t.status === 'done'),
    archive: tasks.filter(t => t.status === 'archived'),
    today:   tasks.filter(t => t.date === today),
  };

  return (
    <div>
      <div className="pg-title">Задачи</div>
      <div className="tab-bar">
        {[['active','Активни'],['done','Завършени'],['archive','Архив'],['today','Днес']].map(([key,label]) => (
          <button key={key} className={`tab-btn ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            {label}
            {(key === 'active' || key === 'done') && (
              <span className="nav-badge" style={key === 'done' ? { background: 'var(--green)' } : {}}>
                {filtered[key].length}
              </span>
            )}
          </button>
        ))}
      </div>
      {filtered[tab].length === 0
        ? <div className="empty"><div className="empty-ico">📋</div><div className="empty-t">Няма задачи</div></div>
        : filtered[tab].map(t => (
          <TaskCard key={t._id} task={t} onStatusChange={setStatus} onDelete={deleteTask} isWorker={false} />
        ))
      }
      {confirmEl}
    </div>
  );
}
