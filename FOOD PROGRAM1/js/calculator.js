/*
 * FOOD PROGRAM — расчёт калорий и КБЖУ
 * Формулы взяты из предоставленной документации тренера:
 *   ОО (основной обмен):
 *     мужчины  66.47 + 13.75 * вес + 5.0 * рост - 6.74 * возраст
 *     женщины  655.1 + 9.6   * вес + 1.85 * рост - 4.68 * возраст
 *   СДДП = ОО * 10%
 *   Ходьба = время (ч) * 3 ккал * вес (кг)
 *   ДЭТ = сумма доп. энерготрат за неделю / 7
 *   СЭТ = ОО + СДДП + Ходьба + ДЭТ
 *   ЭЦ = СЭТ - 20% (снижение), СЭТ (поддержание), СЭТ + 20% (набор ММ)
 *   Белки/жиры = норма (г/кг) * идеальная масса тела
 *   Углеводы = (ЭЦ - Б*4 - Ж*9) / 4
 *   Хронобиология: Б и Ж по 25% на каждый из 4 приёмов пищи;
 *                  У по целям: 20/45/30/5, 30/30/30/10, 25/25/25/25
 */

(function () {
    'use strict';

    var MEALS = ['Завтрак', 'Обед', 'Полдник', 'Ужин'];

    var CARB_SPLIT = {
        lose: [20, 45, 30, 5],
        maintain: [30, 30, 30, 10],
        gain: [25, 25, 25, 25]
    };

    var SUGAR = { lose: 0, maintain: 0.5, gain: 1 };

    // Нормы белка, г/кг идеальной массы (из таблицы документации)
    var PROTEIN_RATE = {
        female: { min: 1.0, walking: 1.5, strength: 1.6 },
        male: { min: 1.0, walking: 1.4, strength: 1.5 }
    };

    // Нормы жиров, г/кг (из таблицы документации)
    // Для «постельного режима» при наборе ММ в таблице явного значения нет —
    // используется 1.6 (ближайшее указанное значение для этого режима).
    var FAT_RATE = {
        lose: { sedentary: 0.5, walking: 0.75, strength: 1.0 },
        maintain: { sedentary: 1.0, walking: 1.4, strength: 1.6 },
        gain: { sedentary: 1.6, walking: 1.6, strength: 1.8 }
    };

    function round1(value) {
        return Math.round(value * 10) / 10;
    }

    function compute(input) {
        var gender = input.gender;
        var age = Number(input.age);
        var height = Number(input.height);
        var weight = Number(input.weight);
        var walkHours = Number(input.walkHours) || 0;
        var detWeekly = Number(input.detWeekly) || 0;
        var goal = input.goal;
        var activity = input.activity;

        var bmr = gender === 'male'
            ? 66.47 + 13.75 * weight + 5.0 * height - 6.74 * age
            : 655.1 + 9.6 * weight + 1.85 * height - 4.68 * age;

        var sddp = bmr * 0.1;
        var walking = walkHours * 3 * weight;
        var detDaily = detWeekly / 7;
        var set = bmr + sddp + walking + detDaily;

        var energy = goal === 'lose' ? set * 0.8
            : goal === 'gain' ? set * 1.2
            : set;

        var heightM = height / 100;
        var bmi = weight / (heightM * heightM);
        // Идеальная масса тела: ориентир по ИМТ 22 (из формулы ИМТ в документации).
        var idealWeight = 22 * heightM * heightM;

        var proteinRate = PROTEIN_RATE[gender][activity];
        var fatRate = FAT_RATE[goal][activity];

        var protein = proteinRate * idealWeight;
        var fat = fatRate * idealWeight;
        var carbs = Math.max(0, (energy - (protein * 4) - (fat * 9)) / 4);

        return {
            gender: gender,
            age: age,
            height: height,
            weight: weight,
            walkHours: walkHours,
            detWeekly: detWeekly,
            goal: goal,
            activity: activity,
            bmr: round1(bmr),
            sddp: round1(sddp),
            walking: round1(walking),
            detDaily: round1(detDaily),
            set: round1(set),
            energy: Math.round(energy),
            bmi: round1(bmi),
            idealWeight: round1(idealWeight),
            protein: round1(protein),
            fat: round1(fat),
            carbs: round1(carbs),
            proteinRate: proteinRate,
            fatRate: fatRate,
            mealSplit: {
                meals: MEALS,
                proteinPct: [25, 25, 25, 25],
                fatPct: [25, 25, 25, 25],
                carbsPct: CARB_SPLIT[goal],
                sugar: SUGAR[goal]
            }
        };
    }

    function isValid(input) {
        var age = Number(input.age);
        var height = Number(input.height);
        var weight = Number(input.weight);
        var walkHours = Number(input.walkHours);
        var detWeekly = Number(input.detWeekly);

        return !!input.gender && !!input.activity && !!input.goal &&
            age >= 10 && age <= 100 &&
            height >= 50 && height <= 250 &&
            weight >= 10 && weight <= 300 &&
            walkHours >= 0 && walkHours <= 24 &&
            detWeekly >= 0 && detWeekly <= 50000 &&
            isFinite(age) && isFinite(height) && isFinite(weight) &&
            isFinite(walkHours) && isFinite(detWeekly);
    }

    function readUsers() {
        try { return JSON.parse(localStorage.getItem('users') || '{}'); }
        catch (e) { return {}; }
    }

    function saveToCurrentUser(payload, addToHistory) {
        try {
            var email = localStorage.getItem('currentUser');
            if (!email) return false;
            var users = readUsers();
            if (!users[email]) return false;
            users[email].userData = users[email].userData || {};
            var savedPayload = JSON.parse(JSON.stringify(payload));
            savedPayload.savedAt = new Date().toISOString();
            users[email].userData.calculator = savedPayload;
            if (addToHistory) {
                users[email].userData.calculationHistory = users[email].userData.calculationHistory || [];
                users[email].userData.calculationHistory.push(JSON.parse(JSON.stringify(savedPayload)));
                if (users[email].userData.calculationHistory.length > 100) {
                    users[email].userData.calculationHistory = users[email].userData.calculationHistory.slice(-100);
                }
            }
            localStorage.setItem('users', JSON.stringify(users));
            return true;
        } catch (e) {
            return false;
        }
    }

    function loadFromCurrentUser(config, apply) {
        try {
            var email = localStorage.getItem('currentUser');
            if (!email) return;
            var users = readUsers();
            var user = users[email];
            if (!user) return;

            if (config.headerAuth) config.headerAuth.style.display = 'none';
            if (config.headerUser) config.headerUser.style.display = 'flex';
            if (config.headerUserName) config.headerUserName.textContent = user.name || email;

            // Призыв зарегистрироваться не нужен уже вошедшему пользователю.
            var guestCta = document.querySelector('.calc-cta');
            if (guestCta) guestCta.style.display = 'none';

            var data = user.userData && user.userData.calculator;
            if (data) apply(data);
        } catch (e) { /* нет сохранённых данных */ }
    }

    function initHome() {
        var form = document.getElementById('homeCalcForm');
        if (!form) return;

        var config = {
            form: form,
            prefix: 'home',
            gender: 'homeGender',
            age: 'homeAge',
            height: 'homeHeight',
            weight: 'homeWeight',
            weightValue: 'homeWeightValue',
            activity: 'homeActivity',
            walkHours: 'homeWalkHours',
            detWeekly: 'homeDetWeekly',
            goalGroup: 'homeGoalGroup',
            error: 'homeCalcError',
            saveNote: 'homeSaveNote',
            result: 'homeCalcResult',
            res: {
                calories: 'homeResCalories',
                protein: 'homeResProtein',
                fat: 'homeResFat',
                carbs: 'homeResCarbs'
            },
            detail: {
                bmr: 'homeResBmr',
                set: 'homeResSet',
                bmi: 'homeResBmi',
                ideal: 'homeResIdeal'
            },
            mealTable: 'homeMealTable',
            recommendations: 'homePlanRecommendations',
            recommendationsList: 'homePlanRecommendationsList',
            recommendationBase: 'pages/recipes.html'
        };

        bind(config);
    }

    function initPage() {
        var form = document.getElementById('calcForm');
        if (!form) return;

        var config = {
            form: form,
            prefix: '',
            gender: 'gender',
            age: 'age',
            height: 'height',
            weight: 'weight',
            weightValue: 'weightValue',
            activity: 'activity',
            walkHours: 'walkHours',
            detWeekly: 'detWeekly',
            goalGroup: 'goalGroup',
            error: 'calcError',
            saveNote: 'saveNote',
            hint: 'resultHint',
            result: 'resultSection',
            res: {
                calories: 'resCalories',
                protein: 'resProtein',
                fat: 'resFat',
                carbs: 'resCarbs'
            },
            detail: {
                bmr: 'resBmr',
                sddp: 'resSddp',
                walking: 'resWalking',
                detDaily: 'resDetDaily',
                set: 'resSet',
                bmi: 'resBmi',
                ideal: 'resIdeal'
            },
            mealTable: 'mealTable',
            recommendations: 'planRecommendations',
            recommendationsList: 'planRecommendationsList',
            recommendationBase: 'recipes.html',
            headerAuth: document.getElementById('headerAuth'),
            headerUser: document.getElementById('headerUser'),
            headerUserName: document.getElementById('headerUserName')
        };

        bind(config);
    }

    function byId(id) {
        return id ? document.getElementById(id) : null;
    }

    function bind(config) {
        var form = config.form;
        var weight = byId(config.weight);
        var weightValue = byId(config.weightValue);
        var goalButtons = Array.prototype.slice.call(
            (byId(config.goalGroup) || form).querySelectorAll('[data-goal]')
        );
        var selectedGoal = 'maintain';

        function el(name) { return byId(config[name]); }

        function setWeightText() {
            if (weightValue) weightValue.textContent = weight.value;
        }

        if (weight) weight.addEventListener('input', setWeightText);
        setWeightText();

        goalButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                goalButtons.forEach(function (b) { b.classList.remove('active'); });
                btn.classList.add('active');
                selectedGoal = btn.getAttribute('data-goal');
                scheduleAutoCalculation();
            });
        });

        function readInput() {
            return {
                gender: byId(config.gender).value,
                age: byId(config.age).value,
                height: byId(config.height).value,
                weight: weight.value,
                activity: byId(config.activity).value,
                walkHours: byId(config.walkHours).value,
                detWeekly: byId(config.detWeekly).value,
                goal: selectedGoal
            };
        }

        function showError(text) {
            var errorEl = el('error');
            if (!errorEl) return;
            errorEl.textContent = text || '';
            errorEl.classList.toggle('is-visible', !!text);
        }

        function renderMealTable(result) {
            var table = byId(config.mealTable);
            if (!table) return;
            var html = '<table class="meal-split-table"><thead><tr>' +
                '<th>Приём пищи</th><th>Белки</th><th>Жиры</th><th>Углеводы</th></tr></thead><tbody>';
            result.mealSplit.meals.forEach(function (meal, i) {
                html += '<tr>' +
                    '<td>' + meal + '</td>' +
                    '<td>' + round1(result.protein * result.mealSplit.proteinPct[i] / 100) + ' г (' + result.mealSplit.proteinPct[i] + '%)</td>' +
                    '<td>' + round1(result.fat * result.mealSplit.fatPct[i] / 100) + ' г (' + result.mealSplit.fatPct[i] + '%)</td>' +
                    '<td>' + round1(result.carbs * result.mealSplit.carbsPct[i] / 100) + ' г (' + result.mealSplit.carbsPct[i] + '%)</td>' +
                    '</tr>';
            });
            html += '</tbody></table>';
            html += '<p class="meal-split-note">Добавленный сахар: ' +
                String(result.mealSplit.sugar).replace('.', ',') + ' (по хронобиологии)</p>';
            table.innerHTML = html;
        }

        function planLink(plan) {
            var prefix = config.recommendationBase || 'recipes.html';
            return prefix + '?plan=' + encodeURIComponent(plan.id) + '#plans';
        }

        function renderRecommendations(result) {
            var wrap = byId(config.recommendations);
            var list = byId(config.recommendationsList);
            if (!wrap || !list || !window.FoodProgram || !window.FoodProgram.getRecommendedPlans) return;
            var plans = window.FoodProgram.getRecommendedPlans(result.energy, 3);
            list.innerHTML = '';
            if (!plans.length) {
                wrap.classList.remove('is-visible');
                return;
            }
            plans.forEach(function (plan) {
                var diff = Math.round((Number(plan.calories) || 0) - Number(result.energy || 0));
                var diffText = diff === 0 ? 'ровно по вашей норме'
                    : (diff > 0 ? '+' + diff + ' ккал к вашей норме' : diff + ' ккал к вашей норме');
                var card = document.createElement('a');
                card.className = 'calc-rec-card';
                card.href = planLink(plan);
                card.innerHTML =
                    '<p class="calc-rec-kcal">' + plan.calories + ' ккал</p>' +
                    '<h4 class="calc-rec-title">«' + String(plan.name || '').toUpperCase() + '»</h4>' +
                    '<p class="calc-rec-desc">' + (plan.description || '') + '</p>' +
                    '<p class="calc-rec-macros">Б ' + plan.protein + ' · Ж ' + plan.fat + ' · У ' + plan.carbs + '</p>' +
                    '<p class="calc-rec-diff">' + diffText + '</p>' +
                    '<span class="calc-rec-link">Открыть рацион</span>';
                list.appendChild(card);
            });
            wrap.classList.add('is-visible');
        }

        function render(result) {
            byId(config.res.calories).textContent = result.energy;
            byId(config.res.protein).textContent = result.protein;
            byId(config.res.fat).textContent = result.fat;
            byId(config.res.carbs).textContent = result.carbs;

            Object.keys(config.detail || {}).forEach(function (key) {
                var target = byId(config.detail[key]);
                if (!target) return;
                var value = key === 'ideal'
                    ? (result.idealWeight !== undefined ? result.idealWeight : result.ideal)
                    : result[key];
                if (value !== undefined && value !== null) target.textContent = value;
            });

            var resultBlock = byId(config.result);
            if (resultBlock) resultBlock.classList.add('is-visible');

            var hint = byId(config.hint);
            if (hint) {
                hint.textContent = 'Расчёт выполнен по формулам тренера: ОО + СДДП + ходьба + ДЭТ, ЭЦ с учётом цели.';
            }

            renderMealTable(result);
            renderRecommendations(result);
        }

        function apply(data) {
            byId(config.gender).value = data.gender || '';
            byId(config.age).value = data.age || '';
            byId(config.height).value = data.height || '';
            if (data.weight && weight) { weight.value = data.weight; setWeightText(); }
            if (data.activity) byId(config.activity).value = data.activity;
            if (data.walkHours !== undefined) byId(config.walkHours).value = data.walkHours;
            if (data.detWeekly !== undefined) byId(config.detWeekly).value = data.detWeekly;
            if (data.goal) {
                selectedGoal = data.goal;
                goalButtons.forEach(function (b) {
                    b.classList.toggle('active', b.getAttribute('data-goal') === data.goal);
                });
            }
            if (data.result) render(data.result);
        }

        function calculateAndSave(addToHistory) {
            var input = readInput();

            if (!isValid(input)) {
                if (addToHistory) showError('Проверьте корректность введённых данных');
                return false;
            }
            showError('');

            var result = compute(input);
            var payload = {
                gender: result.gender,
                age: result.age,
                height: result.height,
                weight: result.weight,
                activity: result.activity,
                walkHours: result.walkHours,
                detWeekly: result.detWeekly,
                goal: result.goal,
                result: result
            };

            render(result);

            var saved = saveToCurrentUser(payload, addToHistory);
            var note = byId(config.saveNote);
            if (note) {
                note.textContent = saved
                    ? (addToHistory ? 'Расчёт сохранён в личном кабинете.' : 'Изменения сохранены автоматически.')
                    : 'Войдите в аккаунт, чтобы сохранить расчёт.';
                note.classList.add('is-visible');
            }
            return true;
        }

        var autoCalculationTimer = null;
        function scheduleAutoCalculation() {
            window.clearTimeout(autoCalculationTimer);
            autoCalculationTimer = window.setTimeout(function () {
                calculateAndSave(false);
            }, 450);
        }

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            calculateAndSave(true);
        });

        form.addEventListener('input', scheduleAutoCalculation);
        form.addEventListener('change', scheduleAutoCalculation);

        loadFromCurrentUser(config, apply);
    }

    initHome();
    initPage();
})();
