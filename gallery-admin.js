import { supabase, supabaseReady } from './supabase-client.js';

(function () {
    'use strict';

    const form = document.getElementById('gallery-upload-form');
    const categorySelect = document.getElementById('gallery-category');
    const newCategoryField = document.getElementById('new-category-field');
    const newCategoryInput = document.getElementById('new-category-name');
    const titleInput = document.getElementById('gallery-title');
    const locationInput = document.getElementById('gallery-location');
    const imageInput = document.getElementById('gallery-image');
    const submitButton = document.getElementById('upload-submit');
    const status = document.getElementById('upload-status');
    const preview = document.getElementById('upload-preview');
    const previewImage = document.getElementById('preview-image');
    const maxFileSize = 5 * 1024 * 1024;
    const allowedTypes = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp'
    };
    const knownCategories = new Map([
        ['houses', 'Residential Homes'],
        ['interiors', 'Premium Interiors'],
        ['schools', 'Schools & Institutes']
    ]);

    function showStatus(message, isError) {
        status.textContent = message;
        status.dataset.error = isError ? 'true' : 'false';
    }

    async function loadCategories() {
        const { data, error } = await supabase
            .from('gallery_categories')
            .select('id, name')
            .order('name');

        if (error) throw error;

        data.forEach(category => {
            knownCategories.set(category.id, category.name);
            if (categorySelect.querySelector(`option[value="${category.id}"]`)) return;
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            categorySelect.insertBefore(option, categorySelect.lastElementChild);
        });
    }

    if (!supabaseReady) {
        showStatus('Supabase is not configured yet. Follow the setup steps below to enable uploads.', true);
    } else {
        loadCategories().then(() => {
            submitButton.disabled = false;
        }).catch(error => {
            console.error('Could not load gallery headings:', error);
            showStatus('Could not load headings from Supabase. Check the setup and refresh this page.', true);
        });
    }

    categorySelect.addEventListener('change', () => {
        const isNewCategory = categorySelect.value === '__new__';
        newCategoryField.hidden = !isNewCategory;
        newCategoryInput.required = isNewCategory;
    });

    let previewUrl = '';
    imageInput.addEventListener('change', () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        const file = imageInput.files && imageInput.files[0];
        if (!file) {
            preview.hidden = true;
            return;
        }
        if (!allowedTypes[file.type] || file.size > maxFileSize) {
            preview.hidden = true;
            showStatus('Choose a JPG, PNG or WebP image up to 5 MB.', true);
            imageInput.value = '';
            return;
        }
        previewUrl = URL.createObjectURL(file);
        previewImage.src = previewUrl;
        preview.hidden = false;
        showStatus('', false);
    });

    async function resolveCategory() {
        const selectedId = categorySelect.value;
        if (selectedId !== '__new__') {
            return { id: selectedId, name: knownCategories.get(selectedId) || selectedId };
        }

        const name = newCategoryInput.value.trim();
        if (name.length < 2) throw new Error('Enter a heading with at least 2 characters.');
        const existing = Array.from(knownCategories.entries()).find(([, categoryName]) =>
            categoryName.toLocaleLowerCase() === name.toLocaleLowerCase()
        );
        if (existing) return { id: existing[0], name: existing[1] };

        const normalized = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const baseId = normalized || `category-${crypto.randomUUID()}`;
        const id = knownCategories.has(baseId) ? `custom-${baseId}` : baseId;
        const { data, error } = await supabase
            .from('gallery_categories')
            .insert({ id, name })
            .select('id, name')
            .single();

        if (error) throw error;
        knownCategories.set(data.id, data.name);
        return { id: data.id, name: data.name };
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!supabaseReady) {
            showStatus('Add your Supabase Project URL and publishable key before uploading.', true);
            return;
        }

        const file = imageInput.files && imageInput.files[0];
        if (!file || !allowedTypes[file.type] || file.size > maxFileSize) {
            showStatus('Choose a JPG, PNG or WebP image up to 5 MB.', true);
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = 'Uploading...';
        showStatus('Uploading image. Please keep this page open.', false);

        try {
            const category = await resolveCategory();
            const extension = allowedTypes[file.type];
            const storagePath = `${crypto.randomUUID()}.${extension}`;
            const { error: uploadError } = await supabase.storage
                .from('gallery')
                .upload(storagePath, file, {
                    cacheControl: '3600',
                    contentType: file.type,
                    upsert: false
                });
            if (uploadError) throw uploadError;

            const { error: insertError } = await supabase.from('gallery_items').insert({
                category_id: category.id,
                category_name: category.name,
                title: titleInput.value.trim(),
                location: locationInput.value.trim(),
                storage_path: storagePath
            });
            if (insertError) throw insertError;

            form.reset();
            newCategoryField.hidden = true;
            newCategoryInput.required = false;
            preview.hidden = true;
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            previewUrl = '';
            showStatus('Image uploaded. It is now visible in the gallery.', false);
        } catch (error) {
            console.error('Gallery upload failed:', error);
            showStatus(`Upload failed: ${error.message || 'Please try again.'}`, true);
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Upload image';
        }
    });
})();
