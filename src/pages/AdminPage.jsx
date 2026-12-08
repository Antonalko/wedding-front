import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

function AdminPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const response = await api.get('/admin/stats');
        setStats(response.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Нет доступа к панели администратора');
      }
    };
    fetchAdminStats();
  }, []);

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
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">Загрузка аналитики платформы...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
              Superadmin
            </span>
            <h1 className="text-3xl font-bold text-slate-900 mt-2">Панель управления платформой</h1>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-100"
          >
            ← Мои свадьбы
          </button>
        </div>

        {/* Общие метрики сервиса */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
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

        {/* Таблица всех свадеб */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-800">Все свадьбы на платформе ({stats.weddings.length})</h2>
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
                    <th className="py-3.5 px-4">Дата</th>
                    <th className="py-3.5 px-4">Владелец (Email)</th>
                    <th className="py-3.5 px-4">Гости (Придут)</th>
                    <th className="py-3.5 px-4">Подарки</th>
                    <th className="py-3.5 px-4">Чаевые сервису</th>
                    <th className="py-3.5 px-4">Витрина</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.weddings.map(w => (
                    <tr key={w.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400">#{w.id}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">{w.couple_names}</td>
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
      </div>
    </div>
  );
}

export default AdminPage;