/* FOOD PROGRAM — личный кабинет и статистика пользователя. */
(function () {
    'use strict';

    var FP = window.FoodProgram;
    if (!FP || !document.getElementById('profileName')) return;

    var email = FP.getCurrentEmail();
    if (!email) {
        window.location.replace('login.html');
        return;
    }

    function element(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function emptyState(title, text) {
        var empty = element('div', 'account-empty');
        empty.appendChild(element('h3', '', title));
        empty.appendChild(element('p', '', text));
        return empty;
    }

    function statusClass(status) {
        if (status === FP.STATUS.published) return 'status-published';
        if (status === FP.STATUS.rejected) return 'status-rejected';
        return 'status-pending';
    }

    function activityName(activity) {
        return activity === 'strength' ? 'Силовой тренинг' : activity === 'walking' ? 'Ходьба / групповые тренировки' : 'Постельный режим';
    }

    function renderUser() {
        var user = FP.getCurrentUser();
        document.getElementById('profileName').textContent = user.name || email;
        document.getElementById('profileEmail').textContent = email;
        document.getElementById('profileRole').textContent = FP.isModerator(email) ? 'Модератор' : 'Зарегистрированный пользователь';
        var initials = String(user.name || email).trim().split(/\s+/).slice(0, 2).map(function (part) {
            return part.charAt(0).toUpperCase();
        }).join('');
        document.getElementById('profileAvatar').textContent = initials || 'FP';
        document.getElementById('profileModeratorLink').style.display = FP.isModerator(email) ? 'inline-flex' : 'none';
    }

    function parameter(term, value) {
        var row = element('div');
        row.appendChild(element('dt', '', term));
        row.appendChild(element('dd', '', value));
        return row;
    }

    function renderHistory(history) {
        var chart = document.getElementById('profileChart');
        var table = document.getElementById('profileHistory');
        chart.innerHTML = '';
        table.innerHTML = '';
        var panel = document.querySelector('.profile-history-panel');
        panel.style.display = history.length ? '' : 'none';
        if (!history.length) return;

        var chartItems = history.slice(-7);
        var maxCalories = Math.max.apply(null, chartItems.map(function (entry) {
            return Number(entry.result && entry.result.energy) || 0;
        }).concat([1]));

        chartItems.forEach(function (entry) {
            var result = entry.result || {};
            var calories = Number(result.energy) || 0;
            var item = element('div', 'profile-chart-item');
            item.title = FP.formatDate(entry.createdAt) + ': ' + calories + ' ккал';
            item.appendChild(element('span', 'profile-chart-value', String(calories)));
            var bar = element('div', 'profile-chart-bar');
            bar.style.height = Math.max(4, Math.round(calories / maxCalories * 105)) + 'px';
            item.appendChild(bar);
            var date = entry.createdAt ? new Date(entry.createdAt) : null;
            item.appendChild(element('span', 'profile-chart-date', date && !isNaN(date.getTime()) ? date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) : '—'));
            chart.appendChild(item);
        });

        history.slice(-10).reverse().forEach(function (entry) {
            var result = entry.result || {};
            var row = element('tr');
            row.appendChild(element('td', '', FP.formatDate(entry.createdAt)));
            row.appendChild(element('td', '', (entry.weight || '—') + (entry.weight ? ' кг' : '')));
            row.appendChild(element('td', '', FP.goalName(entry.goal)));
            row.appendChild(element('td', '', (result.energy || '—') + (result.energy ? ' ккал' : '')));
            row.appendChild(element('td', '', [result.protein || '—', result.fat || '—', result.carbs || '—'].join(' / ') + ' г'));
            table.appendChild(row);
        });
    }

    function renderStatistics() {
        var user = FP.getCurrentUser();
        var data = user.userData;
        var latest = data.calculator;
        var history = Array.isArray(data.calculationHistory) ? data.calculationHistory.slice() : [];
        if (!history.length && latest) history = [latest];

        document.getElementById('profileStatisticsContent').style.display = 'block';
        document.getElementById('profileNoCalculations').style.display = latest ? 'none' : '';
        ['Calories', 'Protein', 'Fat', 'Carbs'].forEach(function (name) {
            var key = name === 'Calories' ? 'energy' : name.toLowerCase();
            document.getElementById('stat' + name).textContent = latest && latest.result ? latest.result[key] : '—';
        });
        document.getElementById('statSavedAt').textContent = latest && latest.savedAt ? 'Сохранено: ' + FP.formatDate(latest.savedAt) : (latest ? 'Последний результат' : '');

        var parameters = document.getElementById('profileParameters');
        parameters.innerHTML = '';
        if (latest) {
            var result = latest.result || {};
            parameters.appendChild(parameter('Пол', latest.gender === 'male' ? 'Мужской' : 'Женский'));
            parameters.appendChild(parameter('Возраст', latest.age + ' лет'));
            parameters.appendChild(parameter('Рост', latest.height + ' см'));
            parameters.appendChild(parameter('Вес', latest.weight + ' кг'));
            parameters.appendChild(parameter('Цель', FP.goalName(latest.goal)));
            parameters.appendChild(parameter('Тип нагрузки', activityName(latest.activity)));
            parameters.appendChild(parameter('Ходьба', (latest.walkHours || 0) + ' ч / день'));
            parameters.appendChild(parameter('Доп. энерготраты', (latest.detWeekly || 0) + ' ккал / неделю'));
            parameters.appendChild(parameter('ИМТ', result.bmi || '—'));
            parameters.appendChild(parameter('Идеальная масса', (result.idealWeight || '—') + (result.idealWeight ? ' кг' : '')));
        } else {
            parameters.appendChild(parameter('Данные', 'Пока не введены'));
        }

        document.getElementById('statCalculationsCount').textContent = history.length;
        document.getElementById('statRecipesCount').textContent = data.userRecipes.length;
        var plansCount = document.getElementById('statPlansCount');
        if (plansCount) plansCount.textContent = data.userPlans.length;
        document.getElementById('statFavoritesCount').textContent = FP.getFavoriteItems('recipe').length + FP.getFavoriteItems('plan').length;
        document.getElementById('statQuestionsCount').textContent = data.questions.length;
        renderHistory(history);
    }

    function recipeCard(recipe, own) {
        var card = element('article', 'profile-item-card');
        var top = element('div', 'profile-item-top');
        top.appendChild(element('h3', '', recipe.name));
        if (own) top.appendChild(element('span', 'recipe-status ' + statusClass(recipe.status), recipe.status));
        card.appendChild(top);
        if (own && recipe.status === FP.STATUS.pending) {
            card.appendChild(element('p', 'profile-status-note', 'Ожидает проверки модератором'));
        }
        card.appendChild(element('p', 'profile-item-description', recipe.description || 'Описание не указано.'));
        card.appendChild(element('p', 'profile-item-macros', recipe.calories + ' ккал · Б ' + recipe.protein + ' г · Ж ' + recipe.fat + ' г · У ' + recipe.carbs + ' г'));
        if (own && recipe.moderationComment) {
            card.appendChild(element('p', 'profile-status-note', 'Комментарий: ' + recipe.moderationComment));
        }
        var footer = element('div', 'profile-item-footer');
        var link = element('a', 'profile-item-link', 'Открыть рецепт');
        link.href = 'recipe.html?id=' + encodeURIComponent(recipe.id);
        footer.appendChild(link);
        if (!own) {
            var remove = element('button', 'profile-remove-favorite', '♥');
            remove.type = 'button';
            remove.title = 'Удалить из избранного';
            remove.setAttribute('aria-label', 'Удалить рецепт «' + recipe.name + '» из избранного');
            remove.setAttribute('data-remove-favorite', 'recipe');
            remove.setAttribute('data-id', recipe.id);
            footer.appendChild(remove);
        }
        card.appendChild(footer);
        return card;
    }

    function planCard(plan) {
        var card = element('article', 'profile-item-card');
        card.appendChild(element('h3', '', plan.name));
        card.appendChild(element('p', 'profile-item-description', plan.description));
        card.appendChild(element('p', 'profile-item-macros', plan.calories + ' ккал · Б ' + plan.protein + ' г · Ж ' + plan.fat + ' г · У ' + plan.carbs + ' г'));
        var footer = element('div', 'profile-item-footer');
        var link = element('a', 'profile-item-link', 'Открыть план');
        link.href = 'recipes.html?plan=' + encodeURIComponent(plan.id) + '#plans';
        footer.appendChild(link);
        var remove = element('button', 'profile-remove-favorite', '♥');
        remove.type = 'button';
        remove.title = 'Удалить из избранного';
        remove.setAttribute('aria-label', 'Удалить план «' + plan.name + '» из избранного');
        remove.setAttribute('data-remove-favorite', 'plan');
        remove.setAttribute('data-id', plan.id);
        footer.appendChild(remove);
        card.appendChild(footer);
        return card;
    }

    function ownPlanCard(plan) {
        var card = element('article', 'profile-item-card profile-item-card--own-plan');
        var top = element('div', 'profile-item-top');
        top.appendChild(element('h3', '', plan.name));
        var status = FP.normalizeStatus ? FP.normalizeStatus(plan.status) : (plan.status || FP.STATUS.pending);
        top.appendChild(element('span', 'recipe-status ' + statusClass(status), status));
        card.appendChild(top);
        card.appendChild(element('p', 'profile-item-description', plan.description || 'Описание не указано.'));
        card.appendChild(element('p', 'profile-item-macros', plan.calories + ' ккал · Б ' + plan.protein + ' г · Ж ' + plan.fat + ' г · У ' + plan.carbs + ' г'));
        if (plan.meals && plan.meals.length) {
            var meals = element('p', 'profile-status-note', 'Блюда: ' + plan.meals.map(function (meal) { return meal.label || meal.name || 'Приём пищи'; }).join(' · '));
            card.appendChild(meals);
        }
        if (status === FP.STATUS.pending) {
            card.appendChild(element('p', 'profile-status-note', 'Рацион отправлен на модерацию. Пока он виден только вам.'));
        }
        if (status === FP.STATUS.published) {
            card.appendChild(element('p', 'profile-status-note', 'Рацион опубликован и виден в общей ленте.'));
        }
        if (status === FP.STATUS.rejected) {
            card.appendChild(element('p', 'profile-status-note profile-status-note--error',
                'Рацион отклонён.' + (plan.moderationComment ? ' Причина: ' + plan.moderationComment : '')));
        }
        var footer = element('div', 'profile-item-footer');
        if (status === FP.STATUS.published) {
            var open = element('a', 'profile-item-link', 'Открыть в ленте');
            open.href = 'recipes.html?plan=' + encodeURIComponent(plan.id) + '#plans';
            footer.appendChild(open);
        }
        var edit = element('a', 'profile-item-link', 'Редактировать');
        edit.href = 'recipes.html?editPlan=' + encodeURIComponent(plan.id) + '#add-plan';
        footer.appendChild(edit);
        var remove = element('button', 'profile-remove-favorite profile-remove-plan', 'Удалить');
        remove.type = 'button';
        remove.title = 'Удалить рацион';
        remove.setAttribute('aria-label', 'Удалить рацион «' + plan.name + '»');
        remove.setAttribute('data-remove-own-plan', plan.id);
        footer.appendChild(remove);
        card.appendChild(footer);
        return card;
    }

    function renderMyPlans() {
        var container = document.getElementById('profileMyPlans');
        if (!container) return;
        var userPlans = FP.getUserPlans(email);
        container.innerHTML = '';
        if (!userPlans.length) {
            var empty = emptyState('У вас пока нет своих рационов', 'Соберите рацион из рецептов через поиск — он появится в разделе «Планы питания» и здесь.');
            var addLink = element('a', 'account-section-link', 'Добавить рацион');
            addLink.href = 'recipes.html#add-plan';
            addLink.style.marginTop = '14px';
            empty.appendChild(addLink);
            container.appendChild(empty);
            return;
        }
        userPlans.slice().reverse().forEach(function (plan) {
            container.appendChild(ownPlanCard(plan));
        });
    }

    function renderMyRecipes() {
        var container = document.getElementById('profileMyRecipes');
        var recipes = FP.getUserRecipes(email);
        container.innerHTML = '';
        if (!recipes.length) {
            container.appendChild(emptyState('У вас пока нет рецептов', 'Добавьте рецепт — после отправки здесь появится статус его проверки.'));
            return;
        }
        recipes.slice().reverse().forEach(function (recipe) {
            container.appendChild(recipeCard(recipe, true));
        });
    }

    function renderFavorites() {
        var recipes = FP.getFavoriteItems('recipe');
        var plans = FP.getFavoriteItems('plan');
        var recipeContainer = document.getElementById('favoriteRecipes');
        var planContainer = document.getElementById('favoritePlans');
        recipeContainer.innerHTML = '';
        planContainer.innerHTML = '';

        if (!recipes.length) {
            recipeContainer.appendChild(emptyState('Нет избранных рецептов', 'Откройте каталог и нажмите на сердце у понравившегося рецепта.'));
        } else {
            recipes.forEach(function (recipe) { recipeContainer.appendChild(recipeCard(recipe, false)); });
        }
        if (!plans.length) {
            planContainer.appendChild(emptyState('Нет избранных планов', 'Сохраните подходящий рацион в разделе планов питания.'));
        } else {
            plans.forEach(function (plan) { planContainer.appendChild(planCard(plan)); });
        }
        renderStatistics();
    }

    function renderNotifications() {
        var container = document.getElementById('profileNotifications');
        var notices = FP.getCurrentUser().userData.notifications;
        container.innerHTML = '';
        if (!notices.length) {
            container.appendChild(emptyState('Уведомлений пока нет', 'Здесь появятся результаты проверки ваших рецептов модератором.'));
            return;
        }
        notices.slice().reverse().forEach(function (notice) {
            var card = element('article', 'profile-notice profile-notice--' + (notice.type || 'info'));
            card.appendChild(element('p', '', notice.message));
            card.appendChild(element('time', '', FP.formatDate(notice.createdAt)));
            container.appendChild(card);
        });
    }

    document.addEventListener('click', function (event) {
        var ownPlanButton = event.target.closest('[data-remove-own-plan]');
        if (ownPlanButton) {
            var deleteId = ownPlanButton.getAttribute('data-remove-own-plan');
            var ownPlan = FP.getUserPlans(email).filter(function (item) { return item.id === deleteId; })[0];
            if (!ownPlan) return;
            if (!window.confirm('Удалить рацион «' + ownPlan.name + '»? Это действие нельзя отменить.')) return;
            try {
                FP.deleteUserPlan(deleteId);
                renderMyPlans();
                renderFavorites();
                FP.showToast('Рацион удалён.', 'success');
            } catch (error) {
                FP.showToast(error && error.message ? error.message : 'Не удалось удалить рацион.', 'error');
            }
            return;
        }
        var button = event.target.closest('[data-remove-favorite]');
        if (!button) return;
        FP.toggleFavorite(button.getAttribute('data-remove-favorite'), button.getAttribute('data-id'));
        renderFavorites();
        FP.showToast('Удалено из избранного.', 'success');
    });

    renderUser();
    renderStatistics();
    renderMyRecipes();
    renderMyPlans();
    renderFavorites();
    renderNotifications();
})();
