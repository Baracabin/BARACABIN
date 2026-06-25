const header = document.querySelector('.site-header');
const navToggle = document.querySelector('.nav-toggle');
const mainNav = document.querySelector('.main-nav');

window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 40);
});

navToggle?.addEventListener('click', () => {
  const open = mainNav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});

document.querySelectorAll('.main-nav a').forEach(link => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    navToggle?.setAttribute('aria-expanded', 'false');
  });
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

document.getElementById('year').textContent = new Date().getFullYear();

document.getElementById('reservation-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.getElementById('name').value.trim();
  const date = document.getElementById('date').value;
  const guests = document.getElementById('guests').value;
  const occasion = document.getElementById('occasion').value;
  const notes = document.getElementById('notes').value.trim() || '-';

  const formattedDate = date
    ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date + 'T00:00:00'))
    : '-';

  const message = `Halo Baracabin, saya ingin mengajukan reservasi.\n\nNama: ${name}\nTanggal: ${formattedDate}\nJumlah tamu: ${guests} orang\nKeperluan: ${occasion}\nCatatan: ${notes}\n\nMohon informasi ketersediaan jadwal dan pilihan paket menu. Terima kasih.`;
  window.open(`https://wa.me/628139937532?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
