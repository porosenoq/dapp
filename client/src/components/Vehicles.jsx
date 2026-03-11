import { useState, useEffect, useCallback } from 'react';
import { vehiclesApi } from '../api';
import { Modal, useNotif, useConfirm, Spinner } from './UI';

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(null); // null | vehicle obj (for edit) | {} (for new)
  const [name,     setName]     = useState('');
  const [plate,    setPlate]    = useState('');
  const [equip,    setEquip]    = useState('');  // new item input
  const [equipList,setEquipList]= useState([]);
  const notif = useNotif();
  const { confirm, element: confirmEl } = useConfirm();

  const load = useCallback(async () => {
    const { data } = await vehiclesApi.list();
    setVehicles(data);
  }, []);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);

  const openNew = () => { setModal({}); setName(''); setPlate(''); setEquipList([]); };
  const openEdit = (v) => { setModal(v); setName(v.name); setPlate(v.plate || ''); setEquipList([...(v.equipment || [])]); };

  const save = async () => {
    if (!name.trim()) return notif('⚠️', 'Въведете наименование', '', 'nt-warn');
    try {
      const data = { name: name.trim(), plate: plate.trim(), equipment: equipList };
      if (modal._id) await vehiclesApi.update(modal._id, data);
      else            await vehiclesApi.create(data);
      notif('✅', modal._id ? 'Обновено' : 'Добавено', name.trim(), 'nt-ok');
      setModal(null); load();
    } catch { notif('❌', 'Грешка', 'Неуспешно запазване'); }
  };

  const del = async (v) => {
    const ok = await confirm(`Изтрий ${v.name}?`);
    if (!ok) return;
    try { await vehiclesApi.remove(v._id); load(); }
    catch { notif('❌', 'Грешка', 'Неуспешно'); }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <div className="pg-title">Автомобили</div>
        <button className="btn btn-primary" onClick={openNew}>+ Добави автомобил</button>
      </div>
      <div className="pg-sub">Управление на превозни средства и оборудване</div>

      <div className="card">
        <table className="admin-table">
          <thead><tr>
            <th>Наименование</th><th>Рег. номер</th><th>Оборудване</th><th>Действия</th>
          </tr></thead>
          <tbody>
            {vehicles.map(v => (
              <tr key={v._id}>
                <td style={{ fontWeight: 600 }}>🚗 {v.name}</td>
                <td className="mono">{v.plate || '—'}</td>
                <td style={{ fontSize: 12 }}>{v.equipment?.length ? v.equipment.join(', ') : '—'}</td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-xs" onClick={() => openEdit(v)}>✏️ Редактирай</button>
                    <button className="btn btn-red btn-xs" onClick={() => del(v)}>✕</button>
                  </div>
                </td>
              </tr>
            ))}
            {!vehicles.length && <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text3)', padding: 20 }}>Няма автомобили</td></tr>}
          </tbody>
        </table>
      </div>

      {modal !== null && (
        <Modal title={modal._id ? `Редактирай — ${modal.name}` : 'Нов автомобил'}
          onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setModal(null)}>Отказ</button>
            <button className="btn btn-primary" onClick={save}>Запази</button>
          </>}>
          <div className="fg">
            <label className="fl">Наименование *</label>
            <input className="fi" value={name} onChange={e => setName(e.target.value)} placeholder="напр. Тойота 03" />
          </div>
          <div className="fg">
            <label className="fl">Регистрационен номер</label>
            <input className="fi" value={plate} onChange={e => setPlate(e.target.value)} placeholder="напр. СА0001АА" />
          </div>
          <div className="fg">
            <label className="fl">Оборудване</label>
            {equipList.map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ flex: 1, fontSize: 13 }}>{item}</span>
                <button className="btn btn-xs btn-red" onClick={() => setEquipList(l => l.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <input className="fi" value={equip} onChange={e => setEquip(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && equip.trim()) { setEquipList(l => [...l, equip.trim()]); setEquip(''); }}}
                placeholder="Добави артикул и натисни Enter" />
              <button className="btn btn-ghost btn-sm" onClick={() => { if (equip.trim()) { setEquipList(l => [...l, equip.trim()]); setEquip(''); }}}>+</button>
            </div>
          </div>
        </Modal>
      )}
      {confirmEl}
    </div>
  );
}
