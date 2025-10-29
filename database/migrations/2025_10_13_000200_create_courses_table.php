<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('course', function (Blueprint $table) {
            $table->id('course_id');
            $table->string('course_name', 150)->unique();
            $table->string('code', 20)->nullable();
            $table->unsignedBigInteger('department_id');
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->nullable()->useCurrentOnUpdate();
            $table->dateTime('archived_at')->nullable();

            $table->foreign('department_id')
                ->references('department_id')
                ->on('department')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
            $table->index('department_id', 'idx_course_department_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('course');
    }
};


