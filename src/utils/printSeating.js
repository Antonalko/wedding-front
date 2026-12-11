import { parseDesign, getQrCodeUrl } from './themeUtils';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Разворачиваем гостей стола в список имён (с учётом спутников +1)
function expandTableGuests(tableGuests) {
  const names = [];
  tableGuests.forEach((g) => {
    const mainName = `${g.first_name || ''} ${g.last_name || ''}`.trim();
    if (mainName) {
      names.push({
        fullName: mainName,
        firstName: (g.first_name || '').trim() || mainName,
        lastName: (g.last_name || '').trim(),
      });
    }
    if (g.plus_one) {
      const plusName = (g.plus_one_name || '').trim();
      if (plusName) {
        const parts = plusName.split(/\s+/);
        names.push({
          fullName: plusName,
          firstName: parts[0],
          lastName: parts.slice(1).join(' '),
        });
      } else {
        names.push({
          fullName: `Спутник(ца) — ${mainName}`,
          firstName: 'Гость',
          lastName: `(+1 к ${mainName})`,
        });
      }
    }
  });
  return names;
}

// Векторный декор, автоматически перекрашиваемый под цвет accent и стиль decorStyle
// (позже сюда можно подставить готовые SVG-элементы из Figma)
function getOrnamentSvg(decorStyle, accent, variant = 'horizontal') {
  if (!decorStyle || decorStyle === 'none') return '';

  if (variant === 'corner') {
    if (decorStyle === 'hearts') {
      return `
        <svg width="110" height="110" viewBox="0 0 110 110" fill="none">
          <path d="M12 68C12 36 36 12 68 12" stroke="${accent}" stroke-width="1.3" opacity="0.65"/>
          <path d="M36 48C36 48 20 38 20 27C20 21.5 24 18 29 18C32.5 18 35 20 36 22.8C37 20 39.5 18 43 18C48 18 52 21.5 52 27C52 38 36 48 36 48Z" fill="${accent}" opacity="0.22" stroke="${accent}" stroke-width="1.3"/>
          <path d="M64 29C64 29 55 23 55 17C55 14 57.5 12 60 12C62 12 63.3 13 64 14.5C64.7 13 66 12 68 12C70.5 12 73 14 73 17C73 23 64 29 64 29Z" fill="${accent}" opacity="0.55"/>
          <circle cx="20" cy="60" r="2.5" fill="${accent}" opacity="0.55"/>
        </svg>
      `;
    }
    if (decorStyle === 'minimal') {
      return `
        <svg width="90" height="90" viewBox="0 0 90 90" fill="none">
          <path d="M10 75V10H75" stroke="${accent}" stroke-width="1.4" opacity="0.75"/>
          <path d="M18 65V18H65" stroke="${accent}" stroke-width="0.8" opacity="0.4"/>
          <rect x="7" y="7" width="7" height="7" transform="rotate(45 10.5 10.5)" fill="${accent}"/>
        </svg>
      `;
    }
    // botanical / classic — изящная веточка с цветами в угол
    return `
      <svg width="130" height="130" viewBox="0 0 130 130" fill="none">
        <path d="M12 108C18 62 54 22 112 14" stroke="${accent}" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
        <ellipse cx="42" cy="42" rx="16" ry="8" transform="rotate(-45 42 42)" fill="${accent}" opacity="0.18" stroke="${accent}" stroke-width="1.1"/>
        <ellipse cx="70" cy="24" rx="13" ry="6" transform="rotate(-18 70 24)" fill="${accent}" opacity="0.24" stroke="${accent}" stroke-width="1.1"/>
        <ellipse cx="24" cy="72" rx="13" ry="6" transform="rotate(-74 24 72)" fill="${accent}" opacity="0.24" stroke="${accent}" stroke-width="1.1"/>
        <circle cx="34" cy="34" r="10" fill="${accent}" opacity="0.16" stroke="${accent}" stroke-width="1.2"/>
        <circle cx="34" cy="34" r="4.5" fill="${accent}" opacity="0.45"/>
        <circle cx="56" cy="48" r="5" fill="${accent}" opacity="0.25"/>
        <circle cx="88" cy="22" r="3" fill="${accent}" opacity="0.6"/>
        <circle cx="18" cy="92" r="3" fill="${accent}" opacity="0.6"/>
      </svg>
    `;
  }

  // Горизонтальная плашка (для верха/низа постера и низа визитки)
  if (decorStyle === 'minimal') {
    return `
      <svg width="260" height="24" viewBox="0 0 260 24" fill="none">
        <line x1="10" y1="12" x2="112" y2="12" stroke="${accent}" stroke-width="1.1" opacity="0.7"/>
        <rect x="125" y="7" width="10" height="10" transform="rotate(45 130 12)" fill="${accent}" opacity="0.25" stroke="${accent}" stroke-width="1.2"/>
        <line x1="148" y1="12" x2="250" y2="12" stroke="${accent}" stroke-width="1.1" opacity="0.7"/>
      </svg>
    `;
  }

  if (decorStyle === 'hearts') {
    return `
      <svg width="260" height="32" viewBox="0 0 260 32" fill="none">
        <line x1="12" y1="16" x2="96" y2="16" stroke="${accent}" stroke-width="1" opacity="0.6"/>
        <path d="M123 25C123 25 110 17 110 10C110 6.5 112.8 4 116 4C118.4 4 120.5 5.4 121.6 7.3C122.7 5.4 124.8 4 127.2 4C130.4 4 133.2 6.5 133.2 10C133.2 17 123 25 123 25Z" fill="${accent}" opacity="0.75"/>
        <path d="M141 22C141 22 132 16.5 132 11.5C132 9 134 7 136.5 7C138.2 7 139.6 8 140.4 9.2C141.2 8 142.6 7 144.3 7C146.8 7 148.8 9 148.8 11.5C148.8 16.5 141 22 141 22Z" fill="${accent}" opacity="0.25" stroke="${accent}" stroke-width="1.2"/>
        <line x1="164" y1="16" x2="248" y2="16" stroke="${accent}" stroke-width="1" opacity="0.6"/>
      </svg>
    `;
  }

  if (decorStyle === 'classic') {
    return `
      <svg width="300" height="34" viewBox="0 0 300 34" fill="none">
        <path d="M18 17C46 5 74 29 104 17C120 11 136 11 150 17C164 23 180 23 196 17C226 5 254 29 282 17" stroke="${accent}" stroke-width="1.3" stroke-linecap="round" opacity="0.75"/>
        <circle cx="150" cy="17" r="4" fill="${accent}"/>
        <circle cx="134" cy="17" r="2" fill="${accent}" opacity="0.5"/>
        <circle cx="166" cy="17" r="2" fill="${accent}" opacity="0.5"/>
      </svg>
    `;
  }

  // botanical — цветочная гирлянда (как на скринах 1 и 3)
  return `
    <svg width="320" height="48" viewBox="0 0 320 48" fill="none">
      <path d="M24 30C78 22 118 22 160 24C202 22 242 22 296 30" stroke="${accent}" stroke-width="1.2" stroke-linecap="round" opacity="0.7"/>
      <ellipse cx="86" cy="24" rx="16" ry="6" transform="rotate(-14 86 24)" fill="${accent}" opacity="0.22" stroke="${accent}" stroke-width="1"/>
      <ellipse cx="114" cy="30" rx="14" ry="5" transform="rotate(16 114 30)" fill="${accent}" opacity="0.16" stroke="${accent}" stroke-width="1"/>
      <ellipse cx="234" cy="24" rx="16" ry="6" transform="rotate(14 234 24)" fill="${accent}" opacity="0.22" stroke="${accent}" stroke-width="1"/>
      <ellipse cx="206" cy="30" rx="14" ry="5" transform="rotate(-16 206 30)" fill="${accent}" opacity="0.16" stroke="${accent}" stroke-width="1"/>
      <circle cx="160" cy="24" r="13" fill="${accent}" opacity="0.18" stroke="${accent}" stroke-width="1.2"/>
      <circle cx="160" cy="24" r="6" fill="${accent}" opacity="0.45"/>
      <circle cx="138" cy="22" r="8" fill="${accent}" opacity="0.25" stroke="${accent}" stroke-width="1"/>
      <circle cx="182" cy="22" r="8" fill="${accent}" opacity="0.25" stroke="${accent}" stroke-width="1"/>
      <circle cx="58" cy="28" r="3" fill="${accent}" opacity="0.5"/>
      <circle cx="262" cy="28" r="3" fill="${accent}" opacity="0.5"/>
    </svg>
  `;
}

// Общая обёртка HTML с загрузкой кириллических свадебных шрифтов и печатью после загрузки шрифтов
function openPrintDocument(title, styles, bodyHtml) {
  const html = `
    <!doctype html>
    <html lang="ru">
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(title)}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Marck+Script&display=swap" rel="stylesheet">
      <style>
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        ${styles}
      </style>
    </head>
    <body>
      ${bodyHtml}
      <script>
        function waitImages() {
          const imgs = Array.from(document.images || []);
          return Promise.all(
            imgs.map((img) =>
              img.complete
                ? Promise.resolve()
                : new Promise((res) => {
                    img.onload = res;
                    img.onerror = res;
                    setTimeout(res, 2000);
                  })
            )
          );
        }
        function triggerPrint() {
          waitImages().then(() => setTimeout(() => window.print(), 250));
        }
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(triggerPrint).catch(triggerPrint);
        } else {
          window.onload = triggerPrint;
        }
      </script>
    </body>
    </html>
  `;

  const win = window.open('', '_blank');
  if (!win) {
    alert('Разрешите всплывающие окна в браузере, чтобы открыть PDF для печати.');
    return;
  }
  win.document.write(html);
  win.document.close();
}

// ============================================================================
// 1. ОБЩИЙ ЛИСТ С РАССАДКОЙ (ПОСТЕР / ВЕЛКОМ-ДОСКА, как на скрине №1)
// ============================================================================
export function printSeatingBoardPdf(wedding, tables, guests, customDesign = null) {
  if (!tables || tables.length === 0) {
    alert('Сначала создайте хотя бы один стол во вкладке «Рассадка».');
    return;
  }

  const design = customDesign || parseDesign(wedding.design_json);
  const { colors, decorStyle } = design;
  const activeGuests = guests.filter((g) => g.rsvp_status !== 'declined');

  const colsCount = tables.length <= 2 ? tables.length : tables.length <= 4 ? 2 : 3;
  const topOrnament = getOrnamentSvg(decorStyle, colors.accent, 'horizontal');

  const tablesHtml = tables
    .map((table) => {
      const seated = activeGuests.filter((g) => g.table_id === table.id);
      const people = expandTableGuests(seated);

      const listHtml =
        people.length > 0
          ? people.map((p) => `<li class="guest-item">${escapeHtml(p.fullName)}</li>`).join('')
          : `<li class="guest-empty">Свободные места</li>`;

      return `
        <div class="table-col">
          <h2 class="table-title">${escapeHtml(table.name)}</h2>
          <ul class="guest-list">${listHtml}</ul>
        </div>
      `;
    })
    .join('');

  const styles = `
    @page { size: A4 portrait; margin: 0; }
    body {
      margin: 0;
      background: ${colors.bg};
      color: ${colors.text};
      font-family: "Cormorant Garamond", Georgia, serif;
      min-height: 297mm;
      display: flex;
      justify-content: center;
    }
    .poster {
      width: 210mm;
      min-height: 297mm;
      background: ${colors.card};
      padding: 14mm 14mm 16mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
    }
    .frame {
      flex: 1;
      border: 1.2px solid ${colors.accent}66;
      outline: 0.6px solid ${colors.accent}33;
      outline-offset: -5px;
      padding: 10mm 10mm 12mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .ornament {
      display: flex;
      justify-content: center;
      margin: 2mm 0;
    }
    .header {
      text-align: center;
      margin-bottom: 8mm;
    }
    .title {
      font-family: "Marck Script", "Cormorant Garamond", cursive;
      font-size: 40pt;
      line-height: 1.05;
      margin: 2mm 0 2mm;
      color: ${colors.text};
      font-weight: 400;
    }
    .subtitle {
      font-size: 12pt;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: ${colors.accent};
      margin: 0;
    }
    .tables-grid {
      display: grid;
      grid-template-columns: repeat(${colsCount}, 1fr);
      gap: 9mm 6mm;
      align-items: start;
      margin: auto 0;
    }
    .table-col {
      text-align: center;
      page-break-inside: avoid;
    }
    .table-title {
      font-family: "Marck Script", "Cormorant Garamond", cursive;
      font-size: 22pt;
      font-weight: 400;
      margin: 0 0 3mm;
      color: ${colors.accent};
      border-bottom: 0.8px solid ${colors.accent}35;
      padding-bottom: 1.5mm;
    }
    .guest-list {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .guest-item {
      font-size: 11.5pt;
      line-height: 1.45;
      color: ${colors.text};
    }
    .guest-empty {
      font-size: 10pt;
      font-style: italic;
      opacity: 0.5;
    }
    .footer-note {
      text-align: center;
      font-size: 10pt;
      opacity: 0.65;
      margin-top: 6mm;
    }
  `;

  const bodyHtml = `
    <div class="poster">
      <div class="frame">
        <div>
          ${topOrnament ? `<div class="ornament">${topOrnament}</div>` : ''}
          <div class="header">
            <h1 class="title">План рассадки гостей</h1>
            <p class="subtitle">${escapeHtml(wedding.couple_names)} • ${escapeHtml(wedding.event_date)}</p>
          </div>
        </div>

        <div class="tables-grid">
          ${tablesHtml}
        </div>

        <div>
          <div class="footer-note">Желаем вам прекрасного вечера!</div>
          ${topOrnament ? `<div class="ornament" style="transform: rotate(180deg);">${topOrnament}</div>` : ''}
        </div>
      </div>
    </div>
  `;

  openPrintDocument(`План рассадки — ${wedding.couple_names}`, styles, bodyHtml);
}

// ============================================================================
// 2. ЛИСТ НА КАЖДЫЙ СТОЛ (КАРТОЧКА В РАМКЕ НА СТОЛ, как на скрине №2)
// ============================================================================
export function printTableCardsPdf(wedding, tables, guests, customDesign = null) {
  if (!tables || tables.length === 0) {
    alert('Сначала создайте хотя бы один стол во вкладке «Рассадка».');
    return;
  }

  const design = customDesign || parseDesign(wedding.design_json);
  const { colors, decorStyle } = design;
  const activeGuests = guests.filter((g) => g.rsvp_status !== 'declined');
  const cornerSvg = getOrnamentSvg(decorStyle, colors.accent, 'corner');
  const albumUrl = `${window.location.origin}/album/${wedding.id}`;
  const qrSrc = getQrCodeUrl(albumUrl, 160);

  const pagesHtml = tables
    .map((table) => {
      const seated = activeGuests.filter((g) => g.table_id === table.id);
      const people = expandTableGuests(seated);

      const listHtml =
        people.length > 0
          ? people.map((p) => `<li class="guest-name">${escapeHtml(p.fullName)}</li>`).join('')
          : `<li class="guest-empty">За этим столом пока нет гостей</li>`;

      return `
        <section class="page">
          <div class="card">
            <!-- Геометрическая двойная рамка под углом, как на референсе -->
            <svg class="geo-frame" viewBox="0 0 400 560" preserveAspectRatio="none" fill="none">
              <polygon points="65,28 340,42 378,240 330,520 58,505 22,290" stroke="${colors.accent}" stroke-width="1.3" opacity="0.55"/>
              <polygon points="82,40 355,66 368,285 312,532 45,492 34,245" stroke="${colors.accent}" stroke-width="0.9" opacity="0.32"/>
            </svg>

            ${cornerSvg ? `<div class="corner corner-tl">${cornerSvg}</div>` : ''}
            ${cornerSvg ? `<div class="corner corner-br">${cornerSvg}</div>` : ''}

            <div class="content">
              <div class="couple-small">${escapeHtml(wedding.couple_names)}</div>
              <h1 class="table-title">${escapeHtml(table.name)}</h1>
              <ul class="guests-list">${listHtml}</ul>

              <div class="qr-box">
                <img src="${qrSrc}" alt="QR фотоальбома" class="qr-img" />
                <div class="qr-text">
                  <strong>Общий фотоальбом</strong>
                  <span>Отсканируйте и делитесь живыми кадрами вечера</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      `;
    })
    .join('');

  const styles = `
    @page { size: A4 portrait; margin: 0; }
    body {
      margin: 0;
      background: ${colors.bg};
      color: ${colors.text};
      font-family: "Cormorant Garamond", Georgia, serif;
    }
    .page {
      width: 210mm;
      height: 297mm;
      display: flex;
      align-items: center;
      justify-content: center;
      page-break-after: always;
      background: ${colors.bg};
      padding: 16mm;
    }
    .page:last-child {
      page-break-after: auto;
    }
    .card {
      width: 155mm;
      height: 225mm;
      background: ${colors.card};
      border: 1px dashed ${colors.accent}40;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 20mm 16mm;
    }
    .geo-frame {
      position: absolute;
      inset: 6mm;
      width: calc(100% - 12mm);
      height: calc(100% - 12mm);
      pointer-events: none;
    }
    .corner {
      position: absolute;
      pointer-events: none;
    }
    .corner-tl {
      top: 4mm;
      left: 4mm;
    }
    .corner-br {
      bottom: 4mm;
      right: 4mm;
      transform: rotate(180deg);
    }
    .content {
      position: relative;
      z-index: 2;
      text-align: center;
      width: 100%;
    }
    .couple-small {
      font-size: 10pt;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      opacity: 0.6;
      margin-bottom: 4mm;
    }
    .table-title {
      font-family: "Marck Script", "Cormorant Garamond", cursive;
      font-size: 38pt;
      font-weight: 400;
      color: ${colors.accent};
      margin: 0 0 8mm;
      line-height: 1.1;
    }
    .guests-list {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .guest-name {
      font-size: 17pt;
      line-height: 1.65;
      color: ${colors.text};
      font-weight: 400;
    }
    .guest-empty {
      font-size: 13pt;
      font-style: italic;
      opacity: 0.55;
    }
  .qr-box {
      margin: 7mm auto 0;
      display: inline-flex;
      align-items: center;
      gap: 3.5mm;
      padding: 2.5mm 4mm;
      border: 0.8px solid ${colors.accent}45;
      border-radius: 8px;
      background: ${colors.card};
      text-align: left;
    }
    .qr-img {
      width: 18mm;
      height: 18mm;
      border-radius: 4px;
      background: #ffffff;
      padding: 1mm;
    }
    .qr-text {
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      max-width: 44mm;
    }
    .qr-text strong {
      display: block;
      font-size: 8.5pt;
      color: ${colors.accent};
      margin-bottom: 1mm;
    }
    .qr-text span {
      display: block;
      font-size: 7.2pt;
      line-height: 1.25;
      opacity: 0.75;
    }`;

  openPrintDocument(`Карточки столов — ${wedding.couple_names}`, styles, pagesHtml);
}

// ============================================================================
// 3. ИНДИВИДУАЛЬНАЯ ВИЗИТКА-ДОМИК ДЛЯ КАЖДОГО ГОСТЯ (как на скрине №3)
// ============================================================================
export function printGuestPlaceCardsPdf(wedding, tables, guests, customDesign = null) {
  const design = customDesign || parseDesign(wedding.design_json);
  const { colors, decorStyle } = design;
  const tablesMap = Object.fromEntries(tables.map((t) => [t.id, t.name]));
  const activeGuests = guests.filter((g) => g.rsvp_status !== 'declined');

  const cards = [];
  activeGuests.forEach((g) => {
    const tableLabel = g.table_id ? tablesMap[g.table_id] || '' : '';
    const people = expandTableGuests([g]);
    people.forEach((p) => {
      cards.push({
        firstName: p.firstName,
        lastName: p.lastName,
        tableLabel,
      });
    });
  });

  if (cards.length === 0) {
    alert('Нет активных гостей для печати именных визиток.');
    return;
  }

  const bottomOrnament = getOrnamentSvg(decorStyle, colors.accent, 'horizontal');

  const cardsHtml = cards
    .map(
      (c) => `
      <div class="tent-card">
        <!-- Задняя сторона (перевёрнута на 180°, чтобы после сгиба читалась ровно) -->
        <div class="face face-back">
          <div class="back-couple">${escapeHtml(wedding.couple_names)}</div>
          <div class="back-date">${escapeHtml(wedding.event_date)}</div>
          ${c.tableLabel ? `<div class="back-table">${escapeHtml(c.tableLabel)}</div>` : ''}
        </div>

        <div class="fold-line"><span>линия сгиба</span></div>

        <!-- Лицевая сторона с крупным именем и нижним декором -->
        <div class="face face-front">
          <span class="side-line side-left"></span>
          <span class="side-line side-right"></span>

          <div class="name-wrap">
            <div class="guest-first">${escapeHtml(c.firstName)}</div>
            ${c.lastName ? `<div class="guest-last">${escapeHtml(c.lastName)}</div>` : ''}
          </div>

          ${bottomOrnament ? `<div class="bottom-ornament">${bottomOrnament}</div>` : ''}
        </div>
      </div>
    `
    )
    .join('');

  const styles = `
    @page { size: A4 portrait; margin: 10mm; }
    body {
      margin: 0;
      background: ${colors.bg};
      color: ${colors.text};
      font-family: "Cormorant Garamond", Georgia, serif;
    }
    .hint {
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 10pt;
      text-align: center;
      opacity: 0.7;
      margin-bottom: 6mm;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 7mm;
    }
    .tent-card {
      background: ${colors.card};
      border: 1px dashed ${colors.accent}70;
      height: 118mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-inside: avoid;
      overflow: hidden;
      position: relative;
    }
    .face {
      height: 50%;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 4mm 8mm;
      text-align: center;
    }
    .face-back {
      transform: rotate(180deg);
      opacity: 0.8;
    }
    .back-couple {
      font-family: "Marck Script", cursive;
      font-size: 17pt;
      color: ${colors.accent};
    }
    .back-date {
      font-size: 9pt;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      margin-top: 1.5mm;
    }
    .back-table {
      margin-top: 3mm;
      font-family: sans-serif;
      font-size: 8.5pt;
      padding: 1mm 3.5mm;
      border-radius: 999px;
      border: 0.8px solid ${colors.accent}60;
      color: ${colors.accent};
    }
    .fold-line {
      border-top: 0.8px dotted ${colors.accent}66;
      text-align: center;
      line-height: 0;
      z-index: 3;
    }
    .fold-line span {
      background: ${colors.card};
      padding: 0 4px;
      font-family: sans-serif;
      font-size: 6.5pt;
      color: ${colors.accent};
      opacity: 0.65;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .face-front {
      justify-content: space-between;
      padding-top: 7mm;
      padding-bottom: 2mm;
    }
    .side-line {
      position: absolute;
      top: 4mm;
      bottom: 4mm;
      width: 1px;
      background: linear-gradient(to bottom, transparent, ${colors.accent}55, transparent);
    }
    .side-left { left: 5mm; }
    .side-right { right: 5mm; }
    .name-wrap {
      margin: auto 0;
    }
    .guest-first {
      font-family: "Marck Script", "Cormorant Garamond", cursive;
      font-size: 30pt;
      line-height: 1.05;
      color: ${colors.accent};
    }
    .guest-last {
      font-size: 11.5pt;
      letter-spacing: 0.08em;
      color: ${colors.text};
      opacity: 0.8;
      margin-top: 1mm;
    }
    .bottom-ornament {
      width: 100%;
      display: flex;
      justify-content: center;
      transform: scale(0.75);
      transform-origin: bottom center;
    }
    @media print {
      .hint { display: none; }
    }
  `;

  const bodyHtml = `
    <div class="hint">Вырежьте карточки по пунктирной рамке и согните пополам по центральной линии (в окне печати включите «Фоновая графика»)</div>
    <div class="grid">${cardsHtml}</div>
  `;

  openPrintDocument(`Именные визитки — ${wedding.couple_names}`, styles, bodyHtml);
}