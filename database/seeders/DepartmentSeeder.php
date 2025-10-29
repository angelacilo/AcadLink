<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DepartmentSeeder extends Seeder
{
    public function run(): void
    {
        $departments = [
            ['department_name' => 'Computer Studies Program', 'code' => 'CSP'],
            ['department_name' => 'Engineering Department', 'code' => 'ENG'],
            ['department_name' => 'Business Administration', 'code' => 'BA'],
            ['department_name' => 'Education Department', 'code' => 'EDU'],
            ['department_name' => 'Arts and Sciences', 'code' => 'AS'],
        ];

        foreach ($departments as $dept) {
            DB::table('department')->updateOrInsert(
                ['department_name' => $dept['department_name']],
                [
                    'department_name' => $dept['department_name'],
                    'code' => $dept['code'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }
}
