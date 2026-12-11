import { Link } from 'react-router-dom';

// Заполните реальными данными перед публикацией сайта
const OPERATOR = {
  serviceName: 'WeddingSaaS',
  legalName: '[Укажите ФИО самозанятого / ИП / ООО]',
  inn: '[Укажите ИНН]',
  email: 'support@example.com',
  domain: typeof window !== 'undefined' ? window.location.origin : 'https://example.com',
  updatedAt: '09.12.2026',
};

function LegalPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy';

  return (
    <div className="min-h-screen bg-stone-50 text-slate-800 py-8 sm:py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-stone-200 shadow-xs p-5 sm:p-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200">
          <Link to="/" className="text-sm font-medium text-blue-600 hover:underline">
            ← На главную
          </Link>
          <div className="flex gap-3 text-xs">
            <Link
              to="/privacy"
              className={isPrivacy ? 'font-bold text-stone-900 underline' : 'text-stone-500 hover:text-stone-800'}
            >
              Политика конфиденциальности
            </Link>
            <Link
              to="/terms"
              className={!isPrivacy ? 'font-bold text-stone-900 underline' : 'text-stone-500 hover:text-stone-800'}
            >
              Пользовательское соглашение
            </Link>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <strong>Шаблон документа:</strong> перед открытием сервиса для реальных пользователей замените данные в блоке <code>OPERATOR</code> в файле <code>src/pages/LegalPage.jsx</code> на свои реквизиты и подайте уведомление оператора ПДн в Роскомнадзор.
        </div>

        {isPrivacy ? (
          <article className="space-y-4 text-sm leading-relaxed text-slate-700">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
              Политика в отношении обработки персональных данных
            </h1>
            <p className="text-xs text-slate-400">
              Редакция от {OPERATOR.updatedAt} • Сервис {OPERATOR.serviceName} ({OPERATOR.domain})
            </p>

            <h2 className="text-base font-bold text-slate-900 pt-2">1. Общие положения</h2>
            <p>
              Настоящая Политика составлена в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных» и определяет порядок обработки и меры по обеспечению безопасности персональных данных, предпринимаемые оператором {OPERATOR.legalName} (ИНН {OPERATOR.inn}, контактный email: {OPERATOR.email}).
            </p>

            <h2 className="text-base font-bold text-slate-900 pt-2">2. Какие данные мы обрабатываем</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Данные пользователей (молодожёнов и агентств): адрес электронной почты, зашифрованный пароль, название и контакты свадебного агентства, параметры мероприятия.</li>
              <li>Данные гостей, передаваемые при заполнении RSVP и использовании сервисов свадьбы: фамилия, имя, телефон, email, никнеймы в мессенджерах, сведения о присутствии, трансфере, предпочтениях по меню и напиткам, пожелания, музыкальные заявки и загруженные фотографии.</li>
              <li>Данные партнёров из формы заявки: название компании, город, ссылка на сайт и контакт для связи.</li>
              <li>Технические данные: IP-адрес, данные файлов cookie и локального хранилища браузера, необходимые для авторизации и работы интерфейса.</li>
            </ul>

            <h2 className="text-base font-bold text-slate-900 pt-2">3. Цели обработки</h2>
            <p>
              Персональные данные обрабатываются исключительно для предоставления функционала сервиса {OPERATOR.serviceName}: создания свадебных приглашений, сбора ответов гостей (RSVP), формирования плана рассадки, работы вишлиста и фотоальбома, модерации заявок партнёров и обратной связи с пользователями.
            </p>

            <h2 className="text-base font-bold text-slate-900 pt-2">4. Хранение, защита и передача данных</h2>
            <p>
              Базы данных с персональными данными граждан РФ хранятся на серверах, расположенных на территории Российской Федерации. Оператор не передаёт персональные данные третьим лицам, за исключением случаев, предусмотренных законодательством РФ, а также отображения данных гостей организаторам конкретной свадьбы в их личном кабинете.
            </p>

            <h2 className="text-base font-bold text-slate-900 pt-2">5. Сроки обработки и отзыв согласия</h2>
            <p>
              Данные обрабатываются до достижения целей обработки или до отзыва согласия субъектом персональных данных. Пользователь или гость вправе запросить уточнение, блокирование или удаление своих персональных данных, направив обращение на электронную почту <strong>{OPERATOR.email}</strong>.
            </p>
          </article>
        ) : (
          <article className="space-y-4 text-sm leading-relaxed text-slate-700">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
              Пользовательское соглашение
            </h1>
            <p className="text-xs text-slate-400">
              Редакция от {OPERATOR.updatedAt} • Сервис {OPERATOR.serviceName} ({OPERATOR.domain})
            </p>

            <h2 className="text-base font-bold text-slate-900 pt-2">1. Предмет соглашения</h2>
            <p>
              Администрация сервиса {OPERATOR.serviceName} ({OPERATOR.legalName}, ИНН {OPERATOR.inn}) предоставляет пользователям доступ к веб-платформе для создания электронных свадебных приглашений, управления списком гостей, рассадкой, вишлистом и фотоальбомом.
            </p>

            <h2 className="text-base font-bold text-slate-900 pt-2">2. Права и обязанности пользователя</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Пользователь несёт ответственность за сохранность своих учётных данных и достоверность размещаемой информации.</li>
              <li>При добавлении в личный кабинет данных третьих лиц (гостей свадьбы) пользователь подтверждает наличие законных оснований и согласия на их использование для организации личного мероприятия.</li>
              <li>Запрещается загружать материалы, нарушающие законодательство РФ или права третьих лиц.</li>
            </ul>

            <h2 className="text-base font-bold text-slate-900 pt-2">3. Вишлист и переводы</h2>
            <p>
              Сервис предоставляет информационный инструмент для учёта пожеланий по подаркам. Денежные переводы между гостями и молодожёнами (в том числе по реквизитам СБП) осуществляются напрямую через банковские сервисы сторонних организаций; администрация сервиса не является стороной расчётов.
            </p>

            <h2 className="text-base font-bold text-slate-900 pt-2">4. Контакты и урегулирование споров</h2>
            <p>
              По всем вопросам работы сервиса, удаления контента и персональных данных обращайтесь по адресу <strong>{OPERATOR.email}</strong>.
            </p>
          </article>
        )}
      </div>
    </div>
  );
}

export default LegalPage;