<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('faculty', function (Blueprint $table) {
            $table->id('faculty_id');
            $table->string('first_name', 100);
            $table->string('middle_name', 100)->nullable();
            $table->string('last_name', 100);
            $table->string('suffix', 20)->nullable();
            $table->date('date_of_birth')->nullable();
            $table->enum('sex', ['Male','Female','Other'])->nullable();
            $table->string('email_address')->unique();
            $table->string('phone_number', 25)->nullable();
            $table->text('address')->nullable();
            $table->string('position', 100)->nullable();
            $table->unsignedBigInteger('department_id');
            $table->enum('status', ['active','archived'])->default('active');
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->nullable()->useCurrentOnUpdate();
            $table->dateTime('archived_at')->nullable();

            $table->foreign('department_id')
                ->references('department_id')
                ->on('department')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->index(['last_name','first_name'], 'idx_faculty_name');
            $table->index('department_id', 'idx_faculty_department_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('faculty');
    }
};


