import { useState } from 'react';
import { RUSSIA_REGIONS } from '../data/russiaRegions';

function RussiaRegionsMap({ regions = [], totalWeddings = 0 }) {
  const [selectedRegion, setSelectedRegion] = useState(null);

  const countsMap = Object.fromEntries(regions.map((r) => [r.region, r.count]));
  const maxCount = Math.max(...regions.map((r) => r.count), 1);

  const points = RUSSIA_REGIONS.map((reg) => ({
    ...reg,
    count: countsMap[reg.name] || 0,
  }));

  const activeRegions = points
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 md:p-8">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-400 mb-1">География сервиса</p>
          <h2 className="text-2xl md:text-3xl font-serif text-stone-900">
            Молодожёны по регионам России
          </h2>
        </div>
        <div className="text-sm text-stone-600 bg-stone-100 px-4 py-2 rounded-xl">
          Всего создано свадеб: <strong className="text-stone-900">{totalWeddings}</strong>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 items-center">
        {/* Интерактивная карта */}
        <div className="lg:col-span-2 relative bg-slate-900 rounded-2xl p-4 overflow-hidden min-h-[280px] flex items-center justify-center">
          <svg
            viewBox="0 0 100 90"
            className="w-full h-auto max-h-[340px] select-none"
            aria-label="Карта скопления молодожёнов по регионам"
          >
            {/* Стилизованный контур территории России */}
            <path
              d="M8,44 L13,42 L15,48 L9,49 Z M17,37 L24,30 L33,27 L44,24 L57,20 L71,19 L84,22 L95,28 L92,38 L89,50 L91,66 L89,78 L84,74 L81,64 L74,68 L66,65 L57,64 L48,62 L39,63 L31,64 L23,71 L17,76 L15,69 L19,60 L18,48 Z"
              fill="#1e293b"
              stroke="#334155"
              strokeWidth="0.6"
              strokeLinejoin="round"
            />

            {/* Сетка координат */}
            <line x1="0" y1="30" x2="100" y2="30" stroke="#334155" strokeWidth="0.2" strokeDasharray="1 1" />
            <line x1="0" y1="60" x2="100" y2="60" stroke="#334155" strokeWidth="0.2" strokeDasharray="1 1" />
            <line x1="33" y1="0" x2="33" y2="90" stroke="#334155" strokeWidth="0.2" strokeDasharray="1 1" />
            <line x1="66" y1="0" x2="66" y2="90" stroke="#334155" strokeWidth="0.2" strokeDasharray="1 1" />

            {/* Точки регионов */}
            {points.map((pt) => {
              const hasWeddings = pt.count > 0;
              const isSelected = selectedRegion === pt.name;
              const radius = hasWeddings ? 1.8 + (pt.count / maxCount) * 2.8 : 0.9;

              return (
                <g
                  key={pt.name}
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedRegion(pt.name)}
                  onClick={() => setSelectedRegion(pt.name)}
                >
                  {hasWeddings && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={radius * 1.9}
                      fill="#f59e0b"
                      opacity={isSelected ? '0.45' : '0.22'}
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={radius}
                    fill={hasWeddings ? (isSelected ? '#fbbf24' : '#f59e0b') : '#475569'}
                    stroke="#0f172a"
                    strokeWidth="0.4"
                  />
                </g>
              );
            })}
          </svg>

          {/* Всплывающая подсказка выбранного региона */}
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto bg-slate-800/95 border border-slate-700 text-white px-4 py-2.5 rounded-xl text-xs backdrop-blur-xs">
            {selectedRegion ? (
              <span>
                📍 <strong>{selectedRegion}</strong>:{' '}
                <span className="text-amber-400 font-semibold">
                  {countsMap[selectedRegion] || 0} {countsMap[selectedRegion] === 1 ? 'свадьба' : 'свадеб'}
                </span>
              </span>
            ) : (
              <span className="text-slate-300">Наведите или нажмите на точку на карте, чтобы посмотреть статистику региона</span>
            )}
          </div>
        </div>

        {/* Топ регионов списком */}
        <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2">
            Активные регионы
          </p>
          {activeRegions.length === 0 ? (
            <p className="text-xs text-stone-500 bg-stone-50 p-4 rounded-xl border border-stone-200/70">
              Статистика начнёт заполняться сразу после создания первых свадебных кабинетов.
            </p>
          ) : (
            activeRegions.map((reg) => {
              const pct = Math.round((reg.count / maxCount) * 100);
              return (
                <button
                  key={reg.name}
                  type="button"
                  onClick={() => setSelectedRegion(reg.name)}
                  className={`w-full text-left p-3 rounded-xl border transition ${
                    selectedRegion === reg.name
                      ? 'bg-amber-50 border-amber-300'
                      : 'bg-stone-50 border-stone-200/70 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs font-medium text-stone-800 mb-1.5">
                    <span className="truncate pr-2">{reg.name}</span>
                    <span className="font-bold text-amber-700 shrink-0">{reg.count}</span>
                  </div>
                  <div className="w-full bg-stone-200 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default RussiaRegionsMap;