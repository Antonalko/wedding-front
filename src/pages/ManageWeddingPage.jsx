import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import DesignEditor from '../components/DesignEditor';
import { DEFAULT_DESIGN, parseDesign, DRINK_OPTIONS } from '../utils/themeUtils';
import { RUSSIA_REGIONS } from '../data/russiaRegions';
import PhotoLightbox from '../components/PhotoLightbox';
import {
  printSeatingBoardPdf,
  printTableCardsPdf,
  printGuestPlaceCardsPdf,
} from '../utils/printSeating';

const DEFAULT_SCHEDULE = [
  { time: '15:30', title: 'Сбор гостей и welcome-фуршет', description: 'Лёгкие закуски, игристое и знакомство' },
  { time: '16:30', title: 'Торжественная церемония', description: 'Обмен кольцами и тёплые слова' },
  { time: '18:00', title: 'Праздничный ужин', description: 'Банкет, музыка и танцы до вечера' }
];

const DEFAULT_COLORS = ['#F5EFE6', '#D8C3A5', '#8E8D8A', '#2F3E46'];

function ManageWeddingPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [guests, setGuests] = useState([]);
  const [tables, setTables] = useState([]);
  const [giftForm, setGiftForm] = useState({ title: '', target_amount: '', image_url: '', is_unlimited: false });
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGiftImg, setUploadingGiftImg] = useState(false);

  const [isEditingSettings, setIsEditingSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    couple_names: '',
    event_date: '',
    location_address: '',
    welcome_text: '',
    sbp_phone: '',
    sbp_bank: '',
    cover_image_url: '',
    dress_code_text: '',
    photographer_url: ''
  });
  const [scheduleItems, setScheduleItems] = useState(DEFAULT_SCHEDULE);
  const [dressCodeColors, setDressCodeColors] = useState(DEFAULT_COLORS);
  const [galleryUrls, setGalleryUrls] = useState([]);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [wishes, setWishes] = useState([]);
  const [songs, setSongs] = useState([]);
  const [albumPhotos, setAlbumPhotos] = useState([]);
  const [albumLightboxIndex, setAlbumLightboxIndex] = useState(null);
const [uploadingGiftPhoto, setUploadingGiftPhoto] = useState(false);
  const [design, setDesign] = useState(DEFAULT_DESIGN);

  const [guestForm, setGuestForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    tg_nickname: '',
    max_nickname: '',
    private_note: ''
  });

  const [activeRightTab, setActiveRightTab] = useState('guests'); // 'guests' | 'seating' | 'wishes'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tableForm, setTableForm] = useState({ name: '', capacity: '8' });
  const [editingTableId, setEditingTableId] = useState(null);
  const [editTableForm, setEditTableForm] = useState({ name: '', capacity: '8' });

  const startEditTable = (table) => {
    setEditingTableId(table.id);
    setEditTableForm({ name: table.name, capacity: String(table.capacity) });
  };

  const handleUpdateTable = async (e, tableId) => {
    e.preventDefault();
    try {
      const response = await api.put(`/tables/${tableId}`, {
        name: editTableForm.name,
        capacity: parseInt(editTableForm.capacity) || 1
      });
      setTables(tables.map(t => (t.id === tableId ? response.data : t)));
      setEditingTableId(null);
    } catch (err) {
      alert(err.response?.data?.detail || "Не удалось обновить стол.");
    }
  };

  const [editingGuestId, setEditingGuestId] = useState(null);
  const [editGuestForm, setEditGuestForm] = useState({});
  const [copiedState, setCopiedState] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const weddingResponse = await api.get(`/weddings/${id}`);
        setData(weddingResponse.data);
        const w = weddingResponse.data.wedding;
        setSettingsForm({
          couple_names: w.couple_names || '',
          event_date: w.event_date || '',
          location_address: w.location_address || '',
          welcome_text: w.welcome_text || '',
          sbp_phone: w.sbp_phone || '',
          sbp_bank: w.sbp_bank || '',
          cover_image_url: w.cover_image_url || '',
          dress_code_text: w.dress_code_text || '',
          photographer_url: w.photographer_url || ''
        });

        if (w.schedule_json) {
          try { setScheduleItems(JSON.parse(w.schedule_json)); } catch { setScheduleItems(DEFAULT_SCHEDULE); }
        }
        if (w.dress_code_colors) {
          try { setDressCodeColors(JSON.parse(w.dress_code_colors)); } catch { setDressCodeColors(DEFAULT_COLORS); }
        }
        if (w.gallery_json) {
          try { setGalleryUrls(JSON.parse(w.gallery_json)); } catch { setGalleryUrls([]); }
        }
        setDesign(parseDesign(w.design_json));

        const [guestsResponse, tablesResponse, wishesResponse, songsResponse, albumResponse] = await Promise.all([
          api.get(`/weddings/${id}/guests`),
          api.get(`/weddings/${id}/tables`),
          api.get(`/weddings/${id}/wishes`),
          api.get(`/weddings/${id}/songs`),
          api.get(`/public/weddings/${id}/album`)
        ]);
        setGuests(guestsResponse.data);
        setTables(tablesResponse.data);
        setWishes(wishesResponse.data);
        setSongs(songsResponse.data);
        setAlbumPhotos(albumResponse.data.photos || []);
      } catch (error) {
        console.error("Ошибка загрузки", error);
      }
    };
    fetchData();
  }, [id]);

  // Подсчёт посадочных мест конкретного гостя (сам гость + спутник + дети)
  const getGuestSeatsCount = (guest) =>
    1 + (guest.plus_one ? 1 : 0) + (guest.children_count || 0);

  const uploadFile = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data.url;
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadFile(file);
      setSettingsForm(prev => ({ ...prev, cover_image_url: url }));
    } catch {
      alert("Не удалось загрузить обложку.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleGiftImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingGiftImg(true);
    try {
      const url = await uploadFile(file);
      setGiftForm(prev => ({ ...prev, image_url: url }));
    } catch {
      alert("Не удалось загрузить фото подарка.");
    } finally {
      setUploadingGiftImg(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingGallery(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const url = await uploadFile(file);
        uploaded.push(url);
      }
      setGalleryUrls(prev => [...prev, ...uploaded]);
    } catch {
      alert("Не удалось загрузить часть фотографий.");
    } finally {
      setUploadingGallery(false);
    }
  };

  const removeGalleryPhoto = (index) => {
    setGalleryUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleDeleteWish = async (wishId) => {
    try {
      await api.delete(`/wishes/${wishId}`);
      setWishes(prev => prev.filter(w => w.id !== wishId));
    } catch {
      alert("Не удалось удалить пожелание.");
    }
  };

  const handleDeleteSong = async (songId) => {
    try {
      await api.delete(`/songs/${songId}`);
      setSongs(prev => prev.filter(s => s.id !== songId));
    } catch {
      alert("Не удалось удалить трек.");
    }
  };

  const handleCopyPlaylist = () => {
    const text = songs
      .map((s, i) => `${i + 1}. ${s.artist ? `${s.artist} — ` : ''}${s.track_title} (от: ${s.guest_name})`)
      .join('\n');
    navigator.clipboard.writeText(text);
    alert("Плейлист скопирован в буфер обмена — можно отправить диджею!");
  };

  const handleDeleteAlbumPhoto = async (photoId) => {
    try {
      await api.delete(`/guest-photos/${photoId}`);
      setAlbumPhotos(prev => prev.filter(p => p.id !== photoId));
    } catch {
      alert("Не удалось удалить фото.");
    }
  };

  const parseGuestDrinks = (drinksJson) => {
    if (!drinksJson) return [];
    try {
      const arr = JSON.parse(drinksJson);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...settingsForm,
        schedule_json: JSON.stringify(scheduleItems.filter(item => item.time || item.title)),
        dress_code_colors: JSON.stringify(dressCodeColors),
        gallery_json: JSON.stringify(galleryUrls),
        design_json: JSON.stringify(design)
      };
      const response = await api.put(`/weddings/${id}`, payload);
      setData({ ...data, wedding: response.data });
      setIsEditingSettings(false);
    } catch (error) {
      alert(error.response?.data?.detail || "Не удалось сохранить настройки.");
    }
  };

  const updateScheduleItem = (index, field, value) => {
    setScheduleItems(prev => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };
  const addScheduleItem = () => {
    setScheduleItems(prev => [...prev, { time: '20:00', title: '', description: '' }]);
  };
  const removeScheduleItem = (index) => {
    setScheduleItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateColor = (index, value) => {
    setDressCodeColors(prev => prev.map((c, i) => (i === index ? value : c)));
  };
  const addColor = () => {
    if (dressCodeColors.length < 8) setDressCodeColors(prev => [...prev, '#A3B18A']);
  };
  const removeColor = (index) => {
    setDressCodeColors(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddGift = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        wedding_id: parseInt(id),
        title: giftForm.title,
        target_amount: giftForm.is_unlimited ? 0 : parseFloat(giftForm.target_amount),
        current_amount: 0,
        image_url: giftForm.image_url || "",
        is_unlimited: giftForm.is_unlimited
      };
      const response = await api.post('/gifts/', payload);
      setData({ ...data, gifts: [...data.gifts, { ...response.data, contributors: [] }] });
      setGiftForm({ title: '', target_amount: '', image_url: '', is_unlimited: false });
    } catch {
      alert("Не удалось добавить подарок.");
    }
  };

  const handleDeleteGift = async (giftId) => {
    try {
      await api.delete(`/gifts/${giftId}`);
      setData({ ...data, gifts: data.gifts.filter(g => g.id !== giftId) });
    } catch {
      alert("Не удалось удалить подарок.");
    }
  };

  const handleAddGuest = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/guests/', {
        wedding_id: parseInt(id),
        ...guestForm
      });
      setGuests([...guests, response.data]);
      setGuestForm({
        first_name: '',
        last_name: '',
        phone: '',
        email: '',
        tg_nickname: '',
        max_nickname: '',
        private_note: ''
      });
    } catch {
      alert("Не удалось добавить гостя.");
    }
  };

  const startEditGuest = (guest) => {
    setEditingGuestId(guest.id);
    setEditGuestForm({
      first_name: guest.first_name || '',
      last_name: guest.last_name || '',
      phone: guest.phone || '',
      email: guest.email || '',
      tg_nickname: guest.tg_nickname || '',
      max_nickname: guest.max_nickname || '',
      private_note: guest.private_note || '',
      table_id: guest.table_id ?? null
    });
  };

  const handleUpdateGuest = async (e, guestId) => {
    e.preventDefault();
    try {
      const response = await api.put(`/guests/${guestId}`, editGuestForm);
      setGuests(guests.map(g => g.id === guestId ? response.data : g));
      setEditingGuestId(null);
    } catch {
      alert("Не удалось обновить данные гостя.");
    }
  };

  const handleDeleteGuest = async (guestId) => {
    try {
      await api.delete(`/guests/${guestId}`);
      setGuests(guests.filter(g => g.id !== guestId));
    } catch {
      alert("Не удалось удалить гостя.");
    }
  };

  // Управление столами и рассадкой
  const handleAddTable = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/tables/', {
        wedding_id: parseInt(id),
        name: tableForm.name,
        capacity: parseInt(tableForm.capacity) || 8
      });
      setTables([...tables, response.data]);
      setTableForm({ name: '', capacity: '8' });
    } catch {
      alert("Не удалось создать стол.");
    }
  };

  const handleDeleteTable = async (tableId) => {
    try {
      await api.delete(`/tables/${tableId}`);
      setTables(tables.filter(t => t.id !== tableId));
      setGuests(guests.map(g => (g.table_id === tableId ? { ...g, table_id: null } : g)));
    } catch {
      alert("Не удалось удалить стол.");
    }
  };

  const handleAssignTable = async (guestId, newTableId) => {
    const parsedId = newTableId ? parseInt(newTableId) : null;
    try {
      const response = await api.patch(`/guests/${guestId}/table`, { table_id: parsedId });
      setGuests(guests.map(g => (g.id === guestId ? { ...g, table_id: response.data.table_id } : g)));
    } catch (err) {
      alert(err.response?.data?.detail || "Не удалось назначить стол.");
    }
  };

  const buildInviteMessage = (guest) => {
    const link = `${window.location.origin}/invitation/${guest.token}`;
    return `Привет, ${guest.first_name}! Приглашаем тебя на нашу свадьбу (${data.wedding.couple_names}), которая состоится ${data.wedding.event_date}. Подтвердить участие и посмотреть детали можно по твоей персональной ссылке: ${link}`;
  };

  const handleCopy = (guest, type = 'link') => {
    const text = type === 'message'
      ? buildInviteMessage(guest)
      : `${window.location.origin}/invitation/${guest.token}`;
    navigator.clipboard.writeText(text);
    setCopiedState({ id: guest.id, type });
    setTimeout(() => setCopiedState(null), 2500);
  };

  const handleSendTelegram = (guest) => {
    const link = `${window.location.origin}/invitation/${guest.token}`;
    const text = `Привет, ${guest.first_name}! Приглашаем тебя на нашу свадьбу (${data.wedding.couple_names}) — ${data.wedding.event_date}. Твоё персональное приглашение:`;
    const cleanNick = (guest.tg_nickname || '').replace('@', '').trim();

    if (cleanNick) {
      navigator.clipboard.writeText(`${text} ${link}`);
      window.open(`https://t.me/${cleanNick}?text=${encodeURIComponent(`${text} ${link}`)}`, '_blank');
    } else {
      window.open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`, '_blank');
    }
  };

  const handleSendMax = (guest) => {
    const msg = buildInviteMessage(guest);
    navigator.clipboard.writeText(msg);
    setCopiedState({ id: guest.id, type: 'max' });
    setTimeout(() => setCopiedState(null), 3000);
    window.open('https://web.max.ru/', '_blank');
  };

  const handleSendEmail = (guest) => {
    const subject = `Приглашение на свадьбу: ${data.wedding.couple_names}`;
    const body = buildInviteMessage(guest);
    window.location.href = `mailto:${guest.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const downloadCsv = (filename, headers, rows) => {
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvContent = '\uFEFF' + [
      headers.map(escapeCell).join(';'),
      ...rows.map(row => row.map(escapeCell).join(';'))
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportGuestsCsv = () => {
    const statusLabel = (s) => (s === 'attending' ? 'Придёт' : s === 'declined' ? 'Отказ' : 'Думает');
    const tablesMap = Object.fromEntries(tables.map(t => [t.id, t.name]));
    const headers = [
      'Фамилия',
      'Имя',
      'Заметка (скрытая)',
      'Статус RSVP',
      'Спутник (+1)',
      'Имя спутника',
      'Детей',
      'Всего мест',
      'Стол',
      'Трансфер',
      'Пожелания по меню',
      'Телефон',
      'Email',
      'Telegram',
      'Макс',
      'Персональная ссылка'
    ];
    const rows = guests.map(g => [
      g.last_name,
      g.first_name,
      g.private_note || '',
      statusLabel(g.rsvp_status),
      g.plus_one ? 'Да' : 'Нет',
      g.plus_one_name || '',
      g.children_count || 0,
      g.rsvp_status === 'declined' ? 0 : getGuestSeatsCount(g),
      g.table_id ? (tablesMap[g.table_id] || '') : 'Не назначен',
      g.needs_transfer ? 'Да' : 'Нет',
      g.dietary_notes || '',
      g.phone || '',
      g.email || '',
      g.tg_nickname || '',
      g.max_nickname || '',
      `${window.location.origin}/invitation/${g.token}`
    ]);
    downloadCsv(`guests_wedding_${id}.csv`, headers, rows);
  };

  const handleExportGiftsCsv = () => {
    const headers = ['Подарок', 'Целевая сумма (₽)', 'Собрано (₽)', 'Остаток (₽)', 'Прогресс (%)', 'Вклады гостей'];
    const rows = data.gifts.map(g => {
      const current = g.current_amount || 0;
      const remaining = Math.max(g.target_amount - current, 0);
      const pct = g.target_amount > 0 ? Math.round((current / g.target_amount) * 100) : 0;
      const contribs = (g.contributors || [])
        .map(c => `${c.sender_name}: ${c.amount} ₽ (${c.percent}%)${c.message ? ` [«${c.message}»]` : ''}`)
        .join(', ');
      return [g.title, g.target_amount, current, remaining, `${pct}%`, contribs];
    });
    downloadCsv(`gifts_wedding_${id}.csv`, headers, rows);
  };

  if (!data) return <div className="p-8 text-center text-slate-500">Загрузка данных...</div>;

  const attendingGuests = guests.filter(g => g.rsvp_status === 'attending');
  const attendingCount = attendingGuests.length;
  const totalConfirmedSeats = attendingGuests.reduce((sum, g) => sum + getGuestSeatsCount(g), 0);
  const declinedCount = guests.filter(g => g.rsvp_status === 'declined').length;
  const pendingCount = guests.filter(g => g.rsvp_status === 'pending').length;
  const transferCount = guests
    .filter(g => g.rsvp_status === 'attending' && g.needs_transfer)
    .reduce((sum, g) => sum + getGuestSeatsCount(g), 0);
  const totalCollected = data.gifts.reduce((sum, g) => sum + (g.current_amount || 0), 0);
  const drinksSummary = DRINK_OPTIONS.map((drink) => ({
    name: drink,
    count: attendingGuests.filter((g) => parseGuestDrinks(g.drinks_json).includes(drink)).length,
  })).filter((d) => d.count > 0);

  const filteredGuests = guests.filter(g => {
    const fullName = `${g.last_name} ${g.first_name} ${g.plus_one_name || ''} ${g.phone || ''} ${g.tg_nickname || ''} ${g.private_note || ''}`.toLowerCase();
    if (searchQuery && !fullName.includes(searchQuery.toLowerCase())) return false;
    if (statusFilter === 'attending') return g.rsvp_status === 'attending';
    if (statusFilter === 'declined') return g.rsvp_status === 'declined';
    if (statusFilter === 'pending') return g.rsvp_status === 'pending';
    if (statusFilter === 'transfer') return g.rsvp_status === 'attending' && g.needs_transfer;
    if (statusFilter === 'unseated') return g.rsvp_status !== 'declined' && !g.table_id;
    return true;
  });

  const unseatedGuests = guests.filter(g => g.rsvp_status !== 'declined' && !g.table_id);
  const unseatedSeatsCount = unseatedGuests.reduce((sum, g) => sum + getGuestSeatsCount(g), 0);

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <button onClick={() => navigate('/dashboard')} className="text-blue-600 hover:underline font-medium">
            ← Назад в список свадеб
          </button>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExportGuestsCsv}
              className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 transition"
            >
              📥 Гости (Excel / CSV)
            </button>
            <button
              onClick={handleExportGiftsCsv}
              className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 transition"
            >
              📥 Подарки (Excel / CSV)
            </button>
          </div>
        </div>

        {/* Верхняя панель сводной статистики */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Подтвердили участие</p>
            <p className="text-2xl font-bold text-green-600">
              {attendingCount} <span className="text-sm font-normal text-slate-400">из {guests.length}</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Всего посадочных мест: <span className="font-semibold text-slate-700">{totalConfirmedSeats}</span>
            </p>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Отказ / Думают</p>
            <p className="text-2xl font-bold text-slate-800">
              <span className="text-red-500">{declinedCount}</span> <span className="text-slate-300">/</span> <span className="text-slate-500">{pendingCount}</span>
            </p>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Нужен трансфер</p>
            <p className="text-2xl font-bold text-amber-600">{transferCount} <span className="text-sm font-normal text-slate-400">мест</span></p>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Собрано на подарки</p>
            <p className="text-2xl font-bold text-blue-600">{totalCollected} ₽</p>
          </div>
        </div>

        {/* Блок основных настроек, обложки, тайминга, дресс-кода и СБП */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 mb-8">
          <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
            <div className="flex items-center gap-4">
              {data.wedding.cover_image_url && (
                <img
                  src={data.wedding.cover_image_url}
                  alt="Обложка"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                />
              )}
              <div>
                <h1 className="text-3xl font-bold text-slate-800 mb-1">{data.wedding.couple_names}</h1>
                <p className="text-slate-500">📅 {data.wedding.event_date} • 📍 {data.wedding.location_address}</p>
              </div>
            </div>
            <button
              onClick={() => setIsEditingSettings(!isEditingSettings)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
            >
              {isEditingSettings ? 'Закрыть настройки' : '⚙️ Оформление, тайминг и СБП'}
            </button>
          </div>

          {isEditingSettings ? (
            <form onSubmit={handleSaveSettings} className="mt-6 pt-6 border-t border-slate-100 grid gap-6">
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Имена пары</label>
                  <input type="text" required className="w-full px-3 py-2 rounded-lg border text-sm"
                    value={settingsForm.couple_names} onChange={e => setSettingsForm({...settingsForm, couple_names: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Дата свадьбы</label>
                  <input type="text" required placeholder="Например: 20 августа 2026" className="w-full px-3 py-2 rounded-lg border text-sm"
                    value={settingsForm.event_date} onChange={e => setSettingsForm({...settingsForm, event_date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Локация</label>
                  <input type="text" required className="w-full px-3 py-2 rounded-lg border text-sm"
                    value={settingsForm.location_address} onChange={e => setSettingsForm({...settingsForm, location_address: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Регион / Город</label>
                  <select
                    className="w-full px-3 py-2 rounded-lg border bg-white text-sm"
                    value={settingsForm.region}
                    onChange={e => setSettingsForm({ ...settingsForm, region: e.target.value })}
                  >
                    {RUSSIA_REGIONS.map(r => (
                      <option key={r.name} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Текст приглашения для гостей</label>
                <textarea rows="2" required className="w-full px-3 py-2 rounded-lg border text-sm"
                  value={settingsForm.welcome_text} onChange={e => setSettingsForm({...settingsForm, welcome_text: e.target.value})} />
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-semibold text-slate-700 mb-2">Главное фото пары (обложка приглашения)</label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    placeholder="Вставьте ссылку на фото или загрузите файл →"
                    className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border bg-white text-sm"
                    value={settingsForm.cover_image_url}
                    onChange={e => setSettingsForm({...settingsForm, cover_image_url: e.target.value})}
                  />
                  <label className="cursor-pointer bg-slate-800 text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-slate-700 transition">
                    {uploadingCover ? 'Загрузка...' : '📁 Загрузить фото'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
                  </label>
                </div>
                {settingsForm.cover_image_url && (
                  <div className="mt-3 flex items-center gap-3">
                    <img src={settingsForm.cover_image_url} alt="Предпросмотр" className="h-20 w-32 object-cover rounded-lg border" />
                    <button
                      type="button"
                      onClick={() => setSettingsForm({...settingsForm, cover_image_url: ''})}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Удалить обложку
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-slate-700">Фотогалерея пары (Love Story)</label>
                  <label className="cursor-pointer bg-slate-800 text-white px-3.5 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-700 transition">
                    {uploadingGallery ? 'Загрузка...' : '+ Загрузить фото'}
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleGalleryUpload} />
                  </label>
                </div>
                {galleryUrls.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                    {galleryUrls.map((url, idx) => (
                      <div key={idx} className="relative group">
                        <img src={url} alt={`Love story ${idx + 1}`} className="w-full h-20 object-cover rounded-lg border" />
                        <button
                          type="button"
                          onClick={() => removeGalleryPhoto(idx)}
                          className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 rounded-full text-[10px] opacity-90 hover:opacity-100"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Загрузите совместные фото — они появятся красивой галереей в приглашении.</p>
                )}
              </div>

              <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200/80">
                <label className="block text-xs font-semibold text-emerald-950 mb-1">
                  📸 Ссылка на готовые фото от фотографа (появится у всех гостей после свадьбы)
                </label>
                <input
                  type="url"
                  placeholder="https://disk.yandex.ru/d/... или ссылка на галерею фотографа"
                  className="w-full px-3 py-2 rounded-lg border bg-white text-sm"
                  value={settingsForm.photographer_url}
                  onChange={e => setSettingsForm({ ...settingsForm, photographer_url: e.target.value })}
                />
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div className="flex justify-between items-center mb-3">
                  <label className="text-xs font-semibold text-slate-700">Программа дня (тайминг)</label>
                  <button type="button" onClick={addScheduleItem} className="text-xs text-blue-600 font-medium hover:underline">
                    + Добавить этап
                  </button>
                </div>
                <div className="space-y-2">
                  {scheduleItems.map((item, idx) => (
                    <div key={idx} className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                      <input
                        type="text"
                        placeholder="16:00"
                        className="w-20 px-2.5 py-1.5 rounded-lg border bg-white text-sm"
                        value={item.time}
                        onChange={e => updateScheduleItem(idx, 'time', e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Название"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border bg-white text-sm"
                        value={item.title}
                        onChange={e => updateScheduleItem(idx, 'title', e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Краткое описание"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border bg-white text-sm"
                        value={item.description}
                        onChange={e => updateScheduleItem(idx, 'description', e.target.value)}
                      />
                      <button type="button" onClick={() => removeScheduleItem(idx)} className="text-slate-400 hover:text-red-600 px-2">
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 grid gap-3">
                <label className="text-xs font-semibold text-slate-700">Дресс-код и цветовая палитра</label>
                <input
                  type="text"
                  placeholder="Например: Будем рады, если вы поддержите пастельные и природные оттенки в нарядах"
                  className="w-full px-3 py-2 rounded-lg border bg-white text-sm"
                  value={settingsForm.dress_code_text}
                  onChange={e => setSettingsForm({...settingsForm, dress_code_text: e.target.value})}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-slate-500">Палитра цветов:</span>
                  {dressCodeColors.map((color, idx) => (
                    <div key={idx} className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border">
                      <input
                        type="color"
                        value={color}
                        onChange={e => updateColor(idx, e.target.value)}
                        className="w-6 h-6 cursor-pointer border-0 bg-transparent"
                      />
                      <button type="button" onClick={() => removeColor(idx)} className="text-[10px] text-slate-400 hover:text-red-500">
                        ✕
                      </button>
                    </div>
                  ))}
                  {dressCodeColors.length < 8 && (
                    <button type="button" onClick={addColor} className="text-xs text-blue-600 hover:underline">
                      + Цвет
                    </button>
                  )}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Телефон для переводов по СБП</label>
                  <input type="text" placeholder="+7 (999) 000-00-00" className="w-full px-3 py-2 rounded-lg border bg-white text-sm"
                    value={settingsForm.sbp_phone} onChange={e => setSettingsForm({...settingsForm, sbp_phone: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Банк получателя (СБП)</label>
                  <input type="text" placeholder="Т-Банк / Сбер / Альфа" className="w-full px-3 py-2 rounded-lg border bg-white text-sm"
                    value={settingsForm.sbp_bank} onChange={e => setSettingsForm({...settingsForm, sbp_bank: e.target.value})} />
                </div>
              </div>

              <DesignEditor design={design} onChange={setDesign} />

              <div className="flex justify-end">
                <button type="submit" className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">
                  Сохранить все настройки
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-4 text-sm">
              <div className="text-slate-600">
                Реквизиты СБП:{' '}
                {data.wedding.sbp_phone ? (
                  <span className="font-medium text-slate-800">{data.wedding.sbp_phone} ({data.wedding.sbp_bank || 'банк не указан'})</span>
                ) : (
                  <span className="text-amber-600">не заполнены</span>
                )}
              </div>
              <button onClick={() => navigate(`/w/${data.wedding.id}`)} className="bg-stone-800 text-white px-5 py-2 rounded-lg font-medium hover:bg-stone-700">
                Открыть общую витрину
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* ЛЕВАЯ КОЛОНКА: Вишлист с общим прогрессом и поздравлениями */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 h-fit min-w-0">
            <h2 className="text-2xl font-serif text-slate-700 mb-4">Вишлист и статистика сборов</h2>

            {data.gifts.length > 0 && (() => {
              const totalTarget = data.gifts.reduce((s, g) => s + (g.target_amount || 0), 0);
              const totalCurrent = data.gifts.reduce((s, g) => s + (g.current_amount || 0), 0);
              const totalPct = totalTarget > 0 ? Math.min(Math.round((totalCurrent / totalTarget) * 100), 100) : 0;
              return (
                <div className="mb-6 p-4 rounded-xl bg-blue-50/70 border border-blue-100">
                  <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                    <span>Общий прогресс вишлиста</span>
                    <span>{totalCurrent} ₽ из {totalTarget} ₽ ({totalPct}%)</span>
                  </div>
                  <div className="w-full bg-blue-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full transition-all duration-500" style={{ width: `${totalPct}%` }} />
                  </div>
                </div>
              );
            })()}

            <form onSubmit={handleAddGift} className="flex flex-col gap-2.5 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div className="flex flex-col sm:flex-row gap-2">
                <input 
                  type="text" placeholder="Название подарка*" required
                  className="flex-1 px-3 py-2 rounded-lg border bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  value={giftForm.title} onChange={e => setGiftForm({...giftForm, title: e.target.value})}
                />
                {!giftForm.is_unlimited && (
                  <input 
                    type="number" placeholder="Сумма (₽)*" required min="1"
                    className="w-full sm:w-32 px-3 py-2 rounded-lg border bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                    value={giftForm.target_amount} onChange={e => setGiftForm({...giftForm, target_amount: e.target.value})}
                  />
                )}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={giftForm.is_unlimited}
                  onChange={e => setGiftForm({ ...giftForm, is_unlimited: e.target.checked })}
                  className="w-3.5 h-3.5 accent-blue-600"
                />
                <span>Общий подарок (без конечной суммы, скрыть прогресс от гостей)</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Ссылка на фото (необязательно)"
                  className="w-full sm:flex-1 min-w-0 px-3 py-2 rounded-lg border bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  value={giftForm.image_url}
                  onChange={e => setGiftForm({...giftForm, image_url: e.target.value})}
                />
                <div className="flex gap-2 shrink-0">
                  <label className="flex-1 sm:flex-none justify-center px-3 py-2 rounded-lg border bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer flex items-center gap-1 whitespace-nowrap">
                    {uploadingGiftPhoto ? '⏳...' : '📷 Фото'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingGiftPhoto}
                      onChange={async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  setUploadingGiftPhoto(true);
  try {
    const uploadData = new FormData();
    uploadData.append('file', file);
    const res = await api.post('/upload/', uploadData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setGiftForm((prev) => ({ ...prev, image_url: res.data.url }));
  } catch {
    alert('Не удалось загрузить фото подарка.');
  } finally {
    setUploadingGiftPhoto(false);
    e.target.value = '';
  }
}}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    className="flex-1 sm:flex-none bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 text-sm whitespace-nowrap"
                  >
                    Добавить
                  </button>
                </div>
              </div>
            </form>

            {data.gifts.length === 0 ? (
              <p className="text-slate-500 text-sm">В вишлисте пока нет подарков.</p>
            ) : (
              <div className="grid gap-4">
                {data.gifts.map(gift => {
                  const progress = !gift.is_unlimited && gift.target_amount > 0
                    ? Math.min(Math.round(((gift.current_amount || 0) / gift.target_amount) * 100), 100)
                    : 0;
                  return (
                    <div key={gift.id} className="p-4 border border-slate-200/80 rounded-xl bg-slate-50/70">
                      <div className="flex justify-between items-start gap-3 mb-2">
                        <div className="flex items-center gap-3">
                          {gift.image_url && (
                            <img src={gift.image_url} alt={gift.title} className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0" />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-bold text-slate-800">{gift.title}</p>
                              {gift.is_unlimited && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-medium">
                                  Общий сбор (скрыт от гостей)
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {gift.is_unlimited ? (
                                <>Собрано: <span className="font-semibold text-slate-700">{gift.current_amount || 0} ₽</span> (без лимита)</>
                              ) : (
                                <>Собрано: <span className="font-semibold text-slate-700">{gift.current_amount || 0} ₽</span> из {gift.target_amount} ₽ ({progress}%)</>
                              )}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteGift(gift.id)}
                          className="text-xs text-slate-400 hover:text-red-600 px-2 py-1"
                          title="Удалить подарок"
                        >
                          ✕
                        </button>
                      </div>

                      {!gift.is_unlimited && (
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-3">
                          <div className="bg-green-600 h-full transition-all duration-500" style={{ width: `${progress}%` }} />
                        </div>
                      )}

                      {gift.contributors && gift.contributors.length > 0 ? (
                        <div className="mt-3 pt-2.5 border-t border-slate-200/70 space-y-1.5">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Кто поучаствовал:</p>
                          {gift.contributors.map(c => (
                            <div key={c.id} className="text-xs bg-white px-2.5 py-2 rounded-lg border border-slate-100">
                              <div className="flex justify-between items-center">
                                <span className="font-medium text-slate-700">{c.sender_name}</span>
                                <span className="font-semibold text-green-700">
                                  {c.amount} ₽ <span className="text-slate-400 font-normal">({c.percent}%)</span>
                                </span>
                              </div>
                              {c.message && (
                                <p className="text-[11px] text-slate-500 italic mt-1">«{c.message}»</p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 mt-2">Пока нет поступлений на этот подарок</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ПРАВАЯ КОЛОНКА: Переключатель "Гости" / "Рассадка по столам" / "Пожелания" / "Треки" / "Альбом" */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 h-fit min-w-0">
            <div className="flex gap-1 p-1 bg-slate-100 rounded-xl mb-6 overflow-x-auto no-scrollbar">
              <button
                onClick={() => setActiveRightTab('guests')}
                className={`shrink-0 sm:flex-1 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  activeRightTab === 'guests' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                👥 Гости ({guests.length})
              </button>
              <button
                onClick={() => setActiveRightTab('seating')}
                className={`shrink-0 sm:flex-1 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  activeRightTab === 'seating' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🪑 Рассадка ({tables.length})
              </button>
              <button
                onClick={() => setActiveRightTab('wishes')}
                className={`shrink-0 sm:flex-1 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  activeRightTab === 'wishes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                💌 Пожелания ({wishes.length})
              </button>
              <button
                onClick={() => setActiveRightTab('songs')}
                className={`shrink-0 sm:flex-1 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  activeRightTab === 'songs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🎵 Треки ({songs.length})
              </button>
              <button
                onClick={() => setActiveRightTab('album')}
                className={`shrink-0 sm:flex-1 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  activeRightTab === 'album' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                📸 Альбом ({albumPhotos.length})
              </button>
            </div>

            {activeRightTab === 'guests' ? (
              <>
                <form onSubmit={handleAddGuest} className="flex flex-col gap-3 mb-6 bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-100">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input type="text" placeholder="Фамилия*" required className="w-full px-3 py-2 rounded-lg border bg-white outline-none text-sm"
                      value={guestForm.last_name} onChange={e => setGuestForm({...guestForm, last_name: e.target.value})} />
                    <input type="text" placeholder="Имя*" required className="w-full px-3 py-2 rounded-lg border bg-white outline-none text-sm"
                      value={guestForm.first_name} onChange={e => setGuestForm({...guestForm, first_name: e.target.value})} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input type="text" placeholder="Телефон" className="w-full px-3 py-2 rounded-lg border bg-white outline-none text-sm"
                      value={guestForm.phone} onChange={e => setGuestForm({...guestForm, phone: e.target.value})} />
                    <input type="email" placeholder="Почта" className="w-full px-3 py-2 rounded-lg border bg-white outline-none text-sm"
                      value={guestForm.email} onChange={e => setGuestForm({...guestForm, email: e.target.value})} />
                    <input type="text" placeholder="Ник в ТГ (@username)" className="w-full px-3 py-2 rounded-lg border bg-white outline-none text-sm"
                      value={guestForm.tg_nickname} onChange={e => setGuestForm({...guestForm, tg_nickname: e.target.value})} />
                    <input type="text" placeholder="Ник в Максе" className="w-full px-3 py-2 rounded-lg border bg-white outline-none text-sm"
                      value={guestForm.max_nickname} onChange={e => setGuestForm({...guestForm, max_nickname: e.target.value})} />
                  </div>
                  <input
                    type="text"
                    placeholder="🔒 Скрытая заметка (напр. друг жениха, семья с детьми)"
                    className="w-full px-3 py-2 rounded-lg border bg-white outline-none text-sm"
                    value={guestForm.private_note}
                    onChange={e => setGuestForm({ ...guestForm, private_note: e.target.value })}
                  />
                  <button type="submit" className="bg-blue-600 text-white px-4 py-2.5 mt-1 rounded-lg font-medium hover:bg-blue-700 text-sm">
                    Добавить гостя
                  </button>
                </form>

                {drinksSummary.length > 0 && (
                  <div className="mb-5 p-4 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
                    <p className="text-xs font-semibold text-indigo-900 mb-2">
                      🥂 Сводка по напиткам для бара (подтвердившие гости):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {drinksSummary.map((d) => (
                        <span
                          key={d.name}
                          className="text-xs bg-white px-2.5 py-1 rounded-lg border border-indigo-200/80 text-slate-700"
                        >
                          {d.name}: <strong className="text-indigo-700">{d.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {guests.length > 0 && (
                  <div className="mb-5 space-y-2.5">
                    <input
                      type="text"
                      placeholder="🔍 Поиск по имени, спутнику, телефону, нику или заметке..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { key: 'all', label: 'Все' },
                        { key: 'attending', label: 'Придут' },
                        { key: 'pending', label: 'Думают' },
                        { key: 'declined', label: 'Отказ' },
                        { key: 'transfer', label: '🚌 Трансфер' },
                        { key: 'unseated', label: 'Без стола' }
                      ].map(f => (
                        <button
                          key={f.key}
                          onClick={() => setStatusFilter(f.key)}
                          className={`text-xs px-2.5 py-1 rounded-lg transition ${
                            statusFilter === f.key
                              ? 'bg-slate-800 text-white font-medium'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredGuests.length === 0 ? (
                  <p className="text-slate-500 text-sm">Гости не найдены.</p>
                ) : (
                  <div className="grid gap-3">
                    {filteredGuests.map(guest => {
                      const seats = getGuestSeatsCount(guest);
                      return (
                        <div key={guest.id} className="p-4 border border-slate-200/80 rounded-xl bg-white shadow-sm flex flex-col gap-2">
                          {editingGuestId === guest.id ? (
                            <form onSubmit={(e) => handleUpdateGuest(e, guest.id)} className="flex flex-col gap-2 bg-slate-50 p-3 rounded-lg">
                              <div className="flex gap-2">
                                <input type="text" required placeholder="Фамилия" className="flex-1 px-2.5 py-1.5 rounded border text-xs bg-white"
                                  value={editGuestForm.last_name} onChange={e => setEditGuestForm({...editGuestForm, last_name: e.target.value})} />
                                <input type="text" required placeholder="Имя" className="flex-1 px-2.5 py-1.5 rounded border text-xs bg-white"
                                  value={editGuestForm.first_name} onChange={e => setEditGuestForm({...editGuestForm, first_name: e.target.value})} />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <input type="text" placeholder="Телефон" className="px-2.5 py-1.5 rounded border text-xs bg-white"
                                  value={editGuestForm.phone} onChange={e => setEditGuestForm({...editGuestForm, phone: e.target.value})} />
                                <input type="email" placeholder="Почта" className="px-2.5 py-1.5 rounded border text-xs bg-white"
                                  value={editGuestForm.email} onChange={e => setEditGuestForm({...editGuestForm, email: e.target.value})} />
                                <input type="text" placeholder="Ник в ТГ" className="px-2.5 py-1.5 rounded border text-xs bg-white"
                                  value={editGuestForm.tg_nickname} onChange={e => setEditGuestForm({...editGuestForm, tg_nickname: e.target.value})} />
                                <input type="text" placeholder="Ник в Максе" className="px-2.5 py-1.5 rounded border text-xs bg-white"
                                  value={editGuestForm.max_nickname} onChange={e => setEditGuestForm({...editGuestForm, max_nickname: e.target.value})} />
                              </div>
                              <input
                                type="text"
                                placeholder="🔒 Скрытая заметка"
                                className="px-2.5 py-1.5 rounded border text-xs bg-white"
                                value={editGuestForm.private_note}
                                onChange={e => setEditGuestForm({ ...editGuestForm, private_note: e.target.value })}
                              />
                              <div className="flex justify-end gap-2 mt-1">
                                <button type="button" onClick={() => setEditingGuestId(null)} className="text-xs text-slate-500 px-3 py-1.5">
                                  Отмена
                                </button>
                                <button type="submit" className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded font-medium">
                                  Сохранить
                                </button>
                              </div>
                            </form>
                          ) : (
                            <>
                              <div className="flex justify-between items-start gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-bold text-slate-800">{guest.last_name} {guest.first_name}</span>
                                  {guest.plus_one && (
                                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/80 font-medium">
                                      +1{guest.plus_one_name ? `: ${guest.plus_one_name}` : ''}
                                    </span>
                                  )}
                                  {guest.children_count > 0 && (
                                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200/80 font-medium">
                                      Детей: {guest.children_count}
                                    </span>
                                  )}
                                  {guest.private_note && (
                                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200/80 font-medium">
                                      🔒 {guest.private_note}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                                    guest.rsvp_status === 'attending' ? 'bg-green-100 text-green-700' :
                                    guest.rsvp_status === 'declined' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                                  }`}>
                                    {guest.rsvp_status === 'attending'
                                      ? `Придет${seats > 1 ? ` (${seats} мест)` : ''}`
                                      : guest.rsvp_status === 'declined'
                                      ? 'Отказ'
                                      : 'Думает'}
                                  </span>
                                  <button onClick={() => startEditGuest(guest)} className="text-xs text-slate-400 hover:text-blue-600 px-1.5 py-0.5" title="Редактировать">
                                    ✎
                                  </button>
                                  <button onClick={() => handleDeleteGuest(guest.id)} className="text-xs text-slate-400 hover:text-red-600 px-1.5 py-0.5" title="Удалить">
                                    ✕
                                  </button>
                                </div>
                              </div>
                              
                              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                                {guest.phone && <span>📞 {guest.phone}</span>}
                                {guest.email && <span>✉️ {guest.email}</span>}
                                {guest.tg_nickname && <span>💬 {guest.tg_nickname}</span>}
                                {guest.max_nickname && <span>🌐 {guest.max_nickname}</span>}
                              </div>

                              {tables.length > 0 && guest.rsvp_status !== 'declined' && (
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-xs text-slate-400">🪑 Стол:</span>
                                  <select
                                    value={guest.table_id || ''}
                                    onChange={e => handleAssignTable(guest.id, e.target.value)}
                                    className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none"
                                  >
                                    <option value="">Не назначен</option>
                                    {tables.map(t => (
                                      <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                  </select>
                                </div>
                              )}

                              {(() => {
                                const guestDrinks = parseGuestDrinks(guest.drinks_json);
                                if (!guest.needs_transfer && !guest.dietary_notes && guestDrinks.length === 0) return null;
                                return (
                                  <div className="mt-1 flex flex-col gap-1 text-xs bg-amber-50/70 border border-amber-100 rounded-lg p-2.5 text-slate-700">
                                    {guest.needs_transfer && <span className="font-medium text-amber-800">🚌 Нужен трансфер</span>}
                                    {guestDrinks.length > 0 && <span>🥂 Напитки: {guestDrinks.join(', ')}</span>}
                                    {guest.dietary_notes && <span>🍽️ Пожелания: {guest.dietary_notes}</span>}
                                  </div>
                                );
                              })()}

                              <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-2">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="text-[11px] text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded border truncate font-mono flex-1">
                                    {window.location.origin}/invitation/{guest.token}
                                  </div>
                                  <button
                                    onClick={() => handleCopy(guest, 'link')}
                                    className={`text-xs px-3 py-1.5 rounded-lg font-medium shrink-0 transition ${
                                      copiedState?.id === guest.id && copiedState?.type === 'link'
                                        ? 'bg-green-600 text-white'
                                        : 'bg-slate-800 text-white hover:bg-slate-700'
                                    }`}
                                  >
                                    {copiedState?.id === guest.id && copiedState?.type === 'link' ? '✓ Ссылка' : 'Копировать'}
                                  </button>
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    onClick={() => handleSendTelegram(guest)}
                                    className="text-[11px] px-2.5 py-1 rounded-md bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 font-medium transition"
                                  >
                                    ✈️ Telegram
                                  </button>
                                  <button
                                    onClick={() => handleSendMax(guest)}
                                    className="text-[11px] px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 font-medium transition"
                                  >
                                    {copiedState?.id === guest.id && copiedState?.type === 'max' ? '✓ Текст скопирован → Макс' : '💬 Макс'}
                                  </button>
                                  {guest.email && (
                                    <button
                                      onClick={() => handleSendEmail(guest)}
                                      className="text-[11px] px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 font-medium transition"
                                    >
                                      ✉️ Email
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleCopy(guest, 'message')}
                                    className="text-[11px] px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
                                  >
                                    {copiedState?.id === guest.id && copiedState?.type === 'message' ? '✓ Текст скопирован' : '📋 Текст'}
                                  </button>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : activeRightTab === 'seating' ? (
              /* ВКЛАДКА РАССАДКИ ПО СТОЛАМ */
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => printSeatingBoardPdf(data.wedding, tables, guests, design)}
                    className="py-2 px-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 transition"
                  >
                    🖼️ Общий план (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => printTableCardsPdf(data.wedding, tables, guests, design)}
                    className="py-2 px-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 transition"
                  >
                    📋 Лист на стол (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => printGuestPlaceCardsPdf(data.wedding, tables, guests, design)}
                    className="py-2 px-2.5 rounded-xl bg-stone-800 text-white text-xs font-medium hover:bg-stone-700 transition"
                  >
                    🪪 Визитки гостей (PDF)
                  </button>
                </div>
                <form onSubmit={handleAddTable} className="flex gap-2 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <input
                    type="text"
                    placeholder="Название стола (напр. Стол №1 — Друзья)*"
                    required
                    className="flex-1 px-3 py-2 rounded-lg border bg-white text-sm outline-none"
                    value={tableForm.name}
                    onChange={e => setTableForm({ ...tableForm, name: e.target.value })}
                  />
                  <input
                    type="number"
                    min="1"
                    max="50"
                    placeholder="Мест"
                    required
                    className="w-20 px-3 py-2 rounded-lg border bg-white text-sm outline-none"
                    value={tableForm.capacity}
                    onChange={e => setTableForm({ ...tableForm, capacity: e.target.value })}
                  />
                  <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                    + Стол
                  </button>
                </form>

                {unseatedGuests.length > 0 && (
                  <div className="mb-6 p-4 rounded-xl bg-amber-50/70 border border-amber-200/80">
                    <p className="text-xs font-semibold text-amber-900 mb-2">
                      Ожидают рассадки ({unseatedGuests.length} приглаш., {unseatedSeatsCount} мест):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {unseatedGuests.map(g => {
                        const seats = getGuestSeatsCount(g);
                        return (
                          <span key={g.id} className="text-xs bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-slate-700">
                            {g.first_name} {g.last_name}
                            {seats > 1 && <span className="text-amber-800 font-medium ml-1">({seats} мест)</span>}
                            {g.private_note && <span className="text-purple-700 ml-1">({g.private_note})</span>}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {tables.length === 0 ? (
                  <p className="text-slate-500 text-sm">Создайте первый стол, чтобы распределить гостей.</p>
                ) : (
                  <div className="grid gap-4">
                    {tables.map(table => {
                      const seatedGuests = guests.filter(g => g.table_id === table.id);
                      const occupiedSeats = seatedGuests.reduce((sum, g) => sum + getGuestSeatsCount(g), 0);
                      const isFull = occupiedSeats >= table.capacity;
                      const isOver = occupiedSeats > table.capacity;

                      return (
                        <div key={table.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                          {editingTableId === table.id ? (
                            <form onSubmit={(e) => handleUpdateTable(e, table.id)} className="flex gap-2 mb-3 bg-white p-2.5 rounded-lg border">
                              <input
                                type="text"
                                required
                                className="flex-1 px-2.5 py-1 rounded border text-xs"
                                value={editTableForm.name}
                                onChange={e => setEditTableForm({ ...editTableForm, name: e.target.value })}
                              />
                              <input
                                type="number"
                                min="1"
                                max="50"
                                required
                                className="w-16 px-2 py-1 rounded border text-xs"
                                value={editTableForm.capacity}
                                onChange={e => setEditTableForm({ ...editTableForm, capacity: e.target.value })}
                              />
                              <button type="submit" className="text-xs bg-blue-600 text-white px-2.5 py-1 rounded font-medium">
                                Ок
                              </button>
                              <button type="button" onClick={() => setEditingTableId(null)} className="text-xs text-slate-400 px-1.5">
                                ✕
                              </button>
                            </form>
                          ) : (
                            <div className="flex justify-between items-center mb-3">
                              <div>
                                <h3 className="font-bold text-slate-800">{table.name}</h3>
                                <p className="text-xs text-slate-500">
                                  Занято: <span className={`font-semibold ${isOver ? 'text-red-600' : isFull ? 'text-amber-600' : 'text-green-600'}`}>
                                    {occupiedSeats} из {table.capacity}
                                  </span> мест
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => startEditTable(table)}
                                  className="text-xs text-slate-400 hover:text-blue-600 px-2 py-1"
                                  title="Изменить название или места"
                                >
                                  ✎
                                </button>
                                <button
                                  onClick={() => handleDeleteTable(table.id)}
                                  className="text-xs text-slate-400 hover:text-red-600 px-2 py-1"
                                  title="Удалить стол"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          )}

                          {seatedGuests.length > 0 ? (
                            <div className="space-y-1.5 mb-3">
                              {seatedGuests.map(g => (
                                <div key={g.id} className="flex flex-wrap justify-between items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-100 text-xs">
                                  <div className="flex-1 min-w-[140px]">
                                    <span className="font-medium text-slate-800">{g.last_name} {g.first_name}</span>
                                    {g.plus_one && (
                                      <span className="ml-1.5 text-[11px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/80">
                                        +1{g.plus_one_name ? `: ${g.plus_one_name}` : ''}
                                      </span>
                                    )}
                                    {g.children_count > 0 && (
                                      <span className="ml-1.5 text-[11px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200/80">
                                        Детей: {g.children_count}
                                      </span>
                                    )}
                                    {g.private_note && (
                                      <span className="ml-1.5 text-[11px] text-purple-700">({g.private_note})</span>
                                    )}
                                    {g.dietary_notes && (
                                      <span className="ml-2 text-amber-700" title={g.dietary_notes}>🍽️ {g.dietary_notes}</span>
                                    )}
                                  </div>
                                  <select
                                    value={g.table_id || ''}
                                    onChange={e => handleAssignTable(g.id, e.target.value)}
                                    className="text-[11px] px-2 py-1 rounded border border-slate-200 bg-slate-50 text-slate-700 outline-none"
                                    title="Пересадить за другой стол"
                                  >
                                    <option value="">Убрать со стола</option>
                                    {tables.map(t => (
                                      <option key={t.id} value={t.id}>
                                        {t.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 mb-3">За этим столом пока никого нет</p>
                          )}

                          {!isFull && unseatedGuests.length > 0 && (
                            <select
                              value=""
                              onChange={e => handleAssignTable(parseInt(e.target.value), table.id)}
                              className="w-full text-xs px-3 py-2 rounded-lg border border-dashed border-slate-300 bg-white text-slate-600 outline-none"
                            >
                              <option value="" disabled>+ Посадить гостя за этот стол...</option>
                              {unseatedGuests.map(g => {
                                const seats = getGuestSeatsCount(g);
                                return (
                                  <option key={g.id} value={g.id}>
                                    {g.last_name} {g.first_name}
                                    {seats > 1 ? ` (${seats} мест)` : ''}
                                    {g.private_note ? ` — ${g.private_note}` : ''} ({g.rsvp_status === 'attending' ? 'Придёт' : 'Думает'})
                                  </option>
                                );
                              })}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : activeRightTab === 'wishes' ? (
              /* ВКЛАДКА КНИГИ ПОЖЕЛАНИЙ */
              <div className="space-y-3">
                {wishes.length === 0 ? (
                  <p className="text-slate-500 text-sm">Гости ещё не оставили пожеланий в книге.</p>
                ) : (
                  wishes.map(w => (
                    <div key={w.id} className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/60 flex justify-between items-start gap-3">
                      <div>
                        <p className="font-bold text-sm text-slate-800">{w.author_name}</p>
                        <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">«{w.message}»</p>
                      </div>
                      <button
                        onClick={() => handleDeleteWish(w.id)}
                        className="text-xs text-slate-400 hover:text-red-600 px-1.5 py-0.5"
                        title="Удалить пожелание"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : activeRightTab === 'songs' ? (
              /* ВКЛАДКА ПЛЕЙЛИСТА ДЛЯ ДИДЖЕЯ */
              <div className="space-y-3">
                {songs.length > 0 && (
                  <div className="flex justify-end mb-2">
                    <button
                      type="button"
                      onClick={handleCopyPlaylist}
                      className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-white hover:bg-slate-700 font-medium"
                    >
                      📋 Скопировать список для диджея
                    </button>
                  </div>
                )}
                {songs.length === 0 ? (
                  <p className="text-slate-500 text-sm">Гости ещё не предложили треки для банкета.</p>
                ) : (
                  songs.map((s, idx) => (
                    <div key={s.id} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 flex justify-between items-center gap-3">
                      <div>
                        <p className="font-bold text-sm text-slate-800">
                          {idx + 1}. {s.artist ? `${s.artist} — ` : ''}{s.track_title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">Предложил(а): {s.guest_name}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteSong(s.id)}
                        className="text-xs text-slate-400 hover:text-red-600 px-1.5 py-0.5"
                        title="Удалить трек"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : (
              /* ВКЛАДКА ЖИВОГО ФОТОАЛЬБОМА ГОСТЕЙ */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                  <span className="text-slate-600 truncate">
                    Ссылка альбома: <strong className="font-mono">{window.location.origin}/album/{id}</strong>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/album/${id}`);
                        alert('Ссылка на фотоальбом скопирована!');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-white hover:bg-slate-700"
                    >
                      Копировать
                    </button>
                    <a
                      href={`/album/${id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                    >
                      Открыть ↗
                    </a>
                  </div>
                </div>

                {albumPhotos.length === 0 ? (
                  <p className="text-slate-500 text-sm">
                    Гости ещё не загрузили живые фото. QR-код уже добавлен на страницу приглашения и на карточки столов в PDF.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {albumPhotos.map((p, idx) => (
                      <div key={p.id} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50 relative group">
                        <button
                          type="button"
                          onClick={() => setAlbumLightboxIndex(idx)}
                          className="block w-full cursor-zoom-in"
                        >
                          <img src={p.image_url} alt={p.caption || 'Фото гостя'} className="w-full h-36 object-cover" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAlbumPhoto(p.id)}
                          className="absolute top-1.5 right-1.5 bg-red-600 text-white w-6 h-6 rounded-full text-xs opacity-90 hover:opacity-100"
                          title="Удалить фото"
                        >
                          ✕
                        </button>
                        <div className="p-2.5 text-xs">
                          <p className="font-semibold text-slate-800 truncate">{p.uploader_name || 'Гость'}</p>
                          {p.caption && <p className="text-slate-500 truncate mt-0.5">{p.caption}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    <PhotoLightbox
        items={albumPhotos}
        currentIndex={albumLightboxIndex}
        onClose={() => setAlbumLightboxIndex(null)}
        onChangeIndex={setAlbumLightboxIndex}
      />
    </div>
  );
}

export default ManageWeddingPage;