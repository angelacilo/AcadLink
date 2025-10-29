<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AcademicYearSeeder extends Seeder
{
    public function run()
    {
        $years = [
            '2024-2025',
            '2025-2026',
            '2026-2027',
        ];

        foreach ($years as $year) {
            DB::table('academic_year')->updateOrInsert(
                ['school_year' => $year],
                [
                    'school_year' => $year,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }
}
