import { useState, useEffect, useCallback } from 'react';
import { usersApi } from '../api';
import { Modal, useNotif, useConfirm, Spinner } from './UI';

const ROLE_LABEL = { admin: 'Администратор', dispatcher: 'Диспечер', worker: 'Работник' };

export default function Admin() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(null);
  const [form,    setForm]    = useState({ username: '', password: '', fname: '', lname: '', role: 'worker' });
  const notif = useNotif();
  const { confirm, element: confirmEl } = useConfirm();

  const load = useCallback(async () => {
    const { data } = await usersApi.list();
    setUsers(data);
  }, []);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);

  const openNew  = () => { setModal({}); setForm({ username: '', password: '', fname: '', lname: '', role: 'worker' }); };
  const openEdit = (u) => { setModal(u); setForm({ username: u.username, password: '', fname: u.fname, lname: u.lname, role: u.role }); };

  const save = async () => {
    if (!form.fname || !form.username) return notif('⚠️', 'Попълнете задължителните полета', '', 'nt-warn');
    if (!modal._id && !form.password) return notif('⚠️', 'Въведете парола', '', 'nt-warn');
    try {
      const data = { ...form };
      if (!data.password) delete data.password;
      if (modal._id) await usersApi.update(modal._id, data);
      else            await usersApi.create(data);
      notif('✅', modal._id ? 'Обновено' : 'Създадено', `${form.fname} ${form.lname}`, 'nt-ok');
      setModal(null); load();
    } catch (e) { notif('❌', 'Грешка', e.response?.data?.message || 'Неуспешно'); }
  };

  const del = async (u) => {
    const ok = await confirm(`Изтрий акаунта на ${u.fname} ${u.lname}?`);
    if (!ok) return;
    try { await usersApi.remove(u._id); load(); }
    catch { notif('❌', 'Грешка', 'Неуспешно'); }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <div className="pg-title">Администрация</div>
        <button className="btn btn-primary" onClick={openNew}>+ Нов акаунт</button>
      </div>
      <div className="pg-sub">Управление на потребителски акаунти</div>

      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead><tr>
              <th>Потребител</th><th>Потребителско&nbsp;име</th><th>Роля</th><th>Действия</th>
            </tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td style={{ fontWeight: 600 }}>{u.fname} {u.lname}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{u.username}</td>
                  <td>
                    <span className={`role-tag ${u.role}`}>{ROLE_LABEL[u.role]}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-xs" onClick={() => openEdit(u)}>✏️</button>
                      <button className="btn btn-red btn-xs" onClick={() => del(u)}>✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal !== null && (
        <Modal title={modal._id ? 'Редактирай акаунт' : 'Нов акаунт'} onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setModal(null)}>Отказ</button>
            <button className="btn btn-primary" onClick={save}>Запази</button>
          </>}>
          <div className="fr">
            <div className="fg"><label className="fl">Ime *</label><input className="fi" value={form.fname} onChange={e => setForm(f => ({ ...f, fname: e.target.value }))} placeholder="Първо" /></div>
            <div className="fg"><label className="fl">Фамилия</label><input className="fi" value={form.lname} onChange={e => setForm(f => ({ ...f, lname: e.target.value }))} placeholder="Фамилия" /></div>
          </div>
          <div className="fg"><label className="fl">Потребителско ime *</label><input className="fi" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} /></div>
          <div className="fg"><label className="fl">Парола {modal._id ? '(остави празно за без промяна)' : '*'}</label><input className="fi" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>
          <div className="fg">
            <label className="fl">Роля</label>
            <select className="fs" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
              <option value="worker">Работник</option>
              <option value="dispatcher">Диспечер</option>
            </select>
          </div>
        </Modal>
      )}
      {confirmEl}
    </div>
  );
}
