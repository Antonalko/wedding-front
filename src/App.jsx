import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import GuestPage from './pages/GuestPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Маршрут для главной страницы сервиса */}
        <Route path="/" element={<HomePage />} />
        
        {/* Динамический маршрут для гостей (id будет меняться) */}
        <Route path="/w/:id" element={<GuestPage />} />

        <Route path="/auth" element={<AuthPage />} />

        <Route path="/dashboard" element={<DashboardPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;