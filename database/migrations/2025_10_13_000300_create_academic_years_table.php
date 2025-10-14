<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('academic_year', function (Blueprint $table) {
            $table->id('academic_year_id');
            $table->string('school_year', 9)->unique();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->nullable()->useCurrentOnUpdate();
            $table->dateTime('archived_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('academic_year');
    }
};


