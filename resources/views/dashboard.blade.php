<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard</title>
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap">
    <link rel="stylesheet" href="{{ mix('css/login.css') }}">
    <script defer src="{{ mix('js/app.js') }}"></script>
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


