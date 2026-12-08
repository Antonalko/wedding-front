import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import CountdownTimer from '../components/CountdownTimer';

function GuestPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);

  const [selectedGift, setSelectedGift] = useState(null);
  const [senderName, setSenderName] = useState('');
  const [giftAmount, setGiftAmount] = useState('3000');
  const [tipAmount, setTipAmount] = useState('0');
  const [giftMessage, setGiftMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchWedding = async () => {
      try {
        const response = await api.get(`/weddings/${id}`);
        setData(response.data);
      } catch (error) {
        console.error("Ошибка загрузки данных", error);
      }
    };
    fetchWedding();
  }, [id]);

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
      const response = await api.post(`/weddings/${id}/contribute`, {
        gift_id: selectedGift.id,
        sender_name: senderName,
        gift_amount: parseFloat(giftAmount),
        tip_amount: parseFloat(tipAmount || 0),
        message: giftMessage.trim() || null
      });

      const updatedGifts = data.gifts.map(g =>
        g.id === selectedGift.id ? { ...g, current_amount: response.data.current_amount } : g
      );
      setData({ ...data, gifts: updatedGifts });
      setSelectedGift(null);
      setSenderName('');
      setGiftMessage('');
      alert("Спасибо! Ваш подарок учтён.");
    } catch (err) {
      alert(err.response?.data?.detail || "Не удалось отправить подарок. Проверьте сумму.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!data) return <div className="min-h-screen flex items-center justify-center text-stone-500">Загрузка приглашения...</div>;

  const { wedding, gifts } = data;

  let schedule = [];
  if (wedding.schedule_json) {
    try { schedule = JSON.parse(wedding.schedule_json); } catch { schedule = []; }
  }

  let dressColors = [];
  if (wedding.dress_code_colors) {
    try { dressColors = JSON.parse(wedding.dress_code_colors); } catch { dressColors = []; }
  }

  return (
    <div className="min-h-screen bg-stone-50 font-serif text-stone-800">
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        {wedding.cover_image_url && (
          <div className="mb-10 overflow-hidden rounded-3xl shadow-md border border-stone-200/70">
            <img
              src={wedding.cover_image_url}
              alt={wedding.couple_names}
              className="w-full max-h-[420px] object-cover"
            />
          </div>
        )}

        <h1 className="text-4xl md:text-6xl mb-6 text-stone-900">{wedding.couple_names}</h1>
        <p className="text-xl md:text-2xl mb-2 text-stone-700">📅 {wedding.event_date}</p>
        <CountdownTimer eventDate={wedding.event_date} />
        <p className="text-lg mb-6 text-stone-500">📍 {wedding.location_address}</p>

        <div className="flex justify-center flex-wrap gap-2.5 mb-12 font-sans">
          <a
            href={`https://yandex.ru/maps/?text=${encodeURIComponent(wedding.location_address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-4 py-2 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 shadow-xs transition"
          >
            🗺️ Открыть в Яндекс Картах
          </a>
          <a
            href={`https://2gis.ru/search/${encodeURIComponent(wedding.location_address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-4 py-2 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 shadow-xs transition"
          >
            🧭 Открыть в 2ГИС
          </a>
        </div>
        
        <div className="bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-stone-100 mb-12 relative">
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-4xl bg-stone-50 text-stone-300 px-4">❝</span>
          <p className="text-lg md:text-xl leading-relaxed text-stone-700">{wedding.welcome_text}</p>
        </div>

        {/* Программа дня */}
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

        {/* Дресс-код */}
        {(wedding.dress_code_text || dressColors.length > 0) && (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-100 mb-16">
            <h3 className="font-serif text-2xl text-stone-800 mb-3">Дресс-код</h3>
            {wedding.dress_code_text && (
              <p className="font-sans text-sm md:text-base text-stone-600 max-w-xl mx-auto mb-6">
                {wedding.dress_code_text}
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

        <h2 className="text-3xl mb-8 text-stone-800">Вишлист подарков</h2>
        {gifts.length === 0 ? (
          <p className="text-stone-500">Список подарков скоро появится.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 text-left">
            {gifts.map(gift => {
              const progress = Math.min(Math.round((gift.current_amount / gift.target_amount) * 100), 100);
              const isCompleted = gift.current_amount >= gift.target_amount;

              return (
                <div key={gift.id} className="bg-white rounded-2xl shadow-sm border border-stone-100 flex flex-col justify-between overflow-hidden hover:shadow-md transition">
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
                        <div className="bg-stone-800 h-full transition-all duration-500" style={{ width: `${progress}%` }} />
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
                      {isCompleted ? '✓ Сбор полностью закрыт' : 'Сделать подарок'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedGift && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 font-sans">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 md:p-8 text-left shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-2xl text-stone-800">Подарок: {selectedGift.title}</h3>
              <button onClick={() => setSelectedGift(null)} className="text-stone-400 hover:text-stone-600 text-xl">✕</button>
            </div>

            <form onSubmit={handleContribute} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Ваше имя (чтобы пара знала, от кого подарок)</label>
                <input
                  type="text"
                  required
                  placeholder="Например: Алексей и Мария"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-800 outline-none text-sm"
                />
              </div>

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
                <label className="block text-sm font-medium text-stone-700 mb-1">Чаевые сервису (₽, по желанию)</label>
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
                {wedding.sbp_phone ? (
                  <div className="text-stone-600 space-y-1">
                    <p>Телефон: <span className="font-mono font-semibold text-stone-900 select-all">{wedding.sbp_phone}</span></p>
                    {wedding.sbp_bank && <p>Банк: <span className="font-medium text-stone-900">{wedding.sbp_bank}</span></p>}
                  </div>
                ) : (
                  <p className="text-stone-500 text-xs">Реквизиты СБП ещё не указаны — можно подтвердить тестовый перевод.</p>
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

export default GuestPage;