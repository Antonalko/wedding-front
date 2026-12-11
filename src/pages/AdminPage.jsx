import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { RUSSIA_REGIONS } from '../data/russiaRegions';

const PARTNER_CATEGORIES = [
  'Свадебное агентство',
  'Ресторан и площадка',
  'Кейтеринг',
  'Фото и видео',
  'Декор и флористика',
  'Ведущие и музыка',
  'Кондитерская',
  'Другое',
];

const INITIAL_PARTNER_FORM = {
  name: '',
  category: 'Свадебное агентство',
  city: 'Москва и МО',
  description: '',
  website_url: '',
  contact_info: '',
};

function AdminPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [partners, setPartners] = useState([]);
  const [partnerForm, setPartnerForm] = useState(INITIAL_PARTNER_FORM);
  const [savingPartner, setSavingPartner] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const [statsRes, partnersRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/partners'),
        ]);
        setStats(statsRes.data);
        setPartners(partnersRes.data || []);
      } catch (err) {
        setError(err.response?.data?.detail || 'Нет доступа к панели администратора');
      }
    };
    fetchAdminData();
  }, []);

  const handleAddPartner = async (e) => {
    e.preventDefault();
    setSavingPartner(true);
    try {
      let url = partnerForm.website_url.trim();
      if (url && !/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      const response = await api.post('/admin/partners', {
        ...partnerForm,
        name: partnerForm.name.trim(),
        description: partnerForm.description.trim() || null,
        contact_info: partnerForm.contact_info.trim() || null,
        website_url: url,
      });
      setPartners([...partners, response.data]);
      setPartnerForm(INITIAL_PARTNER_FORM);
    } catch (err) {
      alert(err.response?.data?.detail || 'Не удалось добавить партнёра');
    } finally {
      setSavingPartner(false);
    }
  };

  const handleApprovePartner = async (partnerId) => {
    try {
      const response = await api.patch(`/admin/partners/${partnerId}/approve`);
      setPartners(partners.map((p) => (p.id === partnerId ? response.data : p)));
    } catch {
      alert('Не удалось одобрить заявку');
    }
  };

  const handleDeletePartner = async (partnerId, isPending = false) => {
    const msg = isPending
      ? 'Отклонить и удалить эту заявку?'
      : 'Удалить этого партнёра с главной страницы?';
    if (!window.confirm(msg)) return;
    try {
      await api.delete(`/admin/partners/${partnerId}`);
      setPartners(partners.filter((p) => p.id !== partnerId));
    } catch {
      alert('Не удалось удалить партнёра');
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <p className="text-red-600 font-medium mb-4">{error}</p>
        <button onClick={() => navigate('/dashboard')} className="text-blue-600 hover:underline text-sm">
          ← Вернуться в кабинет
        </button>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        Загрузка аналитики платформы...
      </div>
    );
  }

  const regionsStats = stats.regions_stats || [];
  const maxRegionWeddings = Math.max(...regionsStats.map((r) => r.weddings_count), 1);

  const pendingPartners = partners.filter((p) => p.status === 'pending');
  const approvedPartners = partners.filter((p) => p.status !== 'pending');

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
              Superadmin
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">Панель управления платформой</h1>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-100"
            >
              На главную ↗
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-100"
            >
              ← Мои свадьбы
            </button>
          </div>
        </div>

        {/* Общие метрики сервиса */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 mb-1">Аккаунтов пар</p>
            <p className="text-2xl font-bold text-slate-900">{stats.total_users}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 mb-1">Создано свадеб</p>
            <p className="text-2xl font-bold text-slate-900">{stats.total_weddings}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 mb-1">Всего гостей в базе</p>
            <p className="text-2xl font-bold text-slate-900">{stats.total_guests}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 mb-1">Оборот подарков</p>
            <p className="text-2xl font-bold text-blue-600">{stats.total_gifts_volume} ₽</p>
          </div>
          <div className="bg-emerald-600 text-white p-5 rounded-2xl shadow-sm">
            <p className="text-xs text-emerald-100 mb-1">Доход (чаевые сервису)</p>
            <p className="text-2xl font-bold">{stats.total_tips} ₽</p>
          </div>
        </div>

        {/* Входящие заявки на партнёрство (модерация) */}
        {pendingPartners.length > 0 && (
          <div className="bg-amber-50/80 rounded-2xl shadow-sm border border-amber-300/80 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-amber-950">
                  📩 Новые заявки «Стать партнёром» ({pendingPartners.length})
                </h2>
                <p className="text-xs text-amber-800 mt-0.5">
                  После нажатия «Одобрить» карточка сразу появится в разделе партнёров на главной странице.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {pendingPartners.map((p) => (
                <div
                  key={p.id}
                  className="bg-white p-4 rounded-xl border border-amber-200 flex flex-col justify-between gap-3 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        На модерации
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                        {p.category}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900">{p.name}</h3>
                    {p.city && <p className="text-xs text-slate-500 mt-0.5">📍 {p.city}</p>}
                    {p.contact_info && (
                      <p className="text-xs text-slate-700 mt-1">
                        📞 Контакт: <strong className="select-all">{p.contact_info}</strong>
                      </p>
                    )}
                    {p.description && <p className="text-xs text-slate-600 mt-1.5">{p.description}</p>}
                    <a
                      href={p.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs text-blue-600 hover:underline mt-2 break-all"
                    >
                      {p.website_url} ↗
                    </a>
                  </div>

                  <div className="flex gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleApprovePartner(p.id)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 rounded-lg text-xs font-medium transition"
                    >
                      ✓ Одобрить и опубликовать
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePartner(p.id, true)}
                      className="bg-white hover:bg-red-50 text-red-600 border border-red-200 py-2 px-3 rounded-lg text-xs font-medium transition"
                    >
                      ✕ Отклонить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Статистика по регионам */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-800">
              🌍 Статистика по регионам ({regionsStats.length})
            </h2>
          </div>

          {regionsStats.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">Данных по регионам пока нет.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                    <th className="py-3 px-4">Регион</th>
                    <th className="py-3 px-4">Свадеб</th>
                    <th className="py-3 px-4 w-48">Доля на платформе</th>
                    <th className="py-3 px-4">Приглашений</th>
                    <th className="py-3 px-4">Подтверждено мест</th>
                    <th className="py-3 px-4">Собрано подарков</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {regionsStats.map((r) => {
                    const sharePct = Math.round((r.weddings_count / maxRegionWeddings) * 100);
                    return (
                      <tr key={r.region} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-800">{r.region}</td>
                        <td className="py-3 px-4 font-bold text-indigo-600">{r.weddings_count}</td>
                        <td className="py-3 px-4">
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-indigo-500 h-full rounded-full"
                              style={{ width: `${sharePct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{r.guests_count}</td>
                        <td className="py-3 px-4 text-green-700 font-medium">{r.attending_seats}</td>
                        <td className="py-3 px-4 font-semibold text-blue-600">{r.gifts_collected} ₽</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Таблица всех свадеб */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-800">
              Все свадьбы на платформе ({stats.weddings.length})
            </h2>
          </div>

          {stats.weddings.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">Пока нет ни одной свадьбы.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                    <th className="py-3.5 px-4">ID</th>
                    <th className="py-3.5 px-4">Пара</th>
                    <th className="py-3.5 px-4">Регион</th>
                    <th className="py-3.5 px-4">Дата</th>
                    <th className="py-3.5 px-4">Владелец (Email)</th>
                    <th className="py-3.5 px-4">Гости (Придут)</th>
                    <th className="py-3.5 px-4">Подарки</th>
                    <th className="py-3.5 px-4">Чаевые</th>
                    <th className="py-3.5 px-4">Витрина</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.weddings.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400">#{w.id}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">{w.couple_names}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{w.region || 'Не указан'}</td>
                      <td className="py-3.5 px-4 text-slate-600">{w.event_date}</td>
                      <td className="py-3.5 px-4 text-slate-600">{w.owner_email}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800">{w.guests_count}</span>{' '}
                        <span className="text-xs text-green-600">({w.attending_count} да)</span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-blue-600">{w.gifts_collected} ₽</td>
                      <td className="py-3.5 px-4 font-bold text-emerald-600">{w.tips_collected} ₽</td>
                      <td className="py-3.5 px-4">
                        <a
                          href={`/w/${w.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline"
                        >
                          Открыть ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Опубликованные партнёры главной страницы */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              🤝 Опубликованные партнёры ({approvedPartners.length})
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Добавляйте партнёров вручную или одобряйте входящие заявки выше. Пока список пуст, на главной показаны демо-карточки.
            </p>
          </div>

          <form
            onSubmit={handleAddPartner}
            className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 grid gap-3"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Название компании *"
                className="px-3 py-2 rounded-lg border bg-white text-sm outline-none"
                value={partnerForm.name}
                onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
              />
              <select
                className="px-3 py-2 rounded-lg border bg-white text-sm outline-none"
                value={partnerForm.category}
                onChange={(e) => setPartnerForm({ ...partnerForm, category: e.target.value })}
              >
                {PARTNER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <select
                className="px-3 py-2 rounded-lg border bg-white text-sm outline-none"
                value={partnerForm.city}
                onChange={(e) => setPartnerForm({ ...partnerForm, city: e.target.value })}
              >
                <option value="Вся Россия">Вся Россия</option>
                {RUSSIA_REGIONS.map((r) => (
                  <option key={r.name} value={r.name}>{r.name}</option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Ссылка на сайт или соцсеть (https://...) *"
                className="px-3 py-2 rounded-lg border bg-white text-sm outline-none"
                value={partnerForm.website_url}
                onChange={(e) => setPartnerForm({ ...partnerForm, website_url: e.target.value })}
              />
              <input
                type="text"
                placeholder="Контакт (Telegram / телефон)"
                className="px-3 py-2 rounded-lg border bg-white text-sm outline-none"
                value={partnerForm.contact_info}
                onChange={(e) => setPartnerForm({ ...partnerForm, contact_info: e.target.value })}
              />
              <input
                type="text"
                placeholder="Краткое описание услуг"
                className="px-3 py-2 rounded-lg border bg-white text-sm outline-none"
                value={partnerForm.description}
                onChange={(e) => setPartnerForm({ ...partnerForm, description: e.target.value })}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingPartner}
                className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50"
              >
                {savingPartner ? 'Добавляем...' : '+ Добавить партнёра сразу'}
              </button>
            </div>
          </form>

          {approvedPartners.length === 0 ? (
            <p className="text-xs text-slate-400">
              Опубликованных партнёров в базе пока нет — на главной отображаются демонстрационные карточки.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {approvedPartners.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {p.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeletePartner(p.id, false)}
                        className="text-xs text-slate-400 hover:text-red-600 px-1"
                        title="Удалить партнёра"
                      >
                        ✕
                      </button>
                    </div>
                    <h3 className="font-bold text-slate-800 mt-2">{p.name}</h3>
                    {p.city && <p className="text-xs text-slate-500">📍 {p.city}</p>}
                    {p.contact_info && <p className="text-xs text-slate-500 mt-0.5">📞 {p.contact_info}</p>}
                    {p.description && <p className="text-xs text-slate-600 mt-1.5">{p.description}</p>}
                  </div>
                  <a
                    href={p.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline truncate pt-2 border-t border-slate-200/70"
                  >
                    {p.website_url} ↗
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminPage;