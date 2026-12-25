'use strict';
// UI strings. Trip data is translated in data/*.en.json and data/*.vi.json.
window.I18N = {
 en: {
  edit_hint: 'Edit mode: changes are saved in this browser only.',
  wx: 'Weather', wx_low: 'rain unlikely', wx_mid: 'rain possible', wx_high: 'rain likely', wx_cold: 'warm jacket and hat', wx_mild: 'light jacket',
  link_replace: 'This link replaces your own edits in this browser. Continue?',
  china_note: 'In mainland China, Google Maps links need a VPN — use the Amap button or Copy 中文 for a taxi.',
  name: 'English',
  title: 'Hong Kong & Shenzhen over New Year — day-by-day plan',
  desc: 'A 10-day family route: Hong Kong 24–30 December and Shenzhen 30 December – 2 January. Map, daily plan, cafés with kid-friendly and European food, opening hours, prices and photos.',
  skip: 'Skip to the day plan',
  h1: 'Hong Kong & Shenzhen',
  lead: '24 December – 2 January. Six nights in Hong Kong, three in Shenzhen. Each day covers one area, with cafés nearby where a child will find pizza, pasta or a burger.',
  hk: 'Hong Kong', sz: 'Shenzhen', out: 'Outbound', back: 'Return',
  lang: 'Language',
  days_nav: 'Trip days',
  map_aria: 'Map of Hong Kong and Shenzhen with the route points',
  zfit: 'Show all points of the day',
  cafe: 'Café', hotel: 'Hotel', extra: 'Backup',
  loc_show: 'Show me on the map', loc_hide: 'Hide my location', loc_center: 'Center on me', loc_denied: 'Location access is off. Allow it for this site in the browser settings (iPhone: Settings → Privacy → Location Services → Safari).', loc_err: 'Could not get your location. Try again outdoors or check that location is on.',
  legend_note: 'Dashed line = order of places, not the road. Numbers = order of visits',
  transport_h: 'Trains and the border',
  todo_h: 'To buy and book', todo_sub: 'Ticks are saved in this browser.',
  apps_h: 'Weather, maps, taxis, internet, money',
  extra_h: 'Backup places', extra_sub: 'Places that did not make it into the plan. Turn on “Edit plan” to add any of them to a day.',
  foot1: 'Opening hours and prices were checked on 21.12.2026 in Google Maps and on official websites. Re-check in Google Maps or Dianping before you go. Photos are from Google Maps (visitors’ and owners’ pictures); the source is shown under each gallery. Map © OpenStreetMap contributors.',
  foot2: 'Emergency numbers: Hong Kong — 999; mainland China — 110 (police), 120 (ambulance), 119 (fire).',
  osm: 'OpenStreetMap contributors',
  wd: {Monday:'Mon',Tuesday:'Tue',Wednesday:'Wed',Thursday:'Thu',Friday:'Fri',Saturday:'Sat',Sunday:'Sun'},
  h24: 'open 24 hours', closed: 'closed', christmas: 'Christmas', boxing: 'Boxing Day', newyear: 'New Year’s Day', nye: 'New Year’s Eve', differ: '· hours may differ',
  overview: 'Overview', all_days: 'all days',
  open_today: 'Open that day: ', time: 'Time', up: 'Up', down: 'Down', move: 'Move to day', del: 'Delete', descr: 'Description',
  per_person: 'per person', child: 'For the child: ',
  all_title: 'The whole route', all_sum: 'Hong Kong 24–30 December, Shenzhen 30 December – 2 January. Tap a day to see its plan, cafés and map points.',
  route: 'Day route in Google Maps', done: 'Done', edit: 'Edit plan', add_place: '+ Place', add_note: '+ Note',
  eat: 'Where to eat nearby', rain: 'If it rains:',
  undo: 'Undo', new_note: 'New note', removed: 'Item removed', moved: 'Moved to ',
  k_cafe: 'Café', k_extra: 'Backup', k_place: 'Place',
  add_to: 'Add to ', close: 'Close', search_ph: 'Search: museum, pizza, OCT…', search: 'Search for a place', added: 'Added: ',
  link_h: 'Link to the edited plan', link_p: 'Copy it and send it to the chat. The link opens this plan and saves it in the recipient’s browser.', link: 'Link',
  edited: 'The plan was changed in this browser.', share: 'Share the edited plan', reset: 'Restore the original plan',
  share_title: 'Trip plan: Hong Kong & Shenzhen', copied_link: 'Link copied — send it to the chat',
  reset_q: 'Restore the original plan? Your changes in this browser will be lost.', reset_done: 'Original plan restored',
  photo: 'Photo', hours_h: 'Opening hours (Google Maps)', there: 'What they have', price: 'Price: ', hours: 'Hours: ',
  reviews: 'reviews', in_plan: 'In the plan: ', kids_h: 'For kids', tickets_h: 'Tickets and prices', tips_h: 'Tips', address_h: 'Address',
  site: 'Website', buy: 'Buy ticket', book_table: 'Book a table', social: 'Social', photos_src: 'Photos: ', prev: 'Previous', next: 'Next',
  copied: 'Copied: ', copy_fail: 'Could not copy', copy_zh: 'Copy 中文',
  opened: 'Opened a plan from a link — it is saved in this browser', link_fail: 'Could not read the plan from the link',
  load_fail: 'Could not load the data: {e}. Reload the page.'
 },
 ru: {
  edit_hint: 'Режим правки: изменения сохраняются только в этом браузере.',
  wx: 'Погода', wx_low: 'дождь маловероятен', wx_mid: 'возможен дождь', wx_high: 'вероятен дождь', wx_cold: 'тёплая куртка и шапка', wx_mild: 'лёгкая куртка',
  link_replace: 'План из ссылки заменит ваши изменения в этом браузере. Продолжить?',
  china_note: 'В материковом Китае ссылки Google Maps без VPN не откроются — используйте кнопку Amap или «Копировать 中文» для такси.',
  name: 'Русский',
  title: 'Гонконг и Шэньчжэнь на Новый год — план по дням',
  desc: 'Семейный маршрут на 10 дней: Гонконг 24–30 декабря и Шэньчжэнь 30 декабря – 2 января. Карта, план по дням, кафе с детской и европейской едой, часы работы, цены и фото мест.',
  skip: 'К плану дня',
  h1: 'Гонконг и Шэньчжэнь',
  lead: '24 декабря – 2 января. Шесть ночей в Гонконге, три в Шэньчжэне. На каждый день — один район и кафе рядом, где ребёнок найдёт пиццу, пасту или бургер.',
  hk: 'Гонконг', sz: 'Шэньчжэнь', out: 'Туда', back: 'Обратно',
  lang: 'Язык',
  days_nav: 'Дни поездки',
  map_aria: 'Карта Гонконга и Шэньчжэня с точками маршрута',
  zfit: 'Показать все точки дня',
  cafe: 'Кафе', hotel: 'Отель', extra: 'В запасе',
  loc_show: 'Показать меня на карте', loc_hide: 'Скрыть меня', loc_center: 'Ко мне', loc_denied: 'Доступ к геопозиции выключен. Разрешите его для этого сайта в настройках браузера (iPhone: Настройки → Конфиденциальность → Службы геолокации → Safari).', loc_err: 'Не удалось определить местоположение. Попробуйте ещё раз на улице или проверьте, что геолокация включена.',
  legend_note: 'Пунктир — порядок мест, не дорога. Цифры — порядок посещения',
  transport_h: 'Поезда и граница',
  todo_h: 'Что купить и забронировать', todo_sub: 'Галочки сохраняются в этом браузере.',
  apps_h: 'Погода, карты, такси, интернет, деньги',
  extra_h: 'В запасе', extra_sub: 'Места из списка, которые не вошли в план. Если включить «Изменить план», любое из них можно добавить в день.',
  foot1: 'Часы работы и цены проверены 21.12.2026 по Google Maps и официальным сайтам. Перед поездкой лучше перепроверить в Google Maps или Dianping. Фото — из Google Maps (снимки посетителей и владельцев мест), источник указан под каждой галереей. Карта © участники OpenStreetMap.',
  foot2: 'Экстренные номера: Гонконг — 999, Китай — 110 (полиция), 120 (скорая), 119 (пожарные).',
  osm: 'участники OpenStreetMap',
  wd: {Monday:'пн',Tuesday:'вт',Wednesday:'ср',Thursday:'чт',Friday:'пт',Saturday:'сб',Sunday:'вс'},
  h24: 'круглосуточно', closed: 'выходной', christmas: 'Рождество', boxing: 'Boxing Day', newyear: 'Новый год', nye: 'канун НГ', differ: '· часы могут отличаться',
  overview: 'Обзор', all_days: 'все дни',
  open_today: 'Открыто в этот день: ', time: 'Время', up: 'Выше', down: 'Ниже', move: 'Перенести в день', del: 'Удалить', descr: 'Описание',
  per_person: 'на человека', child: 'Ребёнку: ',
  all_title: 'Весь маршрут', all_sum: 'Гонконг 24–30 декабря, Шэньчжэнь 30 декабря – 2 января. Нажмите на день, чтобы увидеть план, кафе и точки на карте.',
  route: 'Маршрут дня в Google Maps', done: 'Готово', edit: 'Изменить план', add_place: '+ Место', add_note: '+ Заметка',
  eat: 'Где поесть рядом', rain: 'Если дождь:',
  undo: 'Вернуть', new_note: 'Новая заметка', removed: 'Пункт удалён', moved: 'Перенесено на ',
  k_cafe: 'Кафе', k_extra: 'В запасе', k_place: 'Место',
  add_to: 'Добавить в ', close: 'Закрыть', search_ph: 'Поиск: музей, пицца, OCT…', search: 'Поиск места', added: 'Добавлено: ',
  link_h: 'Ссылка на изменённый план', link_p: 'Скопируйте и отправьте в чат. По ссылке откроется этот план, и он сохранится в браузере получателя.', link: 'Ссылка',
  edited: 'План изменён в этом браузере.', share: 'Поделиться изменённым планом', reset: 'Вернуть исходный план',
  share_title: 'План поездки: Гонконг и Шэньчжэнь', copied_link: 'Ссылка скопирована — отправьте её в чат',
  reset_q: 'Вернуть исходный план? Ваши изменения в этом браузере пропадут.', reset_done: 'Исходный план восстановлен',
  photo: 'Фото', hours_h: 'Часы работы (Google Maps)', there: 'Что там есть', price: 'Цена: ', hours: 'Часы: ',
  reviews: 'отзывов', in_plan: 'В плане: ', kids_h: 'Детям', tickets_h: 'Билеты и цены', tips_h: 'Советы', address_h: 'Адрес',
  site: 'Сайт', buy: 'Купить билет', book_table: 'Забронировать стол', social: 'Соцсети', photos_src: 'Фото: ', prev: 'Предыдущее', next: 'Следующее',
  copied: 'Скопировано: ', copy_fail: 'Не удалось скопировать', copy_zh: 'Копировать 中文',
  opened: 'Открыт план из ссылки — он сохранён в этом браузере', link_fail: 'Не удалось прочитать план из ссылки',
  load_fail: 'Не удалось загрузить данные: {e}. Обновите страницу.'
 },
 vi: {
  edit_hint: 'Chế độ sửa: thay đổi chỉ được lưu trong trình duyệt này.',
  wx: 'Thời tiết', wx_low: 'ít khả năng mưa', wx_mid: 'có thể mưa', wx_high: 'dễ có mưa', wx_cold: 'áo khoác ấm và mũ', wx_mild: 'áo khoác nhẹ',
  link_replace: 'Liên kết này sẽ thay thế các thay đổi của bạn trong trình duyệt này. Tiếp tục?',
  china_note: 'Ở Trung Quốc đại lục, link Google Maps cần VPN — hãy dùng nút Amap hoặc Sao chép 中文 để đưa tài xế taxi.',
  name: 'Tiếng Việt',
  title: 'Hồng Kông & Thâm Quyến dịp năm mới — lịch trình từng ngày',
  desc: 'Lịch trình gia đình 10 ngày: Hồng Kông 24–30/12 và Thâm Quyến 30/12 – 2/1. Bản đồ, kế hoạch từng ngày, quán ăn có món cho trẻ em và món Âu, giờ mở cửa, giá và ảnh.',
  skip: 'Đến kế hoạch trong ngày',
  h1: 'Hồng Kông & Thâm Quyến',
  lead: '24/12 – 2/1. Sáu đêm ở Hồng Kông, ba đêm ở Thâm Quyến. Mỗi ngày một khu vực, kèm quán ăn gần đó có pizza, mì Ý hoặc burger cho bé.',
  hk: 'Hồng Kông', sz: 'Thâm Quyến', out: 'Chiều đi', back: 'Chiều về',
  lang: 'Ngôn ngữ',
  days_nav: 'Các ngày trong chuyến đi',
  map_aria: 'Bản đồ Hồng Kông và Thâm Quyến với các điểm trong lịch trình',
  zfit: 'Hiện tất cả điểm trong ngày',
  cafe: 'Quán ăn', hotel: 'Khách sạn', extra: 'Dự phòng',
  loc_show: 'Hiện vị trí của tôi', loc_hide: 'Ẩn vị trí của tôi', loc_center: 'Về vị trí của tôi', loc_denied: 'Quyền truy cập vị trí đang tắt. Hãy cho phép trang này trong cài đặt trình duyệt (iPhone: Cài đặt → Quyền riêng tư → Dịch vụ định vị → Safari).', loc_err: 'Không xác định được vị trí. Hãy thử lại ở ngoài trời hoặc kiểm tra định vị đã bật chưa.',
  legend_note: 'Nét đứt = thứ tự các điểm, không phải đường đi. Số = thứ tự tham quan',
  transport_h: 'Tàu cao tốc và cửa khẩu',
  todo_h: 'Cần mua và đặt trước', todo_sub: 'Dấu tích được lưu trong trình duyệt này.',
  apps_h: 'Thời tiết, bản đồ, taxi, internet, tiền',
  extra_h: 'Địa điểm dự phòng', extra_sub: 'Những nơi chưa có trong kế hoạch. Bật “Sửa kế hoạch” để thêm bất kỳ nơi nào vào một ngày.',
  foot1: 'Giờ mở cửa và giá được kiểm tra ngày 21.12.2026 trên Google Maps và trang chính thức. Nên kiểm tra lại trên Google Maps hoặc Dianping trước khi đi. Ảnh lấy từ Google Maps (ảnh của khách và chủ địa điểm), nguồn ghi dưới mỗi bộ ảnh. Bản đồ © cộng tác viên OpenStreetMap.',
  foot2: 'Số khẩn cấp: Hồng Kông — 999; Trung Quốc đại lục — 110 (công an), 120 (cấp cứu), 119 (cứu hỏa).',
  osm: 'cộng tác viên OpenStreetMap',
  wd: {Monday:'T2',Tuesday:'T3',Wednesday:'T4',Thursday:'T5',Friday:'T6',Saturday:'T7',Sunday:'CN'},
  h24: 'mở cửa 24 giờ', closed: 'đóng cửa', christmas: 'Giáng sinh', boxing: 'Boxing Day', newyear: 'Năm mới', nye: 'Giao thừa', differ: '· giờ có thể thay đổi',
  overview: 'Tổng quan', all_days: 'tất cả các ngày',
  open_today: 'Mở cửa hôm đó: ', time: 'Giờ', up: 'Lên', down: 'Xuống', move: 'Chuyển sang ngày', del: 'Xóa', descr: 'Mô tả',
  per_person: 'mỗi người', child: 'Cho bé: ',
  all_title: 'Toàn bộ lịch trình', all_sum: 'Hồng Kông 24–30/12, Thâm Quyến 30/12 – 2/1. Chạm vào một ngày để xem kế hoạch, quán ăn và các điểm trên bản đồ.',
  route: 'Lộ trình ngày trên Google Maps', done: 'Xong', edit: 'Sửa kế hoạch', add_place: '+ Địa điểm', add_note: '+ Ghi chú',
  eat: 'Ăn gì gần đó', rain: 'Nếu trời mưa:',
  undo: 'Hoàn tác', new_note: 'Ghi chú mới', removed: 'Đã xóa mục', moved: 'Đã chuyển sang ',
  k_cafe: 'Quán ăn', k_extra: 'Dự phòng', k_place: 'Địa điểm',
  add_to: 'Thêm vào ', close: 'Đóng', search_ph: 'Tìm: bảo tàng, pizza, OCT…', search: 'Tìm địa điểm', added: 'Đã thêm: ',
  link_h: 'Liên kết đến kế hoạch đã sửa', link_p: 'Sao chép và gửi vào nhóm chat. Liên kết sẽ mở kế hoạch này và lưu nó trong trình duyệt của người nhận.', link: 'Liên kết',
  edited: 'Kế hoạch đã được sửa trong trình duyệt này.', share: 'Chia sẻ kế hoạch đã sửa', reset: 'Khôi phục kế hoạch gốc',
  share_title: 'Kế hoạch chuyến đi: Hồng Kông & Thâm Quyến', copied_link: 'Đã sao chép liên kết — hãy gửi vào nhóm chat',
  reset_q: 'Khôi phục kế hoạch gốc? Các thay đổi của bạn trong trình duyệt này sẽ mất.', reset_done: 'Đã khôi phục kế hoạch gốc',
  photo: 'Ảnh', hours_h: 'Giờ mở cửa (Google Maps)', there: 'Có món gì', price: 'Giá: ', hours: 'Giờ mở cửa: ',
  reviews: 'đánh giá', in_plan: 'Trong kế hoạch: ', kids_h: 'Cho trẻ em', tickets_h: 'Vé và giá', tips_h: 'Lời khuyên', address_h: 'Địa chỉ',
  site: 'Trang web', buy: 'Mua vé', book_table: 'Đặt bàn', social: 'Mạng xã hội', photos_src: 'Ảnh: ', prev: 'Trước', next: 'Tiếp',
  copied: 'Đã sao chép: ', copy_fail: 'Không sao chép được', copy_zh: 'Sao chép 中文',
  opened: 'Đã mở kế hoạch từ liên kết — đã lưu trong trình duyệt này', link_fail: 'Không đọc được kế hoạch từ liên kết',
  load_fail: 'Không tải được dữ liệu: {e}. Hãy tải lại trang.'
 }
};
// Pick the language before the first render: ?lang= > saved choice > browser languages > English.
window.pickLang = function(){
  const ok = l => l && Object.hasOwn(window.I18N, l) ? l : null;
  let q = null; try { q = new URLSearchParams(location.search).get('lang'); } catch {}
  let s = null; try { s = localStorage.getItem('hk-lang'); } catch {}
  const nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']).map(x => String(x).toLowerCase().split('-')[0]);
  return ok(q) || ok(s) || nav.map(ok).find(Boolean) || 'en';
};
window.HK_V = '2026-12-25e';
document.documentElement.lang = window.pickLang();
// Static page text; called right after the markup so other languages don't flash English.
window.applyStatic = function(){
  const L = window.pickLang(), T = window.I18N[L];
  document.documentElement.lang = L;
  document.title = T.title;
  document.querySelector('meta[name=description]')?.setAttribute('content', T.desc);
  document.querySelectorAll('[data-i18n]').forEach(el => { const v = T[el.dataset.i18n]; if (v != null) el.textContent = v; });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { const v = T[el.dataset.i18nAria]; if (v == null) return; el.setAttribute('aria-label', v); if (el.hasAttribute('title')) el.title = v; });
  document.querySelectorAll('[data-lang]').forEach(b => { const n = window.I18N[b.dataset.lang].name; b.setAttribute('aria-pressed', b.dataset.lang === L); b.title = n; b.setAttribute('aria-label', n); });
};
// Start loading the trip data right away, in parallel with the map library.
{
  const L = window.pickLang(), x = L === 'ru' ? '' : '.' + L;
  window.HK_DATA = Promise.all([`places${x}`, `plan${x}`, `info${x}`, 'weather'].map(n => `data/${n}.json?v=${window.HK_V}`).map(u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); })));
  window.HK_DATA.catch(() => {}); // boot() in app.js shows the error
}
