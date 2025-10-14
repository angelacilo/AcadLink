<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AcademicYear extends Model
{
    protected $table = 'academic_year';
    protected $primaryKey = 'academic_year_id';
    public $timestamps = false;

    protected $fillable = [
        'school_year',
        'archived_at',
    ];

    public function students()
    {
        return $this->hasMany(Student::class, 'academic_year_id', 'academic_year_id');
    }
}


