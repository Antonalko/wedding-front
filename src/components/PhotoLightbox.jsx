import { useEffect, useRef } from 'react';

function PhotoLightbox({ items = [], currentIndex = null, onClose, onChangeIndex }) {
  const touchStartX = useRef(null);
  const isOpen = currentIndex !== null && items.length > 0 && items[currentIndex];

  const handlePrev = () => {
    if (items.length <= 1) return;
    onChangeIndex((currentIndex - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    if (items.length <= 1) return;
    onChangeIndex((currentIndex + 1) % items.length);
  };

  // Навигация с клавиатуры и блокировка прокрутки фона
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, currentIndex, items.length]);

  if (!isOpen) return null;

  const rawItem = items[currentIndex];
  const photo =
    typeof rawItem === 'string'
      ? { url: rawItem, title: null, caption: null }
      : {
          url: rawItem.image_url || rawItem.url,
          title: rawItem.uploader_name || rawItem.title || null,
          caption: rawItem.caption || null,
        };

  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 50) return;
    if (delta > 0) handlePrev();
    else handleNext();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xs flex flex-col items-center justify-center p-4 font-sans select-none"
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Верхняя панель: счётчик, скачать, закрыть */}
      <div
        className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-3 text-white/90"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-xs sm:text-sm font-medium bg-white/10 px-3 py-1 rounded-full">
          {currentIndex + 1} / {items.length}
        </span>

        <div className="flex items-center gap-2">
          <a
            href={photo.url}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 transition"
          >
            ⬇ Оригинал
          </a>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-lg transition"
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Кнопка «Назад» */}
      {items.length > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-white/30 text-white text-2xl flex items-center justify-center transition z-10"
          aria-label="Предыдущее фото"
        >
          ‹
        </button>
      )}

      {/* Само изображение */}
      <div
        className="max-w-5xl max-h-[80vh] flex flex-col items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={photo.url}
          alt={photo.caption || photo.title || `Фото ${currentIndex + 1}`}
          className="max-w-full max-h-[76vh] object-contain rounded-lg shadow-2xl"
        />

        {(photo.title || photo.caption) && (
          <div className="mt-3 text-center text-white max-w-xl px-4">
            {photo.title && <p className="text-sm font-semibold">{photo.title}</p>}
            {photo.caption && <p className="text-xs text-white/75 mt-0.5">{photo.caption}</p>}
          </div>
        )}
      </div>

      {/* Кнопка «Вперёд» */}
      {items.length > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-white/30 text-white text-2xl flex items-center justify-center transition z-10"
          aria-label="Следующее фото"
        >
          ›
        </button>
      )}
    </div>
  );
}

export default PhotoLightbox;