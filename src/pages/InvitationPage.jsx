import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import CountdownTimer from '../components/CountdownTimer';

function InvitationPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  const [needsTransfer, setNeedsTransfer] = useState(false);
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [rsvpSaved, setRsvpSaved] = useState(false);

  const [selectedGift, setSelectedGift] = useState(null);
  const [giftAmount, setGiftAmount] = useState('3000');
  const [tipAmount, setTipAmount] = useState('0');
  const [giftMessage, setGiftMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchInvitation = async () => {
      try {
        const response = await api.get(`/invitation/${token}`);
        setData(response.data);
        setNeedsTransfer(Boolean(response.data.needs_transfer));
        setDietaryNotes(response.data.dietary_notes || '');
      } catch (err) {
        console.error("Ошибка загрузки приглашения:", err);
        setError(true);
      }
    };
    fetchInvitation();
  }, [token]);

  const handleRsvp = async (status, customTransfer = needsTransfer, customNotes = dietaryNotes) => {
    try {
      const response = await api.put(`/invitation/${token}/rsvp`, {
        rsvp_status: status,
        needs_transfer: customTransfer,
        dietary_notes: customNotes
      });
      setData({
        ...data,
        rsvp_status: response.data.rsvp_status,
        needs_transfer: response.data.needs_transfer,
        dietary_notes: response.data.dietary_notes
      });
      setRsvpSaved(true);
      setTimeout(() => setRsvpSaved(false), 3000);
    } catch {
      alert("Не удалось сохранить ответ. Попробуйте ещё раз.");
    }
  };

  const handleSaveDetails = (e) => {
    e.preventDefault();
    handleRsvp('attending', needsTransfer, dietaryNotes);
  };

  const openGiftModal = (gift) => {
    const remaining = Math.max(gift.target_amount - gift.current_amount, 0);
    if (remaining <= 0) return;
    setSelectedGift(gift);
    setGiftAmount(remaining < 3000 ? String(remaining) : '3000');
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

  let schedule = [];
  if (data.schedule_json) {
    try { schedule = JSON.parse(data.schedule_json); } catch { schedule = []; }
  }

  let dressColors = [];
  if (data.dress_code_colors) {
    try { dressColors = JSON.parse(data.dress_code_colors); } catch { dressColors = []; }
  }

  const totalSentByGuest = (data.my_contributions || []).reduce((acc, item) => acc + item.gift_amount, 0);

  return (
    <div className="min-h-screen bg-stone-50 font-serif text-stone-800">
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="font-sans text-sm uppercase tracking-widest text-stone-400 mb-3">
          Персональное приглашение
        </p>
        <h2 className="text-2xl md:text-3xl text-stone-700 mb-8">
          Дорогой гость, {data.guest_name}!
        </h2>

        {data.cover_image_url && (
          <div className="mb-10 overflow-hidden rounded-3xl shadow-md border border-stone-200/70">
            <img
              src={data.cover_image_url}
              alt={data.couple_names}
              className="w-full max-h-[420px] object-cover"
            />
          </div>
        )}

        <h1 className="text-4xl md:text-6xl mb-6 text-stone-900">{data.couple_names}</h1>
        <p className="text-xl md:text-2xl mb-2 text-stone-700">📅 {data.event_date}</p>
        <CountdownTimer eventDate={data.event_date} />
        <p className="text-lg mb-8 text-stone-500">📍 {data.location_address}</p>

        <div className="flex justify-center flex-wrap gap-2.5 mb-10 font-sans">
          <a
            href={`https://yandex.ru/maps/?text=${encodeURIComponent(data.location_address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-4 py-2 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 shadow-xs transition"
          >
            🗺️ Открыть в Яндекс Картах
          </a>
          <a
            href={`https://2gis.ru/search/${encodeURIComponent(data.location_address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-4 py-2 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 shadow-xs transition"
          >
            🧭 Открыть в 2ГИС
          </a>
        </div>

        {/* Назначенный стол гостя */}
        {data.table_info && (
          <div className="inline-block bg-amber-50/90 border border-amber-200/80 px-6 py-4 rounded-2xl mb-10 font-sans text-left max-w-md mx-auto">
            <p className="text-xs uppercase tracking-wider text-amber-800 font-semibold mb-1">
              🪑 Ваше место на банкете
            </p>
            <p className="text-lg font-bold text-stone-900">{data.table_info.name}</p>
            {data.table_info.neighbors && data.table_info.neighbors.length > 0 && (
              <p className="text-xs text-stone-600 mt-1.5">
                Вместе с вами за столом: <span className="font-medium">{data.table_info.neighbors.join(', ')}</span>
              </p>
            )}
          </div>
        )}

        <div className="bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-stone-100 mb-12 relative">
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-4xl bg-stone-50 text-stone-300 px-4">❝</span>
          <p className="text-lg md:text-xl leading-relaxed text-stone-700">{data.welcome_text}</p>
        </div>

        {/* Программа свадебного дня */}
        {schedule.length > 0 && (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-100 mb-12 text-left">
            <h3 className="font-serif text-2xl text-stone-800 text-center mb-6">Программа дня</h3>
            <div className="space-y-4 max-w-xl mx-auto">
              {schedule.map((item, idx) => (
                <div key={idx} className="flex gap-4 items-start border-b border-stone-100 pb-4 last:border-0 last:pb-0">
                  <span className="font-sans font-bold text-stone-900 bg-stone-100 px-3 py-1 rounded-lg text-sm shrink-0">
                    {item.time}
                  </span>
                  <div>
                    <p className="font-bold text-stone-800 text-lg leading-snug">{item.title}</p>
                    {item.description && <p className="font-sans text-sm text-stone-500 mt-0.5">{item.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Дресс-код и палитра */}
        {(data.dress_code_text || dressColors.length > 0) && (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-100 mb-12">
            <h3 className="font-serif text-2xl text-stone-800 mb-3">Дресс-код</h3>
            {data.dress_code_text && (
              <p className="font-sans text-sm md:text-base text-stone-600 max-w-xl mx-auto mb-6">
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
        )}

        {/* Блок подтверждения присутствия и анкета (RSVP) */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-100 mb-12 font-sans">
          <h3 className="font-serif text-2xl text-stone-800 mb-2">Подтвердите присутствие</h3>
          <p className="text-sm text-stone-500 mb-6">Будем очень рады видеть вас на нашем празднике</p>

          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              onClick={() => handleRsvp('attending')}
              className={`px-8 py-3 rounded-xl font-medium transition ${
                data.rsvp_status === 'attending'
                  ? 'bg-green-600 text-white shadow-sm'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {data.rsvp_status === 'attending' ? '✓ Вы подтвердили участие' : 'Я с радостью приду'}
            </button>

            <button
              onClick={() => handleRsvp('declined')}
              className={`px-8 py-3 rounded-xl font-medium transition ${
                data.rsvp_status === 'declined'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {data.rsvp_status === 'declined' ? '✕ Вы отказались' : 'К сожалению, не смогу'}
            </button>
          </div>

          {data.rsvp_status === 'attending' && (
            <form onSubmit={handleSaveDetails} className="mt-8 pt-6 border-t border-stone-100 text-left max-w-md mx-auto flex flex-col gap-4">
              <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl bg-stone-50 border border-stone-200/70">
                <input
                  type="checkbox"
                  checked={needsTransfer}
                  onChange={(e) => setNeedsTransfer(e.target.checked)}
                  className="w-4 h-4 accent-stone-800"
                />
                <span className="text-sm font-medium text-stone-700">Мне понадобится трансфер до места проведения</span>
              </label>

              <div>
                <label className="block text-xs font-medium text-stone-500 mb-1.5">
                  Пожелания по еде, напиткам или аллергии (необязательно)
                </label>
                <textarea
                  rows="2"
                  placeholder="Например: не ем рыбу, предпочитаю белое сухое"
                  value={dietaryNotes}
                  onChange={(e) => setDietaryNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-stone-800 outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <button
                  type="submit"
                  className="bg-stone-800 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-700 transition"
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

        {/* История подарков, отправленных этим гостем */}
        {data.my_contributions && data.my_contributions.length > 0 && (
          <div className="bg-green-50/70 p-6 md:p-8 rounded-2xl border border-green-200/80 mb-16 font-sans text-left">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
              <h3 className="font-serif text-2xl text-stone-800">🎁 Ваши подарки молодожёнам</h3>
              <span className="text-sm font-semibold bg-green-600 text-white px-3 py-1 rounded-full">
                Всего отправлено: {totalSentByGuest} ₽
              </span>
            </div>
            <div className="grid gap-2">
              {data.my_contributions.map((item, idx) => (
                <div key={item.id || idx} className="bg-white p-3.5 rounded-xl border border-green-100 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-stone-800">{item.gift_title}</span>
                    <div className="text-right">
                      <span className="font-bold text-green-700">{item.gift_amount} ₽</span>
                      {item.tip_amount > 0 && (
                        <span className="block text-[11px] text-stone-400">+ {item.tip_amount} ₽ чаевые сервису</span>
                      )}
                    </div>
                  </div>
                  {item.message && (
                    <p className="text-xs text-stone-500 italic mt-1.5">«{item.message}»</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Вишлист подарков */}
        <h2 className="text-3xl mb-8 text-stone-800">Вишлист подарков</h2>
        {data.gifts.length === 0 ? (
          <p className="text-stone-500">Список подарков скоро появится.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 text-left">
            {data.gifts.map(gift => {
              const progress = Math.min(Math.round((gift.current_amount / gift.target_amount) * 100), 100);
              const isCompleted = gift.current_amount >= gift.target_amount;

              return (
                <div key={gift.id} className="bg-white rounded-2xl shadow-sm border border-stone-100 flex flex-col justify-between overflow-hidden">
                  <div>
                    {gift.image_url && (
                      <img src={gift.image_url} alt={gift.title} className="w-full h-48 object-cover border-b border-stone-100" />
                    )}
                    <div className="p-6 pb-0">
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <h3 className="font-bold text-xl text-stone-800">{gift.title}</h3>
                        {isCompleted && (
                          <span className="font-sans text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full shrink-0">
                            Собрано
                          </span>
                        )}
                      </div>

                      <p className="text-stone-500 mb-3 font-sans text-sm">
                        Собрано: <span className="font-semibold text-stone-700">{gift.current_amount} ₽</span> из {gift.target_amount} ₽
                      </p>

                      <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden mb-6">
                        <div
                          className="bg-stone-800 h-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-0">
                    <button
                      onClick={() => openGiftModal(gift)}
                      disabled={isCompleted}
                      className={`w-full py-3 rounded-xl font-sans font-medium transition ${
                        isCompleted
                          ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                          : 'bg-stone-800 text-white hover:bg-stone-700'
                      }`}
                    >
                      {isCompleted ? '✓ Сбор полностью закрыт' : 'Поучаствовать в подарке'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Модальное окно перевода подарка */}
      {selectedGift && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 md:p-8 text-left shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-2xl text-stone-800">Подарок: {selectedGift.title}</h3>
              <button onClick={() => setSelectedGift(null)} className="text-stone-400 hover:text-stone-600 text-xl">
                ✕
              </button>
            </div>

            <form onSubmit={handleContribute} className="flex flex-col gap-4">
              {(() => {
                const remaining = Math.max(selectedGift.target_amount - selectedGift.current_amount, 0);
                return (
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-sm font-medium text-stone-700">Сумма подарка (₽)</label>
                      <span className="text-xs text-stone-500">Осталось собрать: <b>{remaining} ₽</b></span>
                    </div>
                    <input
                      type="number"
                      min="1"
                      max={remaining}
                      required
                      value={giftAmount}
                      onChange={(e) => setGiftAmount(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-800 outline-none"
                    />
                    <div className="flex flex-wrap gap-2 mt-2">
                      {[1000, 3000, 5000]
                        .filter(preset => preset < remaining)
                        .map(preset => (
                          <button
                            type="button"
                            key={preset}
                            onClick={() => setGiftAmount(String(preset))}
                            className="text-xs px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition"
                          >
                            {preset} ₽
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={() => setGiftAmount(String(remaining))}
                        className="text-xs px-3 py-1.5 rounded-lg bg-green-100 hover:bg-green-200 text-green-800 font-medium transition"
                      >
                        Закрыть сбор ({remaining} ₽)
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Чаевые сервису (₽, по желанию)
                </label>
                <input
                  type="number"
                  min="0"
                  value={tipAmount}
                  onChange={(e) => setTipAmount(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-800 outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Поздравление или подпись для пары (необязательно)
                </label>
                <textarea
                  rows="2"
                  placeholder="Счастья и любви вашей семье!"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-800 outline-none text-sm"
                />
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 text-sm">
                <p className="font-medium text-stone-800 mb-1">Реквизиты для перевода по СБП:</p>
                {data.sbp_phone ? (
                  <div className="text-stone-600 space-y-1">
                    <p>Телефон: <span className="font-mono font-semibold text-stone-900 select-all">{data.sbp_phone}</span></p>
                    {data.sbp_bank && <p>Банк: <span className="font-medium text-stone-900">{data.sbp_bank}</span></p>}
                  </div>
                ) : (
                  <p className="text-stone-500 text-xs">
                    Молодожёны ещё не указали номер для СБП в настройках — вы можете нажать кнопку ниже для тестового зачисления.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-stone-800 text-white py-3 rounded-xl font-medium hover:bg-stone-700 transition disabled:opacity-50 mt-2"
              >
                {isSubmitting ? 'Сохраняем...' : `Я перевёл(а) ${Number(giftAmount || 0) + Number(tipAmount || 0)} ₽`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default InvitationPage;