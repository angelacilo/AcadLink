<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard</title>
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap">
    @if (file_exists(public_path('mix-manifest.json')))
        <link rel="stylesheet" href="{{ mix('css/login.css') }}">
        <script defer src="{{ mix('js/app.js') }}"></script>
    @else
        <link rel="stylesheet" href="{{ asset('css/login.css') }}">
        <script defer src="{{ asset('js/app.js') }}"></script>
    @endif
    <!-- Fallback UI helper: if the React app fails to mount the dashboard, show a visible message to help debugging -->
    <script>
        document.addEventListener('DOMContentLoaded', function () {
            // Delay to allow app.js to try mounting
            setTimeout(function () {
                try {
                    var dash = document.getElementById('dashboard-root');
                    if (dash && dash.childElementCount === 0) {
                        dash.innerHTML = '<div style="padding:48px;text-align:center;color:#222;background:#fff;max-width:800px;margin:48px auto;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,0.06)">\n                            <h2 style="margin:0 0 8px;font-family:Inter,Arial,sans-serif">App failed to load</h2>\n                            <p style="margin:0 0 12px">The JavaScript application did not mount. Open your browser DevTools (Console & Network) to see errors.</p>\n                            <p style="margin:0;font-size:13px;color:#555">Quick fixes: ensure compiled assets exist and are up-to-date (run <code>npm run dev</code>) and check for console errors. If you want, copy the Console/Network errors and I will diagnose further.</p>\n                        </div>';
                    }
                } catch (e) {
                    // Ignore fallback errors
                }
            }, 600);
        });
    </script>
    <!-- Global error catcher: show runtime errors/rejections inside the dashboard mount point -->
    <script>
        (function(){
            // Render runtime errors into a body-level fixed overlay so we do not
            // replace the React root node's innerHTML during React's commit phase.
            // Replacing the root can race with React's unmount logic and cause
            // "removeChild" errors. Using a separate overlay avoids that.
            function renderError(message, details){
                try{
                    var existing = document.getElementById('global-js-error-overlay');
                    if (existing) {
                        existing.querySelector('.error-message').textContent = message || 'Unknown error';
                        var detailsEl = existing.querySelector('.error-details');
                        if (detailsEl) detailsEl.textContent = details || '';
                        return;
                    }
                    var overlay = document.createElement('div');
                    overlay.id = 'global-js-error-overlay';
                    overlay.style.position = 'fixed';
                    overlay.style.left = '0';
                    overlay.style.right = '0';
                    overlay.style.top = '12px';
                    overlay.style.zIndex = 999999;
                    overlay.style.display = 'flex';
                    overlay.style.justifyContent = 'center';
                    overlay.innerHTML = '<div style="padding:18px 22px;text-align:left;color:#111;background:#fff;max-width:900px;border-radius:8px;box-shadow:0 8px 26px rgba(0,0,0,0.06);font-family:Inter,Arial,sans-serif">'
                        + '<h3 style="margin:0 0 6px;color:#c53030">JavaScript error detected</h3>'
                        + '<div class="error-message" style="color:#333;margin-bottom:10px">' + (message ? (String(message).replace(/</g,'&lt;')) : 'Unknown error') + '</div>'
                        + (details ? '<pre class="error-details" style="white-space:pre-wrap;max-height:240px;overflow:auto;background:#f7f7f7;padding:8px;border-radius:4px;border:1px solid #eee">' + String(details).replace(/</g,'&lt;') + '</pre>' : '')
                        + '<div style="margin-top:10px;font-size:13px;color:#666">Open DevTools Console/Network for more info. Copy the error and paste it here so I can debug.</div>'
                        + '</div>';
                    document.body.appendChild(overlay);
                }catch(e){}
            }
            window.addEventListener('error', function(e){
                renderError(e.message, e.error && e.error.stack ? e.error.stack : (e.filename ? (e.filename+':'+e.lineno+':'+e.colno) : ''));
            });
            window.addEventListener('unhandledrejection', function(e){
                var reason = e && e.reason ? e.reason : e;
                var msg = (reason && reason.message) ? reason.message : String(reason);
                var details = (reason && reason.stack) ? reason.stack : JSON.stringify(reason);
                renderError(msg, details);
            });
        })();
    </script>
    <script>window.LOGIN_ROUTE = "{{ route('login.attempt') }}";</script>
    <!-- Pure JS login handler for the guest login page -->
    <script defer src="/js/login.js"></script>
</head>
<body>
@guest('admin')
    <div id="login-root"></div>
@else
 <div id="dashboard-root"></div>
@endguest
</body>
</html>


