(function(){
  // Pure JS login for guests. Renders a simple form and handles POST to LOGIN_ROUTE.
  const mount = document.getElementById('login-root');
  if (!mount) return;

  const csrfMeta = document.querySelector('meta[name="csrf-token"]');
  const csrfToken = csrfMeta ? csrfMeta.getAttribute('content') : '';
  const action = window.LOGIN_ROUTE || '/login';

  function escapeHtml(s){
    return String(s).replace(/[&<>"]+/g, function(ch){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch];
    });
  }

  mount.innerHTML = `
    <div class="login-container">
      <div class="logo">AcadLink</div>
      <div class="subtitle">Father Saturnino Urios University</div>
      <form id="pure-login-form" class="login-form">
        <div class="field"><input id="pure-username" type="text" name="username" placeholder="username" autocomplete="username"></div>
        <div class="field"><input id="pure-password" type="password" name="password" placeholder="password" autocomplete="current-password"></div>
        <button class="btn" type="submit">Log In</button>
        <div id="pure-error" class="error" style="display:none;color:#b22222;margin-top:12px"></div>
      </form>
      <div class="footer">© ${new Date().getFullYear()} AcadLink – Academic Management Portal</div>
    </div>
  `;

  const form = document.getElementById('pure-login-form');
  const userEl = document.getElementById('pure-username');
  const passEl = document.getElementById('pure-password');
  const errEl = document.getElementById('pure-error');

  function setError(msg){
    if(!msg){ errEl.style.display = 'none'; errEl.textContent = ''; return; }
    errEl.style.display = 'block'; errEl.textContent = msg;
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    setError('');
    const username = userEl.value || '';
    const password = passEl.value || '';

    // Basic validation
    if(!username || !password){ setError('Please enter username and password'); return; }

    const body = new URLSearchParams();
    // If the user typed an email address, send it as `email` so the server will
    // validate and attempt login by email. Otherwise send as `username`.
    if (username.indexOf('@') !== -1) {
      body.append('email', username);
    } else {
      body.append('username', username);
    }
    body.append('password', password);

    fetch(action, {
      method: 'POST',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
        'Accept': 'application/json'
      },
      credentials: 'same-origin',
      body: body
    }).then(function(res){
      if(res.redirected){ window.location.assign(res.url); return; }
      if(res.ok){ window.location.assign('/dashboard'); return; }
      return res.json().catch(function(){ return {}; }).then(function(data){
        var msg = (data && (data.message || (data.errors && Object.values(data.errors)[0] && Object.values(data.errors)[0][0]))) || 'Login failed';
        setError(msg);
      });
    }).catch(function(){
      setError('Network error, please try again.');
    });
  });
})();
