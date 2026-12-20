import { supabase } from './supabase.js';

const authForm = document.getElementById('auth-form');
const authEmail = document.getElementById('auth-email');
const authPassword = document.getElementById('auth-password');
const authMessage = document.getElementById('auth-message');
const viewAuth = document.getElementById('view-auth');
const btnMenu = document.getElementById('btn-menu');
const iconHamburger = document.getElementById('icon-hamburger');
const iconClose = document.getElementById('icon-close');
const viewSuggest = document.getElementById('view-suggest');
const viewManage = document.getElementById('view-manage');
const suggestedDishEl = document.getElementById('suggested-dish');
const btnSuggest = document.getElementById('btn-suggest');
const addForm = document.getElementById('add-form');
const dishInput = document.getElementById('dish-input');
const dishCountBadge = document.getElementById('dish-count-badge');
const dishListEl = document.getElementById('dish-list');
const btnSignout = document.getElementById('btn-signout');
const toastEl = document.getElementById('toast');

let user = null;
let dishes = [];
let lastDishId = null;
let editingDishId = null;
let isMenuOpen = false;
let sessionVersion = 0;
let toastTimeout;

function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toastEl.classList.add('hidden');
    }, 2500);
}

function showAuthMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.classList.toggle('hidden', !message);
    authMessage.classList.toggle('text-red-700', isError);
    authMessage.classList.toggle('text-[#111111]', !isError);
}

function renderViews() {
    const isAuthenticated = Boolean(user);
    viewAuth.classList.toggle('hidden', isAuthenticated);
    btnMenu.classList.toggle('hidden', !isAuthenticated);
    btnMenu.setAttribute('aria-expanded', String(isMenuOpen));
    iconHamburger.classList.toggle('hidden', isMenuOpen);
    iconClose.classList.toggle('hidden', !isMenuOpen);
    viewSuggest.classList.toggle('hidden', !isAuthenticated || isMenuOpen);
    viewManage.classList.toggle('hidden', !isAuthenticated || !isMenuOpen);
    viewManage.classList.toggle('flex', isAuthenticated && isMenuOpen);
}

async function fetchDishes(userId) {
    const { data, error } = await supabase
        .from('dishes')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data ?? [];
}

function renderList() {
    dishCountBadge.textContent = String(dishes.length);
    dishListEl.replaceChildren();

    if (dishes.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'text-xs font-semibold text-center text-[#111111]/60 py-4';
        empty.textContent = 'Aucun plat pour le moment.';
        dishListEl.appendChild(empty);
        return;
    }

    dishes.forEach((dish) => {
        const li = document.createElement('li');
        li.className = 'flex items-center justify-between gap-2 bg-[#FFC900]/30 neo-border rounded-xl px-3 py-2 text-sm font-bold text-[#111111]';

        if (dish.id === editingDishId) {
            const editForm = document.createElement('form');
            editForm.className = 'flex w-full min-w-0 items-center gap-2';

            const editInput = document.createElement('input');
            editInput.type = 'text';
            editInput.maxLength = 55;
            editInput.required = true;
            editInput.value = dish.name;
            editInput.setAttribute('aria-label', `Modifier ${dish.name}`);
            editInput.className = 'neo-input min-w-0 flex-1 rounded-lg bg-[#FFFFFF] px-2 py-1.5 text-sm font-semibold text-[#111111]';

            const saveButton = document.createElement('button');
            saveButton.type = 'submit';
            saveButton.setAttribute('aria-label', 'Enregistrer la modification');
            saveButton.className = 'neo-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-[#FFFFFF] cursor-pointer';
            saveButton.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>';

            const cancelButton = document.createElement('button');
            cancelButton.type = 'button';
            cancelButton.setAttribute('aria-label', 'Annuler la modification');
            cancelButton.className = 'neo-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#111111] cursor-pointer';
            cancelButton.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="m6 6 12 12"/><path d="m18 6-12 12"/></svg>';

            editForm.addEventListener('submit', (event) => {
                event.preventDefault();
                void updateDishName(dish.id, editInput.value);
            });
            cancelButton.addEventListener('click', () => {
                editingDishId = null;
                renderList();
            });

            editForm.append(editInput, saveButton, cancelButton);
            li.appendChild(editForm);
            dishListEl.appendChild(li);
            requestAnimationFrame(() => editInput.focus());
            return;
        }

        const nameSpan = document.createElement('span');
        nameSpan.className = 'min-w-0 flex-1 truncate';
        nameSpan.textContent = dish.name;

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.setAttribute('aria-label', `Modifier ${dish.name}`);
        editBtn.className = 'neo-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFC900] text-[#111111] cursor-pointer disabled:opacity-50';
        editBtn.disabled = dish.id.startsWith('pending-');
        editBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>';
        editBtn.addEventListener('click', () => {
            editingDishId = dish.id;
            renderList();
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.setAttribute('aria-label', `Supprimer ${dish.name}`);
        delBtn.className = 'neo-btn bg-[#FF9088] hover:bg-[#F04E2A] hover:text-[#FFFFFF] text-[#111111] w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50';
        delBtn.disabled = dish.id.startsWith('pending-');
        delBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
                <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
            </svg>
        `;
        delBtn.addEventListener('click', () => {
            void deleteDish(dish.id);
        });

        li.append(nameSpan, editBtn, delBtn);
        dishListEl.appendChild(li);
    });
}

async function updateDishName(dishId, value) {
    const newName = value.trim();
    const dish = dishes.find((item) => item.id === dishId);
    if (!dish || !user) return;
    if (!newName) {
        showToast('Le nom du plat ne peut pas être vide.');
        return;
    }
    if (dishes.some((item) => item.id !== dishId && item.name.toLocaleLowerCase() === newName.toLocaleLowerCase())) {
        showToast('Ce plat existe déjà dans ta liste.');
        return;
    }

    const previousName = dish.name;
    const requestedUserId = user.id;
    const requestedVersion = sessionVersion;
    dish.name = newName;
    editingDishId = null;
    renderList();

    try {
        const { data, error } = await supabase
            .from('dishes')
            .update({ name: newName })
            .eq('id', dishId)
            .eq('user_id', requestedUserId)
            .select('id')
            .maybeSingle();

        if (error) throw error;
        if (!data) throw new Error('Le plat n’a pas été trouvé dans ton compte.');
        if (requestedVersion === sessionVersion && user?.id === requestedUserId) {
            showToast('Plat modifié !');
        }
    } catch (error) {
        if (requestedVersion !== sessionVersion || user?.id !== requestedUserId) return;
        const currentDish = dishes.find((item) => item.id === dishId);
        if (currentDish) currentDish.name = previousName;
        renderList();
        showToast(`Impossible de modifier le plat : ${error.message}`);
    }
}

async function refreshDishes(expectedVersion = sessionVersion) {
    if (!user) return false;
    const requestedUserId = user.id;
    try {
        const loadedDishes = await fetchDishes(requestedUserId);
        if (expectedVersion !== sessionVersion || user?.id !== requestedUserId) return false;
        dishes = loadedDishes;
        renderList();
        return true;
    } catch (error) {
        if (expectedVersion === sessionVersion && user?.id === requestedUserId) {
            showToast(`Impossible de charger les plats : ${error.message}`);
        }
        return false;
    }
}

async function handleUser(nextUser) {
    const nextUserId = nextUser?.id ?? null;
    if ((user?.id ?? null) === nextUserId) return;

    user = nextUser;
    sessionVersion += 1;
    const currentVersion = sessionVersion;
    isMenuOpen = false;
    lastDishId = null;
    editingDishId = null;
    dishes = [];
    renderViews();
    renderList();

    if (!user) {
        suggestedDishEl.textContent = '—';
        authForm.reset();
        showAuthMessage('');
        return;
    }

    suggestedDishEl.textContent = 'Chargement…';
    const loaded = await refreshDishes(currentVersion);
    if (currentVersion === sessionVersion && user) {
        if (!loaded) {
            suggestedDishEl.textContent = 'Impossible de charger tes plats';
        } else {
            displayRandomDish();
        }
    }
}

function displayRandomDish() {
    if (dishes.length === 0) {
        lastDishId = null;
        suggestedDishEl.textContent = 'Ajoute un plat via le menu';
        return;
    }

    const alternatives = dishes.filter((dish) => dish.id !== lastDishId);
    const choices = alternatives.length ? alternatives : dishes;
    const nextDish = choices[Math.floor(Math.random() * choices.length)];
    lastDishId = nextDish.id;

    suggestedDishEl.classList.remove('animate-pop');
    void suggestedDishEl.offsetWidth;
    suggestedDishEl.textContent = nextDish.name;
    suggestedDishEl.classList.add('animate-pop');
}

async function suggestDish() {
    if (!user) return;
    const requestedUserId = user.id;
    const requestedVersion = sessionVersion;
    btnSuggest.disabled = true;

    try {
        dishes = await fetchDishes(requestedUserId);
        if (requestedVersion !== sessionVersion || user?.id !== requestedUserId) return;
        renderList();

        if (dishes.length === 0) {
            displayRandomDish();
            return;
        }

        displayRandomDish();
    } catch (error) {
        if (requestedVersion === sessionVersion && user?.id === requestedUserId) {
            showToast(`Impossible de suggérer un plat : ${error.message}`);
        }
    } finally {
        btnSuggest.disabled = false;
    }
}

async function addDish(name, temporaryId, requestedUserId, requestedVersion) {
    try {
        const { data, error } = await supabase
            .from('dishes')
            .insert({ name, user_id: requestedUserId })
            .select('*')
            .single();

        if (error) throw error;
        if (requestedVersion !== sessionVersion || user?.id !== requestedUserId) return;

        dishes = dishes.map((dish) => dish.id === temporaryId ? data : dish);
        renderList();
        showToast('Plat ajouté !');
    } catch (error) {
        if (requestedVersion !== sessionVersion || user?.id !== requestedUserId) return;
        dishes = dishes.filter((dish) => dish.id !== temporaryId);
        dishInput.value = name;
        renderList();
        showToast(`Impossible d’ajouter le plat : ${error.message}`);
    }
}

async function deleteDish(dishId) {
    const dishIndex = dishes.findIndex((dish) => dish.id === dishId);
    if (dishIndex === -1 || !user) return;

    const [dish] = dishes.splice(dishIndex, 1);
    const previousLastDishId = lastDishId;
    const requestedUserId = user.id;
    const requestedVersion = sessionVersion;
    if (lastDishId === dishId) {
        lastDishId = null;
        suggestedDishEl.textContent = dishes.length
            ? 'Choisis un autre plat !'
            : 'Ajoute un plat via le menu';
    }
    renderList();

    try {
        const { data, error } = await supabase
            .from('dishes')
            .delete()
            .eq('id', dishId)
            .eq('user_id', requestedUserId)
            .select('id')
            .maybeSingle();

        if (error) throw error;
        if (!data) throw new Error('Le plat n’a pas été trouvé dans ton compte.');
        if (requestedVersion === sessionVersion && user?.id === requestedUserId) {
            showToast('Plat supprimé');
        }
    } catch (error) {
        if (requestedVersion !== sessionVersion || user?.id !== requestedUserId) return;
        dishes.splice(Math.min(dishIndex, dishes.length), 0, dish);
        lastDishId = previousLastDishId;
        renderList();
        showToast(`Impossible de supprimer le plat : ${error.message}`);
    }
}

authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!event.submitter) return;

    const action = event.submitter.value;
    const buttons = authForm.querySelectorAll('button[type="submit"]');
    buttons.forEach((button) => {
        button.disabled = true;
    });
    showAuthMessage('');

    try {
        const credentials = {
            email: authEmail.value.trim(),
            password: authPassword.value,
        };
        const { data, error } = action === 'signup'
            ? await supabase.auth.signUp(credentials)
            : await supabase.auth.signInWithPassword(credentials);

        if (error) throw error;

        if (!data.session) {
            showAuthMessage('Compte créé. Vérifie ton e-mail pour confirmer ton adresse.');
            authPassword.value = '';
            return;
        }

        showAuthMessage('');
        await handleUser(data.user);
    } catch (error) {
        showAuthMessage(error.message, true);
    } finally {
        buttons.forEach((button) => {
            button.disabled = false;
        });
    }
});

addForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = dishInput.value.trim();
    if (!name || !user) return;

    if (dishes.some((dish) => dish.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
        showToast('Déjà dans ta liste !');
        return;
    }

    const requestedUserId = user.id;
    const requestedVersion = sessionVersion;
    const temporaryId = `pending-${crypto.randomUUID()}`;
    dishes.unshift({
        id: temporaryId,
        name,
        user_id: requestedUserId,
        created_at: new Date().toISOString(),
    });
    dishInput.value = '';
    renderList();
    void addDish(name, temporaryId, requestedUserId, requestedVersion);
});

btnMenu.addEventListener('click', () => {
    if (!user) return;
    isMenuOpen = !isMenuOpen;
    renderViews();
    if (isMenuOpen) {
        void refreshDishes();
        dishInput.focus();
    }
});

btnSuggest.addEventListener('click', () => {
    void suggestDish();
});

btnSignout.addEventListener('click', async () => {
    btnSignout.disabled = true;
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        await handleUser(null);
    } catch (error) {
        showToast(`Impossible de se déconnecter : ${error.message}`);
    } finally {
        btnSignout.disabled = false;
    }
});

supabase.auth.onAuthStateChange((_event, session) => {
    void handleUser(session?.user ?? null);
});

supabase.auth.getSession()
    .then(({ data, error }) => {
        if (error) {
            showAuthMessage(`Impossible de vérifier la session : ${error.message}`, true);
            return;
        }
        void handleUser(data.session?.user ?? null);
    })
    .catch((error) => {
        showAuthMessage(`Impossible de vérifier la session : ${error.message}`, true);
    });

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .catch((error) => console.error('Échec de l’enregistrement du service worker :', error));
    });
}

renderList();