function ConsentCheckbox({ checked, onChange, textColor }) {
  return (
    <label
      className="flex items-start gap-2.5 text-left text-xs leading-relaxed cursor-pointer select-none"
      style={textColor ? { color: textColor } : undefined}
    >
      <input
        type="checkbox"
        required
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-4 h-4 shrink-0 accent-stone-900 cursor-pointer"
      />
      <span className="opacity-85">
        Я даю согласие на обработку персональных данных в соответствии с{' '}
        <a
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-medium hover:opacity-75"
        >
          Политикой конфиденциальности
        </a>{' '}
        и принимаю{' '}
        <a
          href="/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-medium hover:opacity-75"
        >
          Пользовательское соглашение
        </a>
        .
      </span>
    </label>
  );
}

export default ConsentCheckbox;