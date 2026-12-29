const progressFill = document.querySelector('#page-progress-fill');
const lightbox = document.querySelector('#lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxCaption = document.querySelector('#lightbox-caption');
const lightboxClose = document.querySelector('.lightbox-close');

function updateScrollProgress() {
  if (!progressFill) return;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  progressFill.style.width = `${Math.min(100, Math.max(0, progress))}%`;
}

window.addEventListener('scroll', updateScrollProgress, { passive: true });
window.addEventListener('resize', updateScrollProgress, { passive: true });
updateScrollProgress();

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('has-reveal');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

function openLightbox(button) {
  if (!lightbox || !lightboxImage || typeof lightbox.showModal !== 'function') return;
  const source = button.dataset.full;
  if (!source) return;
  const image = button.querySelector('img');
  lightboxImage.src = source;
  lightboxImage.alt = image?.alt || '';
  lightboxCaption.textContent = button.dataset.caption || image?.alt || 'Изображение проекта MELLOWDAY';
  lightbox.showModal();
  document.body.classList.add('lightbox-open');
}

function closeLightbox() {
  if (!lightbox?.open) return;
  lightbox.close();
}

document.querySelectorAll('.image-open').forEach((button) => {
  button.addEventListener('click', () => openLightbox(button));
});

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
lightbox?.addEventListener('close', () => {
  document.body.classList.remove('lightbox-open');
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && lightbox?.open) closeLightbox();
});

// Keep in-page navigation comfortable without interfering with browser history.
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', link.getAttribute('href'));
  });
});
