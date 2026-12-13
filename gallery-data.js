import { supabase, supabaseReady } from './supabase-client.js';

(function () {
    'use strict';

    const uploadedCards = new Map();
    const categoryNames = new Map();
    const categoryIcons = ['🏗️', '✨', '🏢', '🌿'];

    if (!supabaseReady) return;

    const getSectionName = section => {
        const heading = section.querySelector('.gl-section-header h2');
        return heading ? heading.textContent.replace(/\s+/g, ' ').trim() : section.id;
    };

    function updatePill(section) {
        const pills = document.querySelector('.gl-cat-pills');
        if (!pills) return;

        let pill = Array.from(pills.querySelectorAll('a')).find(candidate =>
            candidate.dataset.galleryCategory === section.id || candidate.getAttribute('href') === `#${section.id}`
        );
        const isNewPill = !pill;
        if (!pill) {
            pill = document.createElement('a');
            pill.className = 'gl-pill';
            pill.href = `#${section.id}`;
            pill.dataset.magnetic = '';

            const icon = document.createElement('span');
            icon.className = 'gl-pill-icon';
            icon.textContent = categoryIcons[(pills.children.length - 3) % categoryIcons.length] || '🏗️';
            const label = document.createElement('span');
            const count = document.createElement('span');
            count.className = 'gl-pill-count';
            pill.append(icon, label, count);
            pill.addEventListener('click', event => {
                event.preventDefault();
                section.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            pills.appendChild(pill);
        }
        pill.dataset.galleryCategory = section.id;

        const label = pill.querySelector('span:not(.gl-pill-icon):not(.gl-pill-count)');
        const count = pill.querySelector('.gl-pill-count');
        if (isNewPill && label) label.textContent = categoryNames.get(section.id) || getSectionName(section);
        if (count) count.textContent = String(section.querySelectorAll('.gl-card').length);
    }

    function ensureSection(categoryId, name) {
        let section = document.getElementById(categoryId);
        if (!section) {
            const number = String(document.querySelectorAll('.gl-section').length + 1).padStart(2, '0');
            section = document.createElement('section');
            section.id = categoryId;
            section.className = 'gl-section';

            const backgroundText = document.createElement('div');
            backgroundText.className = 'gl-section-bg-text';
            backgroundText.textContent = name.toUpperCase();
            const container = document.createElement('div');
            container.className = 'container';
            const header = document.createElement('div');
            header.className = 'gl-section-header';
            const sectionNumber = document.createElement('div');
            sectionNumber.className = 'gl-section-num';
            sectionNumber.textContent = number;
            const headingWrap = document.createElement('div');
            const label = document.createElement('div');
            label.className = 'section-label';
            const line = document.createElement('span');
            line.className = 'label-line';
            const labelText = document.createElement('span');
            labelText.textContent = 'Portfolio';
            label.append(line, labelText);
            const heading = document.createElement('h2');
            heading.className = 'section-title';
            heading.textContent = name;
            headingWrap.append(label, heading);
            header.append(sectionNumber, headingWrap);
            const grid = document.createElement('div');
            grid.className = 'gl-grid';
            container.append(header, grid);
            section.append(backgroundText, container);
            const lightbox = document.getElementById('gl-lightbox');
            document.body.insertBefore(section, lightbox || null);
            categoryNames.set(categoryId, name);
        }

        updatePill(section);
        return section;
    }

    function renderItem(item) {
        if (!item || !item.id || !item.category_id || !item.storage_path || uploadedCards.has(item.id)) return;

        const categoryName = categoryNames.get(item.category_id) || item.category_name || item.category_id;
        const section = ensureSection(item.category_id, categoryName);
        const grid = section.querySelector('.gl-grid');
        if (!grid) return;

        const imageUrl = supabase.storage.from('gallery').getPublicUrl(item.storage_path).data.publicUrl;
        const card = document.createElement('div');
        card.className = 'gl-card';
        card.dataset.galleryItemId = item.id;
        const inner = document.createElement('div');
        inner.className = 'gl-card-inner';
        const imageWrap = document.createElement('div');
        imageWrap.className = 'gl-card-img-wrap';
        const image = document.createElement('img');
        image.className = 'gl-card-img';
        image.src = imageUrl;
        image.alt = item.title || categoryName;
        image.loading = 'lazy';
        const shine = document.createElement('div');
        shine.className = 'gl-card-shine';
        imageWrap.append(image, shine);

        const info = document.createElement('div');
        info.className = 'gl-card-info';
        const title = document.createElement('h3');
        title.textContent = item.title || 'Gallery project';
        info.appendChild(title);
        if (item.location) {
            const location = document.createElement('p');
            location.textContent = item.location;
            info.appendChild(location);
        }
        const glow = document.createElement('div');
        glow.className = 'gl-card-glow';
        inner.append(imageWrap, info, glow);
        card.appendChild(inner);
        grid.appendChild(card);
        uploadedCards.set(item.id, card);

        if (window.addGalleryLightboxItem) {
            window.addGalleryLightboxItem(card, {
                src: imageUrl,
                alt: image.alt,
                title: title.textContent,
                location: item.location || ''
            });
        }
        updatePill(section);
    }

    document.querySelectorAll('.gl-section').forEach(section => {
        categoryNames.set(section.id, getSectionName(section));
        updatePill(section);
    });

    const channel = supabase.channel('public-gallery')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'gallery_categories' }, payload => {
            const category = payload.new;
            if (category && typeof category.name === 'string') {
                categoryNames.set(category.id, category.name);
                ensureSection(category.id, category.name);
            }
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'gallery_items' }, payload => {
            renderItem(payload.new);
        })
        .subscribe(state => {
            if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') {
                console.error('Live gallery updates are unavailable:', state);
            }
        });

    async function loadGallery() {
        const [{ data: categories, error: categoryError }, { data: items, error: itemError }] = await Promise.all([
            supabase.from('gallery_categories').select('id, name'),
            supabase.from('gallery_items').select('*').order('created_at', { ascending: true })
        ]);

        if (categoryError) throw categoryError;
        if (itemError) throw itemError;

        categories.forEach(category => {
            categoryNames.set(category.id, category.name);
            ensureSection(category.id, category.name);
        });
        items.forEach(renderItem);
    }

    loadGallery().catch(error => console.error('Could not load gallery uploads:', error));

    window.addEventListener('pagehide', () => {
        supabase.removeChannel(channel);
    }, { once: true });
})();
