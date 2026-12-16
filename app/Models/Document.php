<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Document extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'title', 'excerpt', 'category', 'author_agent_id',
        'updated_label', 'read_minutes',
    ];

    protected function casts(): array
    {
        return ['read_minutes' => 'integer'];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(Agent::class, 'author_agent_id');
    }

    public function sections(): HasMany
    {
        return $this->hasMany(DocumentSection::class)->orderBy('sort_order');
    }

    public function bookmarkedBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'document_bookmarks');
    }
}
