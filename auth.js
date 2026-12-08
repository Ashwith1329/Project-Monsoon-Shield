/**
 * js/auth.js — Persistent Liquid-Glass Authentication & Profile Gateway
 */
window.MonsoonShield = window.MonsoonShield || {};

(function (MS) {
  const SESSION_KEY = 'monsoon_shield_session_v1';
  const CREDS_KEY = 'monsoon_shield_saved_creds_v1';

  const DEMO_PROFILES = {
    citizen: {
      fullName: 'Aarav Tiwari',
      identifier: 'aarav.tiwari@jabalpur.civic',
      ward: 'Ward 41 • Shakti Nagar / Badanpur',
      role: 'Citizen Volunteer',
      phone: '+91 98260 41208',
      passcode: 'Monsoon@Jbp41'
    },
    responder: {
      fullName: 'Priya Deshmukh',
      identifier: 'priya.deshmukh@jmc.gov.in',
      ward: 'Ward 18 • JMC Flood Control & SDRF Liaison',
      role: 'Civic Responder',
      phone: '+91 94251 77019',
      passcode: 'Responder#JMC26'
    }
  };

  function getInitials(name) {
    const parts = (name || 'JR').trim().split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'JR';
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function loadSavedCreds() {
    try {
      const raw = localStorage.getItem(CREDS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveSession(user, remember) {
    const tokenPayload = {
      ...user,
      token: 'MS-JBP-' + Math.random().toString(36).slice(2, 10).toUpperCase(),
      authenticatedAt: new Date().toISOString(),
      remember: Boolean(remember)
    };
    const serialized = JSON.stringify(tokenPayload);
    sessionStorage.setItem(SESSION_KEY, serialized);
    if (remember) {
      localStorage.setItem(SESSION_KEY, serialized);
      localStorage.setItem(CREDS_KEY, JSON.stringify({
        fullName: user.fullName,
        identifier: user.identifier,
        ward: user.ward,
        role: user.role,
        phone: user.phone || ''
      }));
    } else {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(CREDS_KEY);
    }
    return tokenPayload;
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  function updateHeaderUI(user) {
    const greetingEl = document.getElementById('headerGreeting');
    const wardSubEl = document.getElementById('headerWardSubline');
    const nameEl = document.getElementById('headerUserName');
    const roleEl = document.getElementById('headerUserRole');
    const avatarEl = document.getElementById('headerUserAvatar');
    const actionBtn = document.getElementById('headerAuthActionBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const sessionBox = document.getElementById('savedSessionInfo');

    if (user) {
      const rolePrefix = user.role === 'Civic Responder' ? 'Responder' : 'Welcome';
      greetingEl.textContent = `${rolePrefix}, ${user.fullName}`;
      if (wardSubEl) wardSubEl.textContent = user.ward;
      nameEl.textContent = user.fullName;
      if (roleEl) roleEl.textContent = user.role || 'Citizen Volunteer';
      avatarEl.textContent = getInitials(user.fullName);
      actionBtn.textContent = 'Profile';
      logoutBtn.classList.remove('hidden');
      sessionBox.classList.remove('hidden');
      sessionBox.innerHTML = `<strong>Active Session Token:</strong> <span class="mono">${user.token}</span><br/>Saved Ward: ${user.ward} • Persistence: ${user.remember ? 'LocalStorage (Remembered)' : 'Session Only'}`;
    } else {
      greetingEl.textContent = 'Welcome, Jabalpur Citizen';
      if (wardSubEl) wardSubEl.textContent = 'Ward 41 • Shakti Nagar / Badanpur';
      nameEl.textContent = 'Guest Resident';
      if (roleEl) roleEl.textContent = 'Citizen Mode';
      avatarEl.textContent = 'JR';
      actionBtn.textContent = 'Sign In';
      logoutBtn.classList.add('hidden');
      sessionBox.classList.add('hidden');
    }

    // Sync letter form defaults if empty
    const letterName = document.getElementById('letterName');
    const letterWard = document.getElementById('letterWard');
    const letterPhone = document.getElementById('letterPhone');
    if (user && letterName && !letterName.value.trim()) letterName.value = user.fullName;
    if (user && letterWard && !letterWard.value.trim()) letterWard.value = user.ward;
    if (user && letterPhone && !letterPhone.value.trim() && user.phone) letterPhone.value = user.phone;
  }

  function initAuth(onAuthChange) {
    const form = document.getElementById('authForm');
    const fullNameInput = document.getElementById('authFullName');
    const identifierInput = document.getElementById('authIdentifier');
    const wardInput = document.getElementById('authWard');
    const passwordInput = document.getElementById('authPassword');
    const rememberCheck = document.getElementById('rememberMeCheck');
    const togglePwBtn = document.getElementById('togglePasswordBtn');
    const citizenBtn = document.getElementById('fillCitizenDemoBtn');
    const responderBtn = document.getElementById('fillResponderDemoBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const headerActionBtn = document.getElementById('headerAuthActionBtn');

    let selectedRole = 'Citizen Volunteer';
    let selectedPhone = '+91 98260 41208';

    // Restore saved creds or active session
    const active = loadSession();
    const savedCreds = loadSavedCreds();
    if (active) {
      fullNameInput.value = active.fullName || '';
      identifierInput.value = active.identifier || '';
      wardInput.value = active.ward || '';
      selectedRole = active.role || 'Citizen Volunteer';
      selectedPhone = active.phone || selectedPhone;
      updateHeaderUI(active);
    } else if (savedCreds) {
      fullNameInput.value = savedCreds.fullName || '';
      identifierInput.value = savedCreds.identifier || '';
      wardInput.value = savedCreds.ward || '';
      selectedRole = savedCreds.role || 'Citizen Volunteer';
      updateHeaderUI(null);
    } else {
      updateHeaderUI(null);
    }

    function applyDemo(profileKey) {
      const p = DEMO_PROFILES[profileKey];
      fullNameInput.value = p.fullName;
      identifierInput.value = p.identifier;
      wardInput.value = p.ward;
      passwordInput.value = p.passcode;
      selectedRole = p.role;
      selectedPhone = p.phone;
      MS.showToast(`Loaded ${p.role} demo credentials for ${p.fullName}`);
    }

    citizenBtn.addEventListener('click', () => applyDemo('citizen'));
    responderBtn.addEventListener('click', () => applyDemo('responder'));

    togglePwBtn.addEventListener('click', () => {
      const isHidden = passwordInput.type === 'password';
      passwordInput.type = isHidden ? 'text' : 'password';
      togglePwBtn.textContent = isHidden ? '🙈' : '👁️';
      togglePwBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = saveSession({
        fullName: fullNameInput.value.trim(),
        identifier: identifierInput.value.trim(),
        ward: wardInput.value.trim(),
        role: selectedRole,
        phone: selectedPhone
      }, rememberCheck.checked);

      updateHeaderUI(user);
      MS.showToast(`Authenticated as ${user.fullName} (${user.ward})`);
      if (typeof onAuthChange === 'function') onAuthChange(user);
      MS.switchView('theatre');
    });

    logoutBtn.addEventListener('click', () => {
      clearSession();
      passwordInput.value = '';
      updateHeaderUI(null);
      MS.showToast('Signed out. Local session cleared.');
      if (typeof onAuthChange === 'function') onAuthChange(null);
    });

    headerActionBtn.addEventListener('click', () => {
      MS.switchView('auth');
    });

    return {
      getCurrentUser: loadSession
    };
  }

  MS.Auth = {
    init: initAuth,
    getSession: loadSession
  };
})(window.MonsoonShield);
