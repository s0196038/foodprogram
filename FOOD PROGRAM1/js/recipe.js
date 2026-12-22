/* FOOD PROGRAM — страница одного рецепта. */
(function () {
    'use strict';

    var FP = window.FoodProgram;
    if (!FP || !document.getElementById('recipeTitle')) return;

    function element(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function getId() {
        return new URLSearchParams(window.location.search).get('id') || 'omelet';
    }

    function renderFavorite(recipe) {
        var old = document.getElementById('recipeFavorite');
        if (old) old.remove();
        var button = element('button', 'favorite-detail-button');
        button.id = 'recipeFavorite';
        button.type = 'button';

        function update() {
            var active = FP.isFavorite('recipe', recipe.id);
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', active ? 'true' : 'false');
            button.textContent = active ? '♥ В избранном' : '♡ Добавить в избранное';
        }

        update();
        button.addEventListener('click', function () {
            if (!FP.getCurrentEmail()) {
                FP.showToast('Войдите в аккаунт, чтобы добавить рецепт в избранное.', 'error', 6000);
                return;
            }
            var added = FP.toggleFavorite('recipe', recipe.id);
            update();
            FP.showToast(added ? 'Рецепт добавлен в избранное.' : 'Рецепт удалён из избранного.', 'success');
        });
        var summary = document.querySelector('.recipe-summary');
        summary.insertBefore(button, document.querySelector('.recipe-nutrition'));

        if (FP.isModerator()) {
            var oldEdit = document.querySelector('.recipe-moderator-edit');
            if (oldEdit) oldEdit.remove();
            var edit = element('a', 'recipe-moderator-edit', 'Редактировать в панели модератора');
            edit.href = 'moderator.html?recipe=' + encodeURIComponent(recipe.id);
            summary.insertBefore(edit, document.querySelector('.recipe-nutrition'));
        }
    }

    function renderImage(recipe) {
        var image = document.getElementById('recipeMediaImg');
        var fallback = document.getElementById('recipeMediaFallback');
        var source = FP.recipeImageUrl(recipe);
        document.getElementById('recipeMediaIcon').textContent = recipe.icon || '🥗';
        document.getElementById('recipeMediaNote').textContent = 'Фото рецепта';
        image.alt = recipe.name;
        image.onerror = function () {
            image.style.display = 'none';
            fallback.style.display = 'flex';
        };
        if (source) {
            image.src = source;
            image.style.display = 'block';
            fallback.style.display = 'none';
        } else {
            image.removeAttribute('src');
            image.style.display = 'none';
            fallback.style.display = 'flex';
        }
    }

    function renderIngredients(recipe) {
        var list = document.getElementById('ingredientsList');
        list.innerHTML = '';
        if (!recipe.ingredients.length) {
            list.appendChild(element('li', '', 'Ингредиенты не указаны.'));
            return;
        }
        recipe.ingredients.forEach(function (ingredient) {
            var item = element('li');
            item.appendChild(element('span', 'ingredient-name', ingredient.name));
            item.appendChild(element('span', 'ingredient-amount', ingredient.amount || 'по вкусу'));
            list.appendChild(item);
        });
    }

    function renderSteps(recipe) {
        var list = document.getElementById('stepsList');
        list.innerHTML = '';
        var steps = recipe.steps.length ? recipe.steps : recipe.description.split('\n').filter(Boolean);
        if (!steps.length) steps = ['Описание приготовления не указано.'];
        steps.forEach(function (text, index) {
            var item = element('li');
            item.appendChild(element('span', 'step-num', String(index + 1)));
            item.appendChild(element('p', 'step-text', text));
            list.appendChild(item);
        });
    }

    function renderRecipe(recipe) {
        var title = '«' + recipe.name.toUpperCase() + '»';
        document.title = recipe.name + ' — FOOD PROGRAM';
        document.getElementById('breadcrumbName').textContent = recipe.name;
        document.getElementById('recipeTitle').textContent = title;
        document.getElementById('recipeDescription').textContent = recipe.description;
        document.getElementById('recipeAuthor').textContent = 'Автор: ' + recipe.author;
        document.getElementById('recipeStatus').textContent = recipe.status;
        document.getElementById('nutCalories').textContent = recipe.calories;
        document.getElementById('nutProtein').textContent = recipe.protein;
        document.getElementById('nutFat').textContent = recipe.fat;
        document.getElementById('nutCarbs').textContent = recipe.carbs;
        renderImage(recipe);
        renderIngredients(recipe);
        renderSteps(recipe);
        renderFavorite(recipe);

        var oldComment = document.querySelector('.recipe-moderation-comment');
        if (oldComment) oldComment.remove();
        if (recipe.moderationComment && recipe.status !== FP.STATUS.published) {
            var comment = element('p', 'recipe-moderation-comment', 'Комментарий модератора: ' + recipe.moderationComment);
            document.querySelector('.recipe-summary').insertBefore(comment, document.getElementById('recipeFavorite'));
        }
    }

    function renderNotFound() {
        document.title = 'Рецепт не найден — FOOD PROGRAM';
        document.getElementById('breadcrumbName').textContent = 'Не найден';
        document.getElementById('recipeTitle').textContent = 'РЕЦЕПТ НЕ НАЙДЕН';
        document.getElementById('recipeDescription').textContent = 'Рецепт был удалён, ещё не опубликован или у вас нет прав для его просмотра.';
        document.getElementById('recipeAuthor').textContent = '';
        document.getElementById('recipeStatus').textContent = '';
        ['nutCalories', 'nutProtein', 'nutFat', 'nutCarbs'].forEach(function (id) {
            document.getElementById(id).textContent = '—';
        });
        document.getElementById('ingredientsList').innerHTML = '';
        document.getElementById('stepsList').innerHTML = '';
        var image = document.getElementById('recipeMediaImg');
        image.style.display = 'none';
        document.getElementById('recipeMediaFallback').style.display = 'flex';
        document.getElementById('recipeMediaNote').textContent = 'Выберите рецепт в общем каталоге';
    }

    var recipe = FP.getRecipe(getId());
    if (recipe) renderRecipe(recipe); else renderNotFound();
})();
