import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import RussiaRegionsMap from '../components/RussiaRegionsMap';
import ConsentCheckbox from '../components/ConsentCheckbox';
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

const INITIAL_APPLY_FORM = {
  name: '',
  category: 'Свадебное агентство',
  city: 'Москва и МО',
  website_url: '',
  contact_info: '',
  description: '',
};

function normalizeUrl(url) {
  if (!url) return '#';
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function HomePage() {
  const [landingData, setLandingData] = useState({
    total_weddings: 0,
    total_guests: 0,
    regions: [],
    partners: [],
  });
  const [selectedCategory, setSelectedCategory] = useState('Все');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState(INITIAL_APPLY_FORM);
  const [submittingApply, setSubmittingApply] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);
  const [applyConsent, setApplyConsent] = useState(false);

  const isLoggedIn = Boolean(localStorage.getItem('token'));

  useEffect(() => {
    const fetchLanding = async () => {
      try {
        const res = await api.get('/public/landing-data');
        setLandingData(res.data);
      } catch (err) {
        console.error('Не удалось загрузить данные главной страницы:', err);
      }
    };
    fetchLanding();
  }, []);

  const handlePartnerApply = async (e) => {
    e.preventDefault();
    setSubmittingApply(true);
    try {
      await api.post('/public/partners/apply', {
        ...applyForm,
        name: applyForm.name.trim(),
        website_url: applyForm.website_url.trim(),
        contact_info: applyForm.contact_info.trim() || null,
        description: applyForm.description.trim() || null,
      });
      setApplySuccess(true);
      setApplyForm(INITIAL_APPLY_FORM);
    } catch (err) {
      alert(err.response?.data?.detail || 'Не удалось отправить заявку. Проверьте заполненные поля.');
    } finally {
      setSubmittingApply(false);
    }
  };

  const openApplyModal = () => {
    setApplySuccess(false);
    setApplyConsent(false);
    setShowApplyModal(true);
  };

  const categories = [
    'Все',
    ...Array.from(new Set((landingData.partners || []).map((p) => p.category).filter(Boolean))),
  ];

  const visiblePartners =
    selectedCategory === 'Все'
      ? landingData.partners || []
      : (landingData.partners || []).filter((p) => p.category === selectedCategory);

  return (
    <div className="min-h-screen bg-stone-50 text-slate-800">
      {/* Верхняя шапка */}
      <header className="bg-white/90 backdrop-blur-md border-b border-stone-200/80 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 sm:py-4 flex justify-between items-center gap-2">
          <Link to="/" className="font-serif text-xl font-bold text-stone-900">
            💍 WeddingSaaS
          </Link>
          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="bg-stone-900 text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-stone-800 transition"
              >
                Личный кабинет
              </Link>
            ) : (
              <Link
                to="/auth"
                className="bg-blue-600 text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-blue-700 transition"
              >
                Войти / Регистрация
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Главный экран (Hero) */}
      <section className="bg-white border-b border-stone-200/70 py-12 sm:py-20 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-slate-900 mb-6 leading-tight">
            Создайте идеальный сайт для вашей свадьбы
          </h1>
          <p className="text-lg md:text-xl text-slate-500 mb-8 max-w-2xl mx-auto">
            Элегантные приглашения с конструктором дизайна, удобное подтверждение присутствия (RSVP), план рассадки и умный вишлист без задвоения подарков.
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-10">
            <Link
              to={isLoggedIn ? '/dashboard' : '/auth'}
              className="bg-blue-600 text-white px-6 py-3.5 sm:px-8 sm:py-4 w-full sm:w-auto rounded-full font-medium hover:bg-blue-700 transition shadow-sm"
            >
              Создать бесплатно
            </Link>
            <Link
              to="/w/1"
              className="bg-slate-100 text-slate-700 px-6 py-3.5 sm:px-8 sm:py-4 w-full sm:w-auto rounded-full font-medium hover:bg-slate-200 transition"
            >
              Посмотреть пример
            </Link>
          </div>

          {/* Живые счётчики сервиса */}
          <div className="inline-flex flex-wrap justify-center gap-6 px-6 py-3 rounded-2xl bg-stone-50 border border-stone-200/80 text-sm text-stone-600">
            <span>
              Свадеб на платформе: <strong className="text-stone-900">{landingData.total_weddings}</strong>
            </span>
            <span className="text-stone-300 hidden sm:inline">•</span>
            <span>
              Приглашённых гостей: <strong className="text-stone-900">{landingData.total_guests}</strong>
            </span>
            <span className="text-stone-300 hidden sm:inline">•</span>
            <span>
              Активных регионов: <strong className="text-stone-900">{landingData.regions.length}</strong>
            </span>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 py-14 space-y-16">
        {/* Карта России со статистикой скопления молодожёнов */}
        <section>
          <RussiaRegionsMap
            regions={landingData.regions}
            totalWeddings={landingData.total_weddings}
          />
        </section>

        {/* Партнёры сервиса */}
        <section>
          <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-stone-400 mb-1">
                Проверенные подрядчики
              </p>
              <h2 className="text-2xl md:text-3xl font-serif text-stone-900">
                Наши партнёры
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categories.length > 1 &&
                categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition border ${
                      selectedCategory === cat
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {visiblePartners.map((partner) => (
              <a
                key={partner.id}
                href={normalizeUrl(partner.website_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs hover:shadow-md hover:border-stone-300 transition flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="inline-block text-[11px] font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70 mb-3">
                    {partner.category}
                  </span>
                  <h3 className="font-serif font-bold text-lg text-stone-900 group-hover:text-blue-600 transition">
                    {partner.name}
                  </h3>
                  {partner.city && (
                    <p className="text-xs text-stone-400 mt-1">📍 {partner.city}</p>
                  )}
                  {partner.description && (
                    <p className="text-xs text-stone-600 mt-2.5 leading-relaxed">
                      {partner.description}
                    </p>
                  )}
                </div>

                <span className="text-xs font-medium text-blue-600 group-hover:underline">
                  Перейти на сайт ↗
                </span>
              </a>
            ))}
          </div>

          {/* Плашка-приглашение для подрядчиков */}
          <div className="mt-8 bg-white rounded-2xl border border-stone-200/80 p-6 md:p-8 flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="max-w-xl">
              <h3 className="font-serif text-xl font-bold text-stone-900">
                Представляете свадебное агентство, ресторан или кейтеринг?
              </h3>
              <p className="text-sm text-stone-500 mt-1">
                Оставьте заявку на размещение в каталоге партнёров — молодожёны со всей России увидят вашу компанию на главной странице.
              </p>
            </div>
            <button
              type="button"
              onClick={openApplyModal}
              className="bg-stone-900 hover:bg-stone-800 text-white px-6 py-3 rounded-xl text-sm font-medium transition shrink-0"
            >
              🤝 Стать партнёром
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-8 px-4 text-center text-xs text-stone-400 space-y-2">
        <p>© {new Date().getFullYear()} WeddingSaaS — сервис свадебных приглашений и вишлистов</p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/privacy" className="hover:text-stone-700 underline">
            Политика конфиденциальности
          </Link>
          <Link to="/terms" className="hover:text-stone-700 underline">
            Пользовательское соглашение
          </Link>
        </div>
      </footer>

      {/* Модальное окно заявки «Стать партнёром» */}
      {showApplyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowApplyModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 md:p-8 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-2xl font-bold text-stone-900">Заявка на партнёрство</h3>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                className="text-stone-400 hover:text-stone-700 text-xl"
              >
                ✕
              </button>
            </div>

            {applySuccess ? (
              <div className="py-6 text-center space-y-4">
                <div className="text-4xl">🎉</div>
                <h4 className="font-serif text-xl font-bold text-stone-900">Заявка отправлена!</h4>
                <p className="text-sm text-stone-600">
                  Мы проверим информацию о вашей компании и после модерации опубликуем карточку в разделе партнёров на главной странице.
                </p>
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="bg-stone-900 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-800"
                >
                  Готово
                </button>
              </div>
            ) : (
              <form onSubmit={handlePartnerApply} className="space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1">Название компании *</label>
                  <input
                    type="text"
                    required
                    placeholder="Например: Свадебное агентство «Атмосфера»"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-stone-800"
                    value={applyForm.name}
                    onChange={(e) => setApplyForm({ ...applyForm, name: e.target.value })}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-500 mb-1">Категория *</label>
                    <select
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white outline-none"
                      value={applyForm.category}
                      onChange={(e) => setApplyForm({ ...applyForm, category: e.target.value })}
                    >
                      {PARTNER_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-500 mb-1">Город / Регион</label>
                    <select
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white outline-none"
                      value={applyForm.city}
                      onChange={(e) => setApplyForm({ ...applyForm, city: e.target.value })}
                    >
                      <option value="Вся Россия">Вся Россия</option>
                      {RUSSIA_REGIONS.map((r) => (
                        <option key={r.name} value={r.name}>{r.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1">Сайт или соцсеть *</label>
                  <input
                    type="text"
                    required
                    placeholder="https://ваш-сайт.ru"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-stone-800"
                    value={applyForm.website_url}
                    onChange={(e) => setApplyForm({ ...applyForm, website_url: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1">
                    Контакт для связи (Telegram, телефон или email) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="@username или +7 999 000-00-00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-stone-800"
                    value={applyForm.contact_info}
                    onChange={(e) => setApplyForm({ ...applyForm, contact_info: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1">Краткое описание услуг</label>
                  <textarea
                    rows="3"
                    placeholder="Расскажите в 1–2 предложениях о ваших услугах для молодожёнов"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-stone-800"
                    value={applyForm.description}
                    onChange={(e) => setApplyForm({ ...applyForm, description: e.target.value })}
                  />
                </div>

                <ConsentCheckbox
                  checked={applyConsent}
                  onChange={setApplyConsent}
                />

                <button
                  type="submit"
                  disabled={submittingApply || !applyConsent}
                  className="w-full bg-stone-900 hover:bg-stone-800 text-white py-3 rounded-xl font-medium transition disabled:opacity-50"
                >
                  {submittingApply ? 'Отправляем...' : 'Отправить заявку на модерацию'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default HomePage;