const header = document.querySelector('.site-header');
const navToggle = document.querySelector('.nav-toggle');
const mainNav = document.querySelector('.main-nav');

window.addEventListener('scroll', () => header?.classList.toggle('scrolled', window.scrollY > 40));
navToggle?.addEventListener('click', () => {
  const open = mainNav?.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(!!open));
});
document.querySelectorAll('.main-nav a').forEach(link => link.addEventListener('click', () => {
  mainNav?.classList.remove('open');
  navToggle?.setAttribute('aria-expanded', 'false');
}));

const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js?v=10').catch(() => {}));
}

// Restaurant booking logic
const CAPACITY = 32;
const dateInput = document.getElementById('date');
const reservationForm = document.getElementById('reservation-form');
const bookingData = window.BARACABIN_BOOKED_SEATS || {};
const today = new Date();
const localISO = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split('T')[0];

if (dateInput) {
  const dateLabel = document.getElementById('date-label');
  const slotsContainer = document.getElementById('time-slots');
  const guestsInput = document.getElementById('guests');
  const summaryDate = document.getElementById('summary-date');
  const summarySession = document.getElementById('summary-session');
  const summaryTime = document.getElementById('summary-time');
  const summaryGuests = document.getElementById('summary-guests');
  dateInput.min = localISO;

  const sessionSlots = {
    Lunch: ['11.00','11.30','12.00','12.30','13.00','13.30','14.00','14.30'],
    Dinner: ['16.00','16.30','17.00','17.30','18.00','18.30','19.00','19.30','20.00','20.30']
  };

  function locallyReserved(date, session) {
    const data = JSON.parse(localStorage.getItem('baracabinLocalBookings') || '{}');
    return Number(data?.[date]?.[session] || 0);
  }
  function bookedSeats(date, session) {
    const published = Number(bookingData?.[date]?.[session] || 0);
    return Math.min(CAPACITY, published + locallyReserved(date, session));
  }
  function remainingSeats(date, session) {
    if (!date) return null;
    return Math.max(0, CAPACITY - bookedSeats(date, session));
  }
  function selectedSession() {
    return document.querySelector('input[name="session"]:checked')?.value || 'Lunch';
  }
  function availabilityState(remaining) {
    if (remaining === null) return { label:'Pilih tanggal', cls:'pending' };
    if (remaining === 0) return { label:'Penuh', cls:'full' };
    if (remaining <= 8) return { label:'Hampir penuh', cls:'low' };
    return { label:'Tersedia', cls:'available' };
  }

  function renderSlots(session) {
    const remaining = remainingSeats(dateInput.value, session);
    const isFull = remaining === 0;
    slotsContainer.innerHTML = sessionSlots[session].map((time, i) => `
      <label class="time-slot ${isFull ? 'unavailable' : ''}">
        <input type="radio" name="time" value="${time}" ${i === 0 && !isFull ? 'checked' : ''} ${isFull ? 'disabled' : ''}>
        <span>${time}</span>
      </label>`).join('');
    summarySession.textContent = session;
    summaryTime.textContent = isFull ? 'Tidak tersedia' : sessionSlots[session][0];
    slotsContainer.querySelectorAll('input[name="time"]').forEach(input => input.addEventListener('change', () => { summaryTime.textContent = input.value; }));
  }

  function updateAvailabilityBoard() {
    const date = dateInput.value;
    ['Lunch','Dinner'].forEach(session => {
      const remaining = remainingSeats(date, session);
      const state = availabilityState(remaining);
      const key = session.toLowerCase();
      const card = document.querySelector(`[data-availability-session="${session}"]`);
      if (!card) return;
      card.classList.remove('pending','low','full','available');
      card.classList.add(state.cls);
      document.getElementById(`${key}-remaining`).textContent = remaining === null ? '—' : `${remaining} kursi`;
      document.getElementById(`${key}-status`).textContent = state.label;
      const radio = document.querySelector(`input[name="session"][value="${session}"]`);
      const sessionCard = radio?.closest('.session-card');
      const unavailable = remaining === 0;
      if (radio) radio.disabled = unavailable;
      sessionCard?.classList.toggle('unavailable', unavailable);
    });

    const current = document.querySelector('input[name="session"]:checked');
    if (current?.disabled) {
      const fallback = document.querySelector('input[name="session"]:not(:disabled)');
      if (fallback) {
        fallback.checked = true;
        document.querySelectorAll('.session-card').forEach(card => card.classList.remove('selected'));
        fallback.closest('.session-card')?.classList.add('selected');
      }
    }
    renderSlots(selectedSession());
    validateGuestCapacity();
  }

  function updateDateSummary() {
    if (!dateInput.value) {
      summaryDate.textContent = 'Belum dipilih';
      if (dateLabel) dateLabel.textContent = 'Pilih tanggal untuk melihat ketersediaan sesi.';
      updateAvailabilityBoard();
      return;
    }
    const formatted = new Intl.DateTimeFormat('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(new Date(dateInput.value + 'T00:00:00'));
    summaryDate.textContent = formatted;
    if (dateLabel) dateLabel.textContent = `Ketersediaan untuk ${formatted}`;
    updateAvailabilityBoard();
  }

  function ensureWarning() {
    let warning = document.getElementById('booking-warning');
    if (!warning) {
      warning = document.createElement('p');
      warning.id = 'booking-warning';
      warning.className = 'booking-warning';
      document.querySelector('.guest-stepper')?.insertAdjacentElement('afterend', warning);
    }
    return warning;
  }

  function validateGuestCapacity() {
    const warning = ensureWarning();
    const remaining = remainingSeats(dateInput.value, selectedSession());
    const guests = Number(guestsInput.value || 1);
    if (remaining !== null && guests > remaining) {
      warning.textContent = remaining === 0 ? 'Sesi ini sudah penuh. Silakan pilih sesi atau tanggal lain.' : `Jumlah tamu melebihi sisa kapasitas. Saat ini hanya tersedia ${remaining} kursi.`;
      warning.classList.add('show');
      return false;
    }
    warning.classList.remove('show');
    return true;
  }

  function setGuests(value) {
    const safe = Math.min(32, Math.max(1, Number(value) || 1));
    guestsInput.value = safe;
    summaryGuests.textContent = `${safe} orang`;
    validateGuestCapacity();
  }

  document.querySelectorAll('input[name="session"]').forEach(input => input.addEventListener('change', () => {
    document.querySelectorAll('.session-card').forEach(card => card.classList.remove('selected'));
    input.closest('.session-card')?.classList.add('selected');
    renderSlots(input.value);
    validateGuestCapacity();
  }));
  dateInput.addEventListener('change', updateDateSummary);
  document.getElementById('guest-minus')?.addEventListener('click', () => setGuests(Number(guestsInput.value) - 1));
  document.getElementById('guest-plus')?.addEventListener('click', () => setGuests(Number(guestsInput.value) + 1));
  guestsInput.addEventListener('input', () => setGuests(guestsInput.value));

  renderSlots('Lunch');
  setGuests(2);
  updateDateSummary();

  reservationForm?.addEventListener('submit', event => {
    event.preventDefault();
    if (!dateInput.value) { dateInput.focus(); return; }
    if (!validateGuestCapacity()) return;
    const name = document.getElementById('name').value.trim();
    const session = selectedSession();
    const time = document.querySelector('input[name="time"]:checked')?.value;
    const guests = Number(guestsInput.value);
    const occasion = document.getElementById('occasion').value;
    const notes = document.getElementById('notes').value.trim() || '-';
    const remaining = remainingSeats(dateInput.value, session);
    if (!time || remaining === 0) return;
    const formattedDate = new Intl.DateTimeFormat('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(new Date(dateInput.value + 'T00:00:00'));
    const message = `Halo Baracabin, saya ingin mengajukan reservasi.

Nama: ${name}
Tanggal: ${formattedDate}
Sesi: ${session}
Jam kedatangan: ${time}
Jumlah tamu: ${guests} orang
Ketersediaan saat dipilih: ${remaining} kursi
Keperluan: ${occasion}
Catatan: ${notes}

Mohon konfirmasi reservasi. Terima kasih.`;
    window.open(`https://wa.me/628139937532?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  });
}

// Stay booking logic
const stayType = document.getElementById('stay-type');
const stayGuests = document.getElementById('stay-guests');
const stayCheckin = document.getElementById('stay-checkin');
const stayCheckout = document.getElementById('stay-checkout');
const campingPackageWrap = document.getElementById('camping-package-wrap');
const stayRule = document.getElementById('stay-rule');

if (stayCheckin && stayCheckout) {
  stayCheckin.min = localISO;
  stayCheckout.min = localISO;
}

function updateStayRules() {
  if (!stayType || !stayGuests) return true;
  const type = stayType.value;
  campingPackageWrap?.classList.toggle('show', type === 'Camping Ground');
  stayRule?.classList.remove('warn');
  if (type === 'Cabin 1') {
    stayGuests.min = '10';
    stayGuests.removeAttribute('max');
    if (Number(stayGuests.value) < 10) stayGuests.value = 10;
    if (stayRule) stayRule.textContent = 'Cabin 1 membutuhkan minimum 10 tamu.';
  } else if (type === 'Cabin 2') {
    stayGuests.min = '1';
    stayGuests.max = '2';
    if (Number(stayGuests.value) > 2 || Number(stayGuests.value) < 1) stayGuests.value = 2;
    if (stayRule) stayRule.textContent = 'Cabin 2 dapat ditempati maksimal 2 tamu.';
  } else {
    stayGuests.min = '1';
    stayGuests.removeAttribute('max');
    if (Number(stayGuests.value) < 1) stayGuests.value = 1;
    if (stayRule) stayRule.textContent = 'Camping Ground menggunakan 5 kamar mandi/toilet outdoor dan tidak mengakses kamar mandi area dalam.';
  }
  return true;
}

stayType?.addEventListener('change', updateStayRules);
stayGuests?.addEventListener('input', () => {
  const n = Number(stayGuests.value || 0);
  if (stayType.value === 'Cabin 1' && n < 10) {
    stayRule.textContent = 'Minimum Cabin 1 adalah 10 tamu.'; stayRule.classList.add('warn');
  } else if (stayType.value === 'Cabin 2' && n > 2) {
    stayRule.textContent = 'Maksimum Cabin 2 adalah 2 tamu.'; stayRule.classList.add('warn');
  } else updateStayRules();
});
stayCheckin?.addEventListener('change', () => {
  if (!stayCheckin.value || !stayCheckout) return;
  stayCheckout.min = stayCheckin.value;
  if (!stayCheckout.value || stayCheckout.value <= stayCheckin.value) {
    const d = new Date(stayCheckin.value + 'T00:00:00'); d.setDate(d.getDate()+1);
    stayCheckout.value = new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().split('T')[0];
  }
});

document.querySelectorAll('.stay-select').forEach(btn => btn.addEventListener('click', () => {
  if (!stayType) return;
  stayType.value = btn.dataset.stayChoice;
  updateStayRules();
  document.getElementById('stay-booking')?.scrollIntoView({behavior:'smooth', block:'start'});
}));

updateStayRules();

document.getElementById('stay-form')?.addEventListener('submit', event => {
  event.preventDefault();
  const type = stayType.value;
  const guests = Number(stayGuests.value || 0);
  if (type === 'Cabin 1' && guests < 10) { stayRule.textContent='Minimum Cabin 1 adalah 10 tamu.'; stayRule.classList.add('warn'); return; }
  if (type === 'Cabin 2' && guests > 2) { stayRule.textContent='Maksimum Cabin 2 adalah 2 tamu.'; stayRule.classList.add('warn'); return; }
  if (!stayCheckin.value || !stayCheckout.value || stayCheckout.value <= stayCheckin.value) { stayRule.textContent='Tanggal check-out harus setelah tanggal check-in.'; stayRule.classList.add('warn'); return; }
  const fmt = value => new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(value+'T00:00:00'));
  const name = document.getElementById('stay-name').value.trim();
  const notes = document.getElementById('stay-notes').value.trim() || '-';
  const pkg = type === 'Camping Ground' ? document.getElementById('camping-package').value : 'Rp150.000/malam, breakfast, akses kamar mandi area dalam';
  const message = `Halo Baracabin, saya ingin mengajukan booking penginapan.

Nama: ${name}
Tipe: ${type}
Check-in: ${fmt(stayCheckin.value)}
Check-out: ${fmt(stayCheckout.value)}
Jumlah tamu: ${guests} orang
Paket/tarif: ${pkg}
Catatan: ${notes}

Mohon informasi ketersediaan dan konfirmasi booking. Terima kasih.`;
  window.open(`https://wa.me/628139937532?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
});
