<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => config('workforce.founder.email')],
            [
                'name' => 'Bunciono',
                'password' => Hash::make(config('workforce.founder.password')),
                'email_verified_at' => now(),
            ],
        );

        $this->call(WorkforceSeeder::class);
    }
}
