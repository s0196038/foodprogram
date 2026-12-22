/* FOOD PROGRAM — панель модератора. */
(function () {
    'use strict';

    var FP = window.FoodProgram;
    if (!FP || !document.getElementById('moderatorEmail')) return;

    var email = FP.getCurrentEmail();
    if (!email) {
        window.location.replace('login.html');
        return;
    }
    if (!FP.isModerator(email)) {
        window.location.replace('../index.html');
        return;
    }

    var currentRecipeImage = '';
    function syncEditorPlanNutrition(meals) {
        if (!FP.computePlanNutrition) return;
        var totals = FP.computePlanNutrition(meals);
        ['Calories', 'Protein', 'Fat', 'Carbs'].forEach(function (field) {
            var input = document.getElementById('editorPlan' + field);
            if (input) input.value = totals[field.toLowerCase()];
        });
    }

    var planMealsPicker = window.FoodProgramMealPicker
        ? window.FoodProgramMealPicker.create(document.getElementById('moderatorPlanMealPicker'), {
            onChange: function (meals) { syncEditorPlanNutrition(meals); }
        })
        : null;

    function element(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function emptyState(text) {
        return element('div', 'moderator-empty', text);
    }

    function statusClass(status) {
        if (status === FP.STATUS.published) return 'moderator-status--published';
        if (status === FP.STATUS.rejected) return 'moderator-status--rejected';
        return 'moderator-status--pending';
    }

    function actionButton(text, action, id, style) {
        var button = element('button', style || 'moderator-small-button', text);
        button.type = 'button';
        button.setAttribute('data-action', action);
        button.setAttribute('data-id', id);
        return button;
    }

    function allRecipes() {
        var byId = {};
        var users = FP.getUsers();
        Object.keys(users).forEach(function (userEmail) {
            users[userEmail].userData.userRecipes.forEach(function (recipe) { byId[recipe.id] = recipe; });
        });
        FP.getPendingRecipes().forEach(function (recipe) { byId[recipe.id] = recipe; });
        FP.getContent().recipes.forEach(function (recipe) { byId[recipe.id] = recipe; });
        return Object.keys(byId).map(function (id) { return byId[id]; }).sort(function (a, b) {
            return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        });
    }

    function switchTab(name) {
        document.querySelectorAll('[data-tab]').forEach(function (button) {
            button.classList.toggle('is-active', button.getAttribute('data-tab') === name);
        });
        document.querySelectorAll('[data-tab-panel]').forEach(function (panel) {
            panel.classList.toggle('is-active', panel.getAttribute('data-tab-panel') === name);
        });
    }

    function renderStats() {
        var pending = FP.getPendingRecipes();
        var pendingPlans = (FP.getAllUserPlans ? FP.getAllUserPlans() : []).filter(function (plan) {
            return FP.normalizeStatus(plan.status) === FP.STATUS.pending;
        });
        var published = FP.getPublicRecipes();
        var users = FP.getUsers();
        var newQuestions = FP.getQuestions().filter(function (question) { return question.status === 'новый'; });
        var totalPending = pending.length + pendingPlans.length;
        document.getElementById('moderatorPendingCount').textContent = totalPending;
        document.getElementById('moderatorPublishedCount').textContent = published.length;
        document.getElementById('moderatorUsersCount').textContent = Object.keys(users).length;
        document.getElementById('moderatorQuestionsCount').textContent = newQuestions.length;
        document.getElementById('pendingTabCount').textContent = totalPending;
    }

    function renderUserPlansModeration() {
        var container = document.getElementById('moderatorUserPlansList');
        if (!container) return;
        var plans = (FP.getAllUserPlans ? FP.getAllUserPlans() : []).filter(function (plan) {
            return FP.normalizeStatus(plan.status) === FP.STATUS.pending;
        });
        container.innerHTML = '';
        if (!plans.length) {
            container.appendChild(emptyState('Пользовательских рационов на модерации нет.'));
            return;
        }
        plans.forEach(function (plan) {
            var card = element('article', 'moderation-card');
            card.setAttribute('data-plan-card', plan.id);
            var main = element('div', 'moderation-card-main');
            var top = element('div', 'moderator-card-top');
            top.appendChild(element('h3', '', plan.name));
            top.appendChild(element('span', 'moderator-status moderator-status--pending', 'на модерации'));
            main.appendChild(top);
            main.appendChild(element('p', 'moderator-meta', 'Автор: ' + (plan.owner || plan.author || 'пользователь') + (plan.createdAt ? ' · ' + FP.formatDate(plan.createdAt) : '')));
            main.appendChild(element('p', 'moderator-description', plan.description));
            main.appendChild(element('p', 'moderator-macros', plan.calories + ' ккал · Б ' + plan.protein + ' · Ж ' + plan.fat + ' · У ' + plan.carbs + ' · Приёмов пищи: ' + (plan.meals ? plan.meals.length : 0)));
            card.appendChild(main);
            var actions = element('div', 'moderator-actions');
            var comment = element('textarea', 'moderator-comment-input');
            comment.placeholder = 'Комментарий для автора (необязательно)';
            comment.setAttribute('data-plan-moderation-comment', plan.id);
            actions.appendChild(comment);
            actions.appendChild(actionButton('Одобрить и опубликовать', 'approve-plan', plan.id, 'moderator-primary-button'));
            actions.appendChild(actionButton('Отклонить', 'reject-plan', plan.id, 'moderator-danger-button'));
            card.appendChild(actions);
            container.appendChild(card);
        });
    }

    function renderModeration() {
        var container = document.getElementById('moderationList');
        var pending = FP.getPendingRecipes().slice().reverse();
        container.innerHTML = '';
        if (!pending.length) {
            container.appendChild(emptyState('Новых заявок нет. Все отправленные рецепты проверены.'));
            return;
        }

        pending.forEach(function (recipe) {
            var card = element('article', 'moderation-card');
            card.setAttribute('data-recipe-card', recipe.id);
            var main = element('div', 'moderation-card-main');
            var top = element('div', 'moderator-card-top');
            top.appendChild(element('h3', '', recipe.name));
            top.appendChild(element('span', 'moderator-status ' + statusClass(recipe.status), recipe.status));
            main.appendChild(top);
            main.appendChild(element('p', 'moderator-meta', 'Автор: ' + recipe.author + ' · Отправлен: ' + FP.formatDate(recipe.createdAt)));
            main.appendChild(element('p', 'moderator-description', recipe.description));
            main.appendChild(element('p', 'moderator-macros', recipe.calories + ' ккал · Б ' + recipe.protein + ' г · Ж ' + recipe.fat + ' г · У ' + recipe.carbs + ' г · Ингредиентов: ' + recipe.ingredients.length));
            var open = element('a', 'moderator-small-button', 'Открыть подробно');
            open.href = 'recipe.html?id=' + encodeURIComponent(recipe.id);
            main.appendChild(open);
            card.appendChild(main);

            var actions = element('div', 'moderation-card-actions');
            var comment = element('textarea', 'moderation-comment-input');
            comment.placeholder = 'Комментарий для автора (необязательно)';
            comment.setAttribute('aria-label', 'Комментарий к рецепту ' + recipe.name);
            comment.setAttribute('data-moderation-comment', recipe.id);
            actions.appendChild(comment);
            actions.appendChild(actionButton('Одобрить и опубликовать', 'approve-recipe', recipe.id, 'moderator-primary-button'));
            actions.appendChild(actionButton('Отклонить', 'reject-recipe', recipe.id, 'moderator-danger-button'));
            actions.appendChild(actionButton('Сначала редактировать', 'edit-recipe', recipe.id, 'moderator-secondary-button'));
            card.appendChild(actions);
            container.appendChild(card);
        });
    }

    function renderRecipes() {
        var container = document.getElementById('moderatorRecipesList');
        var filter = document.getElementById('recipeStatusFilter').value;
        var recipes = allRecipes().filter(function (recipe) { return filter === 'all' || recipe.status === filter; });
        container.innerHTML = '';
        if (!recipes.length) {
            container.appendChild(emptyState('Рецептов с выбранным статусом нет.'));
            return;
        }
        recipes.forEach(function (recipe) {
            var card = element('article', 'moderator-item-card');
            var top = element('div', 'moderator-card-top');
            top.appendChild(element('h3', '', recipe.name));
            top.appendChild(element('span', 'moderator-status ' + statusClass(recipe.status), recipe.status));
            card.appendChild(top);
            card.appendChild(element('p', 'moderator-meta', 'Автор: ' + recipe.author + '\nID: ' + recipe.id));
            card.appendChild(element('p', 'moderator-description', recipe.description));
            card.appendChild(element('p', 'moderator-macros', recipe.calories + ' ккал · Б ' + recipe.protein + ' · Ж ' + recipe.fat + ' · У ' + recipe.carbs));
            if (recipe.moderationComment) {
                card.appendChild(element('p', 'moderator-meta', 'Комментарий: ' + recipe.moderationComment));
            }
            var actions = element('div', 'moderator-actions');
            actions.appendChild(actionButton('Редактировать', 'edit-recipe', recipe.id));
            var open = element('a', 'moderator-small-button', 'Просмотр');
            open.href = 'recipe.html?id=' + encodeURIComponent(recipe.id);
            actions.appendChild(open);
            if (recipe.status === FP.STATUS.pending) actions.appendChild(actionButton('Одобрить', 'approve-recipe', recipe.id, 'moderator-small-button'));
            actions.appendChild(actionButton('Удалить с сайта', 'delete-recipe', recipe.id, 'moderator-danger-button'));
            card.appendChild(actions);
            container.appendChild(card);
        });
    }

    function renderPlans() {
        var container = document.getElementById('moderatorPlansList');
        var plans = FP.getPlans();
        container.innerHTML = '';
        if (!plans.length) {
            container.appendChild(emptyState('Планов питания нет. Добавьте первый рацион.'));
            return;
        }
        plans.forEach(function (plan) {
            var card = element('article', 'moderator-item-card');
            var top = element('div', 'moderator-card-top');
            top.appendChild(element('h3', '', plan.name));
            if (plan.submittedBy) top.appendChild(element('span', 'moderator-status moderator-status--published', 'от пользователя'));
            card.appendChild(top);
            card.appendChild(element('p', 'moderator-meta', 'ID: ' + plan.id + (plan.submittedBy ? ' · Автор: ' + plan.submittedBy : '') + ' · Приёмов пищи: ' + plan.meals.length));
            card.appendChild(element('p', 'moderator-description', plan.description));
            card.appendChild(element('p', 'moderator-macros', plan.calories + ' ккал · Б ' + plan.protein + ' · Ж ' + plan.fat + ' · У ' + plan.carbs));
            var actions = element('div', 'moderator-actions');
            actions.appendChild(actionButton('Редактировать', 'edit-plan', plan.id));
            var open = element('a', 'moderator-small-button', 'Просмотр');
            open.href = 'recipes.html?plan=' + encodeURIComponent(plan.id) + '#plans';
            actions.appendChild(open);
            actions.appendChild(actionButton('Удалить', 'delete-plan', plan.id, 'moderator-danger-button'));
            card.appendChild(actions);
            container.appendChild(card);
        });
    }

    function renderQuestions() {
        var container = document.getElementById('moderatorQuestionsList');
        var questions = FP.getQuestions().slice().sort(function (a, b) {
            return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        });
        container.innerHTML = '';
        if (!questions.length) {
            container.appendChild(emptyState('Вопросов тренеру пока нет.'));
            return;
        }
        questions.forEach(function (question) {
            var card = element('article', 'moderator-question-card');
            var main = element('div');
            var top = element('div', 'moderator-card-top');
            top.appendChild(element('h3', '', question.topic || 'Вопрос'));
            top.appendChild(element('span', 'moderator-status ' + (question.status === 'отвечен' ? 'moderator-status--published' : 'moderator-status--pending'), question.status || 'новый'));
            main.appendChild(top);
            main.appendChild(element('p', 'moderator-meta', (question.name || 'Пользователь') + ' · ' + question.email + '\n' + FP.formatDate(question.createdAt)));
            main.appendChild(element('p', 'moderator-question-text', question.message));
            card.appendChild(main);
            var actions = element('div', 'moderator-question-actions');
            var reply = element('a', 'moderator-small-button', 'Ответить по почте');
            reply.href = 'mailto:' + question.email + '?subject=' + encodeURIComponent('Ответ FOOD PROGRAM: ' + (question.topic || 'Вопрос'));
            actions.appendChild(reply);
            actions.appendChild(actionButton(question.status === 'отвечен' ? 'Вернуть в новые' : 'Отметить отвеченным', 'toggle-question', question.id, 'moderator-secondary-button'));
            actions.appendChild(actionButton('Удалить', 'delete-question', question.id, 'moderator-danger-button'));
            card.appendChild(actions);
            container.appendChild(card);
        });
    }

    function renderUsers() {
        var container = document.getElementById('moderatorUsersList');
        var users = FP.getUsers();
        var emails = Object.keys(users).sort(function (a, b) {
            return String(users[a].createdAt || '').localeCompare(String(users[b].createdAt || ''));
        });
        container.innerHTML = '';
        emails.forEach(function (userEmail) {
            var user = users[userEmail];
            var data = user.userData;
            var card = element('article', 'moderator-user-card');
            card.setAttribute('data-user-email', userEmail);
            var info = element('div');
            info.appendChild(element('h3', '', user.name || userEmail));
            info.appendChild(element('p', 'moderator-meta', userEmail + '\n' + (user.role === 'moderator' ? 'Модератор' : 'Пользователь') + ' · Регистрация: ' + FP.formatDate(user.createdAt)));
            card.appendChild(info);
            var stats = element('div', 'moderator-user-stats');
            stats.appendChild(element('span', '', 'Расчёты: ' + (data.calculationHistory.length || (data.calculator ? 1 : 0))));
            stats.appendChild(element('span', '', 'Рецепты: ' + data.userRecipes.length));
            stats.appendChild(element('span', '', 'Избранное: ' + (data.favoriteRecipes.length + data.favoritePlans.length)));
            stats.appendChild(element('span', '', 'Вопросы: ' + data.questions.length));
            card.appendChild(stats);
            var form = element('div', 'moderator-user-form');
            var nameInput = element('input', 'moderator-input moderator-user-name-input');
            nameInput.type = 'text';
            nameInput.value = user.name || '';
            nameInput.setAttribute('aria-label', 'Имя пользователя ' + userEmail);
            form.appendChild(nameInput);
            form.appendChild(actionButton('Сохранить', 'save-user', userEmail, 'moderator-small-button'));
            var deleteButton = actionButton('Удалить', 'delete-user', userEmail, 'moderator-danger-button');
            deleteButton.disabled = userEmail === FP.MODERATOR_EMAIL;
            form.appendChild(deleteButton);
            card.appendChild(form);
            container.appendChild(card);
        });
    }

    function actionName(action) {
        var names = {
            approve: 'Рецепт одобрен',
            reject: 'Рецепт отклонён',
            edit: 'Рецепт изменён',
            create: 'Рецепт создан',
            delete: 'Рецепт удалён с сайта',
            'edit-plan': 'Рацион изменён',
            'create-plan': 'Рацион создан',
            'delete-plan': 'Рацион удалён',
            'question-status': 'Статус вопроса изменён',
            'delete-question': 'Вопрос удалён',
            'edit-user': 'Пользователь изменён',
            'delete-user': 'Пользователь удалён'
        };
        return names[action] || action;
    }

    function renderLog() {
        var list = document.getElementById('moderationLogList');
        var empty = document.getElementById('moderationLogEmpty');
        var log = FP.getModerationLog().slice().reverse();
        list.innerHTML = '';
        empty.innerHTML = '';
        if (!log.length) {
            empty.appendChild(emptyState('Действий модератора пока не зафиксировано.'));
            return;
        }
        log.forEach(function (entry) {
            var row = element('tr');
            row.appendChild(element('td', '', FP.formatDate(entry.createdAt)));
            row.appendChild(element('td', '', actionName(entry.action)));
            row.appendChild(element('td', '', entry.recipeName + '\nID: ' + entry.recipeId));
            row.appendChild(element('td', '', entry.moderator || '—'));
            row.appendChild(element('td', '', entry.comment || '—'));
            list.appendChild(row);
        });
    }

    function renderAll() {
        renderStats();
        renderModeration();
        renderUserPlansModeration();
        renderRecipes();
        renderPlans();
        renderQuestions();
        renderUsers();
        renderLog();
    }

    function runAction(callback) {
        try {
            callback();
            renderAll();
        } catch (error) {
            FP.showToast(error.message || 'Не удалось выполнить действие.', 'error', 6000);
        }
    }

    function openModal(id) {
        var modal = document.getElementById(id);
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
    }

    function closeModal(id) {
        var modal = document.getElementById(id);
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        if (!document.querySelector('.moderator-modal.is-open')) document.body.classList.remove('modal-open');
    }

    function setEditorMessage(id, text, type) {
        var message = document.getElementById(id);
        message.textContent = text || '';
        message.className = 'form-message' + (text ? ' is-visible ' + (type === 'error' ? 'form-message--error' : 'form-message--success') : '');
    }

    function ingredientsText(recipe) {
        return recipe.ingredients.map(function (ingredient) {
            return ingredient.name + (ingredient.amount ? ' — ' + ingredient.amount : '');
        }).join('\n');
    }

    function renderImagePreview(source) {
        var preview = document.getElementById('editorRecipeImagePreview');
        preview.innerHTML = '';
        if (!source) {
            preview.appendChild(element('span', '', 'Нет фото'));
            return;
        }
        var image = element('img');
        image.alt = 'Текущее фото рецепта';
        image.src = source;
        image.onerror = function () {
            preview.innerHTML = '';
            preview.appendChild(element('span', '', 'Фото недоступно'));
        };
        preview.appendChild(image);
    }

    function openRecipeEditor(id) {
        var recipe = id ? FP.findRecipe(id) : null;
        if (id && !recipe) {
            FP.showToast('Рецепт не найден.', 'error');
            return;
        }
        recipe = recipe || {
            id: '', name: '', author: 'FOOD PROGRAM', status: FP.STATUS.published,
            description: '', ingredients: [], steps: [], calories: 0,
            protein: 0, fat: 0, carbs: 0, icon: '🥗', image: '', moderationComment: ''
        };
        document.getElementById('recipeEditorTitle').textContent = id ? 'Редактирование рецепта' : 'Новый рецепт';
        document.getElementById('editorRecipeId').value = recipe.id;
        document.getElementById('editorRecipeName').value = recipe.name;
        document.getElementById('editorRecipeAuthor').value = recipe.author;
        document.getElementById('editorRecipeStatus').value = recipe.status;
        document.getElementById('editorRecipeIcon').value = recipe.icon || '🥗';
        document.getElementById('editorRecipeDescription').value = recipe.description;
        document.getElementById('editorRecipeIngredients').value = ingredientsText(recipe);
        document.getElementById('editorRecipeSteps').value = recipe.steps.join('\n');
        document.getElementById('editorRecipeCalories').value = recipe.calories;
        document.getElementById('editorRecipeProtein').value = recipe.protein;
        document.getElementById('editorRecipeFat').value = recipe.fat;
        document.getElementById('editorRecipeCarbs').value = recipe.carbs;
        document.getElementById('editorRecipeComment').value = recipe.moderationComment || '';
        document.getElementById('editorRecipeImage').value = '';
        document.getElementById('editorRecipeRemoveImage').checked = false;
        currentRecipeImage = recipe.image || '';
        renderImagePreview(FP.recipeImageUrl(recipe));
        setEditorMessage('recipeEditorMessage', '');
        openModal('recipeEditorModal');
        document.getElementById('editorRecipeName').focus();
    }

    function parseIngredients(value) {
        return value.split('\n').map(function (line) { return line.trim(); }).filter(Boolean).map(function (line) {
            var separator = line.indexOf('—') !== -1 ? '—' : (line.indexOf(':') !== -1 ? ':' : null);
            if (!separator) return { name: line, amount: '' };
            var parts = line.split(separator);
            return { name: parts.shift().trim(), amount: parts.join(separator).trim() };
        });
    }

    function openPlanEditor(id) {
        var plan = id ? FP.getPlans().filter(function (item) { return item.id === id; })[0] : null;
        if (id && !plan) {
            FP.showToast('Рацион не найден.', 'error');
            return;
        }
        plan = plan || { id: '', name: '', description: '', calories: 0, protein: 0, fat: 0, carbs: 0, meals: [] };
        document.getElementById('planEditorTitle').textContent = id ? 'Редактирование рациона' : 'Новый рацион';
        document.getElementById('editorPlanId').value = plan.id;
        document.getElementById('editorPlanName').value = plan.name;
        document.getElementById('editorPlanDescription').value = plan.description;
        document.getElementById('editorPlanCalories').value = plan.calories;
        document.getElementById('editorPlanProtein').value = plan.protein;
        document.getElementById('editorPlanFat').value = plan.fat;
        document.getElementById('editorPlanCarbs').value = plan.carbs;
        if (planMealsPicker) planMealsPicker.setMeals(plan.meals);
        setEditorMessage('planEditorMessage', '');
        openModal('planEditorModal');
        document.getElementById('editorPlanName').focus();
    }

    document.querySelectorAll('[data-tab]').forEach(function (button) {
        button.addEventListener('click', function () { switchTab(button.getAttribute('data-tab')); });
    });
    document.getElementById('recipeStatusFilter').addEventListener('change', renderRecipes);
    document.getElementById('addRecipeBtn').addEventListener('click', function () { openRecipeEditor(null); });
    document.getElementById('addPlanBtn').addEventListener('click', function () { openPlanEditor(null); });

    document.addEventListener('click', function (event) {
        var close = event.target.closest('[data-close-modal]');
        if (close) {
            closeModal(close.getAttribute('data-close-modal'));
            return;
        }
        var button = event.target.closest('[data-action]');
        if (!button) return;
        var action = button.getAttribute('data-action');
        var id = button.getAttribute('data-id');

        if (action === 'edit-recipe') { openRecipeEditor(id); return; }
        if (action === 'edit-plan') { openPlanEditor(id); return; }
        if (action === 'approve-recipe' || action === 'reject-recipe') {
            var card = button.closest('[data-recipe-card]');
            var commentInput = card ? card.querySelector('[data-moderation-comment]') : null;
            var comment = commentInput ? commentInput.value.trim() : '';
            runAction(function () {
                FP.moderateRecipe(id, action === 'approve-recipe' ? 'approve' : 'reject', comment);
                FP.showToast(action === 'approve-recipe' ? 'Рецепт опубликован, автор получит уведомление.' : 'Рецепт отклонён, автор получит уведомление.', 'success', 6000);
            });
            return;
        }
        if (action === 'approve-plan' || action === 'reject-plan') {
            var planCard = button.closest('[data-plan-card]');
            var planCommentInput = planCard ? planCard.querySelector('[data-plan-moderation-comment]') : null;
            var planComment = planCommentInput ? planCommentInput.value.trim() : '';
            runAction(function () {
                FP.moderateUserPlan(id, action === 'approve-plan' ? 'approve' : 'reject', planComment);
                FP.showToast(action === 'approve-plan' ? 'Рацион опубликован, автор получит уведомление.' : 'Рацион отклонён, автор получит уведомление.', 'success', 6000);
            });
            return;
        }
        if (action === 'delete-recipe') {
            if (!window.confirm('Удалить рецепт с сайта? У автора пользовательский рецепт останется со статусом «отклонён».')) return;
            runAction(function () {
                FP.deleteRecipe(id);
                FP.showToast('Рецепт удалён с сайта.', 'success');
            });
            return;
        }
        if (action === 'delete-plan') {
            if (!window.confirm('Удалить этот рацион?')) return;
            runAction(function () { FP.deletePlan(id); FP.showToast('Рацион удалён.', 'success'); });
            return;
        }
        if (action === 'toggle-question') {
            runAction(function () {
                var question = FP.getQuestions().filter(function (item) { return item.id === id; })[0];
                if (question) FP.setQuestionStatus(id, question.status === 'отвечен' ? 'новый' : 'отвечен');
            });
            return;
        }
        if (action === 'delete-question') {
            if (!window.confirm('Удалить этот вопрос?')) return;
            runAction(function () { FP.deleteQuestion(id); FP.showToast('Вопрос удалён.', 'success'); });
            return;
        }
        if (action === 'save-user') {
            var userCard = button.closest('[data-user-email]');
            var name = userCard.querySelector('.moderator-user-name-input').value.trim();
            if (!name) { FP.showToast('Имя пользователя не может быть пустым.', 'error'); return; }
            runAction(function () { FP.updateUserByModerator(id, { name: name }); FP.showToast('Имя пользователя сохранено.', 'success'); });
            return;
        }
        if (action === 'delete-user') {
            if (!window.confirm('Удалить аккаунт ' + id + ' и его заявки на модерации?')) return;
            runAction(function () { FP.deleteUser(id); FP.showToast('Пользователь удалён.', 'success'); });
        }
    });

    document.getElementById('editorRecipeImage').addEventListener('change', function () {
        var file = this.files[0];
        if (!file) return;
        FP.readImageFile(file).then(function (source) {
            currentRecipeImage = source;
            document.getElementById('editorRecipeRemoveImage').checked = false;
            renderImagePreview(source);
        }).catch(function (error) {
            setEditorMessage('recipeEditorMessage', error.message, 'error');
        });
    });

    document.getElementById('editorRecipeRemoveImage').addEventListener('change', function () {
        if (this.checked) {
            document.getElementById('editorRecipeImage').value = '';
            renderImagePreview('');
        } else {
            renderImagePreview(currentRecipeImage ? (currentRecipeImage.indexOf('data:') === 0 ? currentRecipeImage : FP.recipeImageUrl({ image: currentRecipeImage })) : '');
        }
    });

    document.getElementById('recipeEditorForm').addEventListener('submit', function (event) {
        event.preventDefault();
        setEditorMessage('recipeEditorMessage', '');
        var id = document.getElementById('editorRecipeId').value;
        var name = document.getElementById('editorRecipeName').value.trim();
        var author = document.getElementById('editorRecipeAuthor').value.trim();
        var description = document.getElementById('editorRecipeDescription').value.trim();
        var numbers = ['Calories', 'Protein', 'Fat', 'Carbs'].map(function (field) {
            return document.getElementById('editorRecipe' + field).value;
        });
        if (!name || !author || !description || numbers.some(function (value) { return value === '' || Number(value) < 0 || !isFinite(Number(value)); })) {
            setEditorMessage('recipeEditorMessage', 'Заполните обязательные поля и проверьте значения КБЖУ.', 'error');
            return;
        }

        var submit = this.querySelector('[type="submit"]');
        submit.disabled = true;
        submit.textContent = 'Сохраняем...';
        var file = document.getElementById('editorRecipeImage').files[0];
        var removeImage = document.getElementById('editorRecipeRemoveImage').checked;
        var imagePromise = removeImage
            ? Promise.resolve('')
            : (file ? FP.readImageFile(file) : Promise.resolve(currentRecipeImage));
        imagePromise.then(function (image) {
            var values = {
                name: name,
                author: author.indexOf('@') !== -1 ? FP.normalizeEmail(author) : author,
                status: document.getElementById('editorRecipeStatus').value,
                icon: document.getElementById('editorRecipeIcon').value.trim() || '🥗',
                description: description,
                ingredients: parseIngredients(document.getElementById('editorRecipeIngredients').value),
                steps: document.getElementById('editorRecipeSteps').value.split('\n').map(function (step) { return step.trim(); }).filter(Boolean),
                calories: Number(numbers[0]),
                protein: Number(numbers[1]),
                fat: Number(numbers[2]),
                carbs: Number(numbers[3]),
                moderationComment: document.getElementById('editorRecipeComment').value.trim(),
                image: image
            };
            FP.saveRecipeByModerator(id || null, values);
            closeModal('recipeEditorModal');
            renderAll();
            FP.showToast('Рецепт и все его данные сохранены.', 'success');
        }).catch(function (error) {
            var message = error && error.name === 'QuotaExceededError'
                ? 'Недостаточно места в localStorage. Выберите изображение меньшего размера.'
                : (error.message || 'Не удалось сохранить рецепт.');
            setEditorMessage('recipeEditorMessage', message, 'error');
        }).finally(function () {
            submit.disabled = false;
            submit.textContent = 'Сохранить рецепт';
        });
    });

    document.getElementById('planEditorForm').addEventListener('submit', function (event) {
        event.preventDefault();
        setEditorMessage('planEditorMessage', '');
        var id = document.getElementById('editorPlanId').value;
        var name = document.getElementById('editorPlanName').value.trim();
        var description = document.getElementById('editorPlanDescription').value.trim();
        var numbers = ['Calories', 'Protein', 'Fat', 'Carbs'].map(function (field) {
            return document.getElementById('editorPlan' + field).value;
        });
        var meals = planMealsPicker ? planMealsPicker.getMeals() : [];
        if (!name || !description || !meals.length || numbers.some(function (value) { return value === '' || Number(value) < 0 || !isFinite(Number(value)); })) {
            setEditorMessage('planEditorMessage', 'Заполните поля, проверьте КБЖУ и добавьте хотя бы один приём пищи.', 'error');
            return;
        }
        try {
            FP.savePlanByModerator(id || null, {
                name: name,
                description: description,
                calories: Number(numbers[0]), protein: Number(numbers[1]),
                fat: Number(numbers[2]), carbs: Number(numbers[3]), meals: meals
            });
            closeModal('planEditorModal');
            renderAll();
            FP.showToast('Рацион сохранён.', 'success');
        } catch (error) {
            setEditorMessage('planEditorMessage', error.message || 'Не удалось сохранить рацион.', 'error');
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape') return;
        document.querySelectorAll('.moderator-modal.is-open').forEach(function (modal) { closeModal(modal.id); });
    });

    window.addEventListener('storage', function () { renderAll(); });

    document.getElementById('moderatorEmail').textContent = email;
    renderAll();
    var requestedRecipe = new URLSearchParams(window.location.search).get('recipe');
    if (requestedRecipe) {
        switchTab('recipes');
        openRecipeEditor(requestedRecipe);
    }
})();
