<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Faculty extends Model
{
    protected $table = 'faculty';
    protected $primaryKey = 'faculty_id';
    public $timestamps = false;

    protected $fillable = [
        'faculty_id','student_id','first_name','middle_name','last_name','suffix','date_of_birth','sex',
        'email_address','phone_number','address','position','department_id',
        'status','archived_at',
    ];

    public function department()
    {
        return $this->belongsTo(Department::class, 'department_id', 'department_id');
    }
}


