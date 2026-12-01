<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_registration_is_disabled()
    {
        $this->get('/register')->assertNotFound();

        $this->post('/register', [
            'name' => 'Intruso',
            'email' => 'intruso@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertNotFound();

        $this->assertGuest();
        $this->assertSame(0, User::count());
    }

    public function test_user_can_be_created_from_the_command_line()
    {
        $this->artisan('user:create')
            ->expectsQuestion('Nome', 'Marcel')
            ->expectsQuestion('E-mail', 'marcel@example.com')
            ->expectsQuestion('Senha', 'senha-forte-123')
            ->expectsQuestion('Confirme a senha', 'senha-forte-123')
            ->assertSuccessful();

        $user = User::where('email', 'marcel@example.com')->firstOrFail();
        $this->assertNotNull($user->email_verified_at);

        $this->post(route('login.store'), ['email' => 'marcel@example.com', 'password' => 'senha-forte-123']);
        $this->assertAuthenticatedAs($user);
    }

    public function test_create_user_command_rejects_duplicate_email()
    {
        User::factory()->create(['email' => 'marcel@example.com']);

        $this->artisan('user:create')
            ->expectsQuestion('Nome', 'Outro')
            ->expectsQuestion('E-mail', 'marcel@example.com')
            ->expectsQuestion('Senha', 'senha-forte-123')
            ->expectsQuestion('Confirme a senha', 'senha-forte-123')
            ->assertFailed();

        $this->assertSame(1, User::count());
    }
}
