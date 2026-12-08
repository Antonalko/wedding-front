import { useState, useEffect } from 'react';

const MONTHS_RU = {
  январ: 0, феврал: 1, март: 2, апрел: 3, ма: 4, июн: 5,
  июл: 6, август: 7, сентябр: 8, октябр: 9, ноябр: 10, декабр: 11
};

function parseWeddingDate(dateStr) {
  if (!dateStr) return null;
  const clean = dateStr.trim().toLowerCase();

  // Формат YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 15, 0, 0);
  }

  // Формат DD.MM.YYYY или DD/MM/YYYY
  const dotMatch = clean.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/);
  if (dotMatch) {
    return new Date(Number(dotMatch[3]), Number(dotMatch[2]) - 1, Number(dotMatch[1]), 15, 0, 0);
  }

  // Формат "20 августа 2026"
  const textMatch = clean.match(/(\d{1,2})\s+([а-яё]+)\s+(\d{4})/);
  if (textMatch) {
    const day = Number(textMatch[1]);
    const monthWord = textMatch[2];
    const year = Number(textMatch[3]);
    const monthKey = Object.keys(MONTHS_RU).find(k => monthWord.startsWith(k));
    if (monthKey !== undefined) {
      return new Date(year, MONTHS_RU[monthKey], day, 15, 0, 0);
    }
  }

  const fallback = new Date(dateStr);
  return isNaN(fallback.getTime()) ? null : fallback;
}

function CountdownTimer({ eventDate }) {
  const targetDate = parseWeddingDate(eventDate);
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!targetDate) return;

    const calculate = () => {
      const diff = targetDate.getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ expired: true });
        return;
      }
      setTimeLeft({
        expired: false,
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    calculate();
    const timer = setInterval(calculate, 1000);
    return () => clearInterval(timer);
  }, [eventDate]);

  if (!targetDate || !timeLeft) return null;

  if (timeLeft.expired) {
    return (
      <div className="inline-block bg-stone-800 text-white font-sans text-xs uppercase tracking-widest px-5 py-2.5 rounded-full mb-8">
        🎉 Этот прекрасный день настал!
      </div>
    );
  }

  const units = [
    { value: timeLeft.days, label: 'дней' },
    { value: String(timeLeft.hours).padStart(2, '0'), label: 'часов' },
    { value: String(timeLeft.minutes).padStart(2, '0'), label: 'минут' },
    { value: String(timeLeft.seconds).padStart(2, '0'), label: 'секунд' },
  ];

  return (
    <div className="mb-10 font-sans">
      <p className="text-[11px] uppercase tracking-widest text-stone-400 mb-3">До торжества осталось</p>
      <div className="inline-flex gap-2.5 sm:gap-4 bg-white px-5 py-3.5 rounded-2xl shadow-sm border border-stone-100">
        {units.map((u, i) => (
          <div key={i} className="min-w-[54px] text-center">
            <div className="text-xl sm:text-2xl font-bold text-stone-900 tabular-nums">{u.value}</div>
            <div className="text-[11px] text-stone-400">{u.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CountdownTimer;