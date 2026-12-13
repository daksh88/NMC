/* ===== GALLERY 3D INTERACTIONS ===== */
(function () {
    'use strict';

    /* ---------- FLOATING PARTICLES ---------- */
    const canvas = document.getElementById('gallery-particles');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let particles = [];
        const PARTICLE_COUNT = 60;

        function resizeCanvas() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        class Particle {
            constructor() { this.reset(); }
            reset() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 2 + 0.5;
                this.speedX = (Math.random() - 0.5) * 0.4;
                this.speedY = (Math.random() - 0.5) * 0.4;
                this.opacity = Math.random() * 0.3 + 0.05;
                this.pulse = Math.random() * Math.PI * 2;
            }
            update() {
                this.x += this.speedX;
                this.y += this.speedY;
                this.pulse += 0.02;
                if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
                    this.reset();
                }
            }
            draw() {
                const op = this.opacity + Math.sin(this.pulse) * 0.1;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(200, 169, 126, ${Math.max(0, op)})`;
                ctx.fill();
            }
        }

        for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());

        function drawLines() {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 150) {
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.strokeStyle = `rgba(200, 169, 126, ${0.06 * (1 - dist / 150)})`;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                    }
                }
            }
        }

        function animateParticles() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(p => { p.update(); p.draw(); });
            drawLines();
            requestAnimationFrame(animateParticles);
        }
        animateParticles();
    }

    /* ---------- 3D TILT CARDS ---------- */
    const tiltCards = document.querySelectorAll('[data-tilt]');
    tiltCards.forEach(card => {
        const inner = card.querySelector('.gl-card-inner');
        if (!inner) return;

        card.addEventListener('mousemove', e => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -8;
            const rotateY = ((x - centerX) / centerX) * 8;
            inner.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
        });

        card.addEventListener('mouseleave', () => {
            inner.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
        });
    });

    /* ---------- SCROLL REVEAL ---------- */
    const revealElements = document.querySelectorAll('.gl-reveal');
    const observerOptions = { threshold: 0.15, rootMargin: '0px 0px -50px 0px' };
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, idx) => {
            if (entry.isIntersecting) {
                // Stagger the reveal for cards in same section
                const parent = entry.target.closest('.gl-grid');
                if (parent) {
                    const siblings = Array.from(parent.querySelectorAll('.gl-reveal'));
                    const index = siblings.indexOf(entry.target);
                    entry.target.style.transitionDelay = `${index * 0.12}s`;
                }
                entry.target.classList.add('visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, observerOptions);
    revealElements.forEach(el => revealObserver.observe(el));

    /* ---------- LIGHTBOX ---------- */
    const lightbox = document.getElementById('gl-lightbox');
    const lbImg = document.getElementById('gl-lb-img');
    const lbCaption = document.getElementById('gl-lb-caption');
    const lbClose = document.getElementById('gl-lb-close');
    const lbPrev = document.getElementById('gl-lb-prev');
    const lbNext = document.getElementById('gl-lb-next');

    let allImages = [];
    let currentLbIndex = 0;

    // Collect all gallery images
    document.querySelectorAll('.gl-card').forEach(card => {
        const img = card.querySelector('.gl-card-img');
        const h3 = card.querySelector('.gl-card-info h3');
        const p = card.querySelector('.gl-card-info p');
        if (img) {
            allImages.push({
                src: img.src,
                alt: img.alt,
                title: h3 ? h3.textContent : '',
                location: p ? p.textContent.replace('📍', '').trim() : ''
            });
        }
    });

    function openLightbox(index) {
        currentLbIndex = index;
        updateLightbox();
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
    }

    function updateLightbox() {
        const item = allImages[currentLbIndex];
        lbImg.src = item.src;
        lbImg.alt = item.alt;
        lbCaption.textContent = item.title + (item.location ? ' — ' + item.location : '');
    }

    document.querySelectorAll('.gl-card').forEach((card, idx) => {
        card.addEventListener('click', () => openLightbox(idx));
    });

    window.addGalleryLightboxItem = (card, item) => {
        const index = allImages.push(item) - 1;
        card.addEventListener('click', () => openLightbox(index));
    };

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        currentLbIndex = (currentLbIndex - 1 + allImages.length) % allImages.length;
        updateLightbox();
    });
    if (lbNext) lbNext.addEventListener('click', (e) => {
        e.stopPropagation();
        currentLbIndex = (currentLbIndex + 1) % allImages.length;
        updateLightbox();
    });
    if (lightbox) lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (!lightbox || !lightbox.classList.contains('active')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') { currentLbIndex = (currentLbIndex - 1 + allImages.length) % allImages.length; updateLightbox(); }
        if (e.key === 'ArrowRight') { currentLbIndex = (currentLbIndex + 1) % allImages.length; updateLightbox(); }
    });

    /* ---------- PARALLAX BACKGROUND TEXT ---------- */
    window.addEventListener('scroll', () => {
        document.querySelectorAll('.gl-section-bg-text').forEach(el => {
            const section = el.closest('.gl-section');
            const rect = section.getBoundingClientRect();
            const scrollProgress = -rect.top / window.innerHeight;
            el.style.transform = `translate(-50%, -50%) translateX(${scrollProgress * 60}px)`;
        });
    });

    /* ---------- SMOOTH ANCHOR SCROLL ---------- */
    document.querySelectorAll('.gl-pill').forEach(pill => {
        pill.addEventListener('click', (e) => {
            e.preventDefault();
            const target = document.querySelector(pill.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

})();
