<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Department extends Model
{
    use SoftDeletes;

    protected $table = 'department';
    protected $primaryKey = 'department_id';
    public $timestamps = true;
    const DELETED_AT = 'archived_at';

    protected $fillable = ['department_name','department_head'];
}
