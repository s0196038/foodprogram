/* FOOD PROGRAM — регистрация и вход. Подтверждение требуется только при регистрации. */
(function () {
    'use strict';

    var FP = window.FoodProgram;
    if (!FP) return;

    function showMessage(id, text, type) {
        var message = document.getElementById(id);
        if (!message) return;
        message.textContent = text || '';
        message.className = 'form-message' + (text ? ' is-visible ' + (type === 'error' ? 'form-message--error' : 'form-message--success') : '');
    }

    var registration = document.getElementById('registrationForm');
    if (registration) {
        registration.addEventListener('submit', function (event) {
            event.preventDefault();
            showMessage('registrationMessage', '');
            var name = document.getElementById('registrationName').value.trim();
            var email = FP.normalizeEmail(document.getElementById('registrationEmail').value);
            var password = document.getElementById('registrationPassword').value;
            var confirmation = document.getElementById('registrationPasswordConfirm').value;

            if (!name || !email || !password || !confirmation) {
                showMessage('registrationMessage', 'Заполните все поля.', 'error');
                return;
            }
            if (password !== confirmation) {
                showMessage('registrationMessage', 'Пароли не совпадают. Проверьте подтверждение пароля.', 'error');
                document.getElementById('registrationPasswordConfirm').focus();
                return;
            }
            try {
                FP.registerUser(name, email, password);
                window.location.href = '../index.html';
            } catch (error) {
                showMessage('registrationMessage', error.message || 'Не удалось зарегистрироваться.', 'error');
            }
        });
    }

    var login = document.getElementById('loginForm');
    if (login) {
        login.addEventListener('submit', function (event) {
            event.preventDefault();
            showMessage('loginMessage', '');
            var email = FP.normalizeEmail(document.getElementById('loginEmail').value);
            var password = document.getElementById('loginPassword').value;
            try {
                FP.loginUser(email, password);
                window.location.href = FP.isModerator(email) ? 'moderator.html' : '../index.html';
            } catch (error) {
                showMessage('loginMessage', error.message || 'Неверная почта или пароль.', 'error');
            }
        });
    }
})();
