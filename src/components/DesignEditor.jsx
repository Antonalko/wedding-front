import {
  PALETTE_PRESETS,
  DECOR_STYLES,
  getReadableTextColor,
  isLowContrast,
} from '../utils/themeUtils';

function DesignEditor({ design, onChange }) {
  const { colors, decorStyle, stickyTimer, floatingRsvp, blocks } = design;

  const updateColors = (patch, paletteId = 'custom') => {
    onChange({
      ...design,
      paletteId,
      colors: { ...colors, ...patch },
    });
  };

  const selectPreset = (preset) => {
    onChange({
      ...design,
      paletteId: preset.id,
      colors: { ...preset.colors },
    });
  };

  const toggleBlock = (blockId) => {
    onChange({
      ...design,
      blocks: blocks.map((b) => (b.id === blockId ? { ...b, visible: !b.visible } : b)),
    });
  };

  const moveBlock = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const copy = [...blocks];
    [copy[index], copy[targetIndex]] = [copy[targetIndex], copy[index]];
    onChange({ ...design, blocks: copy });
  };

  const lowTextContrast = isLowContrast(colors.text, colors.card);
  const accentTextColor = getReadableTextColor(colors.accent);

  return (
    <div className="bg-slate-50 p-5 rounded-xl border border-slate-200/80 space-y-6">
      <div>
        <h3 className="text-sm font-bold text-slate-800 mb-1">
          🎨 Дизайн, палитра и структура приглашения
        </h3>
        <p className="text-xs text-slate-500">
          Выберите готовую тему или настройте свои цвета — декоративные плашки и кнопки подстроятся автоматически.
        </p>
      </div>

      {/* 1. Готовые палитры */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700">Готовые цветовые палитры</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {PALETTE_PRESETS.map((preset) => {
            const isSelected = design.paletteId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset)}
                className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white hover:bg-slate-100/70'
                }`}
              >
                <span className="text-xs font-medium text-slate-800">{preset.name}</span>
                <div className="flex -space-x-1">
                  {[preset.colors.bg, preset.colors.card, preset.colors.accent].map((c, idx) => (
                    <span
                      key={idx}
                      className="w-4 h-4 rounded-full border border-slate-300"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Самостоятельный выбор цветов + проверка контрастности */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-700">Тонкая настройка цветов</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'bg', label: 'Фон страницы' },
            { key: 'card', label: 'Фон карточек' },
            { key: 'text', label: 'Основной текст' },
            { key: 'accent', label: 'Акцент / Кнопки' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200 cursor-pointer"
            >
              <input
                type="color"
                value={colors[item.key]}
                onChange={(e) => updateColors({ [item.key]: e.target.value })}
                className="w-7 h-7 cursor-pointer border-0 bg-transparent shrink-0"
              />
              <span className="text-xs text-slate-700 leading-tight">{item.label}</span>
            </label>
          ))}
        </div>

        {/* Мини-предпросмотр контрастности */}
        <div
          className="p-4 rounded-xl border transition-colors"
          style={{ backgroundColor: colors.bg, borderColor: `${colors.accent}40` }}
        >
          <div
            className="p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-xs"
            style={{ backgroundColor: colors.card, color: colors.text }}
          >
            <div>
              <p className="text-sm font-serif font-bold">Предпросмотр читаемости</p>
              <p className="text-xs opacity-80">Так будут выглядеть текст и кнопки на странице гостя</p>
            </div>
            <span
              className="px-4 py-1.5 rounded-lg text-xs font-medium"
              style={{ backgroundColor: colors.accent, color: accentTextColor }}
            >
              Кнопка действия
            </span>
          </div>
        </div>

        {lowTextContrast && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <span>⚠️ Низкий контраст между цветом текста и фоном карточек — гостям может быть трудно читать.</span>
            <button
              type="button"
              onClick={() => updateColors({ text: getReadableTextColor(colors.card) })}
              className="px-3 py-1 rounded-md bg-amber-600 text-white font-medium hover:bg-amber-700 shrink-0"
            >
              Подобрать контрастный текст
            </button>
          </div>
        )}
      </div>

      {/* 3. Декоративные плашки */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          Декоративные плашки и разделители (подстраиваются под палитру)
        </label>
        <div className="flex flex-wrap gap-2">
          {DECOR_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => onChange({ ...design, decorStyle: style.id })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                decorStyle === style.id
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {style.name}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Закреплённый таймер и всплывающее окно RSVP */}
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(stickyTimer)}
            onChange={(e) => onChange({ ...design, stickyTimer: e.target.checked })}
            className="w-4 h-4 accent-blue-600"
          />
          <span className="text-xs font-medium text-slate-700">
            ⏱️ Закрепить таймер отсчёта сверху экрана
          </span>
        </label>
        <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(floatingRsvp)}
            onChange={(e) => onChange({ ...design, floatingRsvp: e.target.checked })}
            className="w-4 h-4 accent-blue-600"
          />
          <span className="text-xs font-medium text-slate-700">
            💬 Всплывающее окно «Придёте ли вы?» для гостей
          </span>
        </label>
      </div>

      {/* 5. Видимость и порядок блоков */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          Показываемые блоки и их очерёдность на странице приглашения
        </label>
        <div className="space-y-1.5">
          {blocks.map((block, idx) => (
            <div
              key={block.id}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                block.visible
                  ? 'bg-white border-slate-200 text-slate-800'
                  : 'bg-slate-100/70 border-slate-200/60 text-slate-400'
              }`}
            >
              <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                <input
                  type="checkbox"
                  checked={block.visible}
                  onChange={() => toggleBlock(block.id)}
                  className="w-4 h-4 accent-blue-600"
                />
                <span className="font-medium">{block.label}</span>
              </label>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveBlock(idx, -1)}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30"
                  title="Поднять выше"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx === blocks.length - 1}
                  onClick={() => moveBlock(idx, 1)}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30"
                  title="Опустить ниже"
                >
                  ↓
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default DesignEditor;