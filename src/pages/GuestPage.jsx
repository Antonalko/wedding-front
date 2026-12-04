function GuestPage() {
  const wedding = {
    groom: "Александр",
    bride: "Елена",
    date: "14 сентября 2027",
    location: "Загородный клуб 'Лесная сказка'"
  };

  return (
    <div className="min-h-screen bg-stone-50 font-sans text-stone-800">
      {/* Обложка / Hero секция */}
      <header className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <h1 className="text-5xl md:text-7xl font-serif text-stone-700 mb-4 tracking-wide">
          {wedding.bride} & {wedding.groom}
        </h1>
        <p className="text-xl md:text-2xl font-light text-stone-500 mb-8">
          {wedding.date}
        </p>
        <p className="text-lg text-stone-400 max-w-md mx-auto">
          Мы приглашаем вас разделить с нами этот важный день в локации: {wedding.location}.
        </p>
      </header>

      {/* Блок действий */}
      <main className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-100 text-center flex flex-col justify-between">
          <div>
            <h2 className="text-2xl font-serif mb-4">Присутствие</h2>
            <p className="text-stone-500 mb-6">Пожалуйста, подтвердите, сможете ли вы прийти, чтобы мы могли всё спланировать.</p>
          </div>
          <button className="bg-stone-800 text-white px-6 py-3 rounded-full hover:bg-stone-700 transition w-full font-medium">
            Подтвердить (RSVP)
          </button>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-sm border border-stone-100 text-center flex flex-col justify-between">
          <div>
            <h2 className="text-2xl font-serif mb-4">Список подарков</h2>
            <p className="text-stone-500 mb-6">Мы составили вишлист, чтобы вам было проще с выбором, а нам — не получить три одинаковых тостера.</p>
          </div>
          <button className="bg-stone-100 text-stone-800 px-6 py-3 rounded-full hover:bg-stone-200 transition w-full font-medium">
            Открыть вишлист
          </button>
        </div>
      </main>
    </div>
  );
}

export default GuestPage;