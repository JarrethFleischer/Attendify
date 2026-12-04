<?php

namespace Database\Seeders;

use App\Models\Department;
use Illuminate\Database\Seeder;

class DepartmentSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['IOT', 'Network', 'Software', 'Sales & Marketing', 'HR'] as $name) {
            Department::firstOrCreate(['name' => $name], ['status' => Department::STATUS_ACTIVE]);
        }
    }
}