import { Link } from 'react-router-dom';

function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white text-center px-4">
      <h1 className="text-5xl font-bold text-slate-800 mb-6">
        Создайте идеальный сайт для вашей свадьбы
      </h1>
      <p className="text-xl text-slate-500 mb-8 max-w-2xl">
        Элегантные приглашения, удобное подтверждение присутствия (RSVP) и умный вишлист без задвоения подарков.
      </p>
      
      <div className="flex gap-4">
        {/* Наша обновленная кнопка-ссылка на регистрацию */}
        <Link to="/auth" className="bg-blue-600 text-white px-8 py-4 rounded-full font-medium hover:bg-blue-700 transition">
          Создать бесплатно
        </Link>
        
        <Link to="/w/test-wedding" className="bg-slate-100 text-slate-700 px-8 py-4 rounded-full font-medium hover:bg-slate-200 transition">
          Посмотреть пример
        </Link>
      </div>
    </div>
  );
}

export default HomePage;