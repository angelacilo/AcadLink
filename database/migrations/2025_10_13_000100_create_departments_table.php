<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('department', function (Blueprint $table) {
            $table->id('department_id');
            $table->string('department_name', 150)->unique();
            $table->string('code', 20)->nullable();
            $table->string('department_head', 150)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->nullable()->useCurrentOnUpdate();
            $table->dateTime('archived_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('department');
    }
};


