<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class StudentSeeder extends Seeder
{
    public function run(): void
    {
        // Get IDs from related tables
        $bsit = DB::table('course')->where('code', 'BSIT')->first();
        $bscs = DB::table('course')->where('code', 'BSCS')->first();
        $bsce = DB::table('course')->where('code', 'BSCE')->first();
        $bsba = DB::table('course')->where('code', 'BSBA')->first();
        
        $csp = DB::table('department')->where('code', 'CSP')->first();
        $eng = DB::table('department')->where('code', 'ENG')->first();
        $ba = DB::table('department')->where('code', 'BA')->first();
        
        $ay = DB::table('academic_year')->where('school_year', '2025-2026')->first();

        if (!$bsit || !$csp || !$ay) {
            echo "Please run DepartmentSeeder, CourseSeeder, and AcademicYearSeeder first.\n";
            return;
        }

        $students = [
            [
                'first_name' => 'Juan',
                'middle_name' => 'Cruz',
                'last_name' => 'Dela Cruz',
                'suffix' => null,
                'sex' => 'Male',
                'email_address' => 'juan.delacruz@student.urios.edu.ph',
                'phone_number' => '09123456789',
                'date_of_birth' => '2003-05-15',
                'address' => 'Butuan City, Agusan del Norte',
                'department_id' => $csp->department_id,
                'course_id' => $bsit->course_id,
                'academic_year_id' => $ay->academic_year_id,
                'year_level' => 3,
                'status' => 'active',
            ],
            [
                'first_name' => 'Maria',
                'middle_name' => 'Santos',
                'last_name' => 'Garcia',
                'suffix' => null,
                'sex' => 'Female',
                'email_address' => 'maria.garcia@student.urios.edu.ph',
                'phone_number' => '09187654321',
                'date_of_birth' => '2004-08-22',
                'address' => 'Nasipit, Agusan del Norte',
                'department_id' => $csp->department_id,
                'course_id' => $bscs ? $bscs->course_id : $bsit->course_id,
                'academic_year_id' => $ay->academic_year_id,
                'year_level' => 2,
                'status' => 'active',
            ],
            [
                'first_name' => 'Pedro',
                'middle_name' => 'Reyes',
                'last_name' => 'Ramos',
                'suffix' => 'Jr.',
                'sex' => 'Male',
                'email_address' => 'pedro.ramos@student.urios.edu.ph',
                'phone_number' => '09234567890',
                'date_of_birth' => '2002-11-30',
                'address' => 'Cabadbaran City, Agusan del Norte',
                'department_id' => $eng ? $eng->department_id : $csp->department_id,
                'course_id' => $bsce ? $bsce->course_id : $bsit->course_id,
                'academic_year_id' => $ay->academic_year_id,
                'year_level' => 4,
                'status' => 'active',
            ],
            [
                'first_name' => 'Ana',
                'middle_name' => 'Lopez',
                'last_name' => 'Mendoza',
                'suffix' => null,
                'sex' => 'Female',
                'email_address' => 'ana.mendoza@student.urios.edu.ph',
                'phone_number' => '09345678901',
                'date_of_birth' => '2005-02-14',
                'address' => 'Bayugan City, Agusan del Sur',
                'department_id' => $ba ? $ba->department_id : $csp->department_id,
                'course_id' => $bsba ? $bsba->course_id : $bsit->course_id,
                'academic_year_id' => $ay->academic_year_id,
                'year_level' => 1,
                'status' => 'active',
            ],
            [
                'first_name' => 'Carlos',
                'middle_name' => 'Torres',
                'last_name' => 'Villanueva',
                'suffix' => null,
                'sex' => 'Male',
                'email_address' => 'carlos.villanueva@student.urios.edu.ph',
                'phone_number' => '09456789012',
                'date_of_birth' => '2003-09-07',
                'address' => 'Butuan City, Agusan del Norte',
                'department_id' => $csp->department_id,
                'course_id' => $bsit->course_id,
                'academic_year_id' => $ay->academic_year_id,
                'year_level' => 3,
                'status' => 'active',
            ],
        ];

        foreach ($students as $student) {
            DB::table('student')->updateOrInsert(
                ['email_address' => $student['email_address']],
                array_merge($student, [
                    'created_at' => now(),
                    'updated_at' => now(),
                ])
            );
        }
    }
}
