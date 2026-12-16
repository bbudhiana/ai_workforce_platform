<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DocumentSection extends Model
{
    protected $fillable = ['document_id', 'heading', 'body', 'sort_order'];

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class);
    }
}
