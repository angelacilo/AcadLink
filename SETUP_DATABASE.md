# Database Setup Instructions

## Step 1: Run Migrations
This will create all the necessary database tables.

```bash
php artisan migrate
```

If you get errors, you may need to reset the database first:
```bash
php artisan migrate:fresh
```

## Step 2: Seed the Database
This will populate your database with sample data (departments, courses, academic years, and students).

```bash
php artisan db:seed
```

Or run specific seeders:
```bash
php artisan db:seed --class=DepartmentSeeder
php artisan db:seed --class=CourseSeeder
php artisan db:seed --class=AcademicYearSeeder
php artisan db:seed --class=StudentSeeder
```

## Step 3: Verify Data
After seeding, you should have:
- 5 Departments (Computer Studies, Engineering, Business Admin, Education, Arts & Sciences)
- 8 Courses (BSIT, BSCS, BSCE, BSEE, BSBA, BEED, BSED, AB-PSY)
- 3 Academic Years (2024-2025, 2025-2026, 2026-2027)
- 5 Sample Students

## Step 4: Test the Application
1. Start your Laravel server: `php artisan serve`
2. In another terminal, compile assets: `npm run watch` or `npm run dev`
3. Open http://127.0.0.1:8000 in your browser
4. Login with admin credentials
5. Navigate to Students module - you should see 5 students
6. Try adding a new student - it should now save to the database and appear in the UI

## Troubleshooting

### If students still don't appear:
1. Check browser console for errors (F12)
2. Check Laravel logs: `storage/logs/laravel.log`
3. Clear browser cache and localStorage
4. Verify database connection in `.env` file

### If you get "CSRF token mismatch" errors:
```bash
php artisan cache:clear
php artisan config:clear
```

### To reset everything and start fresh:
```bash
php artisan migrate:fresh --seed
```
This will drop all tables, recreate them, and seed with sample data.
