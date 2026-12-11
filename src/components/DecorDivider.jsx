function DecorDivider({ style = 'minimal', color = '#292524' }) {
  if (!style || style === 'none') return null;

  return (
    <div className="my-8 flex items-center justify-center select-none" aria-hidden="true">
      {style === 'minimal' && (
        <div className="flex items-center gap-3 w-full max-w-xs opacity-75">
          <span className="h-px flex-1" style={{ backgroundColor: color }} />
          <span
            className="w-2.5 h-2.5 rotate-45 border"
            style={{ borderColor: color, backgroundColor: `${color}25` }}
          />
          <span className="h-px flex-1" style={{ backgroundColor: color }} />
        </div>
      )}

      {style === 'hearts' && (
        <div className="flex items-center gap-3 w-full max-w-xs opacity-80">
          <span className="h-px flex-1" style={{ backgroundColor: color }} />
          <svg width="28" height="18" viewBox="0 0 28 18" fill="none">
            <path
              d="M9.5 15.5C9.5 15.5 2 10.6 2 5.8C2 3.5 3.8 1.8 6 1.8C7.5 1.8 8.8 2.6 9.5 3.8C10.2 2.6 11.5 1.8 13 1.8C15.2 1.8 17 3.5 17 5.8C17 10.6 9.5 15.5 9.5 15.5Z"
              fill={color}
            />
            <path
              d="M19.5 13.5C19.5 13.5 14 9.8 14 6.3C14 4.6 15.3 3.3 17 3.3C18.1 3.3 19 3.9 19.5 4.8C20 3.9 20.9 3.3 22 3.3C23.7 3.3 25 4.6 25 6.3C25 9.8 19.5 13.5 19.5 13.5Z"
              stroke={color}
              strokeWidth="1.5"
            />
          </svg>
          <span className="h-px flex-1" style={{ backgroundColor: color }} />
        </div>
      )}

      {style === 'botanical' && (
        <div className="flex items-center gap-3 w-full max-w-sm opacity-80">
          <span className="h-px flex-1" style={{ backgroundColor: color }} />
          <svg width="44" height="20" viewBox="0 0 44 20" fill="none">
            <path d="M4 10H40" stroke={color} strokeWidth="1.3" strokeLinecap="round" />
            <path
              d="M14 10C14 6 17 3 21 3C21 7 18 10 14 10Z"
              fill={`${color}35`}
              stroke={color}
              strokeWidth="1.2"
            />
            <path
              d="M30 10C30 14 27 17 23 17C23 13 26 10 30 10Z"
              fill={`${color}35`}
              stroke={color}
              strokeWidth="1.2"
            />
            <circle cx="22" cy="10" r="2" fill={color} />
          </svg>
          <span className="h-px flex-1" style={{ backgroundColor: color }} />
        </div>
      )}

      {style === 'classic' && (
        <div className="flex items-center gap-3 w-full max-w-sm opacity-80">
          <span className="h-px flex-1" style={{ backgroundColor: color }} />
          <svg width="56" height="18" viewBox="0 0 56 18" fill="none">
            <path
              d="M4 9C10 3 16 15 22 9C25 6 31 6 34 9C40 15 46 3 52 9"
              stroke={color}
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <circle cx="28" cy="9" r="2.2" fill={color} />
          </svg>
          <span className="h-px flex-1" style={{ backgroundColor: color }} />
        </div>
      )}
    </div>
  );
}

export default DecorDivider;