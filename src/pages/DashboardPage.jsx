import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { RUSSIA_REGIONS } from '../data/russiaRegions';

const INITIAL_FORM = {
  couple_names: '',
  event_date: '',
  region: 'Москва и МО',
  location_address: '',
  welcome_text: 'Мы приглашаем вас разделить с нами этот важный день!',
  sbp_phone: '',
  sbp_bank: ''
};

function DashboardPage() {
  const navigate = useNavigate();
  const [weddings, setWeddings] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM);

  // Профиль и режим B2B-агентства
  const [profile, setProfile] = useState(null);
  const [showAgencyPanel, setShowAgencyPanel] = useState(false);
  const [agencyForm, setAgencyForm] = useState({
    is_agency: false,
    agency_name: '',
    agency_logo_url: '',
    agency_website: '',
  });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingAgency, setSavingAgency] = useState(false);
  const [agencySavedMsg, setAgencySavedMsg] = useState(false);

  // Поиск проектов в режиме агентства
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [weddingsRes, profileRes] = await Promise.all([
          api.get('/weddings/'),
          api.get('/users/me'),
        ]);
        setWeddings(weddingsRes.data);
        setProfile(profileRes.data);
        setAgencyForm({
          is_agency: Boolean(profileRes.data.is_agency),
          agency_name: profileRes.data.agency_name || '',
          agency_logo_url: profileRes.data.agency_logo_url || '',
          agency_website: profileRes.data.agency_website || '',
        });
      } catch (error) {
        console.error('Не удалось загрузить данные кабинета', error);
      }
    };

    if (localStorage.getItem('token')) {
      fetchData();
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const handleCreateWedding = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/weddings/', formData);
      setWeddings([...weddings, response.data]);
      setFormData(INITIAL_FORM);
      setIsCreating(false);
    } catch (error) {
      console.error('Детали ошибки сервера:', error.response?.data);
      const serverDetail = error.response?.data?.detail;
      alert(`Ошибка от сервера: ${JSON.stringify(serverDetail || 'Смотри консоль')}`);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const uploadData = new FormData();
      uploadData.append('file', file);
      const res = await api.post('/upload/', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAgencyForm((prev) => ({ ...prev, agency_logo_url: res.data.url }));
    } catch {
      alert('Не удалось загрузить логотип.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleSaveAgency = async (e) => {
    e.preventDefault();
    setSavingAgency(true);
    setAgencySavedMsg(false);
    try {
      const res = await api.put('/users/me/agency', agencyForm);
      setProfile(res.data);
      setAgencyForm({
        is_agency: Boolean(res.data.is_agency),
        agency_name: res.data.agency_name || '',
        agency_logo_url: res.data.agency_logo_url || '',
        agency_website: res.data.agency_website || '',
      });
      setAgencySavedMsg(true);
      setTimeout(() => setAgencySavedMsg(false), 3000);
    } catch (err) {
      alert(err.response?.data?.detail || 'Не удалось сохранить настройки агентства.');
    } finally {
      setSavingAgency(false);
    }
  };

  const isAgencyMode = Boolean(profile?.is_agency);

  const filteredWeddings = weddings.filter((w) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (w.couple_names || '').toLowerCase().includes(q) ||
      (w.region || '').toLowerCase().includes(q) ||
      (w.location_address || '').toLowerCase().includes(q) ||
      (w.event_date || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Шапка кабинета */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            {isAgencyMode && profile?.agency_logo_url && (
              <img
                src={profile.agency_logo_url}
                alt={profile.agency_name || 'Агентство'}
                className="h-11 max-w-[120px] object-contain bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs"
              />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-800">
                  {isAgencyMode && profile?.agency_name ? profile.agency_name : 'Личный кабинет'}
                </h1>
                {isAgencyMode && (
                  <span className="text-[11px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full">
                    B2B Агентство
                  </span>
                )}
              </div>
              {profile?.email && (
                <p className="text-xs text-slate-500 mt-0.5">{profile.email}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile?.id === 1 && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition"
              >
                🛡️ Superadmin
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAgencyPanel((prev) => !prev)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition ${
                showAgencyPanel
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              🏢 {isAgencyMode ? 'Брендинг агентства' : 'Режим агентства (B2B)'}
            </button>

            {!isCreating && weddings.length > 0 && (
              <button
                type="button"
                onClick={() => setIsCreating(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-xs sm:text-sm font-medium hover:bg-blue-700 transition"
              >
                + {isAgencyMode ? 'Новый проект клиента' : 'Создать свадьбу'}
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="text-slate-500 hover:text-slate-700 transition text-sm px-2"
            >
              Выйти
            </button>
          </div>
        </div>

        {/* Панель настроек режима «Свадебное агентство» (B2B) */}
        {showAgencyPanel && (
          <form
            onSubmit={handleSaveAgency}
            className="bg-white p-6 rounded-2xl shadow-sm border border-indigo-200/80 mb-8 space-y-5"
          >
            <div className="flex flex-wrap justify-between items-start gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  🏢 Режим «Свадебное агентство» (White-label)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ведите свадьбы всех клиентов в одном кабинете и добавьте свой логотип и ссылку в подвал каждого приглашения и фотоальбома.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAgencyPanel(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                Скрыть ✕
              </button>
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 cursor-pointer">
              <input
                type="checkbox"
                checked={agencyForm.is_agency}
                onChange={(e) => setAgencyForm({ ...agencyForm, is_agency: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
              <span className="text-sm font-medium text-indigo-950">
                Активировать режим агентства и отображать брендинг на страницах приглашений
              </span>
            </label>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Название агентства
                </label>
                <input
                  type="text"
                  placeholder="Например: Агентство «Белый Рояль»"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  value={agencyForm.agency_name}
                  onChange={(e) => setAgencyForm({ ...agencyForm, agency_name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Сайт или соцсеть агентства
                </label>
                <input
                  type="text"
                  placeholder="https://your-agency.ru"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  value={agencyForm.agency_website}
                  onChange={(e) => setAgencyForm({ ...agencyForm, agency_website: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Логотип агентства (PNG / SVG / JPG)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  placeholder="Ссылка на логотип или загрузите файл справа"
                  className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  value={agencyForm.agency_logo_url}
                  onChange={(e) => setAgencyForm({ ...agencyForm, agency_logo_url: e.target.value })}
                />
                <label className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer transition shrink-0">
                  {uploadingLogo ? 'Загружаем...' : '📁 Загрузить логотип'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingLogo}
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {agencyForm.agency_logo_url && (
                  <button
                    type="button"
                    onClick={() => setAgencyForm({ ...agencyForm, agency_logo_url: '' })}
                    className="text-xs text-red-500 hover:underline"
                  >
                    Удалить
                  </button>
                )}
              </div>
            </div>

            {/* Живой предпросмотр подвала приглашения */}
            {agencyForm.is_agency && (agencyForm.agency_name || agencyForm.agency_logo_url) && (
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 text-center">
                <p className="text-[11px] text-stone-400 mb-3">
                  Предпросмотр подвала на приглашениях ваших клиентов:
                </p>
                <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-white border border-stone-200 shadow-xs">
                  {agencyForm.agency_logo_url && (
                    <img
                      src={agencyForm.agency_logo_url}
                      alt="Превью логотипа"
                      className="h-8 max-w-[100px] object-contain rounded"
                    />
                  )}
                  <div className="text-left">
                    <span className="block text-[10px] uppercase tracking-widest text-stone-400">
                      Организация свадьбы
                    </span>
                    {agencyForm.agency_name && (
                      <span className="block text-sm font-semibold text-stone-800">
                        {agencyForm.agency_name}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <div>
                {agencySavedMsg && (
                  <span className="text-xs font-medium text-emerald-600">
                    ✓ Настройки агентства сохранены и применены ко всем приглашениям
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={savingAgency}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition disabled:opacity-50"
              >
                {savingAgency ? 'Сохраняем...' : 'Сохранить настройки агентства'}
              </button>
            </div>
          </form>
        )}

        {/* Форма создания новой свадьбы */}
        {isCreating ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-2xl font-serif text-slate-700 mb-6">
              {isAgencyMode ? 'Новый проект клиента' : 'Новая свадьба'}
            </h2>
            <form onSubmit={handleCreateWedding} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Имена пары *</label>
                <input
                  type="text"
                  placeholder="Например: Александр и Елена"
                  required
                  className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.couple_names}
                  onChange={(e) => setFormData({ ...formData, couple_names: e.target.value })}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Дата свадьбы *</label>
                  <input
                    type="date"
                    required
                    className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none text-slate-700"
                    value={formData.event_date}
                    onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">Регион / Город *</label>
                  <select
                    required
                    className="w-full px-4 py-3 rounded-lg border bg-white focus:ring-2 focus:ring-blue-500 outline-none text-slate-700"
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                  >
                    {RUSSIA_REGIONS.map((r) => (
                      <option key={r.name} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Адрес площадки *</label>
                <input
                  type="text"
                  placeholder="Например: Загородный клуб 'Лесная сказка'"
                  required
                  className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.location_address}
                  onChange={(e) => setFormData({ ...formData, location_address: e.target.value })}
                />
              </div>

              <div className="flex gap-4 mt-4">
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition"
                >
                  Сохранить
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="text-slate-500 hover:text-slate-700 px-6 py-3 font-medium"
                >
                  Отмена
                </button>
              </div>
            </form>
          </div>
        ) : weddings.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl shadow-sm border border-slate-200 text-center">
            <h2 className="text-2xl font-serif text-slate-700 mb-4">
              {isAgencyMode ? 'У агентства пока нет свадебных проектов' : 'У вас пока нет свадеб'}
            </h2>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">
              Создайте {isAgencyMode ? 'первый проект клиента' : 'свою первую свадьбу'}, чтобы получить гостевую ссылку, настроить приглашение и добавить подарки в вишлист.
            </p>
            <button
              onClick={() => setIsCreating(true)}
              className="bg-blue-600 text-white px-8 py-3 rounded-full font-medium hover:bg-blue-700 transition"
            >
              {isAgencyMode ? 'Создать проект клиента' : 'Создать свадьбу'}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Панель поиска и статистики в B2B-режиме */}
            {isAgencyMode && (
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <span>
                    Всего проектов: <strong className="text-slate-900 text-sm">{weddings.length}</strong>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span>
                    Регионов:{' '}
                    <strong className="text-slate-900 text-sm">
                      {new Set(weddings.map((w) => w.region).filter(Boolean)).size}
                    </strong>
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="🔍 Поиск по именам пары, городу или дате..."
                  className="w-full sm:w-72 px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            )}

            {filteredWeddings.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-8">
                По запросу «{searchQuery}» проекты не найдены.
              </p>
            ) : (
              <div className={isAgencyMode ? 'grid md:grid-cols-2 gap-5' : 'grid gap-6'}>
                {filteredWeddings.map((wedding) => (
                  <div
                    key={wedding.id}
                    className="bg-white p-6 md:p-7 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                        <h3 className="text-xl md:text-2xl font-serif text-slate-800">
                          {wedding.couple_names}
                        </h3>
                        {wedding.region && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
                            🌍 {wedding.region}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mb-1">📅 {wedding.event_date}</p>
                      <p className="text-sm text-slate-500 mb-6">📍 {wedding.location_address}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 border-t pt-5">
                      <button
                        onClick={() => navigate(`/manage/${wedding.id}`)}
                        className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
                      >
                        Настроить свадьбу
                      </button>
                      <a
                        href={`/album/${wedding.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                      >
                        📸 Альбом ↗
                      </a>
                      <a
                        href={`/w/${wedding.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                      >
                        🌐 Витрина ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;