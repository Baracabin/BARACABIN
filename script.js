const header = document.querySelector('.site-header');
const navToggle = document.querySelector('.nav-toggle');
const mainNav = document.querySelector('.main-nav');

window.addEventListener('scroll', () => header?.classList.toggle('scrolled', window.scrollY > 40));
navToggle?.addEventListener('click', () => {
  const open = mainNav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.main-nav a').forEach(link => link.addEventListener('click', () => {
  mainNav.classList.remove('open');
  navToggle?.setAttribute('aria-expanded', 'false');
}));

const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
document.getElementById('year').textContent = new Date().getFullYear();

const dateInput = document.getElementById('date');
const dateLabel = document.getElementById('date-label');
const slotsContainer = document.getElementById('time-slots');
const guestsInput = document.getElementById('guests');
const summaryDate = document.getElementById('summary-date');
const summarySession = document.getElementById('summary-session');
const summaryTime = document.getElementById('summary-time');
const summaryGuests = document.getElementById('summary-guests');

const today = new Date();
const localISO = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split('T')[0];
dateInput.min = localISO;

const sessionSlots = {
  Lunch: ['11.00','11.30','12.00','12.30','13.00','13.30','14.00','14.30'],
  Dinner: ['16.00','16.30','17.00','17.30','18.00','18.30','19.00','19.30','20.00','20.30']
};

function selectedSession() {
  return document.querySelector('input[name="session"]:checked')?.value || 'Lunch';
}

function renderSlots(session) {
  slotsContainer.innerHTML = sessionSlots[session].map((time, i) => `
    <label class="time-slot">
      <input type="radio" name="time" value="${time}" ${i === 0 ? 'checked' : ''}>
      <span>${time}</span>
    </label>`).join('');
  summarySession.textContent = session;
  summaryTime.textContent = sessionSlots[session][0];
  slotsContainer.querySelectorAll('input[name="time"]').forEach(input => input.addEventListener('change', () => {
    summaryTime.textContent = input.value;
  }));
}

function updateDateSummary() {
  if (!dateInput.value) {
    summaryDate.textContent = 'Belum dipilih';
    dateLabel.textContent = 'Pilih tanggal untuk melihat jadwal.';
    return;
  }
  const formatted = new Intl.DateTimeFormat('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(new Date(dateInput.value + 'T00:00:00'));
  summaryDate.textContent = formatted;
  dateLabel.textContent = `Jadwal untuk ${formatted}`;
}

document.querySelectorAll('input[name="session"]').forEach(input => input.addEventListener('change', () => {
  document.querySelectorAll('.session-card').forEach(card => card.classList.remove('selected'));
  input.closest('.session-card').classList.add('selected');
  renderSlots(input.value);
}));
dateInput.addEventListener('change', updateDateSummary);

function setGuests(value) {
  const safe = Math.min(32, Math.max(1, Number(value) || 1));
  guestsInput.value = safe;
  summaryGuests.textContent = `${safe} orang`;
}
document.getElementById('guest-minus').addEventListener('click', () => setGuests(Number(guestsInput.value) - 1));
document.getElementById('guest-plus').addEventListener('click', () => setGuests(Number(guestsInput.value) + 1));
guestsInput.addEventListener('input', () => setGuests(guestsInput.value));

renderSlots('Lunch');
setGuests(2);
updateDateSummary();

document.getElementById('reservation-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!dateInput.value) { dateInput.focus(); return; }
  const name = document.getElementById('name').value.trim();
  const session = selectedSession();
  const time = document.querySelector('input[name="time"]:checked')?.value;
  const guests = Number(guestsInput.value);
  const occasion = document.getElementById('occasion').value;
  const notes = document.getElementById('notes').value.trim() || '-';
  const formattedDate = new Intl.DateTimeFormat('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(new Date(dateInput.value + 'T00:00:00'));

  const message = `Halo Baracabin, saya ingin mengajukan reservasi.\n\nNama: ${name}\nTanggal: ${formattedDate}\nSesi: ${session}\nJam kedatangan: ${time}\nJumlah tamu: ${guests} orang\nKeperluan: ${occasion}\nCatatan: ${notes}\n\nMohon konfirmasi ketersediaan jadwal. Terima kasih.`;
  window.open(`https://wa.me/628139937532?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
});

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js?v=4').catch(() => {}));
