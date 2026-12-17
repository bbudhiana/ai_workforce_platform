<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $title
 * @property string $excerpt
 * @property string $category
 * @property string $author_agent_id
 * @property string $updated_label
 * @property int $read_minutes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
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

    /** @return BelongsTo<Agent, $this> */
    public function author(): BelongsTo
    {
        return $this->belongsTo(Agent::class, 'author_agent_id');
    }

    /** @return HasMany<DocumentSection, $this> */
    public function sections(): HasMany
    {
        return $this->hasMany(DocumentSection::class)->orderBy('sort_order');
    }

    /** @return BelongsToMany<User, $this> */
    public function bookmarkedBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'document_bookmarks');
    }
}
