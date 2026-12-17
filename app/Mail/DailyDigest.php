<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class DailyDigest extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param  array<int, string>  $lines
     */
    public function __construct(public array $lines) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Your IndoEZ AI Workforce digest');
    }

    public function content(): Content
    {
        return new Content(text: 'emails.daily-digest');
    }
}
