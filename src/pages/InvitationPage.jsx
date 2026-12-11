import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import CountdownTimer from '../components/CountdownTimer';
import DecorDivider from '../components/DecorDivider';
import PhotoLightbox from '../components/PhotoLightbox';
import AgencyFooter from '../components/AgencyFooter';
import ConsentCheckbox from '../components/ConsentCheckbox';
import { parseDesign, getReadableTextColor, DRINK_OPTIONS, getQrCodeUrl } from '../utils/themeUtils';

const RU_MONTHS = {
  января: 0, февраля: 1, марта: 2, апреля: 3, мая: 4, июня: 5,
  июля: 6, августа: 7, сентября: 8, октября: 9, ноября: 10, декабря: 11,
};

function parseEventTimestamp(dateStr) {
  if (!dateStr) return null;
  const direct = Date.parse(dateStr);
  if (!isNaN(direct)) return direct;

  const ruMatch = String(dateStr).toLowerCase().match(/(\d{1,2})\s+([а-яё]+)\s+(\d{4})/);
  if (ruMatch && RU_MONTHS[ruMatch[2]] !== undefined) {
    return new Date(Number(ruMatch[3]), RU_MONTHS[ruMatch[2]], Number(ruMatch[1]), 15, 0, 0).getTime();
  }
  return null;
}

function InvitationPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  const [needsTransfer, setNeedsTransfer] = useState(false);
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [plusOne, setPlusOne] = useState(false);
  const [plusOneName, setPlusOneName] = useState('');
  const [childrenCount, setChildrenCount] = useState(0);
  const [selectedDrinks, setSelectedDrinks] = useState([]);
  const [rsvpSaved, setRsvpSaved] = useState(false);
  const [rsvpConsent, setRsvpConsent] = useState(false);

  const [selectedGift, setSelectedGift] = useState(null);
  const [giftAmount, setGiftAmount] = useState('3000');
  const [tipAmount, setTipAmount] = useState('0');
  const [giftMessage, setGiftMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [wishText, setWishText] = useState('');
  const [sendingWish, setSendingWish] = useState(false);
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [sendingSong, setSendingSong] = useState(false);

  // Закреплённый таймер и всплывающее окно RSVP
  const [stickyTimeLeft, setStickyTimeLeft] = useState(null);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [galleryLightboxIndex, setGalleryLightboxIndex] = useState(null);
  const rsvpSectionRef = useRef(null);

  useEffect(() => {
    const fetchInvitation = async () => {
      try {
        const response = await api.get(`/invitation/${token}`);
        setData(response.data);
        setNeedsTransfer(Boolean(response.data.needs_transfer));
        setDietaryNotes(response.data.dietary_notes || '');
        setPlusOne(Boolean(response.data.plus_one));
        setPlusOneName(response.data.plus_one_name || '');
        setChildrenCount(response.data.children_count || 0);
        try {
          setSelectedDrinks(response.data.drinks_json ? JSON.parse(response.data.drinks_json) : []);
        } catch {
          setSelectedDrinks([]);
        }
      } catch (err) {
        console.error("Ошибка загрузки приглашения:", err);
        setError(true);
      }
    };
    fetchInvitation();
  }, [token]);

  // Тик для закреплённого таймера сверху
  useEffect(() => {
    const targetTs = parseEventTimestamp(data?.event_date);
    if (!targetTs) return;

    const updateTick = () => {
      const diff = targetTs - Date.now();
      if (diff <= 0) {
        setStickyTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setStickyTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [data?.event_date]);

  const toggleDrink = (drink) => {
    setSelectedDrinks((prev) =>
      prev.includes(drink) ? prev.filter((d) => d !== drink) : [...prev, drink]
    );
  };

  const handleRsvp = async (
    status,
    customTransfer = needsTransfer,
    customNotes = dietaryNotes,
    customPlusOne = plusOne,
    customPlusOneName = plusOneName,
    customChildren = childrenCount,
    customDrinks = selectedDrinks
  ) => {
    try {
      const response = await api.put(`/invitation/${token}/rsvp`, {
        rsvp_status: status,
        needs_transfer: customTransfer,
        dietary_notes: customNotes,
        plus_one: customPlusOne,
        plus_one_name: customPlusOne ? customPlusOneName : null,
        children_count: Number(customChildren) || 0,
        drinks_json: JSON.stringify(customDrinks || [])
      });
      setData({
        ...data,
        rsvp_status: response.data.rsvp_status,
        needs_transfer: response.data.needs_transfer,
        dietary_notes: response.data.dietary_notes,
        plus_one: response.data.plus_one,
        plus_one_name: response.data.plus_one_name,
        children_count: response.data.children_count,
        drinks_json: response.data.drinks_json
      });
      setRsvpSaved(true);
      setTimeout(() => setRsvpSaved(false), 3000);
    } catch {
      alert("Не удалось сохранить ответ. Попробуйте ещё раз.");
    }
  };

  const handlePopupChoice = async (status) => {
    await handleRsvp(status);
    setPopupDismissed(true);
    if (status === 'attending' && rsvpSectionRef.current) {
      setTimeout(() => {
        rsvpSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    }
  };

  const handleSaveDetails = (e) => {
    e.preventDefault();
    handleRsvp('attending', needsTransfer, dietaryNotes, plusOne, plusOneName, childrenCount, selectedDrinks);
  };

  const openGiftModal = (gift) => {
    if (!gift.is_unlimited) {
      const remaining = Math.max(gift.target_amount - gift.current_amount, 0);
      if (remaining <= 0) return;
      setGiftAmount(remaining < 3000 ? String(remaining) : '3000');
    } else {
      setGiftAmount('3000');
    }
    setSelectedGift(gift);
    setTipAmount('0');
    setGiftMessage('');
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!selectedGift) return;

    setIsSubmitting(true);
    try {
      const response = await api.post(`/invitation/${token}/contribute`, {
        gift_id: selectedGift.id,
        gift_amount: parseFloat(giftAmount),
        tip_amount: parseFloat(tipAmount || 0),
        message: giftMessage.trim() || null
      });

      const updatedGifts = data.gifts.map(g =>
        g.id === selectedGift.id ? { ...g, current_amount: response.data.current_amount } : g
      );
      const updatedMyContributions = [...(data.my_contributions || []), response.data.contribution];

      setData({
        ...data,
        gifts: updatedGifts,
        my_contributions: updatedMyContributions
      });
      setSelectedGift(null);
      setGiftMessage('');
      alert("Спасибо за ваш вклад в подарок!");
    } catch (err) {
      alert(err.response?.data?.detail || "Ошибка при отправке данных. Проверьте сумму.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendWish = async (e) => {
    e.preventDefault();
    if (!wishText.trim()) return;
    setSendingWish(true);
    try {
      const response = await api.post(`/invitation/${token}/wishes`, {
        message: wishText.trim()
      });
      setData({
        ...data,
        wishes: [response.data, ...(data.wishes || [])]
      });
      setWishText('');
    } catch (err) {
      alert(err.response?.data?.detail || "Не удалось отправить пожелание.");
    } finally {
      setSendingWish(false);
    }
  };

  const handleSendSong = async (e) => {
    e.preventDefault();
    if (!songTitle.trim()) return;
    setSendingSong(true);
    try {
      const response = await api.post(`/invitation/${token}/songs`, {
        track_title: songTitle.trim(),
        artist: songArtist.trim() || null
      });
      setData({
        ...data,
        songs: [response.data, ...(data.songs || [])]
      });
      setSongTitle('');
      setSongArtist('');
    } catch (err) {
      alert(err.response?.data?.detail || "Не удалось добавить песню.");
    } finally {
      setSendingSong(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-600">
        Приглашение не найдено или ссылка недействительна.
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-500">
        Загрузка вашего приглашения...
      </div>
    );
  }

  const design = parseDesign(data.design_json);
  const { colors, decorStyle, stickyTimer, floatingRsvp, blocks } = design;
  const accentText = getReadableTextColor(colors.accent);
  const isDarkCard = getReadableTextColor(colors.card) === '#ffffff';

  const cardStyle = {
    backgroundColor: colors.card,
    color: colors.text,
    borderColor: isDarkCard ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.07)',
  };

  const subtleSurfaceStyle = {
    backgroundColor: isDarkCard ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.03)',
    borderColor: isDarkCard ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
  };

  const inputStyle = {
    backgroundColor: isDarkCard ? 'rgba(15, 23, 42, 0.65)' : '#ffffff',
    color: colors.text,
    borderColor: isDarkCard ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.15)',
  };

  let schedule = [];
  if (data.schedule_json) {
    try { schedule = JSON.parse(data.schedule_json); } catch { schedule = []; }
  }

  let dressColors = [];
  if (data.dress_code_colors) {
    try { dressColors = JSON.parse(data.dress_code_colors); } catch { dressColors = []; }
  }

  let gallery = [];
  if (data.gallery_json) {
    try { gallery = JSON.parse(data.gallery_json); } catch { gallery = []; }
  }

  const totalSentByGuest = (data.my_contributions || []).reduce((acc, item) => acc + item.gift_amount, 0);

  // Рендер каждого блока по его ID (возвращает null, если данных для блока нет)
  const renderBlock = (blockId) => {
    switch (blockId) {
      case 'photographer':
        if (!data.photographer_url) return null;
        return (
          <div
            className="p-6 rounded-2xl border font-sans max-w-xl mx-auto shadow-xs"
            style={{
              backgroundColor: colors.card,
              borderColor: `${colors.accent}55`,
              color: colors.text,
            }}
          >
            <p className="text-xs uppercase tracking-wider font-semibold mb-1" style={{ color: colors.accent }}>
              📸 Фотографии со свадьбы готовы!
            </p>
            <p className="text-sm opacity-80 mb-4">
              Мы загрузили профессиональные снимки с нашего праздника — скачивайте и делитесь воспоминаниями!
            </p>
            <a
              href={data.photographer_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-6 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-90"
              style={{ backgroundColor: colors.accent, color: accentText }}
            >
              Открыть фотоальбом →
            </a>
          </div>
        );

      case 'table':
        if (!data.table_info) return null;
        return (
          <div
            className="inline-block px-6 py-4 rounded-2xl border font-sans text-left max-w-md mx-auto shadow-xs"
            style={{
              backgroundColor: colors.card,
              borderColor: `${colors.accent}55`,
              color: colors.text,
            }}
          >
            <p className="text-xs uppercase tracking-wider font-semibold mb-1" style={{ color: colors.accent }}>
              🪑 Ваше место на банкете
            </p>
            <p className="text-lg font-bold">{data.table_info.name}</p>
            {data.table_info.neighbors && data.table_info.neighbors.length > 0 && (
              <p className="text-xs opacity-75 mt-1.5">
                Вместе с вами за столом: <span className="font-medium">{data.table_info.neighbors.join(', ')}</span>
              </p>
            )}
          </div>
        );

      case 'welcome':
        if (!data.welcome_text) return null;
        return (
          <div className="p-8 md:p-12 rounded-2xl shadow-sm border relative" style={cardStyle}>
            <span
              className="absolute -top-6 left-1/2 -translate-x-1/2 text-4xl px-4 rounded-full"
              style={{ backgroundColor: colors.bg, color: colors.accent }}
            >
              ❝
            </span>
            <p className="text-lg md:text-xl leading-relaxed opacity-90">{data.welcome_text}</p>
          </div>
        );

      case 'gallery':
        if (gallery.length === 0) return null;
        return (
          <div className="p-5 sm:p-8 rounded-2xl shadow-sm border" style={cardStyle}>
            <h3 className="font-serif text-2xl mb-6">Наша история в фотографиях</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {gallery.map((photoUrl, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setGalleryLightboxIndex(idx)}
                  className="block w-full overflow-hidden rounded-xl border group cursor-zoom-in"
                  style={{ borderColor: subtleSurfaceStyle.borderColor }}
                >
                  <img
                    src={photoUrl}
                    alt={`Love Story ${idx + 1}`}
                    className="w-full h-56 object-cover group-hover:scale-105 transition duration-300"
                  />
                </button>
              ))}
            </div>
          </div>
        );

      case 'schedule':
        if (schedule.length === 0) return null;
        return (
          <div className="p-5 sm:p-8 rounded-2xl shadow-sm border text-left" style={cardStyle}>
            <h3 className="font-serif text-2xl text-center mb-6">Программа дня</h3>
            <div className="space-y-4 max-w-xl mx-auto">
              {schedule.map((item, idx) => (
                <div
                  key={idx}
                  className="flex gap-4 items-start border-b pb-4 last:border-0 last:pb-0"
                  style={{ borderColor: subtleSurfaceStyle.borderColor }}
                >
                  <span
                    className="font-sans font-bold px-3 py-1 rounded-lg text-sm shrink-0"
                    style={{ backgroundColor: colors.accent, color: accentText }}
                  >
                    {item.time}
                  </span>
                  <div>
                    <p className="font-bold text-lg leading-snug">{item.title}</p>
                    {item.description && <p className="font-sans text-sm opacity-70 mt-0.5">{item.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'dress_code':
        if (!data.dress_code_text && dressColors.length === 0) return null;
        return (
          <div className="p-5 sm:p-8 rounded-2xl shadow-sm border" style={cardStyle}>
            <h3 className="font-serif text-2xl mb-3">Дресс-код</h3>
            {data.dress_code_text && (
              <p className="font-sans text-sm md:text-base opacity-80 max-w-xl mx-auto mb-6">
                {data.dress_code_text}
              </p>
            )}
            {dressColors.length > 0 && (
              <div className="flex justify-center flex-wrap gap-3">
                {dressColors.map((hex, idx) => (
                  <div
                    key={idx}
                    className="w-11 h-11 rounded-full border-2 border-white shadow-md"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
            )}
          </div>
        );

      case 'rsvp':
        return (
          <div ref={rsvpSectionRef} className="p-5 sm:p-8 rounded-2xl shadow-sm border font-sans" style={cardStyle}>
            <h3 className="font-serif text-2xl mb-2">Подтвердите присутствие</h3>
            <p className="text-sm opacity-75 mb-6">Будем очень рады видеть вас на нашем празднике</p>

            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <button
                onClick={() => handleRsvp('attending')}
                className="px-8 py-3 rounded-xl font-medium transition border"
                style={
                  data.rsvp_status === 'attending'
                    ? { backgroundColor: '#16a34a', color: '#ffffff', borderColor: '#16a34a' }
                    : { ...subtleSurfaceStyle, color: colors.text }
                }
              >
                {data.rsvp_status === 'attending' ? '✓ Вы подтвердили участие' : 'Я с радостью приду'}
              </button>

              <button
                onClick={() => handleRsvp('declined')}
                className="px-8 py-3 rounded-xl font-medium transition border"
                style={
                  data.rsvp_status === 'declined'
                    ? { backgroundColor: '#dc2626', color: '#ffffff', borderColor: '#dc2626' }
                    : { ...subtleSurfaceStyle, color: colors.text }
                }
              >
                {data.rsvp_status === 'declined' ? '✕ Вы отказались' : 'К сожалению, не смогу'}
              </button>
            </div>

            <p className="text-[11px] opacity-60 mt-3">
              Подтверждая участие, вы принимаете{' '}
              <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline">
                Политику конфиденциальности
              </a>{' '}
              и{' '}
              <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline">
                Пользовательское соглашение
              </a>
              .
            </p>

            {data.rsvp_status === 'attending' && (
              <form
                onSubmit={handleSaveDetails}
                className="mt-8 pt-6 border-t text-left max-w-md mx-auto flex flex-col gap-4"
                style={{ borderColor: subtleSurfaceStyle.borderColor }}
              >
                {/* Сопровождающие (+1 и дети) */}
                <div className="p-3.5 rounded-xl border space-y-3" style={subtleSurfaceStyle}>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={plusOne}
                      onChange={(e) => setPlusOne(e.target.checked)}
                      className="w-4 h-4"
                      style={{ accentColor: colors.accent }}
                    />
                    <span className="text-sm font-medium">Буду со спутником / спутницей (+1)</span>
                  </label>

                  {plusOne && (
                    <input
                      type="text"
                      placeholder="Имя и фамилия спутника (для рассадки)"
                      value={plusOneName}
                      onChange={(e) => setPlusOneName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border text-sm outline-none"
                      style={inputStyle}
                    />
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm">Сколько с вами будет детей?</span>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={childrenCount}
                      onChange={(e) => setChildrenCount(Math.max(0, Number(e.target.value)))}
                      className="w-20 px-3 py-1.5 rounded-xl border text-sm text-center outline-none"
                      style={inputStyle}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl border" style={subtleSurfaceStyle}>
                  <input
                    type="checkbox"
                    checked={needsTransfer}
                    onChange={(e) => setNeedsTransfer(e.target.checked)}
                    className="w-4 h-4"
                    style={{ accentColor: colors.accent }}
                  />
                  <span className="text-sm font-medium">Мне понадобится трансфер до места проведения</span>
                </label>

                <div>
                  <label className="block text-xs font-medium opacity-75 mb-1.5">
                    Пожелания по еде, напиткам или аллергии (необязательно)
                  </label>
                  <textarea
                    rows="2"
                    placeholder="Например: не ем рыбу, предпочитаю белое сухое"
                    value={dietaryNotes}
                    onChange={(e) => setDietaryNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                    style={inputStyle}
                  />
                </div>

                {/* Предпочтения по напиткам */}
                <div className="p-3.5 rounded-xl border space-y-2.5" style={subtleSurfaceStyle}>
                  <p className="text-xs font-semibold opacity-80">🥂 Что вы предпочитаете из напитков?</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {DRINK_OPTIONS.map((drink) => (
                      <label key={drink} className="flex items-center gap-2 cursor-pointer text-xs">
                        <input
                          type="checkbox"
                          checked={selectedDrinks.includes(drink)}
                          onChange={() => toggleDrink(drink)}
                          className="w-4 h-4 shrink-0"
                          style={{ accentColor: colors.accent }}
                        />
                        <span>{drink}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <ConsentCheckbox
                  checked={rsvpConsent}
                  onChange={setRsvpConsent}
                  textColor={colors.text}
                />

                <div className="flex items-center justify-between gap-4">
                  <button
                    type="submit"
                    disabled={!rsvpConsent}
                    className="px-5 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-90 disabled:opacity-50"
                    style={{ backgroundColor: colors.accent, color: accentText }}
                  >
                    Сохранить пожелания
                  </button>
                  {rsvpSaved && (
                    <span className="text-xs font-medium text-green-600">✓ Пожелания сохранены</span>
                  )}
                </div>
              </form>
            )}
          </div>
        );

        case 'songs':
        return (
          <div className="p-5 sm:p-8 rounded-2xl shadow-sm border font-sans text-left" style={cardStyle}>
            <h3 className="font-serif text-2xl mb-2 text-center">Музыка для нашей вечеринки</h3>
            <p className="text-sm opacity-75 mb-6 text-center">
              Предложите любимые треки, под которые вы точно выйдете на танцпол
            </p>

            <form onSubmit={handleSendSong} className="max-w-xl mx-auto mb-6 space-y-3">
              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Название песни*"
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border text-sm outline-none"
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder="Исполнитель (необязательно)"
                  value={songArtist}
                  onChange={(e) => setSongArtist(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border text-sm outline-none"
                  style={inputStyle}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sendingSong}
                  className="px-6 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: colors.accent, color: accentText }}
                >
                  {sendingSong ? 'Добавляем...' : '🎵 Добавить в плейлист'}
                </button>
              </div>
            </form>

            {data.songs && data.songs.length > 0 && (
              <div
                className="space-y-2 max-w-xl mx-auto pt-5 border-t"
                style={{ borderColor: subtleSurfaceStyle.borderColor }}
              >
                {data.songs.map((s) => (
                  <div
                    key={s.id}
                    className="flex justify-between items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs"
                    style={subtleSurfaceStyle}
                  >
                    <span className="font-medium">
                      🎶 {s.artist ? `${s.artist} — ` : ''}{s.track_title}
                    </span>
                    <span className="opacity-65 shrink-0">{s.guest_name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

        case 'guest_album': {
        if (!data.wedding_id) return null;
        const albumUrl = `${window.location.origin}/album/${data.wedding_id}`;
        const qrUrl = getQrCodeUrl(albumUrl, 200);
        return (
          <div className="p-5 sm:p-8 rounded-2xl shadow-sm border font-sans" style={cardStyle}>
            <h3 className="font-serif text-2xl mb-2">Живой фотоальбом свадьбы</h3>
            <p className="text-sm opacity-75 max-w-lg mx-auto mb-6">
              Во время праздника сканируйте QR-код или нажимайте кнопку ниже, чтобы загрузить живые кадры со своего телефона в наш общий альбом
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <div className="p-3 bg-white rounded-2xl border shadow-xs shrink-0">
                <img src={qrUrl} alt="QR-код фотоальбома" className="w-36 h-36" />
              </div>

              <div className="text-center sm:text-left space-y-3 max-w-xs">
                <p className="text-xs opacity-75">
                  Регистрация не требуется — все снимки сразу появятся в общей ленте воспоминаний.
                  {data.guest_photos_count > 0 && (
                    <span className="block mt-1 font-semibold opacity-100">
                      Уже загружено кадров: {data.guest_photos_count}
                    </span>
                  )}
                </p>
                <a
                  href={albumUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-5 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-90"
                  style={{ backgroundColor: colors.accent, color: accentText }}
                >
                  📸 Открыть альбом и загрузить фото
                </a>
              </div>
            </div>
          </div>
        );
      }

      case 'wishes':
        return (
          <div className="p-5 sm:p-8 rounded-2xl shadow-sm border font-sans text-left" style={cardStyle}>
            <h3 className="font-serif text-2xl mb-2 text-center">Книга пожеланий</h3>
            <p className="text-sm opacity-75 mb-6 text-center">
              Оставьте тёплые слова для нас — мы сохраним их на долгую память
            </p>

            <form onSubmit={handleSendWish} className="max-w-xl mx-auto mb-6 space-y-3">
              <textarea
                rows="3"
                required
                placeholder="Напишите ваше поздравление или напутствие молодожёнам..."
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border text-sm outline-none"
                style={inputStyle}
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sendingWish}
                  className="px-6 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: colors.accent, color: accentText }}
                >
                  {sendingWish ? 'Публикуем...' : 'Оставить пожелание'}
                </button>
              </div>
            </form>

            {data.wishes && data.wishes.length > 0 && (
              <div
                className="space-y-3 max-w-xl mx-auto pt-6 border-t"
                style={{ borderColor: subtleSurfaceStyle.borderColor }}
              >
                {data.wishes.map((w) => (
                  <div key={w.id} className="p-4 rounded-xl border" style={subtleSurfaceStyle}>
                    <p className="font-semibold text-sm mb-1">{w.author_name}</p>
                    <p className="text-sm opacity-90 whitespace-pre-line font-serif italic">«{w.message}»</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'wishlist': {
        const hasContributions = data.my_contributions && data.my_contributions.length > 0;
        const hasGifts = data.gifts && data.gifts.length > 0;
        if (!hasContributions && !hasGifts) return null;

        return (
          <div className="space-y-8">
            {/* История подарков, отправленных этим гостем */}
            {hasContributions && (
              <div
                className="p-6 md:p-8 rounded-2xl border font-sans text-left"
                style={{
                  backgroundColor: colors.card,
                  borderColor: '#16a34a66',
                  color: colors.text,
                }}
              >
                <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                  <h3 className="font-serif text-2xl">🎁 Ваши подарки молодожёнам</h3>
                  <span className="text-sm font-semibold bg-green-600 text-white px-3 py-1 rounded-full">
                    Всего отправлено: {totalSentByGuest} ₽
                  </span>
                </div>
                <div className="grid gap-2">
                  {data.my_contributions.map((item, idx) => (
                    <div key={item.id || idx} className="p-3.5 rounded-xl border text-sm" style={subtleSurfaceStyle}>
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{item.gift_title}</span>
                        <div className="text-right">
                          <span className="font-bold text-green-600">{item.gift_amount} ₽</span>
                          {item.tip_amount > 0 && (
                            <span className="block text-[11px] opacity-60">+ {item.tip_amount} ₽ чаевые сервису</span>
                          )}
                        </div>
                      </div>
                      {item.message && (
                        <p className="text-xs opacity-75 italic mt-1.5">«{item.message}»</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Вишлист подарков */}
            {hasGifts && (
              <div>
                <h2 className="text-3xl mb-8">Вишлист подарков</h2>
                <div className="grid gap-6 md:grid-cols-2 text-left">
                  {data.gifts.map(gift => {
                    const isUnlimited = Boolean(gift.is_unlimited);
                    const progress = !isUnlimited && gift.target_amount > 0
                      ? Math.min(Math.round((gift.current_amount / gift.target_amount) * 100), 100)
                      : 0;
                    const isCompleted = !isUnlimited && gift.current_amount >= gift.target_amount;

                    return (
                      <div
                        key={gift.id}
                        className="rounded-2xl shadow-sm border flex flex-col justify-between overflow-hidden"
                        style={cardStyle}
                      >
                        <div>
                          {gift.image_url && (
                            <img
                              src={gift.image_url}
                              alt={gift.title}
                              className="w-full h-48 object-cover border-b"
                              style={{ borderColor: subtleSurfaceStyle.borderColor }}
                            />
                          )}
                          <div className="p-6 pb-0">
                            <div className="flex justify-between items-start gap-2 mb-2">
                              <h3 className="font-bold text-xl">{gift.title}</h3>
                              {isCompleted && (
                                <span className="font-sans text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full shrink-0">
                                  Собрано
                                </span>
                              )}
                            </div>

                            {isUnlimited ? (
                              <p className="opacity-75 mb-6 font-sans text-sm">
                                Любая комфортная сумма в подарок нашей семье
                              </p>
                            ) : (
                              <>
                                <p className="opacity-75 mb-3 font-sans text-sm">
                                  Собрано: <span className="font-semibold">{gift.current_amount} ₽</span> из {gift.target_amount} ₽
                                </p>

                                <div
                                  className="w-full h-2 rounded-full overflow-hidden mb-6"
                                  style={{ backgroundColor: subtleSurfaceStyle.backgroundColor }}
                                >
                                  <div
                                    className="h-full transition-all duration-500"
                                    style={{ width: `${progress}%`, backgroundColor: colors.accent }}
                                  />
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="p-6 pt-0">
                          <button
                            onClick={() => openGiftModal(gift)}
                            disabled={isCompleted}
                            className="w-full py-3 rounded-xl font-sans font-medium transition disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
                            style={{ backgroundColor: colors.accent, color: accentText }}
                          >
                            {isCompleted ? '✓ Сбор полностью закрыт' : 'Поучаствовать в подарке'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      }

      default:
        return null;
    }
  };

  // Оставляем только включённые блоки, у которых есть содержимое
  const activeBlocks = blocks
    .filter((b) => b.visible)
    .map((b) => ({ id: b.id, content: renderBlock(b.id) }))
    .filter((b) => b.content !== null);

  const showFloatingRsvp = Boolean(floatingRsvp) && data.rsvp_status === 'pending' && !popupDismissed;

  return (
    <div
      className="min-h-screen font-serif transition-colors duration-300"
      style={{ backgroundColor: colors.bg, color: colors.text }}
    >
      {/* Закреплённый таймер сверху экрана */}
      {stickyTimer && stickyTimeLeft && (
        <div
          className="sticky top-0 z-40 border-b backdrop-blur-md px-4 py-2.5 font-sans shadow-xs"
          style={{
            backgroundColor: `${colors.card}ee`,
            borderColor: `${colors.accent}35`,
            color: colors.text,
          }}
        >
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-serif font-bold text-sm truncate">{data.couple_names}</span>
            <div className="flex items-center gap-2">
              <span className="opacity-70 hidden sm:inline">До свадьбы:</span>
              <span
                className="font-semibold px-2.5 py-1 rounded-md"
                style={{ backgroundColor: `${colors.accent}20`, color: colors.text }}
              >
                {stickyTimeLeft.days} дн : {String(stickyTimeLeft.hours).padStart(2, '0')} ч :{' '}
                {String(stickyTimeLeft.minutes).padStart(2, '0')} м :{' '}
                {String(stickyTimeLeft.seconds).padStart(2, '0')} с
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-14 text-center">
        <p className="font-sans text-sm uppercase tracking-widest opacity-60 mb-3">
          Персональное приглашение
        </p>
        <h2 className="text-2xl md:text-3xl opacity-90 mb-8">
          Дорогой гость, {data.guest_name}!
        </h2>

        {data.cover_image_url && (
          <div
            className="mb-10 overflow-hidden rounded-3xl shadow-md border"
            style={{ borderColor: `${colors.accent}30` }}
          >
            <img
              src={data.cover_image_url}
              alt={data.couple_names}
              className="w-full max-h-[420px] object-cover"
            />
          </div>
        )}

        <h1 className="text-4xl md:text-6xl mb-6">{data.couple_names}</h1>
        <p className="text-xl md:text-2xl mb-2 opacity-90">📅 {data.event_date}</p>
        <CountdownTimer eventDate={data.event_date} />
        <p className="text-lg mb-8 opacity-75">📍 {data.location_address}</p>

        <div className="flex justify-center flex-wrap gap-2.5 mb-6 font-sans">
          <a
            href={`https://yandex.ru/maps/?text=${encodeURIComponent(data.location_address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-4 py-2 rounded-full border shadow-xs transition hover:opacity-80"
            style={cardStyle}
          >
            🗺️ Открыть в Яндекс Картах
          </a>
          <a
            href={`https://2gis.ru/search/${encodeURIComponent(data.location_address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-4 py-2 rounded-full border shadow-xs transition hover:opacity-80"
            style={cardStyle}
          >
            🧭 Открыть в 2ГИС
          </a>
        </div>

        <DecorDivider style={decorStyle} color={colors.accent} />

        {/* Динамические блоки в порядке, заданном молодожёнами */}
        <div className="space-y-4">
          {activeBlocks.map((block, idx) => (
            <div key={block.id}>
              {block.content}
              {idx < activeBlocks.length - 1 && (
                <DecorDivider style={decorStyle} color={colors.accent} />
              )}
            </div>
          ))}
        </div>

        <AgencyFooter branding={data.agency_branding} colors={colors} />
      </div>

      {/* Всплывающее окошко RSVP для гостей, которые ещё не ответили */}
      {showFloatingRsvp && (
        <div
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-80 z-40 p-4 rounded-2xl shadow-xl border font-sans"
          style={{
            backgroundColor: colors.card,
            color: colors.text,
            borderColor: `${colors.accent}60`,
          }}
        >
          <div className="flex justify-between items-start gap-2 mb-2">
            <p className="font-serif font-bold text-base">Придёте ли вы на нашу свадьбу?</p>
            <button
              type="button"
              onClick={() => setPopupDismissed(true)}
              className="opacity-50 hover:opacity-100 text-sm px-1"
              aria-label="Закрыть"
            >
              ✕
            </button>
          </div>
          <p className="text-xs opacity-75 mb-3">
            Подтвердите участие в один клик — это очень поможет нам с организацией.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handlePopupChoice('attending')}
              className="flex-1 py-2 px-3 rounded-xl text-xs font-medium transition hover:opacity-90"
              style={{ backgroundColor: colors.accent, color: accentText }}
            >
              ✓ С радостью приду
            </button>
            <button
              type="button"
              onClick={() => handlePopupChoice('declined')}
              className="py-2 px-3 rounded-xl text-xs font-medium border transition hover:opacity-80"
              style={subtleSurfaceStyle}
            >
              Не смогу
            </button>
          </div>
        </div>
      )}

      {/* Модальное окно перевода подарка */}
      {selectedGift && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 font-sans">
          <div
            className="rounded-2xl max-w-md w-full p-6 md:p-8 text-left shadow-xl max-h-[90vh] overflow-y-auto border"
            style={cardStyle}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-2xl">Подарок: {selectedGift.title}</h3>
              <button onClick={() => setSelectedGift(null)} className="opacity-60 hover:opacity-100 text-xl">
                ✕
              </button>
            </div>

            <form onSubmit={handleContribute} className="flex flex-col gap-4">
              {(() => {
                const isUnlimited = Boolean(selectedGift.is_unlimited);
                const remaining = isUnlimited
                  ? null
                  : Math.max(selectedGift.target_amount - selectedGift.current_amount, 0);
                const presets = isUnlimited
                  ? [1000, 3000, 5000, 10000]
                  : [1000, 3000, 5000].filter(preset => preset < remaining);

                return (
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-sm font-medium">Сумма подарка (₽)</label>
                      {!isUnlimited && (
                        <span className="text-xs opacity-75">Осталось собрать: <b>{remaining} ₽</b></span>
                      )}
                    </div>
                    <input
                      type="number"
                      min="1"
                      max={isUnlimited ? undefined : remaining}
                      required
                      value={giftAmount}
                      onChange={(e) => setGiftAmount(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border outline-none"
                      style={inputStyle}
                    />
                    <div className="flex flex-wrap gap-2 mt-2">
                      {presets.map(preset => (
                        <button
                          type="button"
                          key={preset}
                          onClick={() => setGiftAmount(String(preset))}
                          className="text-xs px-3 py-1.5 rounded-lg border transition hover:opacity-80"
                          style={subtleSurfaceStyle}
                        >
                          {preset} ₽
                        </button>
                      ))}
                      {!isUnlimited && remaining > 0 && (
                        <button
                          type="button"
                          onClick={() => setGiftAmount(String(remaining))}
                          className="text-xs px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white font-medium transition"
                        >
                          Закрыть сбор ({remaining} ₽)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Чаевые сервису (₽, по желанию)
                </label>
                <input
                  type="number"
                  min="0"
                  value={tipAmount}
                  onChange={(e) => setTipAmount(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border outline-none text-sm"
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Поздравление или подпись для пары (необязательно)
                </label>
                <textarea
                  rows="2"
                  placeholder="Счастья и любви вашей семье!"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border outline-none text-sm"
                  style={inputStyle}
                />
              </div>

              <div className="p-4 rounded-xl border text-sm" style={subtleSurfaceStyle}>
                <p className="font-medium mb-1">Реквизиты для перевода по СБП:</p>
                {data.sbp_phone ? (
                  <div className="opacity-85 space-y-1">
                    <p>Телефон: <span className="font-mono font-semibold select-all">{data.sbp_phone}</span></p>
                    {data.sbp_bank && <p>Банк: <span className="font-medium">{data.sbp_bank}</span></p>}
                  </div>
                ) : (
                  <p className="opacity-70 text-xs">
                    Молодожёны ещё не указали номер для СБП в настройках — вы можете нажать кнопку ниже для тестового зачисления.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl font-medium transition hover:opacity-90 disabled:opacity-50 mt-2"
                style={{ backgroundColor: colors.accent, color: accentText }}
              >
                {isSubmitting ? 'Сохраняем...' : `Я перевёл(а) ${Number(giftAmount || 0) + Number(tipAmount || 0)} ₽`}
              </button>
            </form>
          </div>
        </div>
      )}
    <PhotoLightbox
        items={gallery}
        currentIndex={galleryLightboxIndex}
        onClose={() => setGalleryLightboxIndex(null)}
        onChangeIndex={setGalleryLightboxIndex}
      />
    </div>
  );
}

export default InvitationPage;