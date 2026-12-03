<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\Office;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call(DepartmentSeeder::class);

        $dept = Department::where('name', 'Software')->first();

        // The office must exist before the user that points to it
        $office = Office::create([
            'name'    => 'iTech Tower',
            'address' => 'Jalan Impact, Cyber 6, 63000 Cyberjaya, Selangor',
            'lat'     => 2.922640,
            'lng'     => 101.661365,
            'radius'  => 50,
        ]);

        User::factory()->create([
            'employee_id'   => 'EMP-T001',
            'first_name'    => 'Super',
            'last_name'     => 'Admin',
            'email'         => 'test@example.com',
            'role'          => User::ROLE_SUPER_ADMIN,
            'department_id' => $dept->id,
            'office_id'     => $office->id,
        ]);
    }
}