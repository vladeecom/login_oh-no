(function () {
  'use strict';

  var form = document.getElementById('loginForm');
  if (!form) return; // скрипт может оказаться на других страницах

  var card        = document.getElementById('loginCard');
  var loginInput  = document.getElementById('loginEmail');
  var passInput   = document.getElementById('loginPassword');
  var loginError  = document.getElementById('emailError');
  var passError   = document.getElementById('passwordError');
  var capsHint    = document.getElementById('capsHint');
  var submitBtn   = document.getElementById('submitBtn');
  var btnText     = submitBtn.querySelector('.btn-text');
  var banner      = document.getElementById('loginErrorBanner');
  var toggleBtn   = document.getElementById('togglePassword');
  var forgotLink  = document.getElementById('forgotLink');
  var forgotNote  = document.getElementById('forgotNotice');
  var yearEl      = document.getElementById('year');

  // Ограничение попыток, как на настоящем сервисе
  var MAX_ATTEMPTS = 5;
  var LOCK_SECONDS = 60;
  var STORAGE_KEY  = 'login_lock_until';
  var attempts = 0;
  var lockTimer = null;

  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Показ пароля ---------- */
  toggleBtn.addEventListener('click', function () {
    var show = passInput.type === 'password';
    passInput.type = show ? 'text' : 'password';
    toggleBtn.setAttribute('aria-pressed', String(show));
    toggleBtn.setAttribute('aria-label', show ? 'Скрыть пароль' : 'Показать пароль');
    // Вернуть фокус и курсор в конец поля
    passInput.focus();
    var len = passInput.value.length;
    try { passInput.setSelectionRange(len, len); } catch (e) { /* noop */ }
  });

  /* ---------- Caps Lock ---------- */
  function updateCaps(e) {
    if (!e.getModifierState) return;
    capsHint.hidden = !e.getModifierState('CapsLock');
  }
  passInput.addEventListener('keydown', updateCaps);
  passInput.addEventListener('keyup', updateCaps);
  passInput.addEventListener('blur', function () { capsHint.hidden = true; });

  /* ---------- Забыли пароль ---------- */
  forgotLink.addEventListener('click', function (e) {
    e.preventDefault();
    var open = forgotNote.hidden;
    forgotNote.hidden = !open;
    forgotLink.setAttribute('aria-expanded', String(open));
  });

  /* ---------- Ошибки полей ---------- */
  function setFieldError(input, errorEl, msg) {
    errorEl.textContent = msg;
    if (msg) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function clearBanner() {
    if (!isLocked()) banner.textContent = '';
  }

  loginInput.addEventListener('input', function () {
    setFieldError(loginInput, loginError, '');
    clearBanner();
  });
  passInput.addEventListener('input', function () {
    setFieldError(passInput, passError, '');
    clearBanner();
  });

  function validate() {
    var firstInvalid = null;
    if (!loginInput.value.trim()) {
      setFieldError(loginInput, loginError, 'Введите логин или email');
      firstInvalid = loginInput;
    }
    if (!passInput.value) {
      setFieldError(passInput, passError, 'Введите пароль');
      firstInvalid = firstInvalid || passInput;
    }
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  function shake() {
    card.classList.remove('shake');
    void card.offsetWidth; // перезапуск анимации
    card.classList.add('shake');
  }

  /* ---------- Блокировка после N попыток ---------- */
  function lockUntil() {
    try { return Number(sessionStorage.getItem(STORAGE_KEY)) || 0; } catch (e) { return 0; }
  }
  function isLocked() { return lockUntil() > Date.now(); }

  function startLock(until) {
    try { sessionStorage.setItem(STORAGE_KEY, String(until)); } catch (e) { /* noop */ }
    submitBtn.disabled = true;
    clearInterval(lockTimer);
    function tick() {
      var left = Math.ceil((until - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(lockTimer);
        try { sessionStorage.removeItem(STORAGE_KEY); } catch (e) { /* noop */ }
        attempts = 0;
        submitBtn.disabled = false;
        btnText.textContent = 'Войти';
        banner.textContent = '';
        return;
      }
      btnText.textContent = 'Повторите через ' + left + ' с';
    }
    banner.textContent = 'Слишком много попыток входа. Попробуйте позже.';
    tick();
    lockTimer = setInterval(tick, 1000);
  }

  if (isLocked()) startLock(lockUntil());

  /* ---------- Отправка ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitBtn.disabled) return;
    banner.textContent = '';

    if (!validate()) { shake(); return; }

    submitBtn.disabled = true;
    submitBtn.classList.add('loading');
    submitBtn.setAttribute('aria-busy', 'true');

    // Сервер «проверяет» учётные данные: случайная задержка 700–1600 мс
    var delay = 700 + Math.floor(Math.random() * 900);

    setTimeout(function () {
      submitBtn.classList.remove('loading');
      submitBtn.removeAttribute('aria-busy');
      attempts += 1;

      passInput.value = '';
      if (passInput.type === 'text') toggleBtn.click();
      shake();

      if (attempts >= MAX_ATTEMPTS) {
        startLock(Date.now() + LOCK_SECONDS * 1000);
        return;
      }

      submitBtn.disabled = false;
      banner.textContent = 'Неверный логин или пароль';
      passInput.focus();
    }, delay);
  });
})();
