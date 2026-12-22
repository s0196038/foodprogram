/* FOOD PROGRAM — каталог рецептов, планы, избранное и добавление рецепта. */
(function () {
    'use strict';

    var FP = window.FoodProgram;
    if (!FP || !document.getElementById('recipesGrid')) return;

    var recipesGrid = document.getElementById('recipesGrid');
    var plansGrid = document.querySelector('.plans-grid');
    var myRecipesList = document.getElementById('myRecipesList');
    var searchInput = document.getElementById('recipeSearch');
    var emptyMessage = document.getElementById('recipesEmpty');
    var addForm = document.getElementById('addRecipeForm');
    var addMessage = document.getElementById('addRecipeMessage');
    var planForm = document.getElementById('addPlanForm');
    var planMessage = document.getElementById('planFormMessage');
    var planEditIdInput = document.getElementById('planEditId');
    var planSubmitBtn = document.getElementById('planSubmitBtn');
    var planCancelBtn = document.getElementById('planCancelEditBtn');
    var planMealPicker = window.FoodProgramMealPicker && document.getElementById('userPlanMealPicker')
        ? window.FoodProgramMealPicker.create(document.getElementById('userPlanMealPicker'), {
            onChange: function (meals) { syncPlanNutrition(meals); }
        })
        : null;
    var publicRecipes = [];
    var plans = [];

    function element(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function quotedName(name) {
        return '«' + String(name || '').toUpperCase() + '»';
    }

    function favoriteButton(type, id) {
        var button = element('button', 'favorite-button');
        button.type = 'button';
        button.setAttribute('data-favorite-type', type);
        button.setAttribute('data-favorite-id', id);
        updateFavoriteButton(button, FP.isFavorite(type, id));
        return button;
    }

    function updateFavoriteButton(button, active) {
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
        button.setAttribute('aria-label', active ? 'Удалить из избранного' : 'Добавить в избранное');
        button.title = active ? 'Удалить из избранного' : 'Добавить в избранное';
        button.textContent = active ? '♥' : '♡';
    }

    function refreshFavoriteButtons() {
        document.querySelectorAll('[data-favorite-type]').forEach(function (button) {
            updateFavoriteButton(button, FP.isFavorite(
                button.getAttribute('data-favorite-type'),
                button.getAttribute('data-favorite-id')
            ));
        });
    }

    function requireFavoriteAuth() {
        if (FP.getCurrentEmail()) return true;
        FP.showToast('Войдите в аккаунт, чтобы добавлять рецепты и рационы в избранное.', 'error', 6000);
        return false;
    }

    function photoFallback(icon) {
        var fallback = element('div', 'recipe-photo-placeholder');
        fallback.appendChild(element('span', 'recipe-photo-icon', icon || '🥗'));
        fallback.appendChild(element('span', 'recipe-photo-note', 'Фото рецепта'));
        return fallback;
    }

    function appendRecipePhoto(container, recipe) {
        var imageUrl = FP.recipeImageUrl(recipe);
        if (!imageUrl) {
            container.appendChild(photoFallback(recipe.icon));
            return;
        }
        var image = element('img', 'recipe-photo-img');
        image.src = imageUrl;
        image.alt = recipe.name;
        image.loading = 'lazy';
        image.onerror = function () {
            image.remove();
            container.appendChild(photoFallback(recipe.icon));
        };
        container.appendChild(image);
    }

    function createPlanCard(plan) {
        var own = !!plan.isUserPlan;
        var card = element('article', 'plan-card' + (own ? ' plan-card--user' : ''));
        card.setAttribute('data-type', 'plan');
        card.setAttribute('data-id', plan.id);

        var top = element('div', 'plan-card-top');
        top.appendChild(element('p', 'plan-tag', own ? 'МОЙ РАЦИОН' : 'ПЛАН'));
        if (own) {
            var status = plan.status || FP.STATUS.pending;
            top.appendChild(element('span', 'plan-status ' + statusClass(status), String(status).toUpperCase()));
        }
        top.appendChild(element('p', 'plan-kcal', plan.calories + ' ккал'));
        top.appendChild(favoriteButton('plan', plan.id));
        card.appendChild(top);
        card.appendChild(element('h3', 'plan-title', quotedName(plan.name)));
        card.appendChild(element('p', 'plan-desc', plan.description));

        var macros = element('div', 'plan-macros');
        macros.appendChild(element('span', '', 'Б: ' + plan.protein + ' г'));
        macros.appendChild(element('span', '', 'Ж: ' + plan.fat + ' г'));
        macros.appendChild(element('span', '', 'У: ' + plan.carbs + ' г'));
        card.appendChild(macros);

        var meals = element('div', 'plan-meals');
        meals.appendChild(element('p', 'plan-meals-title', 'Блюда в плане'));
        var list = element('ul', 'plan-meals-list');
        plan.meals.forEach(function (meal) {
            var item = element('li');
            var link = element('a', 'plan-meal-link', meal.label || meal.name || 'Приём пищи');
            link.href = meal.url || (meal.recipeId ? 'recipe.html?id=' + encodeURIComponent(meal.recipeId) : 'recipes.html#recipes');
            item.appendChild(link);
            list.appendChild(item);
        });
        meals.appendChild(list);
        card.appendChild(meals);

        var open = element('button', 'card-open-btn', 'Подробнее о плане');
        open.type = 'button';
        open.setAttribute('data-open-plan', plan.id);
        card.appendChild(open);

        if (own) {
            var actions = element('div', 'plan-user-actions');
            var edit = element('button', 'plan-user-button', 'Редактировать');
            edit.type = 'button';
            edit.setAttribute('data-edit-plan', plan.id);
            actions.appendChild(edit);
            var remove = element('button', 'plan-user-button plan-user-button--danger', 'Удалить');
            remove.type = 'button';
            remove.setAttribute('data-delete-plan', plan.id);
            actions.appendChild(remove);
            card.appendChild(actions);
        }
        return card;
    }

    function createRecipeCard(recipe) {
        var card = element('article', 'recipe-item');
        card.setAttribute('data-type', 'recipe');
        card.setAttribute('data-id', recipe.id);
        card.setAttribute('data-name', recipe.name);

        var photoLink = element('a', 'recipe-photo-link');
        photoLink.href = 'recipe.html?id=' + encodeURIComponent(recipe.id);
        var photo = element('div', 'recipe-photo');
        appendRecipePhoto(photo, recipe);
        photoLink.appendChild(photo);
        card.appendChild(photoLink);

        var body = element('div', 'recipe-body');
        body.appendChild(element('p', 'recipe-kcal', recipe.calories + ' ккал'));
        var title = element('h3', 'recipe-name');
        var titleLink = element('a', 'recipe-name-link', quotedName(recipe.name));
        titleLink.href = photoLink.href;
        title.appendChild(titleLink);
        body.appendChild(title);
        body.appendChild(element('p', 'recipe-macros-line', 'Б ' + recipe.protein + ' г · Ж ' + recipe.fat + ' г · У ' + recipe.carbs + ' г'));

        var actions = element('div', 'recipe-card-actions');
        var open = element('button', 'card-open-btn', 'Смотреть рецепт');
        open.type = 'button';
        open.setAttribute('data-open-recipe', recipe.id);
        actions.appendChild(open);
        actions.appendChild(favoriteButton('recipe', recipe.id));
        body.appendChild(actions);
        card.appendChild(body);
        return card;
    }

    function createAddCard() {
        var card = element('article', 'recipe-item recipe-item--add');
        var content = element('div', 'recipe-add-card');
        content.appendChild(element('p', 'recipe-add-title', 'СВОЙ\nРЕЦЕПТ'));
        content.appendChild(element('p', 'recipe-add-text', 'Добавьте свой рецепт — после модерации он появится в общей ленте.'));
        var link = element('a', 'recipe-add-link', 'Добавить рецепт');
        link.href = '#add-recipe';
        content.appendChild(link);
        card.appendChild(content);
        return card;
    }

    function renderPlans() {
        var email = FP.getCurrentEmail();
        var ownPlans = email ? FP.getUserPlans(email) : [];
        var ownIds = ownPlans.map(function (plan) { return plan.id; });
        var publicPlans = FP.getPlans().filter(function (plan) { return ownIds.indexOf(plan.id) === -1; });
        plans = ownPlans.concat(publicPlans);
        plansGrid.innerHTML = '';
        plans.forEach(function (plan) { plansGrid.appendChild(createPlanCard(plan)); });
    }

    function renderRecipes() {
        publicRecipes = FP.getPublicRecipes();
        recipesGrid.innerHTML = '';
        publicRecipes.forEach(function (recipe) { recipesGrid.appendChild(createRecipeCard(recipe)); });
        recipesGrid.appendChild(createAddCard());
        filterRecipes();
    }

    function statusClass(status) {
        if (status === FP.STATUS.published) return 'status-published';
        if (status === FP.STATUS.rejected) return 'status-rejected';
        return 'status-pending';
    }

    // КБЖУ рациона считается автоматически по выбранным блюдам.
    function syncPlanNutrition(meals) {
        if (!FP.computePlanNutrition) return;
        var totals = FP.computePlanNutrition(meals);
        ['Calories', 'Protein', 'Fat', 'Carbs'].forEach(function (field) {
            var input = document.getElementById('plan' + field);
            if (input) input.value = totals[field.toLowerCase()];
        });
    }

    function renderMyRecipes() {
        var email = FP.getCurrentEmail();
        var recipes = email ? FP.getUserRecipes(email) : [];
        myRecipesList.innerHTML = '';

        if (!email || !recipes.length) {
            var empty = element('div', 'my-recipes-empty');
            empty.appendChild(element('p', 'my-recipes-empty-title', email ? 'У вас пока нет своих рецептов' : 'Войдите, чтобы увидеть свои рецепты'));
            empty.appendChild(element('p', 'my-recipes-empty-text', email ? 'Добавьте первый рецепт через форму ниже.' : 'После входа здесь появятся ваши рецепты и их статусы модерации.'));
            if (!email) {
                var login = element('a', 'inline-auth-link', 'Войти в аккаунт');
                login.href = 'login.html';
                empty.appendChild(login);
            }
            myRecipesList.appendChild(empty);
            return;
        }

        recipes.slice().reverse().forEach(function (recipe) {
            var card = element('article', 'my-recipe-card');
            var top = element('div', 'my-recipe-top');
            top.appendChild(element('h3', 'my-recipe-title', recipe.name));
            top.appendChild(element('span', 'recipe-status ' + statusClass(recipe.status), recipe.status));
            card.appendChild(top);
            if (recipe.status === FP.STATUS.pending) {
                card.appendChild(element('p', 'moderation-note', 'Ожидает проверки модератором'));
            }
            card.appendChild(element('p', 'my-recipe-desc', recipe.description));
            card.appendChild(element('p', 'my-recipe-macros', recipe.calories + ' ккал · Б ' + recipe.protein + ' г · Ж ' + recipe.fat + ' г · У ' + recipe.carbs + ' г'));
            if (recipe.moderationComment) {
                card.appendChild(element('p', 'moderation-comment', 'Комментарий модератора: ' + recipe.moderationComment));
            }
            var link = element('a', 'my-recipe-open', 'Открыть рецепт');
            link.href = 'recipe.html?id=' + encodeURIComponent(recipe.id);
            card.appendChild(link);
            myRecipesList.appendChild(card);
        });
    }

    function filterRecipes() {
        var query = searchInput.value.trim().toLowerCase();
        var visible = 0;
        recipesGrid.querySelectorAll('.recipe-item[data-type="recipe"]').forEach(function (card) {
            var matches = !query || (card.getAttribute('data-name') || '').toLowerCase().indexOf(query) !== -1;
            card.style.display = matches ? '' : 'none';
            if (matches) visible += 1;
        });
        emptyMessage.classList.toggle('is-visible', visible === 0);
    }

    function setFormMessage(text, type) {
        addMessage.textContent = text || '';
        addMessage.className = 'form-message' + (text ? ' is-visible ' + (type === 'error' ? 'form-message--error' : 'form-message--success') : '');
    }

    function parseIngredients(value) {
        return value.split('\n').map(function (line) { return line.trim(); }).filter(Boolean).map(function (line) {
            var separator = line.indexOf('—') !== -1 ? '—' : (line.indexOf(':') !== -1 ? ':' : null);
            if (!separator) return { name: line, amount: '' };
            var parts = line.split(separator);
            return { name: parts.shift().trim(), amount: parts.join(separator).trim() };
        });
    }

    function parseSteps(value) {
        var steps = value.split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
        return steps.length ? steps : [value.trim()];
    }

    function initAddRecipe() {
        var email = FP.getCurrentEmail();
        var user = FP.getCurrentUser();
        var note = document.getElementById('addRecipeAuthNote');
        if (email && user) note.textContent = 'Рецепт будет отправлен от имени ' + (user.name || email) + '.';

        addForm.addEventListener('submit', function (event) {
            event.preventDefault();
            setFormMessage('');
            if (!FP.getCurrentEmail()) {
                setFormMessage('Войдите в аккаунт, чтобы добавить рецепт.', 'error');
                return;
            }

            var name = document.getElementById('recipeName').value.trim();
            var description = document.getElementById('recipeDesc').value.trim();
            var ingredientsInput = document.getElementById('recipeIngredients');
            var ingredients = ingredientsInput ? parseIngredients(ingredientsInput.value) : [];
            var calories = Number(document.getElementById('recipeCalories').value);
            var protein = Number(document.getElementById('recipeProtein').value);
            var fat = Number(document.getElementById('recipeFat').value);
            var carbs = Number(document.getElementById('recipeCarbs').value);
            var rawNumbers = ['recipeCalories', 'recipeProtein', 'recipeFat', 'recipeCarbs'].map(function (id) {
                return document.getElementById(id).value;
            });

            if (!name || !description || !ingredients.length || rawNumbers.some(function (value) { return value === ''; })) {
                setFormMessage('Заполните все обязательные поля.', 'error');
                return;
            }
            if (![calories, protein, fat, carbs].every(isFinite) || calories <= 0 || protein < 0 || fat < 0 || carbs < 0) {
                setFormMessage('Проверьте значения калорий и КБЖУ.', 'error');
                return;
            }

            var submit = addForm.querySelector('[type="submit"]');
            submit.disabled = true;
            submit.textContent = 'СОХРАНЯЕМ...';
            var photo = document.getElementById('recipePhoto').files[0];
            FP.readImageFile(photo).then(function (image) {
                var recipe = FP.addUserRecipe({
                    name: name,
                    description: description,
                    ingredients: ingredients,
                    steps: parseSteps(description),
                    calories: calories,
                    protein: protein,
                    fat: fat,
                    carbs: carbs,
                    image: image,
                    icon: '🍽️'
                });
                addForm.reset();
                renderMyRecipes();
                setFormMessage('Рецепт отправлен на модерацию. После проверки он станет доступен всем пользователям.', 'success');
                return recipe;
            }).catch(function (error) {
                var message = error && error.name === 'QuotaExceededError'
                    ? 'Недостаточно места в хранилище браузера. Попробуйте изображение меньшего размера.'
                    : (error.message || 'Не удалось сохранить рецепт.');
                setFormMessage(message, 'error');
            }).finally(function () {
                submit.disabled = false;
                submit.textContent = 'ОТПРАВИТЬ НА МОДЕРАЦИЮ';
            });
        });
    }

    function setPlanMessage(text, type) {
        if (!planMessage) return;
        var modifier = type === 'error' ? 'form-message--error' : (type === 'info' ? 'form-message--info' : 'form-message--success');
        planMessage.textContent = text || '';
        planMessage.className = 'form-message' + (text ? ' is-visible ' + modifier : '');
    }

    function resetPlanForm() {
        if (!planForm) return;
        planForm.reset();
        if (planEditIdInput) planEditIdInput.value = '';
        if (planMealPicker) planMealPicker.setMeals([]);
        if (planSubmitBtn) planSubmitBtn.textContent = 'СОХРАНИТЬ РАЦИОН';
        if (planCancelBtn) planCancelBtn.hidden = true;
    }

    function startEditPlan(plan) {
        if (!planForm || !plan || !plan.isUserPlan) return;
        document.getElementById('planName').value = plan.name;
        document.getElementById('planDescription').value = plan.description;
        if (planEditIdInput) planEditIdInput.value = plan.id;
        // КБЖУ заполняется автоматически из блюд через meal-picker.
        if (planMealPicker) planMealPicker.setMeals(plan.meals);
        if (planSubmitBtn) planSubmitBtn.textContent = 'СОХРАНИТЬ ИЗМЕНЕНИЯ';
        if (planCancelBtn) planCancelBtn.hidden = false;
        setPlanMessage('Редактирование рациона «' + plan.name + '». После сохранения он снова попадёт на модерацию.', 'info');
        var section = document.getElementById('add-plan');
        if (section && section.scrollIntoView) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function initAddPlan() {
        if (!planForm) return;
        var email = FP.getCurrentEmail();
        var user = FP.getCurrentUser();
        var note = document.getElementById('planAuthNote');
        if (note) {
            note.textContent = email && user
                ? 'Рацион будет отправлен на модерацию: сначала он виден только вам, а после одобрения появится в общей ленте.'
                : 'Добавление рационов доступно только авторизованным пользователям. Войдите в аккаунт, чтобы собрать свой рацион.';
        }

        planForm.addEventListener('submit', function (event) {
            event.preventDefault();
            setPlanMessage('');
            if (!FP.getCurrentEmail()) {
                setPlanMessage('Войдите в аккаунт, чтобы добавить рацион.', 'error');
                return;
            }

            var name = document.getElementById('planName').value.trim();
            var description = document.getElementById('planDescription').value.trim();
            var meals = planMealPicker ? planMealPicker.getMeals() : [];
            var rawNumbers = ['planCalories', 'planProtein', 'planFat', 'planCarbs'].map(function (id) {
                return document.getElementById(id).value;
            });
            var calories = Number(rawNumbers[0]);
            var protein = Number(rawNumbers[1]);
            var fat = Number(rawNumbers[2]);
            var carbs = Number(rawNumbers[3]);

            if (!name || !description || !meals.length || rawNumbers.some(function (value) { return value === ''; })) {
                setPlanMessage(meals.length ? 'Заполните все обязательные поля.' : 'Добавьте хотя бы одно блюдо в рацион через поиск.', 'error');
                return;
            }
            if (![calories, protein, fat, carbs].every(isFinite) || calories <= 0 || protein < 0 || fat < 0 || carbs < 0) {
                setPlanMessage('Проверьте значения калорий и КБЖУ.', 'error');
                return;
            }

            var values = {
                name: name,
                description: description,
                meals: meals,
                calories: calories,
                protein: protein,
                fat: fat,
                carbs: carbs
            };
            var editId = planEditIdInput ? planEditIdInput.value : '';
            var submit = planSubmitBtn || planForm.querySelector('[type="submit"]');
            submit.disabled = true;
            submit.textContent = 'СОХРАНЯЕМ...';
            try {
                if (editId) {
                    FP.updateUserPlan(editId, values);
                    resetPlanForm();
                    renderPlans();
                    setPlanMessage('Изменения сохранены, рацион снова отправлен на модерацию. После одобрения он появится в общей ленте.', 'success');
                    FP.showToast('Рацион обновлён и отправлен на модерацию.', 'success');
                } else {
                    FP.addUserPlan(values);
                    resetPlanForm();
                    renderPlans();
                    setPlanMessage('Рацион «' + name + '» отправлен на модерацию. Пока он виден только вам — после одобрения появится в общей ленте.', 'success');
                    FP.showToast('Рацион отправлен на модерацию.', 'success');
                }
            } catch (error) {
                setPlanMessage(error && error.message ? error.message : 'Не удалось сохранить рацион.', 'error');
            } finally {
                submit.disabled = false;
                submit.textContent = editId ? 'СОХРАНИТЬ ИЗМЕНЕНИЯ' : 'СОХРАНИТЬ РАЦИОН';
            }
        });

        if (planCancelBtn) {
            planCancelBtn.addEventListener('click', function () {
                resetPlanForm();
                setPlanMessage('');
            });
        }

        var addLink = document.getElementById('addPlanLink');
        if (addLink) {
            addLink.addEventListener('click', function () {
                if (!FP.getCurrentEmail()) {
                    setPlanMessage('Войдите в аккаунт, чтобы добавить свой рацион.', 'error');
                    FP.showToast('Войдите в аккаунт, чтобы добавить свой рацион.', 'error');
                }
            });
        }
    }

    var modal = document.getElementById('detailModal');

    function fillMacros(item) {
        document.getElementById('modalCalories').textContent = item.calories + ' ккал';
        document.getElementById('modalProtein').textContent = item.protein + ' г';
        document.getElementById('modalFat').textContent = item.fat + ' г';
        document.getElementById('modalCarbs').textContent = item.carbs + ' г';
    }

    function openModal() {
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        document.getElementById('modalClose').focus();
    }

    function closeModal() {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-open');
    }

    function openRecipeModal(recipe) {
        document.getElementById('modalType').textContent = 'РЕЦЕПТ';
        document.getElementById('modalTitle').textContent = recipe.name;
        document.getElementById('modalDesc').textContent = recipe.description;
        document.getElementById('modalAuthor').textContent = 'Автор: ' + recipe.author;
        fillMacros(recipe);

        var ingredientsWrap = document.getElementById('modalIngredientsWrap');
        var ingredientsList = document.getElementById('modalIngredients');
        ingredientsList.innerHTML = '';
        recipe.ingredients.forEach(function (ingredient) {
            ingredientsList.appendChild(element('li', '', ingredient.name + (ingredient.amount ? ' — ' + ingredient.amount : '')));
        });
        ingredientsWrap.style.display = recipe.ingredients.length ? '' : 'none';
        document.getElementById('modalMealsWrap').style.display = 'none';

        var pageLink = document.getElementById('modalPageLink');
        pageLink.href = 'recipe.html?id=' + encodeURIComponent(recipe.id);
        pageLink.style.display = 'inline-flex';
        openModal();
    }

    function openPlanModal(plan) {
        document.getElementById('modalType').textContent = 'ПЛАН ПИТАНИЯ';
        document.getElementById('modalTitle').textContent = plan.name;
        document.getElementById('modalDesc').textContent = plan.description;
        document.getElementById('modalAuthor').textContent = '';
        fillMacros(plan);
        document.getElementById('modalIngredientsWrap').style.display = 'none';

        var mealsWrap = document.getElementById('modalMealsWrap');
        var mealsList = document.getElementById('modalMeals');
        mealsList.innerHTML = '';
        plan.meals.forEach(function (meal) {
            var item = element('li');
            var link = element('a', 'plan-meal-link', meal.label || 'Приём пищи');
            link.href = meal.url || (meal.recipeId ? 'recipe.html?id=' + encodeURIComponent(meal.recipeId) : 'recipes.html#recipes');
            item.appendChild(link);
            mealsList.appendChild(item);
        });
        mealsWrap.style.display = plan.meals.length ? '' : 'none';
        document.getElementById('modalPageLink').style.display = 'none';
        openModal();
    }

    document.addEventListener('click', function (event) {
        var favorite = event.target.closest('[data-favorite-type]');
        if (favorite) {
            event.preventDefault();
            event.stopPropagation();
            if (!requireFavoriteAuth()) return;
            var added = FP.toggleFavorite(favorite.getAttribute('data-favorite-type'), favorite.getAttribute('data-favorite-id'));
            if (added === null) return;
            refreshFavoriteButtons();
            FP.showToast(added ? 'Добавлено в избранное.' : 'Удалено из избранного.', 'success');
            return;
        }

        var recipeButton = event.target.closest('[data-open-recipe]');
        if (recipeButton) {
            var recipe = publicRecipes.filter(function (item) { return item.id === recipeButton.getAttribute('data-open-recipe'); })[0];
            if (recipe) openRecipeModal(recipe);
            return;
        }
        var planButton = event.target.closest('[data-open-plan]');
        if (planButton) {
            var plan = plans.filter(function (item) { return item.id === planButton.getAttribute('data-open-plan'); })[0];
            if (plan) openPlanModal(plan);
            return;
        }
        var editPlanButton = event.target.closest('[data-edit-plan]');
        if (editPlanButton) {
            var editPlan = plans.filter(function (item) { return item.id === editPlanButton.getAttribute('data-edit-plan'); })[0];
            if (editPlan) startEditPlan(editPlan);
            return;
        }
        var deletePlanButton = event.target.closest('[data-delete-plan]');
        if (deletePlanButton) {
            var deleteId = deletePlanButton.getAttribute('data-delete-plan');
            var deletePlan = plans.filter(function (item) { return item.id === deleteId; })[0];
            if (!deletePlan) return;
            if (!window.confirm('Удалить рацион «' + deletePlan.name + '»? Это действие нельзя отменить.')) return;
            try {
                FP.deleteUserPlan(deleteId);
                if (planEditIdInput && planEditIdInput.value === deleteId) {
                    resetPlanForm();
                    setPlanMessage('');
                }
                renderPlans();
                setPlanMessage('Рацион «' + deletePlan.name + '» удалён.', 'success');
                FP.showToast('Рацион удалён.', 'success');
            } catch (error) {
                FP.showToast(error && error.message ? error.message : 'Не удалось удалить рацион.', 'error');
            }
        }
    });

    searchInput.addEventListener('input', filterRecipes);
    document.getElementById('modalOverlay').addEventListener('click', closeModal);
    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
    });

    renderPlans();
    renderRecipes();
    renderMyRecipes();
    initAddRecipe();
    initAddPlan();

    var params = new URLSearchParams(window.location.search);
    var requestedPlan = params.get('plan');
    if (requestedPlan) {
        var planToOpen = plans.filter(function (item) { return item.id === requestedPlan; })[0];
        if (planToOpen) window.setTimeout(function () { openPlanModal(planToOpen); }, 0);
    }
    var editPlanId = params.get('editPlan');
    if (editPlanId) {
        var planToEdit = plans.filter(function (item) { return item.id === editPlanId && item.isUserPlan; })[0];
        if (planToEdit) window.setTimeout(function () { startEditPlan(planToEdit); }, 0);
    }
})();
