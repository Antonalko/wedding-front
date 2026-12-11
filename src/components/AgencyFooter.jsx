function normalizeUrl(url) {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function AgencyFooter({ branding, colors }) {
  if (!branding || (!branding.name && !branding.logo_url)) return null;

  const href = normalizeUrl(branding.website);

  const content = (
    <div
      className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl border transition hover:opacity-85"
      style={{
        backgroundColor: colors?.card || '#ffffff',
        borderColor: `${colors?.accent || '#292524'}35`,
        color: colors?.text || '#292524',
      }}
    >
      {branding.logo_url && (
        <img
          src={branding.logo_url}
          alt={branding.name || 'Логотип агентства'}
          className="h-8 max-w-[110px] object-contain rounded"
        />
      )}
      <div className="text-left font-sans">
        <span className="block text-[10px] uppercase tracking-widest opacity-60">
          Организация свадьбы
        </span>
        {branding.name && (
          <span className="block text-sm font-semibold leading-tight">
            {branding.name}
          </span>
        )}
      </div>
      {href && <span className="text-xs opacity-50 ml-1">↗</span>}
    </div>
  );

  return (
    <footer className="mt-14 pt-8 pb-4 text-center">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block">
          {content}
        </a>
      ) : (
        content
      )}
    </footer>
  );
}

export default AgencyFooter;