<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student', function (Blueprint $table) {
            $table->id('student_id');
            $table->string('first_name', 100);
            $table->string('middle_name', 100)->nullable();
            $table->string('last_name', 100);
            $table->string('suffix', 20)->nullable();
            $table->date('date_of_birth')->nullable();
            $table->enum('sex', ['Male','Female','Other'])->nullable();
            $table->string('email_address')->unique();
            $table->string('phone_number', 25)->nullable();
            $table->text('address')->nullable();
            $table->enum('status', ['active','archived'])->default('active');

            $table->unsignedBigInteger('department_id');
            $table->unsignedBigInteger('course_id');
            $table->unsignedBigInteger('academic_year_id');
            $table->unsignedTinyInteger('year_level')->nullable();

            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->nullable()->useCurrentOnUpdate();
            $table->dateTime('archived_at')->nullable();

            $table->foreign('department_id')
                ->references('department_id')
                ->on('department')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->foreign('course_id')
                ->references('course_id')
                ->on('course')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->foreign('academic_year_id')
                ->references('academic_year_id')
                ->on('academic_year')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->index(['last_name','first_name'], 'idx_student_name');
            $table->index('department_id', 'idx_student_department');
            $table->index('course_id', 'idx_student_course');
            $table->index('academic_year_id', 'idx_student_acad_year');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student');
    }
};


