import { useState, useEffect } from 'react'; // ДОБАВИЛИ useEffect
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

function DashboardPage() {
  const navigate = useNavigate();
  const [weddings, setWeddings] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  
  const [formData, setFormData] = useState({
    couple_names: '',
    event_date: '',
    location_address: '',
    welcome_text: 'Мы приглашаем вас разделить с нами этот важный день!',
    sbp_phone: '',
    sbp_bank: '',
    user_id: 1 
  });

  // НОВОЕ: Запрашиваем свадьбы при первой загрузке страницы
  useEffect(() => {
    const fetchWeddings = async () => {
      try {
        const response = await api.get('/weddings/');
        setWeddings(response.data); // Кладем полученные из базы свадьбы в состояние React
      } catch (error) {
        console.error("Не удалось загрузить свадьбы", error);
      }
    };
    
    // Запускаем функцию, только если есть токен (пользователь залогинен)
    if (localStorage.getItem('token')) {
      fetchWeddings();
    }
  }, []); // Пустые скобки означают "сделать это только один раз при открытии страницы"

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const handleCreateWedding = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/weddings/', formData);
      setWeddings([...weddings, response.data]);
      setIsCreating(false);
    } catch (error) {
      console.error("Детали ошибки сервера:", error.response?.data);
      const serverDetail = error.response?.data?.detail;
      alert(`Ошибка от сервера: ${JSON.stringify(serverDetail || 'Смотри консоль')}`);
    }
  };

  return (
    // ... здесь начинается HTML-разметка, она остается без изменений ...
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800">Личный кабинет</h1>
          <button onClick={handleLogout} className="text-slate-500 hover:text-slate-700 transition">
            Выйти
          </button>
        </div>

        {isCreating ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-2xl font-serif text-slate-700 mb-6">Новая свадьба</h2>
            <form onSubmit={handleCreateWedding} className="flex flex-col gap-4">
              <input 
                type="text" placeholder="Имена (например: Александр и Елена)" required
                className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.couple_names} onChange={(e) => setFormData({...formData, couple_names: e.target.value})}
              />
              {/* ИЗМЕНЕНИЕ: type="date" вместо text заставит браузер показывать удобный календарь и отправлять правильный формат (YYYY-MM-DD) */}
              <input 
                type="date" required
                className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none text-slate-700"
                value={formData.event_date} onChange={(e) => setFormData({...formData, event_date: e.target.value})}
              />
              <input 
                type="text" placeholder="Локация (например: Загородный клуб 'Лесная сказка')" required
                className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.location_address} onChange={(e) => setFormData({...formData, location_address: e.target.value})}
              />
              <div className="flex gap-4 mt-4">
                <button type="submit" className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition">
                  Сохранить
                </button>
                <button type="button" onClick={() => setIsCreating(false)} className="text-slate-500 hover:text-slate-700 px-6 py-3 font-medium">
                  Отмена
                </button>
              </div>
            </form>
          </div>
        ) : (
          weddings.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl shadow-sm border border-slate-200 text-center">
              <h2 className="text-2xl font-serif text-slate-700 mb-4">У вас пока нет свадеб</h2>
              <p className="text-slate-500 mb-8 max-w-md mx-auto">
                Создайте свою первую свадьбу, чтобы получить гостевую ссылку, настроить приглашение и добавить подарки в вишлист.
              </p>
              <button onClick={() => setIsCreating(true)} className="bg-blue-600 text-white px-8 py-3 rounded-full font-medium hover:bg-blue-700 transition">
                Создать свадьбу
              </button>
            </div>
          ) : (
            <div className="grid gap-6">
              {weddings.map(wedding => (
                <div key={wedding.id} className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
                  <h3 className="text-2xl font-serif text-slate-800 mb-2">{wedding.couple_names}</h3>
                  <p className="text-slate-500 mb-1">📅 {wedding.event_date}</p>
                  <p className="text-slate-500 mb-6">📍 {wedding.location_address}</p>
                  <div className="flex gap-4 border-t pt-6">
                    {/* Теперь кнопка ведет внутрь админки конкретной свадьбы */}
                    <button onClick={() => navigate(`/manage/${wedding.id}`)} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                     Настроить свадьбу
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default DashboardPage;