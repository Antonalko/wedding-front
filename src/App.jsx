import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import GuestPage from './pages/GuestPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ManageWeddingPage from './pages/ManageWeddingPage';
import InvitationPage from './pages/InvitationPage';
import AdminPage from './pages/AdminPage';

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
        
        <Route path="/manage/:id" element={<ManageWeddingPage />} />

        <Route path="/invitation/:token" element={<InvitationPage />} />

        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;