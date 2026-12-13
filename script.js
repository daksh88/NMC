// ===== GSAP & PLUGINS =====
gsap.registerPlugin(ScrollTrigger);
if (typeof ScrollToPlugin !== 'undefined') {
  gsap.registerPlugin(ScrollToPlugin);
}

// ===== CUSTOM CURSOR =====
const cursor = document.getElementById('cursor');
const follower = document.getElementById('cursor-follower');
let mx = 0, my = 0, fx = 0, fy = 0;

document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

function animateCursor() {
  fx += (mx - fx) * 0.15;
  fy += (my - fy) * 0.15;
  if (cursor) { cursor.style.left = mx + 'px'; cursor.style.top = my + 'px'; }
  if (follower) { follower.style.left = fx + 'px'; follower.style.top = fy + 'px'; }
  requestAnimationFrame(animateCursor);
}
animateCursor();

// ===== PRELOADER =====
function initPreloader() {
  const preloader = document.getElementById('preloader');
  if (!preloader) {
    initHeroAnimation();
    initScrollAnimations();
    return;
  }

  // Skip preloader if already seen this session (e.g. coming back from gallery)
  if (sessionStorage.getItem('nmc_preloader_shown')) {
    preloader.style.display = 'none';
    initHeroAnimation();
    initScrollAnimations();
    return;
  }
  
  const tl = gsap.timeline();
  tl.to('.preloader-letter', {
    opacity: 1, y: 0, rotateX: 0, duration: 0.8,
    stagger: 0.15, ease: 'back.out(1.7)'
  })
  .to('.preloader-tagline', { opacity: 1, duration: 0.6 }, '-=0.3')
  .to('.preloader-bar-fill', { width: '100%', duration: 1.8, ease: 'power2.inOut',
    onUpdate: function() {
      const p = Math.round(this.progress() * 100);
      document.querySelector('.preloader-percent').textContent = p + '%';
    }
  }, '-=0.4')
  .to('.preloader-inner', { opacity: 0, scale: 0.8, duration: 0.5 })
  .to('#preloader', {
    yPercent: -100, duration: 1, ease: 'power4.inOut',
    onComplete: () => {
      document.getElementById('preloader').style.display = 'none';
      sessionStorage.setItem('nmc_preloader_shown', 'true');
      initHeroAnimation();
      initScrollAnimations();
    }
  }, '-=0.2');
}

// ===== HERO ANIMATION =====
function initHeroAnimation() {
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.to('.hero-line-inner', { y: 0, duration: 1.2, stagger: 0.2 })
    .to('.hero-badge', { opacity: 1, y: 0, duration: 0.8 }, '-=0.8')
    .to('.hero-subtitle', { opacity: 1, y: 0, duration: 0.8 }, '-=0.6')
    .to('.hero-btns', { opacity: 1, y: 0, duration: 0.8 }, '-=0.5')
    .to('.hero-scroll-indicator', { opacity: 1, duration: 0.8 }, '-=0.4')
    .to('.hero-floating-stats', { opacity: 1, duration: 0.8 }, '-=0.6');

  // Hero parallax (works for both video and fallback image)
  gsap.to('.hero-bg-video', {
    yPercent: 20, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });
}

// ===== NAVBAR =====
const navbar = document.getElementById('navbar');
ScrollTrigger.create({
  start: 80, onUpdate: self => {
    navbar.classList.toggle('scrolled', self.scroll() > 80);
  }
});

// Hamburger
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobile-menu');
hamburger?.addEventListener('click', () => {
  hamburger.classList.toggle('active');
  mobileMenu.classList.toggle('active');
  document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
});

document.querySelectorAll('.mobile-link').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('active');
    mobileMenu.classList.remove('active');
    document.body.style.overflow = '';
  });
});

// Smooth scroll for nav links
document.querySelectorAll('a[href^="#"]:not([data-open-whatsapp-modal])').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    if (target) gsap.to(window, { scrollTo: { y: target, offsetY: 80 }, duration: 1.2, ease: 'power3.inOut' });
  });
});

// ===== MAGNETIC EFFECT =====
document.querySelectorAll('[data-magnetic]').forEach(el => {
  el.addEventListener('mousemove', e => {
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * 0.3;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.3;
    gsap.to(el, { x, y, duration: 0.4, ease: 'power2.out' });
  });
  el.addEventListener('mouseleave', () => {
    gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
  });
});

// ===== SCROLL ANIMATIONS =====
function initScrollAnimations() {
  // Reveal up elements
  gsap.utils.toArray('.reveal-up').forEach(el => {
    gsap.to(el, {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' }
    });
  });

  // Reveal scale
  gsap.utils.toArray('.reveal-scale').forEach(el => {
    gsap.to(el, {
      opacity: 1, scale: 1, duration: 1.2, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 80%' }
    });
  });

  // Section titles - split text animation
  gsap.utils.toArray('.reveal-text').forEach(el => {
    try {
      const split = new SplitType(el, { types: 'chars,words' });
      gsap.from(split.chars, {
        opacity: 0, y: 40, rotateX: -40, duration: 0.8, stagger: 0.03, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%' }
      });
    } catch(e) {
      gsap.from(el, { opacity: 0, y: 30, duration: 1, scrollTrigger: { trigger: el, start: 'top 85%' } });
    }
  });

  // About image reveal
  gsap.from('.about-image-reveal', {
    clipPath: 'inset(100% 0 0 0)', duration: 1.5, ease: 'power4.out',
    scrollTrigger: { trigger: '.about-image-reveal', start: 'top 80%' }
  });

  gsap.from('.about-experience-badge', {
    scale: 0, opacity: 0, rotation: -20, duration: 0.8, ease: 'back.out(1.7)',
    scrollTrigger: { trigger: '.about-experience-badge', start: 'top 90%' }
  });

  // Service cards stagger
  gsap.from('.srv-card', {
    opacity: 0, y: 60, duration: 0.8, stagger: 0.12, ease: 'power3.out',
    scrollTrigger: { trigger: '.srv-grid', start: 'top 80%' }
  });

  // Project cards stagger
  gsap.from('.project-card', {
    opacity: 0, y: 60, scale: 0.95, duration: 0.8, stagger: 0.2, ease: 'power3.out',
    scrollTrigger: { trigger: '.projects-grid', start: 'top 80%' }
  });

  // Stats counter
  gsap.utils.toArray('[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count);
    ScrollTrigger.create({
      trigger: el, start: 'top 90%',
      onEnter: () => {
        gsap.to(el, {
          innerText: target, duration: 2, ease: 'power2.out', snap: { innerText: 1 },
          onUpdate: function() { el.textContent = Math.round(parseFloat(el.textContent)); }
        });
      }, once: true
    });
  });

  // Parallax images
  gsap.utils.toArray('.project-image').forEach(img => {
    gsap.to(img, {
      yPercent: -8, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // Founder section
  gsap.from('.founder-grid > *', {
    opacity: 0, y: 40, duration: 0.8, stagger: 0.2,
    scrollTrigger: { trigger: '.founder-section', start: 'top 80%' }
  });

  // Stat items
  gsap.from('.stat-item', {
    opacity: 0, y: 40, duration: 0.8, stagger: 0.15,
    scrollTrigger: { trigger: '.stats-section', start: 'top 80%' }
  });

  // Cinematic bg text parallax
  gsap.from('.cine-bg-text', {
    xPercent: 10, ease: 'none',
    scrollTrigger: { trigger: '.cine-section', start: 'top bottom', end: 'bottom top', scrub: true }
  });
  gsap.from('.cine-video-wrap', {
    opacity: 0, y: 60, scale: 0.95, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: '.cine-section', start: 'top 70%' }
  });

  // Testimonial cards
  gsap.from('.testimonial-card', {
    opacity: 0, y: 40, duration: 0.8,
    scrollTrigger: { trigger: '.testimonial-swiper', start: 'top 80%' }
  });

  // CTA shapes parallax
  gsap.to('.cta-shape-1', {
    x: -60, y: 60, ease: 'none',
    scrollTrigger: { trigger: '.cta-section', start: 'top bottom', end: 'bottom top', scrub: true }
  });
  gsap.to('.cta-shape-2', {
    x: 60, y: -60, ease: 'none',
    scrollTrigger: { trigger: '.cta-section', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  // Footer reveal
  gsap.from('.footer-top > *', {
    opacity: 0, y: 30, duration: 0.8, stagger: 0.15,
    scrollTrigger: { trigger: '.footer', start: 'top 90%' }
  });
}

// ===== HERO PARTICLES =====
function createParticles() {
  const container = document.getElementById('hero-particles');
  if (!container) return;
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.style.cssText = `position:absolute;width:${Math.random()*4+1}px;height:${Math.random()*4+1}px;
      background:rgba(200,169,126,${Math.random()*0.4+0.1});border-radius:50%;
      left:${Math.random()*100}%;top:${Math.random()*100}%;pointer-events:none;`;
    container.appendChild(p);
    gsap.to(p, {
      y: -200 - Math.random() * 300, x: (Math.random() - 0.5) * 100,
      opacity: 0, duration: 4 + Math.random() * 6, repeat: -1,
      delay: Math.random() * 4, ease: 'none',
      onRepeat: function() { gsap.set(p, { y: 0, opacity: Math.random() * 0.5 }); }
    });
  }
}

// ===== PROJECT SLIDESHOW =====
(function(){
  const slideshow = document.getElementById('prj-slideshow');
  if (!slideshow) return;
  const slides = document.querySelectorAll('.prj-slide');
  const dotsWrap = document.querySelector('.prj-dots');
  const progressBar = document.querySelector('.prj-progress-bar');
  const counterCurrent = document.getElementById('prj-current');
  const total = slides.length;
  let current = 0;
  let autoTimer = null;
  const AUTO_DURATION = 5000;

  // Build dots
  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'prj-dot' + (i === 0 ? ' active' : '');
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
  });

  function goTo(idx) {
    slides[current].classList.remove('active');
    dotsWrap.children[current].classList.remove('active');
    current = (idx + total) % total;
    slides[current].classList.add('active');
    dotsWrap.children[current].classList.add('active');
    counterCurrent.textContent = String(current + 1).padStart(2, '0');
    resetProgress();
  }

  function resetProgress() {
    clearInterval(autoTimer);
    progressBar.style.transition = 'none';
    progressBar.style.width = '0%';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        progressBar.style.transition = `width ${AUTO_DURATION}ms linear`;
        progressBar.style.width = '100%';
      });
    });
    autoTimer = setInterval(() => goTo(current + 1), AUTO_DURATION);
  }

  document.querySelector('.prj-next')?.addEventListener('click', () => goTo(current + 1));
  document.querySelector('.prj-prev')?.addEventListener('click', () => goTo(current - 1));
  resetProgress();

  // Make entire slide clickable - navigate to its gallery link
  slides.forEach(slide => {
    slide.style.cursor = 'pointer';
    slide.addEventListener('click', (e) => {
      // Don't navigate if clicking on the button itself (it already navigates)
      if (e.target.closest('.prj-slide-btn')) return;
      const link = slide.querySelector('.prj-slide-btn');
      if (link) window.location.href = link.getAttribute('href');
    });
  });

})();

// ===== TESTIMONIAL SWIPER =====
if (typeof Swiper !== 'undefined' && document.querySelector('.testimonial-swiper')) {
  new Swiper('.testimonial-swiper', {
    slidesPerView: 1, spaceBetween: 28, loop: true, autoplay: { delay: 4000, disableOnInteraction: false },
    pagination: { el: '.swiper-pagination', clickable: true },
    breakpoints: { 768: { slidesPerView: 2 }, 1200: { slidesPerView: 3 } }
  });
}

// ===== 3D TILT CARDS =====
document.querySelectorAll('[data-tilt]').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(card, { rotateX: -y * 10, rotateY: x * 10, transformPerspective: 800, duration: 0.4 });
  });
  card.addEventListener('mouseleave', () => {
    gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.6, ease: 'elastic.out(1,0.5)' });
  });
});

// ===== CINEMATIC PLAY =====
(function(){
  const overlay = document.getElementById('cine-play-overlay');
  const video = document.querySelector('.cine-video');
  if (!overlay || !video) return;
  overlay.addEventListener('click', () => {
    overlay.classList.add('hidden');
    video.play();
  });
  video.addEventListener('pause', () => { if (video.currentTime > 0) overlay.classList.remove('hidden'); });
  video.addEventListener('ended', () => overlay.classList.remove('hidden'));
})();

// ===== WHATSAPP MODAL =====
(function(){
  const modal = document.getElementById('wa-modal');
  const btn = document.getElementById('nav-cta-btn');
  const closeBtn = document.getElementById('wa-close');
  const form = document.getElementById('wa-form');
  const openTriggers = document.querySelectorAll('[data-open-whatsapp-modal]');

  if(!modal || !btn || !form) return;

  function openModal(e) {
    if (e) e.preventDefault();
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  btn.addEventListener('click', openModal);
  openTriggers.forEach(trigger => trigger.addEventListener('click', openModal));

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if(e.target === modal) closeModal();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const projectType = document.getElementById('wa-project-type').value;
    const name = document.getElementById('wa-name').value.trim();
    const location = document.getElementById('wa-location').value.trim();
    const details = document.getElementById('wa-details').value.trim();

    const message = [
      '*New Quote Request*',
      '',
      `*Name:* ${name}`,
      `*Project Type:* ${projectType}`,
      `*Location:* ${location}`,
      `*Details:* ${details || 'None provided'}`
    ].join('\n');

    const waUrl = `https://wa.me/917300917415?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    closeModal();
    form.reset();
  });
})();

// ===== INIT =====
window.addEventListener('load', () => {
  createParticles();
  initPreloader();
});
