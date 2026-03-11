import { useState, useEffect, useCallback } from 'react';
import { barriersApi, tasksApi } from '../api';
import { fmtDateTime, BARRIER_LABELS, BARRIER_CLASS } from '../utils';
import { Modal, useNotif, Spinner } from './UI';

export default function Barriers() {
  const [barriers, setBarriers] = useState([]);
  const [tasks,    setTasks]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(null); // {type, action}
  const [amount,   setAmount]   = useState('');
  const [taskId,   setTaskId]   = useState('');
  const [note,     setNote]     = useState('');
  const notif = useNotif();

  const load = useCallback(async () => {
    const [b, t] = await Promise.all([barriersApi.list(), tasksApi.list({ status: 'active' })]);
    setBarriers(b.data); setTasks(t.data);
  }, []);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);

  const doAction = async () => {
    const n = parseInt(amount);
    if (!n || n <= 0) return notif('⚠️', 'Въведете количество', '', 'nt-warn');
    try {
      const task = tasks.find(t => t._id === taskId);
      await barriersApi.action(modal.type, { action: modal.action, amount: n, taskId: taskId || null, taskTitle: task?.title || '', note });
      notif('✅', modal.action === 'deploy' ? 'Разгърнати' : 'Върнати', `${n} ${BARRIER_LABELS[modal.type].toLowerCase()} прегради`, 'nt-ok');
      setModal(null); setAmount(''); setTaskId(''); setNote('');
      load();
    } catch (e) {
      notif('❌', 'Грешка', e.response?.data?.message || 'Неуспешно');
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 4 }}>
        <div className="pg-title">Инвентар на прегради</div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'white', action: 'deploy' })}>+ Разгърни прегради</button>
      </div>
      <div className="pg-sub">Следи тръбно решетъчни прегради — Бели, Жълти, Сиви</div>

      <div className="g3" style={{ marginBottom: 20 }}>
        {barriers.map(b => {
          const avail = b.total - b.deployed;
          return (
            <div key={b._id} className={`card btype-badge ${BARRIER_CLASS[b.type]}`} style={{ display: 'block', padding: 16 }}>
              <div className="card-hd" style={{ marginBottom: 8 }}>
                <div className="card-title">{BARRIER_LABELS[b.type]} прегради</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-xs btn-primary" onClick={() => setModal({ type: b.type, action: 'deploy' })}>↑ Извади</button>
                  <button className="btn btn-xs btn-ghost" onClick={() => setModal({ type: b.type, action: 'return' })}>↓ Върни</button>
                </div>
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "'Syne',sans-serif" }}>{avail}<span style={{ fontSize: 13, fontWeight: 400 }}>/{b.total}</span></div>
              <div style={{ fontSize: 12, marginTop: 2 }}>налични · {b.deployed} навън</div>
              <div className="pb" style={{ marginTop: 8 }}><div className="pb-fill pb-blue" style={{ width: `${(avail / b.total) * 100}%` }} /></div>
            </div>
          );
        })}
      </div>

      {/* Log */}
      <div className="card">
        <div className="card-hd"><div className="card-title">История</div></div>
        <div style={{ overflowX: 'auto' }}>
          <table className="btable">
            <thead><tr>
              <th>Вид</th><th>Действие</th><th>Количество</th><th>Задача</th><th>Бележка</th><th>Дата</th>
            </tr></thead>
            <tbody>
              {barriers.flatMap(b => b.log.map((l, i) => (
                <tr key={`${b._id}-${i}`}>
                  <td><span className={`btype-badge ${BARRIER_CLASS[b.type]}`}>{BARRIER_LABELS[b.type]}</span></td>
                  <td><span className={`dep-badge ${l.action === 'deploy' ? 'out' : 'in'}`}>{l.action === 'deploy' ? '↑ Извадени' : '↓ Върнати'}</span></td>
                  <td style={{ fontWeight: 700 }}>{l.amount}</td>
                  <td style={{ fontSize: 12, color: 'var(--text2)' }}>{l.taskTitle || '—'}</td>
                  <td style={{ fontSize: 12, color: 'var(--text3)' }}>{l.note || '—'}</td>
                  <td style={{ fontSize: 12, color: 'var(--text3)' }}>{fmtDateTime(l.date)}</td>
                </tr>
              )))}
              {barriers.every(b => !b.log.length) && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text3)', padding: 20 }}>Няма история</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <Modal title={`${modal.action === 'deploy' ? 'Разгърни' : 'Върни'} — ${BARRIER_LABELS[modal.type]} прегради`}
          onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setModal(null)}>Отказ</button>
            <button className="btn btn-primary" onClick={doAction}>{modal.action === 'deploy' ? 'Разгърни' : 'Върни'}</button>
          </>}>
          <div className="fg">
            <label className="fl">Вид прегради</label>
            <select className="fs" value={modal.type} onChange={e => setModal(m => ({ ...m, type: e.target.value }))}>
              {['white','yellow','grey'].map(t => <option key={t} value={t}>{BARRIER_LABELS[t]}</option>)}
            </select>
          </div>
          <div className="fg">
            <label className="fl">Количество</label>
            <input className="fi" type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="брой прегради" />
          </div>
          <div className="fg">
            <label className="fl">Свързана задача (по желание)</label>
            <select className="fs" value={taskId} onChange={e => setTaskId(e.target.value)}>
              <option value="">— Без задача —</option>
              {tasks.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}
            </select>
          </div>
          <div className="fg">
            <label className="fl">Бележка (по желание)</label>
            <input className="fi" value={note} onChange={e => setNote(e.target.value)} placeholder="допълнителна информация..." />
          </div>
        </Modal>
      )}
    </div>
  );
}
