// ── Config ───────────────────────────────────────────
const LAT = 40.4093;
const LNG = 49.8671;
const METHOD = 14; // Caucasus method

const PRAYERS = [
  { key: 'Fajr',    name: 'Sübh',    icon: '🌙' },
  { key: 'Sunrise', name: 'Günəş',   icon: '🌅' },
  { key: 'Dhuhr',   name: 'Zöhr',    icon: '☀️'  },
  { key: 'Asr',     name: 'Əsr',     icon: '🌤️'  },
  { key: 'Maghrib', name: 'Məğrib',  icon: '🌇' },
  { key: 'Isha',    name: 'İşa',     icon: '🌃' }
];

const MONTHS = [
  'Yanvar','Fevral','Mart','Aprel','May','İyun',
  'İyul','Avqust','Sentyabr','Oktyabr','Noyabr','Dekabr'
];

// ── State ────────────────────────────────────────────
const now   = new Date();
let currentYear  = now.getFullYear();
let currentMonth = now.getMonth() + 1; // 1-based

// ── Today's date display ─────────────────────────────
function showTodayDate() {
  const days = ['Bazar', 'Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə'];
  const months = ['Yanvar','Fevral','Mart','Aprel','May','İyun','İyul','Avqust','Sentyabr','Oktyabr','Noyabr','Dekabr'];
  const d = new Date();
  const dateStr = `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  $('#todayDate').text(dateStr);
}

function startClock() {
  function tick() {
    const now = new Date();
    const time = now.toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Baku',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    $('#bakuClock').text(time);
  }
  tick();
  setInterval(tick, 1000);
}

// ── Find next prayer ─────────────────────────────────
function findNextPrayer(timings) {
  const nowMins = now.getHours() * 60 + now.getMinutes();
  for (let p of PRAYERS) {
    const [h, m] = timings[p.key].split(':').map(Number);
    if (h * 60 + m > nowMins) return p.key;
  }
  return PRAYERS[0].key; // wrap to Fajr next day
}

// ── Daily view ───────────────────────────────────────
function loadDaily() {
  $('#prayerCards').html('<div class="spinner">Yüklənir...</div>');

  const day   = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year  = now.getFullYear();
  const dateStr = `${day}-${month}-${year}`;

  const url = `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${LAT}&longitude=${LNG}&method=${METHOD}`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      const timings = data.data.timings;
      const nextKey = findNextPrayer(timings);
      let html = '';

      PRAYERS.forEach(p => {
        const isNext = p.key === nextKey;
        html += `
          <div class="col-6 col-md-4 col-lg-2">
            <div class="prayer-card ${isNext ? 'next-prayer' : ''}">
              <div class="prayer-icon">${p.icon}</div>
              <div class="prayer-name">${p.name}</div>
              <div class="prayer-time">${timings[p.key].substring(0,5)}</div>
              <span class="next-badge">Növbəti</span>
            </div>
          </div>
        `;
      });

      $('#prayerCards').html(html);
    });
}

// ── Monthly view ─────────────────────────────────────
function loadMonthly() {
  $('#monthlyBody').html('<tr><td colspan="7" class="spinner">Yüklənir...</td></tr>');
  $('#monthLabel').text(`${MONTHS[currentMonth - 1]} ${currentYear}`);

  const url = `https://api.aladhan.com/v1/calendar/${currentYear}/${currentMonth}?latitude=${LAT}&longitude=${LNG}&method=${METHOD}`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      const days = data.data;
      const todayDay = now.getDate();
      const isCurrentMonth = currentMonth === now.getMonth() + 1 && currentYear === now.getFullYear();
      let rows = '';

      days.forEach(day => {
        const d      = day.date.gregorian;
        const t      = day.timings;
        const dayNum = parseInt(d.day);
        const isToday = isCurrentMonth && dayNum === todayDay;

        rows += `
          <tr class="${isToday ? 'today-row' : ''}">
            <td><strong>${d.day}</strong></td>
            <td>${t.Fajr.substring(0,5)}</td>
            <td>${t.Sunrise.substring(0,5)}</td>
            <td>${t.Dhuhr.substring(0,5)}</td>
            <td>${t.Asr.substring(0,5)}</td>
            <td>${t.Maghrib.substring(0,5)}</td>
            <td>${t.Isha.substring(0,5)}</td>
          </tr>
        `;
      });

      $('#monthlyBody').html(rows);
    });
}

// ── Tab switching ────────────────────────────────────
$(document).ready(function () {
  showTodayDate();
  startClock();
  loadDaily();

  $('#btnDaily').on('click', function () {
    $('#btnDaily').addClass('active');
    $('#btnMonthly').removeClass('active');
    $('#dailyView').removeClass('d-none');
    $('#monthlyView').addClass('d-none');
  });

  $('#btnMonthly').on('click', function () {
    $('#btnMonthly').addClass('active');
    $('#btnDaily').removeClass('active');
    $('#monthlyView').removeClass('d-none');
    $('#dailyView').addClass('d-none');
    loadMonthly();
  });

  $('#prevMonth').on('click', function () {
    currentMonth--;
    if (currentMonth < 1) { currentMonth = 12; currentYear--; }
    loadMonthly();
  });

  $('#nextMonth').on('click', function () {
    currentMonth++;
    if (currentMonth > 12) { currentMonth = 1; currentYear++; }
    loadMonthly();
  });
});