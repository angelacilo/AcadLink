@echo off
echo ========================================
echo Database Setup for AcadLink
echo ========================================
echo.

echo Step 1: Running migrations...
php artisan migrate
if %errorlevel% neq 0 (
    echo.
    echo Migration failed. Trying fresh migration...
    php artisan migrate:fresh
)

echo.
echo Step 2: Seeding database with sample data...
php artisan db:seed

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Your database now has:
echo - 5 Departments
echo - 8 Courses  
echo - 3 Academic Years
echo - 5 Sample Students
echo.
echo Next steps:
echo 1. Start Laravel: php artisan serve
echo 2. Compile assets: npm run watch
echo 3. Open http://127.0.0.1:8000
echo.
pause
