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
    const loginForm = document.getElementById('admin-login-form');
    const loginSubmit = document.getElementById('admin-login-submit');
    const emailInput = document.getElementById('admin-email');
    const passwordInput = document.getElementById('admin-password');
    const adminStatus = document.getElementById('admin-status');
    const adminSession = document.getElementById('admin-session');
    const adminAccountLabel = document.getElementById('admin-account-label');
    const adminGalleryTools = document.getElementById('admin-gallery-tools');
    const galleryGrid = document.getElementById('gallery-delete-grid');
    const galleryEmpty = document.getElementById('gallery-empty');
    const refreshButton = document.getElementById('gallery-refresh');
    const selectAllButton = document.getElementById('gallery-select-all');
    const clearSelectionButton = document.getElementById('gallery-clear-selection');
    const deleteSelectedButton = document.getElementById('gallery-delete-selected');
    const signOutButton = document.getElementById('admin-sign-out');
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

    function showAdminStatus(message, isError) {
        adminStatus.textContent = message;
        adminStatus.dataset.error = isError ? 'true' : 'false';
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

    let adminItems = [];
    let selectedItemIds = new Set();
    let isGalleryAdmin = false;
    let currentUserId = null;

    function updateSelectionControls() {
        const selectedCount = selectedItemIds.size;
        deleteSelectedButton.textContent = `Delete selected (${selectedCount})`;
        deleteSelectedButton.disabled = !isGalleryAdmin || selectedCount === 0;
        selectAllButton.disabled = adminItems.length === 0;
        clearSelectionButton.disabled = selectedCount === 0;
    }

    function renderAdminGallery() {
        galleryGrid.replaceChildren();
        adminItems.forEach(item => {
            const card = document.createElement('label');
            card.className = 'gallery-delete-card';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = item.id;
            checkbox.checked = selectedItemIds.has(item.id);
            checkbox.setAttribute('aria-label', `Select ${item.title} for deletion`);
            if (checkbox.checked) card.classList.add('selected');

            const image = document.createElement('img');
            image.src = supabase.storage.from('gallery').getPublicUrl(item.storage_path).data.publicUrl;
            image.alt = item.title;
            image.loading = 'lazy';

            const details = document.createElement('span');
            details.className = 'gallery-delete-details';
            const title = document.createElement('strong');
            title.textContent = item.title;
            const category = document.createElement('span');
            category.textContent = item.category_name;
            details.append(title, category);
            if (item.location) {
                const location = document.createElement('span');
                location.textContent = item.location;
                details.appendChild(location);
            }

            card.append(checkbox, image, details);
            galleryGrid.appendChild(card);
        });
        galleryEmpty.hidden = adminItems.length > 0;
        updateSelectionControls();
    }

    async function loadAdminGallery() {
        if (!isGalleryAdmin) return;
        refreshButton.disabled = true;
        showAdminStatus('Loading gallery photos...', false);
        try {
            const pageSize = 500;
            const items = [];
            let offset = 0;
            while (true) {
                const { data, error } = await supabase
                    .from('gallery_items')
                    .select('id, title, location, category_name, storage_path')
                    .order('created_at', { ascending: false })
                    .order('id', { ascending: false })
                    .range(offset, offset + pageSize - 1);
                if (error) throw error;
                items.push(...data);
                if (data.length < pageSize) break;
                offset += pageSize;
            }

            adminItems = items;
            selectedItemIds = new Set();
            renderAdminGallery();
            showAdminStatus(`${items.length} gallery photo${items.length === 1 ? '' : 's'} loaded.`, false);
            return true;
        } catch (error) {
            console.error('Could not load gallery photos for deletion:', error);
            showAdminStatus(`Could not load gallery photos: ${error.message || 'Please try again.'}`, true);
            return false;
        } finally {
            refreshButton.disabled = false;
        }
    }

    function applyAdminSession(session) {
        const user = session && session.user;
        const userId = user ? user.id : null;
        const canManage = Boolean(user && user.app_metadata && user.app_metadata.role === 'admin');
        const becameAdmin = canManage && (!isGalleryAdmin || currentUserId !== userId);

        currentUserId = userId;
        isGalleryAdmin = canManage;
        loginForm.hidden = Boolean(user);
        loginSubmit.disabled = !supabaseReady;
        adminSession.hidden = !user;
        adminGalleryTools.hidden = !canManage;
        if (user) {
            adminAccountLabel.textContent = `Signed in as ${user.email || 'admin'}`;
            if (!canManage) {
                showAdminStatus('This account is signed in but does not have gallery admin permission.', true);
                adminItems = [];
                selectedItemIds.clear();
                renderAdminGallery();
            } else if (becameAdmin) {
                window.setTimeout(() => {
                    loadAdminGallery();
                }, 0);
            }
        } else {
            adminItems = [];
            selectedItemIds.clear();
            renderAdminGallery();
            showAdminStatus(supabaseReady ? 'Sign in with an admin account to manage gallery photos.' : 'Configure Supabase before signing in.', !supabaseReady);
        }
        updateSelectionControls();
    }

    loginForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!supabaseReady) {
            showAdminStatus('Add your Supabase Project URL and publishable key before signing in.', true);
            return;
        }
        loginSubmit.disabled = true;
        loginSubmit.textContent = 'Signing in...';
        showAdminStatus('Signing in...', false);
        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: emailInput.value.trim(),
                password: passwordInput.value
            });
            if (error) throw error;
            passwordInput.value = '';
        } catch (error) {
            console.error('Gallery admin sign-in failed:', error);
            showAdminStatus(`Sign-in failed: ${error.message || 'Please try again.'}`, true);
        } finally {
            loginSubmit.disabled = false;
            loginSubmit.textContent = 'Sign in to manage photos';
        }
    });

    signOutButton.addEventListener('click', async () => {
        signOutButton.disabled = true;
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
        } catch (error) {
            console.error('Gallery admin sign-out failed:', error);
            showAdminStatus(`Sign-out failed: ${error.message || 'Please try again.'}`, true);
        } finally {
            signOutButton.disabled = false;
        }
    });

    galleryGrid.addEventListener('change', event => {
        const checkbox = event.target;
        if (!checkbox.matches('input[type="checkbox"]')) return;
        if (checkbox.checked) {
            selectedItemIds.add(checkbox.value);
            checkbox.closest('.gallery-delete-card').classList.add('selected');
        } else {
            selectedItemIds.delete(checkbox.value);
            checkbox.closest('.gallery-delete-card').classList.remove('selected');
        }
        updateSelectionControls();
    });

    refreshButton.addEventListener('click', loadAdminGallery);

    selectAllButton.addEventListener('click', () => {
        selectedItemIds = new Set(adminItems.map(item => item.id));
        renderAdminGallery();
    });

    clearSelectionButton.addEventListener('click', () => {
        selectedItemIds.clear();
        renderAdminGallery();
    });

    deleteSelectedButton.addEventListener('click', async () => {
        if (!isGalleryAdmin) return;
        const selectedItems = adminItems.filter(item => selectedItemIds.has(item.id));
        if (!selectedItems.length) return;
        const confirmed = window.confirm(`Delete ${selectedItems.length} selected photo${selectedItems.length === 1 ? '' : 's'} from the gallery? This cannot be undone.`);
        if (!confirmed) return;

        deleteSelectedButton.disabled = true;
        refreshButton.disabled = true;
        const failures = [];
        let deletedCount = 0;
        let cleanupFailures = 0;

        for (const item of selectedItems) {
            try {
                const { data, error } = await supabase
                    .from('gallery_items')
                    .delete()
                    .eq('id', item.id)
                    .select('id')
                    .maybeSingle();
                if (error) throw error;
                if (!data) throw new Error('The photo was not deleted. Check admin permissions and refresh the gallery.');
                deletedCount++;

                const { error: storageError } = await supabase.storage
                    .from('gallery')
                    .remove([item.storage_path]);
                if (storageError) {
                    cleanupFailures++;
                    failures.push(`${item.title}: removed from the gallery, but its image file could not be cleaned up (${storageError.message}).`);
                }
            } catch (error) {
                failures.push(`${item.title}: ${error.message || 'Delete failed.'}`);
            }
        }

        const refreshed = await loadAdminGallery();

        if (failures.length) {
            console.error('Some gallery photo deletions failed:', failures);
            const summary = `${deletedCount} photo${deletedCount === 1 ? '' : 's'} removed from the gallery${cleanupFailures ? `; ${cleanupFailures} image file${cleanupFailures === 1 ? '' : 's'} could not be cleaned up` : ''}.`;
            showAdminStatus(`${summary} ${failures.join(' ')}${refreshed ? '' : ' The gallery list could not be refreshed; try Refresh photos.'}`, true);
        } else {
            showAdminStatus(`${deletedCount} photo${deletedCount === 1 ? '' : 's'} deleted from the gallery.${refreshed ? '' : ' The gallery list could not be refreshed; try Refresh photos.'}`, !refreshed);
        }
    });

    if (supabaseReady) {
        supabase.auth.onAuthStateChange((_event, session) => {
            applyAdminSession(session);
        });
        supabase.auth.getSession().then(({ data, error }) => {
            if (error) throw error;
            applyAdminSession(data.session);
        }).catch(error => {
            console.error('Could not check gallery admin session:', error);
            showAdminStatus(`Could not check sign-in status: ${error.message || 'Please refresh the page.'}`, true);
        });
    } else {
        loginSubmit.disabled = true;
        showAdminStatus('Configure Supabase before signing in.', true);
    }
})();
