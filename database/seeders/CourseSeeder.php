<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CourseSeeder extends Seeder
{
    public function run(): void
    {
        // Get department IDs
        $csp = DB::table('department')->where('code', 'CSP')->first();
        $eng = DB::table('department')->where('code', 'ENG')->first();
        $ba = DB::table('department')->where('code', 'BA')->first();
        $edu = DB::table('department')->where('code', 'EDU')->first();
        $as = DB::table('department')->where('code', 'AS')->first();

        $courses = [
            ['course_name' => 'Bachelor of Science in Information Technology', 'code' => 'BSIT', 'department_id' => $csp->department_id ?? 1],
            ['course_name' => 'Bachelor of Science in Computer Science', 'code' => 'BSCS', 'department_id' => $csp->department_id ?? 1],
            ['course_name' => 'Bachelor of Science in Civil Engineering', 'code' => 'BSCE', 'department_id' => $eng->department_id ?? 2],
            ['course_name' => 'Bachelor of Science in Electrical Engineering', 'code' => 'BSEE', 'department_id' => $eng->department_id ?? 2],
            ['course_name' => 'Bachelor of Science in Business Administration', 'code' => 'BSBA', 'department_id' => $ba->department_id ?? 3],
            ['course_name' => 'Bachelor of Elementary Education', 'code' => 'BEED', 'department_id' => $edu->department_id ?? 4],
            ['course_name' => 'Bachelor of Secondary Education', 'code' => 'BSED', 'department_id' => $edu->department_id ?? 4],
            ['course_name' => 'Bachelor of Arts in Psychology', 'code' => 'AB-PSY', 'department_id' => $as->department_id ?? 5],
        ];

        foreach ($courses as $course) {
            DB::table('course')->updateOrInsert(
                ['course_name' => $course['course_name']],
                [
                    'course_name' => $course['course_name'],
                    'code' => $course['code'],
                    'department_id' => $course['department_id'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }
}
