import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import ConsentCheckbox from '../components/ConsentCheckbox';

function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (isLogin) {
        // Запрос на логин (FastAPI OAuth2 требует формат form-data)
        const formData = new URLSearchParams();
        formData.append('username', email);
        formData.append('password', password);
        
        const response = await api.post('/login', formData);
        // Сохраняем "браслет" в память браузера
        localStorage.setItem('token', response.data.access_token);
        navigate('/dashboard'); // Перекидываем в будущий личный кабинет
      } else {
        // Запрос на регистрацию
        await api.post('/users/', { email, password });
        setIsLogin(true); // После регистрации переключаем на форму входа
        setError('Успешно! Теперь войдите в систему.');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Произошла ошибка');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6 text-slate-800">
          {isLogin ? 'Вход в аккаунт' : 'Создание аккаунта'}
        </h2>
        
        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          {!isLogin && (
            <ConsentCheckbox checked={consent} onChange={setConsent} />
          )}

          <button
            type="submit"
            disabled={!isLogin && !consent}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50"
          >
            {isLogin ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>

        <button 
          onClick={() => { setIsLogin(!isLogin); setError(''); setConsent(false); }}
          className="w-full text-center mt-6 text-sm text-slate-500 hover:text-slate-700"
        >
          {isLogin ? 'Нет аккаунта? Создать' : 'Уже есть аккаунт? Войти'}
        </button>
      </div>
    </div>
  );
}

export default AuthPage;