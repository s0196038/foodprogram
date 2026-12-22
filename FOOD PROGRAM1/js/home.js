/* FOOD PROGRAM — обновление карточек главной страницы данными из хранилища. */
(function () {
    'use strict';

    var FP = window.FoodProgram;
    if (!FP || !document.querySelector('.food-sections')) return;

    function syncWelcomeButtons() {
        var container = document.querySelector('.welcome-buttons');
        if (!container) return;
        var email = FP.getCurrentEmail();
        if (!email) return;
        container.innerHTML = '';
        var profile = document.createElement('a');
        profile.href = 'pages/profile.html';
        profile.className = 'welcome-register';
        profile.textContent = 'ЛИЧНЫЙ КАБИНЕТ';
        container.appendChild(profile);
        if (FP.isModerator(email)) {
            var moderation = document.createElement('a');
            moderation.href = 'pages/moderator.html';
            moderation.className = 'welcome-login';
            moderation.textContent = 'ПАНЕЛЬ МОДЕРАТОРА';
            container.appendChild(moderation);
        } else {
            var calculator = document.createElement('a');
            calculator.href = 'pages/calculator.html';
            calculator.className = 'welcome-login';
            calculator.textContent = 'РАССЧИТАТЬ КБЖУ';
            container.appendChild(calculator);
        }
    }

    function syncPlans() {
        var plans = {};
        FP.getPlans().forEach(function (plan) { plans[plan.id] = plan; });
        document.querySelectorAll('[data-home-plan]').forEach(function (card) {
            var id = card.getAttribute('data-home-plan');
            var plan = plans[id];
            if (!plan) {
                card.style.display = 'none';
                return;
            }
            card.href = 'pages/recipes.html?plan=' + encodeURIComponent(id) + '#plans';
            card.querySelector('p').textContent = '«' + plan.name.toUpperCase() + '»';
            card.querySelector('.recipe-placeholder-label').textContent = plan.calories + ' ккал';
        });
    }

    function syncRecipes() {
        var recipes = {};
        FP.getPublicRecipes().forEach(function (recipe) { recipes[recipe.id] = recipe; });
        document.querySelectorAll('.ready-recipes-grid .recipe-card').forEach(function (card) {
            var href = card.getAttribute('href') || '';
            var match = href.match(/recipe\.html\?id=([^&]+)/);
            if (!match) return;
            var id = decodeURIComponent(match[1]);
            var recipe = recipes[id];
            if (!recipe) {
                card.style.display = 'none';
                return;
            }
            card.querySelector('p').textContent = '«' + recipe.name.toUpperCase() + '»';
            var source = FP.recipeImageUrl(recipe);
            var holder = card.querySelector('.recipe-placeholder');
            if (holder) {
                holder.querySelector('.recipe-placeholder-icon').textContent = recipe.icon || '🥗';
                holder.querySelector('.recipe-placeholder-label').textContent = 'Фото рецепта';
            }
            if (source && holder && !card.querySelector('.recipe-card-img')) {
                var fallback = holder.cloneNode(true);
                var image = document.createElement('img');
                image.className = 'recipe-card-img';
                image.alt = recipe.name;
                image.loading = 'lazy';
                image.src = source;
                image.onerror = function () { image.replaceWith(fallback); };
                holder.replaceWith(image);
            }
        });
    }

    syncWelcomeButtons();
    syncPlans();
    syncRecipes();
    window.addEventListener('storage', function () {
        syncWelcomeButtons();
        syncPlans();
        syncRecipes();
    });
})();
