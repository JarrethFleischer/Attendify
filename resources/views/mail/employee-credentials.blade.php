<x-mail::message>
# Welcome, {{ $user->first_name }}

Your {{ $user->isAdmin() ? 'administrator' : 'employee' }} account has been created. Use these details to log in:

**Employee ID:** {{ $user->employee_id }}  
**Email:** {{ $user->email }}  
**Password:** {{ $plainPassword }}

Please change your password after your first login.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>