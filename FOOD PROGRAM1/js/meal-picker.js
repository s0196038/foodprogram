/*
 * FOOD PROGRAM — поиск и выбор рецептов для рациона.
 * Используется в форме пользовательского рациона и в редакторе рациона модератора.
 */
(function () {
    'use strict';

    var FP = window.FoodProgram;
    if (!FP) return;

    var LABEL_SUGGESTIONS = ['Завтрак', 'Обед', 'Ужин', 'Перекус', 'Десерт'];

    function ensureDatalist() {
        if (document.getElementById('mealLabelSuggestions')) return;
        var datalist = document.createElement('datalist');
        datalist.id = 'mealLabelSuggestions';
        LABEL_SUGGESTIONS.forEach(function (label) {
            var option = document.createElement('option');
            option.value = label;
            datalist.appendChild(option);
        });
        document.body.appendChild(datalist);
    }

    function element(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function normalizeMeal(meal) {
        if (!meal) return null;
        if (typeof meal === 'string') {
            var text = meal.trim();
            return text ? { label: text } : null;
        }
        var label = String(meal.label || meal.name || '').trim();
        var normalized = { label: label || 'Приём пищи' };
        if (meal.recipeId) normalized.recipeId = String(meal.recipeId);
        else if (meal.url) normalized.url = String(meal.url);
        return normalized;
    }

    function create(root, options) {
        if (!root) return null;
        ensureDatalist();
        options = options || {};

        var labelInput = root.querySelector('.meal-picker-label');
        var searchInput = root.querySelector('.meal-picker-search');
        var resultsEl = root.querySelector('.meal-picker-results');
        var listEl = root.querySelector('.meal-picker-list');
        var emptyEl = root.querySelector('.meal-picker-empty');
        var countEl = root.querySelector('.meal-picker-count');
        var meals = [];
        var recipes = [];

        if (labelInput) labelInput.setAttribute('list', 'mealLabelSuggestions');

        function refreshRecipes() {
            recipes = FP.getPublicRecipes();
            recipes.sort(function (a, b) {
                return String(a.name || '').localeCompare(String(b.name || ''), 'ru');
            });
        }

        function findRecipeName(recipeId) {
            var recipe = recipes.filter(function (item) { return item.id === recipeId; })[0];
            if (recipe) return recipe.name;
            var fallback = FP.findRecipe(recipeId);
            return fallback ? fallback.name : '';
        }

        function emitChange() {
            if (typeof options.onChange === 'function') options.onChange(getMeals());
        }

        function renderSelected() {
            if (!listEl) return;
            listEl.innerHTML = '';
            if (countEl) countEl.textContent = String(meals.length);
            if (emptyEl) emptyEl.style.display = meals.length ? 'none' : '';
            meals.forEach(function (meal, index) {
                var item = element('li', 'meal-picker-meal');
                var text = element('span', 'meal-picker-meal-label', meal.label);
                item.appendChild(text);

                if (meal.recipeId) {
                    var recipeName = findRecipeName(meal.recipeId);
                    var note = element('span', 'meal-picker-meal-note', recipeName ? 'Рецепт: ' + recipeName : 'Рецепт недоступен');
                    item.appendChild(note);
                } else if (meal.url) {
                    item.appendChild(element('span', 'meal-picker-meal-note', 'Ссылка: ' + meal.url));
                }

                var remove = element('button', 'meal-picker-remove', '×');
                remove.type = 'button';
                remove.setAttribute('data-remove-meal', String(index));
                remove.setAttribute('aria-label', 'Убрать блюдо «' + meal.label + '» из рациона');
                remove.title = 'Убрать из рациона';
                item.appendChild(remove);
                listEl.appendChild(item);
            });
        }

        function filteredRecipes() {
            var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
            if (!query) return recipes;
            return recipes.filter(function (recipe) {
                var haystack = (String(recipe.name || '') + ' ' + String(recipe.description || '')).toLowerCase();
                return haystack.indexOf(query) !== -1;
            });
        }

        function renderResults() {
            if (!resultsEl) return;
            refreshRecipes();
            resultsEl.innerHTML = '';
            var query = searchInput ? searchInput.value.trim() : '';

            if (!recipes.length) {
                resultsEl.appendChild(element('p', 'meal-picker-results-empty', 'Опубликованных рецептов пока нет.'));
                return;
            }

            var items = filteredRecipes();
            if (!items.length) {
                resultsEl.appendChild(element('p', 'meal-picker-results-empty', 'По запросу «' + query + '» ничего не найдено. Попробуйте другое название.'));
                return;
            }

            var heading = element('p', 'meal-picker-results-title', query
                ? 'Найдено рецептов: ' + items.length
                : 'Доступные рецепты — начните вводить название или выберите из списка');
            resultsEl.appendChild(heading);

            var maxItems = 30;
            items.slice(0, maxItems).forEach(function (recipe) {
                var row = element('div', 'meal-picker-result');
                var info = element('div', 'meal-picker-result-info');
                info.appendChild(element('strong', 'meal-picker-result-name', recipe.name));
                info.appendChild(element('span', 'meal-picker-result-meta', recipe.calories + ' ккал · Б ' + recipe.protein + ' · Ж ' + recipe.fat + ' · У ' + recipe.carbs));
                row.appendChild(info);

                var added = meals.some(function (meal) { return meal.recipeId === recipe.id; });
                var add = element('button', 'meal-picker-add' + (added ? ' is-added' : ''), added ? 'Уже в рационе' : 'Добавить');
                add.type = 'button';
                add.setAttribute('data-add-meal', recipe.id);
                add.setAttribute('aria-label', added ? 'Рецепт «' + recipe.name + '» уже в рационе' : 'Добавить рецепт «' + recipe.name + '» в рацион');
                if (added) add.disabled = true;
                row.appendChild(add);
                resultsEl.appendChild(row);
            });

            if (items.length > maxItems) {
                resultsEl.appendChild(element('p', 'meal-picker-results-empty', 'Показаны первые ' + maxItems + ' рецептов. Уточните запрос, чтобы увидеть остальные.'));
            }
        }

        function renderAll() {
            renderResults();
            renderSelected();
        }

        function addRecipe(recipeId) {
            refreshRecipes();
            var recipe = recipes.filter(function (item) { return item.id === recipeId; })[0];
            if (!recipe) {
                FP.showToast('Рецепт не найден среди опубликованных.', 'error');
                return;
            }
            if (meals.some(function (meal) { return meal.recipeId === recipeId; })) {
                FP.showToast('Этот рецепт уже добавлен в рацион.');
                return;
            }
            var prefix = labelInput ? labelInput.value.trim() : '';
            var label = prefix ? prefix + ': ' + recipe.name : recipe.name;
            meals.push({ label: label, recipeId: recipe.id });
            if (labelInput) labelInput.value = '';
            if (searchInput) searchInput.value = '';
            renderAll();
            emitChange();
            if (labelInput) labelInput.focus();
        }

        function removeMeal(index) {
            if (index < 0 || index >= meals.length) return;
            meals.splice(index, 1);
            renderAll();
            emitChange();
        }

        function getMeals() {
            return meals.map(function (meal) {
                var copy = { label: meal.label };
                if (meal.recipeId) copy.recipeId = meal.recipeId;
                if (meal.url) copy.url = meal.url;
                return copy;
            });
        }

        function setMeals(value) {
            meals = (Array.isArray(value) ? value : []).map(normalizeMeal).filter(Boolean);
            renderAll();
            emitChange();
        }

        if (searchInput) {
            searchInput.addEventListener('input', renderResults);
            searchInput.addEventListener('focus', renderResults);
        }

        if (resultsEl) {
            resultsEl.addEventListener('click', function (event) {
                var button = event.target.closest('[data-add-meal]');
                if (!button || button.disabled) return;
                addRecipe(button.getAttribute('data-add-meal'));
            });
        }

        if (listEl) {
            listEl.addEventListener('click', function (event) {
                var button = event.target.closest('[data-remove-meal]');
                if (!button) return;
                removeMeal(Number(button.getAttribute('data-remove-meal')));
            });
        }

        setMeals(options.initial || []);

        return {
            getMeals: getMeals,
            setMeals: setMeals,
            refresh: renderAll,
            focusSearch: function () { if (searchInput) searchInput.focus(); }
        };
    }

    window.FoodProgramMealPicker = { create: create };
})();
