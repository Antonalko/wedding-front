import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { parseDesign, getReadableTextColor } from '../utils/themeUtils';
import PhotoLightbox from '../components/PhotoLightbox';
import AgencyFooter from '../components/AgencyFooter';

function GuestAlbumPage() {
  const { weddingId } = useParams();
  const [album, setAlbum] = useState(null);
  const [error, setError] = useState(false);

  const [uploaderName, setUploaderName] = useState(() => localStorage.getItem('guest_album_name') || '');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadedCount, setUploadedCount] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    const fetchAlbum = async () => {
      try {
        const res = await api.get(`/public/weddings/${weddingId}/album`);
        setAlbum(res.data);
      } catch {
        setError(true);
      }
    };
    fetchAlbum();
  }, [weddingId]);

  const handleFilesSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (uploaderName.trim()) {
      localStorage.setItem('guest_album_name', uploaderName.trim());
    }

    setUploading(true);
    setUploadedCount(0);

    try {
      const addedPhotos = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        const uploadRes = await api.post('/upload/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        const photoRes = await api.post(`/public/weddings/${weddingId}/album`, {
          uploader_name: uploaderName.trim() || 'Гость свадьбы',
          caption: caption.trim() || null,
          image_url: uploadRes.data.url,
        });
        addedPhotos.push(photoRes.data);
        setUploadedCount((prev) => prev + 1);
      }

      setAlbum((prev) => ({
        ...prev,
        photos: [...addedPhotos.reverse(), ...(prev.photos || [])],
      }));
      setCaption('');
      e.target.value = '';
    } catch {
      alert('Не удалось загрузить фото. Убедитесь, что выбраны изображения (JPG, PNG, WEBP).');
    } finally {
      setUploading(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-600 p-6 text-center">
        Фотоальбом не найден.
      </div>
    );
  }

  if (!album) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-500">
        Загрузка фотоальбома...
      </div>
    );
  }

  const design = parseDesign(album.design_json);
  const { colors } = design;
  const accentText = getReadableTextColor(colors.accent);
  const isDarkCard = getReadableTextColor(colors.card) === '#ffffff';

  const cardStyle = {
    backgroundColor: colors.card,
    color: colors.text,
    borderColor: isDarkCard ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
  };

  const inputStyle = {
    backgroundColor: isDarkCard ? 'rgba(15,23,42,0.65)' : '#ffffff',
    color: colors.text,
    borderColor: isDarkCard ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)',
  };

  return (
    <div
      className="min-h-screen font-serif pb-16"
      style={{ backgroundColor: colors.bg, color: colors.text }}
    >
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <p className="font-sans text-xs uppercase tracking-[0.2em] opacity-60 mb-2">
            Живой фотоальбом гостей
          </p>
          <h1 className="text-3xl md:text-5xl mb-2">{album.couple_names}</h1>
          <p className="font-sans text-sm opacity-75">📅 {album.event_date}</p>
        </div>

        {/* Форма быстрой загрузки фото с телефона */}
        <div className="p-6 md:p-8 rounded-2xl shadow-sm border font-sans mb-10" style={cardStyle}>
          <h2 className="font-serif text-2xl text-center mb-2">Поделитесь кадрами с праздника</h2>
          <p className="text-xs opacity-75 text-center mb-5">
            Регистрация не нужна — выберите одно или сразу несколько фото из галереи телефона
          </p>

          <div className="max-w-lg mx-auto space-y-3">
            <input
              type="text"
              placeholder="Ваше имя (необязательно)"
              value={uploaderName}
              onChange={(e) => setUploaderName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none"
              style={inputStyle}
            />
            <input
              type="text"
              placeholder="Короткая подпись к фото (необязательно)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none"
              style={inputStyle}
            />

            <label
              className="block w-full text-center py-3.5 px-6 rounded-xl font-medium text-sm cursor-pointer transition hover:opacity-90"
              style={{ backgroundColor: colors.accent, color: accentText }}
            >
              {uploading
                ? `Загружаем фото (${uploadedCount})...`
                : '📸 Выбрать фото и загрузить в альбом'}
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                onChange={handleFilesSelect}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Сетка фотографий */}
        <div className="flex justify-between items-center mb-4 font-sans">
          <h3 className="font-serif text-2xl">Кадры вечера</h3>
          <span className="text-xs opacity-70">Всего фото: {album.photos.length}</span>
        </div>

        {album.photos.length === 0 ? (
          <div className="p-10 rounded-2xl border text-center font-sans text-sm opacity-75" style={cardStyle}>
            Альбом пока пуст — станьте первым, кто загрузит живое фото со свадьбы!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 font-sans">
            {album.photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="rounded-2xl overflow-hidden border shadow-xs flex flex-col"
                style={cardStyle}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="block w-full overflow-hidden text-left cursor-zoom-in"
                >
                  <img
                    src={photo.image_url}
                    alt={photo.caption || photo.uploader_name || 'Фото со свадьбы'}
                    className="w-full h-64 object-cover hover:scale-105 transition duration-300"
                  />
                </button>
                <div className="p-3.5 text-xs">
                  <p className="font-semibold">{photo.uploader_name || 'Гость свадьбы'}</p>
                  {photo.caption && <p className="opacity-75 mt-1">{photo.caption}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        <AgencyFooter branding={album.agency_branding} colors={colors} />
      </div>

      {/* Полноэкранный просмотрщик с перелистыванием */}
      <PhotoLightbox
        items={album.photos}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}

export default GuestAlbumPage;