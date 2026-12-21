/*
 * FOOD PROGRAM — общее хранилище, авторизация и действия модератора.
 * Проект работает без сервера: все данные сохраняются в localStorage браузера.
 */
(function () {
    'use strict';

    var KEYS = {
        users: 'users',
        currentUser: 'currentUser',
        pendingRecipes: 'pendingRecipes',
        content: 'foodProgramContent',
        moderationLog: 'moderationLog',
        questions: 'trainerQuestions'
    };

    var STATUS = {
        pending: 'на модерации',
        published: 'опубликован',
        rejected: 'отклонён'
    };

    var MODERATOR_EMAIL = 'ivashchuk_tatiana@mail.ru';
    // Хэш пароля модератора. Пароль в открытом виде в localStorage не сохраняется.
    var MODERATOR_PASSWORD_HASH = 'h_hZmcl1WZrFDO5EzMwcDM';

    var DEFAULT_RECIPES = [
        {
            id: 'omelet',
            name: 'Омлет с курицей',
            description: 'Сытный белковый завтрак, который готовится быстро. Курица делает омлет плотным и питательным — отличный старт дня.',
            calories: 420, protein: 38, fat: 24, carbs: 8,
            author: 'FOOD PROGRAM', status: STATUS.published, icon: '🍳', image: '',
            ingredients: [
                { name: 'Яйца', amount: '2 шт' },
                { name: 'Куриное филе', amount: '120 г' },
                { name: 'Молоко', amount: '30 мл' },
                { name: 'Соль, перец', amount: 'по вкусу' },
                { name: 'Масло для жарки', amount: '5 г' }
            ],
            steps: [
                'Нарежьте куриное филе небольшими кусочками и обжарьте на сковороде до готовности.',
                'Взбейте яйца с молоком, солью и перцем до однородной массы.',
                'Вылейте яичную смесь на сковороду к курице и готовьте на среднем огне под крышкой 5–7 минут.',
                'Подавайте горячим. При желании добавьте свежую зелень.'
            ],
            isBuiltin: true
        },
        {
            id: 'pasta',
            name: 'Паста с креветками',
            description: 'Лёгкая паста с креветками в сливочном соусе. Хороший вариант для обеда или ужина, когда хочется вкусно и без лишней сложности.',
            calories: 560, protein: 32, fat: 18, carbs: 62,
            author: 'FOOD PROGRAM', status: STATUS.published, icon: '🍝', image: '',
            ingredients: [
                { name: 'Паста', amount: '80 г (сухая)' },
                { name: 'Креветки', amount: '150 г' },
                { name: 'Сливки 10%', amount: '60 мл' },
                { name: 'Чеснок', amount: '1 зубчик' },
                { name: 'Пармезан', amount: '15 г' }
            ],
            steps: [
                'Отварите пасту до состояния аль денте согласно инструкции на упаковке.',
                'Обжарьте чеснок на сковороде, добавьте креветки и готовьте 2–3 минуты.',
                'Влейте сливки, прогрейте соус и добавьте тёртый пармезан.',
                'Смешайте пасту с соусом и подавайте сразу.'
            ],
            isBuiltin: true
        },
        {
            id: 'charlotte',
            name: 'Нежная шарлотка',
            description: 'Классическая домашняя шарлотка с мягкой текстурой и яблочным вкусом. Простой десерт, который получается у каждого.',
            calories: 310, protein: 7, fat: 9, carbs: 52,
            author: 'FOOD PROGRAM', status: STATUS.published, icon: '🥧', image: '',
            ingredients: [
                { name: 'Яблоки', amount: '3 шт' },
                { name: 'Яйца', amount: '3 шт' },
                { name: 'Мука', amount: '120 г' },
                { name: 'Сахар', amount: '80 г' },
                { name: 'Разрыхлитель', amount: '1 ч. л.' }
            ],
            steps: [
                'Взбейте яйца с сахаром до лёгкой пены.',
                'Добавьте муку и разрыхлитель, аккуратно перемешайте.',
                'Нарежьте яблоки и выложите в форму, залейте тестом.',
                'Выпекайте при 180°C около 30–35 минут до золотистой корочки.'
            ],
            isBuiltin: true
        },
        {
            id: 'bowl',
            name: 'Боул с лососем',
            description: 'Сбалансированный боул с лососем, рисом и свежими овощами. Подходит для плотного обеда и хорошо насыщает.',
            calories: 490, protein: 34, fat: 22, carbs: 38,
            author: 'FOOD PROGRAM', status: STATUS.published, icon: '🥗', image: '',
            ingredients: [
                { name: 'Лосось', amount: '120 г' },
                { name: 'Рис', amount: '70 г (сухой)' },
                { name: 'Авокадо', amount: '50 г' },
                { name: 'Огурец', amount: '60 г' },
                { name: 'Соевый соус', amount: '15 мл' }
            ],
            steps: [
                'Отварите рис до готовности.',
                'Лосось посолите и запеките или обжарьте до готовности.',
                'Нарежьте авокадо и огурец.',
                'Соберите боул: рис, лосось, овощи, заправьте соевым соусом.'
            ],
            isBuiltin: true
        },
        {
            id: 'syrniki',
            name: 'Сырники из творога',
            description: 'Мягкие сырники с хорошим количеством белка. Отличный вариант для завтрака или перекуса.',
            calories: 340, protein: 28, fat: 12, carbs: 30,
            author: 'FOOD PROGRAM', status: STATUS.published, icon: '🥞', image: '',
            ingredients: [
                { name: 'Творог 5%', amount: '200 г' },
                { name: 'Яйцо', amount: '1 шт' },
                { name: 'Рисовая мука', amount: '30 г' },
                { name: 'Подсластитель', amount: 'по вкусу' },
                { name: 'Ягоды', amount: 'для подачи' }
            ],
            steps: [
                'Смешайте творог, яйцо, муку и подсластитель до однородной массы.',
                'Сформируйте небольшие сырники.',
                'Обжарьте на антипригарной сковороде с двух сторон до золотистой корочки.',
                'Подавайте с ягодами или йогуртом.'
            ],
            isBuiltin: true
        }
    ];

    var DEFAULT_PLANS = [
        {
            id: 'protein',
            name: '120 г белка в день',
            description: 'Рацион с упором на белок для сытости и поддержания мышц.',
            calories: 1850, protein: 120, fat: 60, carbs: 200,
            meals: [
                { label: 'Завтрак: сырники из творога', recipeId: 'syrniki' },
                { label: 'Обед: боул с лососем', recipeId: 'bowl' },
                { label: 'Ужин: омлет с курицей', recipeId: 'omelet' }
            ],
            isBuiltin: true
        },
        {
            id: 'balanced',
            name: 'Никаких ограничений',
            description: 'Сбалансированный рацион без строгих запретов и сложных правил.',
            calories: 2100, protein: 90, fat: 75, carbs: 260,
            meals: [
                { label: 'Завтрак: омлет с курицей', recipeId: 'omelet' },
                { label: 'Обед: паста с креветками', recipeId: 'pasta' },
                { label: 'Десерт: нежная шарлотка', recipeId: 'charlotte' }
            ],
            isBuiltin: true
        },
        {
            id: 'vegan',
            name: 'Здоровый веган',
            description: 'Растительный план с полноценным белком и разнообразием вкусов.',
            calories: 1700, protein: 75, fat: 55, carbs: 230,
            meals: [
                { label: 'Обед: боул с овощами и лососем (адаптация)', recipeId: 'bowl' },
                { label: 'Десерт: нежная шарлотка', recipeId: 'charlotte' },
                { label: 'Смотреть все рецепты', url: 'recipes.html#recipes' }
            ],
            isBuiltin: true
        }
    ];

    function clone(value) {
        return value == null ? value : JSON.parse(JSON.stringify(value));
    }

    function readJSON(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : clone(fallback);
        } catch (error) {
            return clone(fallback);
        }
    }

    function writeJSON(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function makeId(prefix) {
        return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    }

    function normalizeEmail(email) {
        return String(email || '').trim().toLowerCase();
    }

    function hashPassword(password) {
        return 'h_' + btoa(unescape(encodeURIComponent(password))).split('').reverse().join('');
    }

    function normalizeStatus(status) {
        var value = String(status || '').toLowerCase();
        if (value === 'опубликован' || value === 'одобрено' || value === 'approved') return STATUS.published;
        if (value === 'отклонён' || value === 'отклонен' || value === 'rejected') return STATUS.rejected;
        return STATUS.pending;
    }

    function emptyUserData() {
        return {
            userRecipes: [],
            favoriteRecipes: [],
            favoritePlans: [],
            calculationHistory: [],
            questions: [],
            notifications: []
        };
    }

    function ensureUserData(user) {
        user.userData = user.userData || {};
        var defaults = emptyUserData();
        Object.keys(defaults).forEach(function (key) {
            if (!Array.isArray(user.userData[key])) user.userData[key] = [];
        });
        user.userData.userRecipes.forEach(function (recipe) {
            recipe.status = normalizeStatus(recipe.status);
            recipe.ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
            recipe.steps = Array.isArray(recipe.steps) ? recipe.steps : [];
        });
        return user;
    }

    function getUsers() {
        var users = readJSON(KEYS.users, {});
        return users && typeof users === 'object' && !Array.isArray(users) ? users : {};
    }

    function saveUsers(users) {
        writeJSON(KEYS.users, users);
    }

    function getCurrentEmail() {
        var email = normalizeEmail(localStorage.getItem('currentUser'));
        var users = getUsers();
        return email && users[email] ? email : null;
    }

    function getCurrentUser() {
        var email = getCurrentEmail();
        return email ? getUsers()[email] : null;
    }

    function isModerator(email) {
        var current = normalizeEmail(email || getCurrentEmail());
        var user = current ? getUsers()[current] : null;
        return !!user && (user.role === 'moderator' || current === MODERATOR_EMAIL);
    }

    function normalizeIngredient(ingredient) {
        if (ingredient && typeof ingredient === 'object') {
            return { name: String(ingredient.name || ''), amount: String(ingredient.amount || '') };
        }
        return { name: String(ingredient || ''), amount: '' };
    }

    function normalizeRecipe(recipe) {
        recipe = recipe || {};
        recipe.id = recipe.id || makeId('recipe');
        recipe.name = String(recipe.name || 'Без названия').replace(/^[«]+|[»]+$/g, '');
        recipe.description = String(recipe.description || recipe.desc || '');
        recipe.calories = Number(recipe.calories) || 0;
        recipe.protein = Number(recipe.protein) || 0;
        recipe.fat = Number(recipe.fat) || 0;
        recipe.carbs = Number(recipe.carbs) || 0;
        recipe.author = String(recipe.author || 'FOOD PROGRAM');
        recipe.status = normalizeStatus(recipe.status);
        recipe.icon = recipe.icon || '🥗';
        recipe.image = recipe.image || '';
        recipe.ingredients = (Array.isArray(recipe.ingredients) ? recipe.ingredients : []).map(normalizeIngredient);
        recipe.steps = Array.isArray(recipe.steps) ? recipe.steps.map(String) : [];
        recipe.createdAt = recipe.createdAt || new Date().toISOString();
        return recipe;
    }

    function normalizePlan(plan) {
        plan = plan || {};
        plan.id = plan.id || makeId('plan');
        plan.name = String(plan.name || 'План питания').replace(/^[«]+|[»]+$/g, '');
        plan.description = String(plan.description || plan.desc || '');
        plan.calories = Number(plan.calories) || 0;
        plan.protein = Number(plan.protein) || 0;
        plan.fat = Number(plan.fat) || 0;
        plan.carbs = Number(plan.carbs) || 0;
        plan.meals = Array.isArray(plan.meals) ? plan.meals : [];
        return plan;
    }

    function ensureInitialized() {
        var users = getUsers();
        if (!users[MODERATOR_EMAIL]) {
            users[MODERATOR_EMAIL] = {
                name: 'Модератор',
                email: MODERATOR_EMAIL,
                passwordHash: MODERATOR_PASSWORD_HASH,
                role: 'moderator',
                createdAt: new Date().toISOString(),
                userData: emptyUserData()
            };
        } else {
            users[MODERATOR_EMAIL].role = 'moderator';
            users[MODERATOR_EMAIL].name = users[MODERATOR_EMAIL].name || 'Модератор';
            users[MODERATOR_EMAIL].passwordHash = MODERATOR_PASSWORD_HASH;
            ensureUserData(users[MODERATOR_EMAIL]);
        }

        Object.keys(users).forEach(function (email) {
            users[email].email = users[email].email || email;
            ensureUserData(users[email]);
        });

        var content = readJSON(KEYS.content, null);
        if (!content || !Array.isArray(content.recipes) || !Array.isArray(content.plans)) {
            content = { version: 1, recipes: clone(DEFAULT_RECIPES), plans: clone(DEFAULT_PLANS) };
        }
        content.recipes = content.recipes.map(normalizeRecipe);
        content.plans = content.plans.map(normalizePlan);

        var pending = readJSON(KEYS.pendingRecipes, []);
        if (!Array.isArray(pending)) pending = [];
        var pendingById = {};
        pending.forEach(function (recipe) {
            var normalized = normalizeRecipe(recipe);
            if (normalized.status === STATUS.pending) pendingById[normalized.id] = normalized;
        });

        var publishedById = {};
        content.recipes.forEach(function (recipe) {
            if (recipe.status === STATUS.published) publishedById[recipe.id] = true;
        });

        Object.keys(users).forEach(function (email) {
            users[email].userData.userRecipes.forEach(function (recipe) {
                var normalized = normalizeRecipe(recipe);
                if (normalized.status === STATUS.pending && !publishedById[normalized.id]) {
                    pendingById[normalized.id] = clone(normalized);
                }
                if (normalized.status === STATUS.published && !publishedById[normalized.id]) {
                    content.recipes.push(clone(normalized));
                    publishedById[normalized.id] = true;
                }
            });
        });

        pending = Object.keys(pendingById).filter(function (id) {
            return !publishedById[id];
        }).map(function (id) { return pendingById[id]; });

        var questions = readJSON(KEYS.questions, []);
        if (!Array.isArray(questions)) questions = [];
        var questionIds = {};
        questions.forEach(function (question) { questionIds[question.id] = true; });
        Object.keys(users).forEach(function (email) {
            users[email].userData.questions.forEach(function (question) {
                if (!questionIds[question.id]) {
                    var fullQuestion = clone(question);
                    fullQuestion.email = fullQuestion.email || email;
                    fullQuestion.name = fullQuestion.name || users[email].name || email;
                    fullQuestion.status = fullQuestion.status || 'новый';
                    questions.push(fullQuestion);
                    questionIds[fullQuestion.id] = true;
                }
            });
        });

        try {
            saveUsers(users);
            writeJSON(KEYS.content, content);
            writeJSON(KEYS.pendingRecipes, pending);
            writeJSON(KEYS.questions, questions);
            if (!localStorage.getItem(KEYS.moderationLog)) writeJSON(KEYS.moderationLog, []);
        } catch (error) {
            // Интерфейс продолжит работать; при операциях записи ошибка будет показана пользователю.
        }
    }

    function getContent() {
        var content = readJSON(KEYS.content, { recipes: [], plans: [] });
        content.recipes = Array.isArray(content.recipes) ? content.recipes : [];
        content.plans = Array.isArray(content.plans) ? content.plans : [];
        return content;
    }

    function getPublicRecipes() {
        return getContent().recipes.filter(function (recipe) {
            return normalizeStatus(recipe.status) === STATUS.published;
        }).map(normalizeRecipe);
    }

    function getPlans() {
        return getContent().plans.map(normalizePlan);
    }

    function getPendingRecipes() {
        var pending = readJSON(KEYS.pendingRecipes, []);
        return Array.isArray(pending) ? pending.map(normalizeRecipe) : [];
    }

    function findRecipe(id) {
        var found = null;
        getContent().recipes.some(function (recipe) {
            if (recipe.id === id) { found = normalizeRecipe(recipe); return true; }
            return false;
        });
        if (found) return found;
        getPendingRecipes().some(function (recipe) {
            if (recipe.id === id) { found = recipe; return true; }
            return false;
        });
        if (found) return found;
        var users = getUsers();
        Object.keys(users).some(function (email) {
            return users[email].userData.userRecipes.some(function (recipe) {
                if (recipe.id === id) { found = normalizeRecipe(recipe); return true; }
                return false;
            });
        });
        return found;
    }

    function getRecipe(id) {
        var recipe = findRecipe(id);
        if (!recipe) return null;
        var email = getCurrentEmail();
        if (recipe.status === STATUS.published || isModerator(email) || (email && recipe.author === email)) {
            return recipe;
        }
        return null;
    }

    function getUserRecipes(email) {
        var users = getUsers();
        var user = users[normalizeEmail(email || getCurrentEmail())];
        return user ? user.userData.userRecipes.map(normalizeRecipe) : [];
    }

    function registerUser(name, email, password) {
        email = normalizeEmail(email);
        var users = getUsers();
        if (users[email]) throw new Error('Пользователь с такой почтой уже зарегистрирован.');
        users[email] = {
            name: String(name || '').trim(),
            email: email,
            passwordHash: hashPassword(password),
            role: 'user',
            createdAt: new Date().toISOString(),
            userData: emptyUserData()
        };
        saveUsers(users);
        localStorage.setItem(KEYS.currentUser, email);
        return users[email];
    }

    function loginUser(email, password) {
        email = normalizeEmail(email);
        var user = getUsers()[email];
        if (!user || user.passwordHash !== hashPassword(password)) {
            throw new Error('Неверная почта или пароль.');
        }
        localStorage.setItem(KEYS.currentUser, email);
        return user;
    }

    function logout() {
        localStorage.removeItem(KEYS.currentUser);
    }

    function addUserRecipe(recipe) {
        var email = getCurrentEmail();
        if (!email) throw new Error('Войдите в аккаунт, чтобы добавить рецепт.');
        var users = getUsers();
        if (!users[email]) throw new Error('Сессия не найдена. Войдите в аккаунт снова.');
        var normalized = normalizeRecipe(recipe);
        normalized.id = makeId('recipe');
        normalized.author = email;
        normalized.status = STATUS.pending;
        normalized.createdAt = new Date().toISOString();
        users[email].userData.userRecipes.push(clone(normalized));
        saveUsers(users);
        var pending = getPendingRecipes();
        pending.push(clone(normalized));
        writeJSON(KEYS.pendingRecipes, pending);
        return normalized;
    }

    function toggleFavorite(type, id) {
        var email = getCurrentEmail();
        if (!email) return null;
        var key = type === 'plan' ? 'favoritePlans' : 'favoriteRecipes';
        var users = getUsers();
        var list = users[email].userData[key];
        var index = list.indexOf(id);
        var added = index === -1;
        if (added) list.push(id); else list.splice(index, 1);
        saveUsers(users);
        return added;
    }

    function isFavorite(type, id) {
        var email = getCurrentEmail();
        if (!email) return false;
        var key = type === 'plan' ? 'favoritePlans' : 'favoriteRecipes';
        return getUsers()[email].userData[key].indexOf(id) !== -1;
    }

    function getFavoriteItems(type) {
        var email = getCurrentEmail();
        if (!email) return [];
        var users = getUsers();
        var key = type === 'plan' ? 'favoritePlans' : 'favoriteRecipes';
        var ids = users[email].userData[key];
        var source = type === 'plan' ? getPlans() : getPublicRecipes();
        return source.filter(function (item) { return ids.indexOf(item.id) !== -1; });
    }

    function addModerationLog(action, recipe, comment) {
        var log = readJSON(KEYS.moderationLog, []);
        log.push({
            id: makeId('log'),
            action: action,
            recipeId: recipe.id,
            recipeName: recipe.name,
            moderator: getCurrentEmail(),
            comment: comment || '',
            createdAt: new Date().toISOString()
        });
        writeJSON(KEYS.moderationLog, log);
    }

    function notificationForStatus(recipe, status, comment) {
        if (status === STATUS.published) {
            return 'Ваш рецепт «' + recipe.name + '» прошёл модерацию и теперь доступен всем пользователям';
        }
        return 'Ваш рецепт «' + recipe.name + '» отклонён модератором.' + (comment ? ' Причина: ' + comment : '');
    }

    function persistRecipeByModerator(recipe, action, comment, previousAuthor, previousStatus) {
        var content = getContent();
        var pending = getPendingRecipes();
        var users = getUsers();
        var normalized = normalizeRecipe(recipe);
        normalized.updatedAt = new Date().toISOString();
        if (comment) normalized.moderationComment = comment;
        if (action === 'approve' || action === 'reject' || action === 'delete') {
            normalized.moderatedAt = new Date().toISOString();
            normalized.moderatedBy = getCurrentEmail();
        }

        content.recipes = content.recipes.filter(function (item) { return item.id !== normalized.id; });
        pending = pending.filter(function (item) { return item.id !== normalized.id; });
        if (normalized.status === STATUS.published) content.recipes.push(clone(normalized));
        if (normalized.status === STATUS.pending) pending.push(clone(normalized));

        if (previousAuthor && users[previousAuthor] && previousAuthor !== normalized.author) {
            users[previousAuthor].userData.userRecipes = users[previousAuthor].userData.userRecipes.filter(function (item) {
                return item.id !== normalized.id;
            });
        }
        if (users[normalized.author]) {
            var ownRecipes = users[normalized.author].userData.userRecipes;
            var replaced = false;
            ownRecipes = ownRecipes.map(function (item) {
                if (item.id === normalized.id) { replaced = true; return clone(normalized); }
                return item;
            });
            if (!replaced) ownRecipes.push(clone(normalized));
            users[normalized.author].userData.userRecipes = ownRecipes;
            if (previousStatus !== normalized.status && (normalized.status === STATUS.published || normalized.status === STATUS.rejected)) {
                users[normalized.author].userData.notifications.push({
                    id: makeId('notice'),
                    type: normalized.status === STATUS.published ? 'approved' : 'rejected',
                    recipeId: normalized.id,
                    message: notificationForStatus(normalized, normalized.status, comment),
                    read: false,
                    createdAt: new Date().toISOString()
                });
            }
        }

        writeJSON(KEYS.content, content);
        writeJSON(KEYS.pendingRecipes, pending);
        saveUsers(users);
        addModerationLog(action, normalized, comment);
        return normalized;
    }

    function saveRecipeByModerator(id, values) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        var existing = id ? findRecipe(id) : null;
        var previousAuthor = existing ? existing.author : null;
        var previousStatus = existing ? existing.status : null;
        var recipe = existing || {
            id: makeId('recipe'),
            createdAt: new Date().toISOString(),
            icon: '🥗'
        };
        Object.keys(values || {}).forEach(function (key) { recipe[key] = values[key]; });
        recipe.id = existing ? existing.id : recipe.id;
        recipe.createdAt = existing ? existing.createdAt : recipe.createdAt;
        recipe.status = normalizeStatus(recipe.status || STATUS.published);
        return persistRecipeByModerator(recipe, existing ? 'edit' : 'create', recipe.moderationComment, previousAuthor, previousStatus);
    }

    function moderateRecipe(id, decision, comment) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        var recipe = findRecipe(id);
        if (!recipe) throw new Error('Рецепт не найден.');
        var previousStatus = recipe.status;
        var previousAuthor = recipe.author;
        recipe.status = decision === 'approve' ? STATUS.published : STATUS.rejected;
        recipe.moderationComment = String(comment || '').trim();
        return persistRecipeByModerator(recipe, decision === 'approve' ? 'approve' : 'reject', recipe.moderationComment, previousAuthor, previousStatus);
    }

    function deleteRecipe(id) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        var recipe = findRecipe(id);
        if (!recipe) throw new Error('Рецепт не найден.');
        var content = getContent();
        content.recipes = content.recipes.filter(function (item) { return item.id !== id; });
        writeJSON(KEYS.content, content);
        writeJSON(KEYS.pendingRecipes, getPendingRecipes().filter(function (item) { return item.id !== id; }));

        var users = getUsers();
        Object.keys(users).forEach(function (email) {
            users[email].userData.userRecipes = users[email].userData.userRecipes.map(function (item) {
                if (item.id !== id) return item;
                item.status = STATUS.rejected;
                item.moderationComment = 'Рецепт удалён модератором.';
                item.moderatedAt = new Date().toISOString();
                item.moderatedBy = getCurrentEmail();
                users[email].userData.notifications.push({
                    id: makeId('notice'),
                    type: 'rejected',
                    recipeId: id,
                    message: notificationForStatus(item, STATUS.rejected, 'Рецепт удалён модератором.'),
                    read: false,
                    createdAt: new Date().toISOString()
                });
                return item;
            });
        });
        saveUsers(users);
        addModerationLog('delete', recipe, 'Рецепт удалён с сайта.');
    }

    function savePlanByModerator(id, values) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        var content = getContent();
        var plan = normalizePlan(values || {});
        if (id) plan.id = id;
        plan.updatedAt = new Date().toISOString();
        var replaced = false;
        content.plans = content.plans.map(function (item) {
            if (item.id === plan.id) { replaced = true; return plan; }
            return item;
        });
        if (!replaced) content.plans.push(plan);
        writeJSON(KEYS.content, content);
        addModerationLog(replaced ? 'edit-plan' : 'create-plan', { id: plan.id, name: plan.name }, 'План питания сохранён.');
        return plan;
    }

    function deletePlan(id) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        var content = getContent();
        var plan = content.plans.filter(function (item) { return item.id === id; })[0];
        if (!plan) throw new Error('План не найден.');
        content.plans = content.plans.filter(function (item) { return item.id !== id; });
        writeJSON(KEYS.content, content);
        addModerationLog('delete-plan', plan, 'План питания удалён.');
    }

    function addQuestion(values) {
        var question = {
            id: makeId('question'),
            name: String(values.name || ''),
            email: normalizeEmail(values.email),
            topic: String(values.topic || 'Другое'),
            message: String(values.message || ''),
            status: 'новый',
            createdAt: new Date().toISOString()
        };
        var questions = readJSON(KEYS.questions, []);
        questions.push(question);
        writeJSON(KEYS.questions, questions);
        var users = getUsers();
        if (users[question.email]) {
            users[question.email].userData.questions.push(clone(question));
            saveUsers(users);
        }
        console.log('=== Вопрос тренеру (FOOD PROGRAM) ===');
        console.log('Имя:', question.name);
        console.log('Почта:', question.email);
        console.log('Тема:', question.topic);
        console.log('Сообщение:', question.message);
        console.log('=====================================');
        return question;
    }

    function getQuestions() {
        var questions = readJSON(KEYS.questions, []);
        return Array.isArray(questions) ? questions : [];
    }

    function setQuestionStatus(id, status) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        var questions = getQuestions();
        var changed = null;
        questions = questions.map(function (question) {
            if (question.id === id) {
                question.status = status;
                question.answeredAt = status === 'отвечен' ? new Date().toISOString() : null;
                changed = question;
            }
            return question;
        });
        writeJSON(KEYS.questions, questions);
        if (changed) {
            var users = getUsers();
            if (users[changed.email]) {
                users[changed.email].userData.questions = users[changed.email].userData.questions.map(function (question) {
                    return question.id === id ? clone(changed) : question;
                });
                saveUsers(users);
            }
            addModerationLog('question-status', { id: changed.id, name: 'Вопрос: ' + changed.topic }, 'Новый статус: ' + status);
        }
    }

    function deleteQuestion(id) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        var questions = getQuestions();
        var deleted = questions.filter(function (question) { return question.id === id; })[0];
        writeJSON(KEYS.questions, questions.filter(function (question) { return question.id !== id; }));
        if (deleted) {
            var users = getUsers();
            if (users[deleted.email]) {
                users[deleted.email].userData.questions = users[deleted.email].userData.questions.filter(function (question) {
                    return question.id !== id;
                });
                saveUsers(users);
            }
            addModerationLog('delete-question', { id: deleted.id, name: 'Вопрос: ' + deleted.topic }, deleted.email);
        }
    }

    function updateUserByModerator(email, values) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        var users = getUsers();
        if (!users[email]) throw new Error('Пользователь не найден.');
        if (values && values.name !== undefined) users[email].name = String(values.name).trim();
        saveUsers(users);
        addModerationLog('edit-user', { id: email, name: users[email].name || email }, 'Имя пользователя изменено.');
        return users[email];
    }

    function deleteUser(email) {
        if (!isModerator()) throw new Error('Доступно только модератору.');
        email = normalizeEmail(email);
        if (email === MODERATOR_EMAIL) throw new Error('Аккаунт модератора удалить нельзя.');
        var users = getUsers();
        if (!users[email]) throw new Error('Пользователь не найден.');
        var deletedName = users[email].name || email;
        delete users[email];
        saveUsers(users);
        var content = getContent();
        content.recipes = content.recipes.filter(function (recipe) { return recipe.author !== email; });
        writeJSON(KEYS.content, content);
        writeJSON(KEYS.pendingRecipes, getPendingRecipes().filter(function (recipe) { return recipe.author !== email; }));
        addModerationLog('delete-user', { id: email, name: deletedName }, 'Аккаунт, его рецепты и заявки на модерации удалены.');
    }

    function getModerationLog() {
        var log = readJSON(KEYS.moderationLog, []);
        return Array.isArray(log) ? log : [];
    }

    function getUnreadNotifications(email) {
        var users = getUsers();
        var user = users[normalizeEmail(email || getCurrentEmail())];
        return user ? user.userData.notifications.filter(function (notice) { return !notice.read; }) : [];
    }

    function markNotificationsRead(email) {
        email = normalizeEmail(email || getCurrentEmail());
        if (!email) return;
        var users = getUsers();
        if (!users[email]) return;
        users[email].userData.notifications.forEach(function (notice) { notice.read = true; });
        saveUsers(users);
    }

    function formatDate(value) {
        if (!value) return '—';
        var date = new Date(value);
        if (isNaN(date.getTime())) return '—';
        return date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    function goalName(goal) {
        return goal === 'lose' ? 'Снижение веса' : goal === 'gain' ? 'Набор массы' : 'Поддержание веса';
    }

    function recipeImageUrl(recipe) {
        if (!recipe || !recipe.image) return '';
        if (/^(data:|https?:|blob:|\/|\.\.\/)/.test(recipe.image)) return recipe.image;
        return '../images/' + recipe.image;
    }

    function showToast(message, type, duration) {
        if (!message || !document.body) return;
        var toast = document.getElementById('fpToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'fpToast';
            toast.className = 'fp-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            document.body.appendChild(toast);
        }
        window.clearTimeout(toast._hideTimer);
        toast.textContent = message;
        toast.className = 'fp-toast is-visible ' + (type ? 'fp-toast--' + type : '');
        toast._hideTimer = window.setTimeout(function () {
            toast.classList.remove('is-visible');
        }, duration || 4500);
    }

    function pagePath(file) {
        return window.location.pathname.indexOf('/pages/') !== -1 ? file : 'pages/' + file;
    }

    function renderHeader() {
        var email = getCurrentEmail();
        var user = email ? getUsers()[email] : null;
        var auth = document.getElementById('headerAuth');
        var userBlock = document.getElementById('headerUser');
        var userName = document.getElementById('headerUserName');
        var logoutButton = document.getElementById('logoutBtn');
        if (!auth && !userBlock) return;

        if (user) {
            if (auth) auth.style.display = 'none';
            if (userBlock) {
                userBlock.style.display = 'flex';
                if (!userBlock.querySelector('[data-fp-profile]')) {
                    var profileLink = document.createElement('a');
                    profileLink.className = 'header-profile-link';
                    profileLink.href = pagePath('profile.html');
                    profileLink.textContent = 'Кабинет';
                    profileLink.setAttribute('data-fp-profile', 'true');
                    userBlock.insertBefore(profileLink, userBlock.firstChild);
                }
                if (isModerator(email) && !userBlock.querySelector('[data-fp-moderator]')) {
                    var moderatorLink = document.createElement('a');
                    moderatorLink.className = 'header-profile-link header-profile-link--moderator';
                    moderatorLink.href = pagePath('moderator.html');
                    moderatorLink.textContent = 'Модерация';
                    moderatorLink.setAttribute('data-fp-moderator', 'true');
                    userBlock.insertBefore(moderatorLink, userBlock.querySelector('[data-fp-profile]'));
                }
            }
            if (userName) userName.textContent = user.name || email;
        } else {
            if (auth) auth.style.display = 'flex';
            if (userBlock) userBlock.style.display = 'none';
        }

        if (logoutButton && !logoutButton.getAttribute('data-fp-bound')) {
            logoutButton.setAttribute('data-fp-bound', 'true');
            logoutButton.addEventListener('click', function () {
                logout();
                window.location.href = window.location.pathname.indexOf('/pages/') !== -1 ? '../index.html' : 'index.html';
            });
        }
    }

    function showLoginNotifications() {
        var email = getCurrentEmail();
        if (!email) return;
        var unread = getUnreadNotifications(email);
        if (!unread.length) return;
        showToast(unread.map(function (notice) { return notice.message; }).join('\n'), 'info', 10000);
        markNotificationsRead(email);
    }

    function readImageFile(file) {
        return new Promise(function (resolve, reject) {
            if (!file) { resolve(''); return; }
            if (!file.type || file.type.indexOf('image/') !== 0) {
                reject(new Error('Выберите файл изображения.'));
                return;
            }
            if (file.size > 8 * 1024 * 1024) {
                reject(new Error('Размер изображения не должен превышать 8 МБ.'));
                return;
            }
            var reader = new FileReader();
            reader.onerror = function () { reject(new Error('Не удалось прочитать изображение.')); };
            reader.onload = function () {
                var image = new Image();
                image.onerror = function () { reject(new Error('Не удалось обработать изображение.')); };
                image.onload = function () {
                    try {
                        var maxSize = 1200;
                        var scale = Math.min(1, maxSize / Math.max(image.width, image.height));
                        var canvas = document.createElement('canvas');
                        canvas.width = Math.max(1, Math.round(image.width * scale));
                        canvas.height = Math.max(1, Math.round(image.height * scale));
                        var context = canvas.getContext('2d');
                        context.fillStyle = '#FFFFFF';
                        context.fillRect(0, 0, canvas.width, canvas.height);
                        context.drawImage(image, 0, 0, canvas.width, canvas.height);
                        resolve(canvas.toDataURL('image/jpeg', 0.82));
                    } catch (error) {
                        reject(new Error('Не удалось обработать изображение.'));
                    }
                };
                image.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    ensureInitialized();

    window.FoodProgram = {
        KEYS: KEYS,
        STATUS: STATUS,
        MODERATOR_EMAIL: MODERATOR_EMAIL,
        clone: clone,
        readJSON: readJSON,
        writeJSON: writeJSON,
        makeId: makeId,
        normalizeEmail: normalizeEmail,
        normalizeStatus: normalizeStatus,
        hashPassword: hashPassword,
        getUsers: getUsers,
        saveUsers: saveUsers,
        getCurrentEmail: getCurrentEmail,
        getCurrentUser: getCurrentUser,
        isModerator: isModerator,
        registerUser: registerUser,
        loginUser: loginUser,
        logout: logout,
        getContent: getContent,
        getPublicRecipes: getPublicRecipes,
        getPlans: getPlans,
        getPendingRecipes: getPendingRecipes,
        findRecipe: findRecipe,
        getRecipe: getRecipe,
        getUserRecipes: getUserRecipes,
        addUserRecipe: addUserRecipe,
        toggleFavorite: toggleFavorite,
        isFavorite: isFavorite,
        getFavoriteItems: getFavoriteItems,
        saveRecipeByModerator: saveRecipeByModerator,
        moderateRecipe: moderateRecipe,
        deleteRecipe: deleteRecipe,
        savePlanByModerator: savePlanByModerator,
        deletePlan: deletePlan,
        addQuestion: addQuestion,
        getQuestions: getQuestions,
        setQuestionStatus: setQuestionStatus,
        deleteQuestion: deleteQuestion,
        updateUserByModerator: updateUserByModerator,
        deleteUser: deleteUser,
        getModerationLog: getModerationLog,
        getUnreadNotifications: getUnreadNotifications,
        markNotificationsRead: markNotificationsRead,
        formatDate: formatDate,
        goalName: goalName,
        recipeImageUrl: recipeImageUrl,
        showToast: showToast,
        pagePath: pagePath,
        renderHeader: renderHeader,
        readImageFile: readImageFile
    };

    renderHeader();
    showLoginNotifications();
})();
