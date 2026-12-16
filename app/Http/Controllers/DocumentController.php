<?php

namespace App\Http\Controllers;

use App\Enums\ActivityKind;
use App\Models\Activity;
use App\Models\Document;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DocumentController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'excerpt' => ['nullable', 'string', 'max:1000'],
            'category' => ['required', 'string', 'max:60'],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*.heading' => ['required', 'string', 'max:120'],
            'sections.*.body' => ['required', 'string', 'max:4000'],
        ]);

        $document = DB::transaction(function () use ($data) {
            $words = collect($data['sections'])->sum(
                fn (array $section) => count(preg_split('/\s+/', trim($section['body']), -1, PREG_SPLIT_NO_EMPTY)),
            );

            $document = Document::create([
                'id' => 'doc-'.Str::lower((string) Str::ulid()),
                'title' => $data['title'],
                'excerpt' => trim($data['excerpt'] ?? '') ?: 'Added by the Founder.',
                'category' => $data['category'],
                'author_agent_id' => 'dian',
                'updated_label' => 'Today',
                'read_minutes' => max(2, (int) ceil($words / 180)),
            ]);

            foreach ($data['sections'] as $index => $section) {
                $document->sections()->create([
                    'heading' => $section['heading'],
                    'body' => $section['body'],
                    'sort_order' => $index,
                ]);
            }

            Activity::create([
                'id' => 'act-'.Str::lower((string) Str::ulid()),
                'text' => 'New document added to Knowledge Hub: “'.Str::limit($document->title, 56, '…').'”',
                'context' => 'Knowledge',
                'kind' => ActivityKind::Doc,
                'occurred_at' => now(),
            ]);

            return $document;
        });

        return $this->done();
    }

    public function toggleBookmark(Request $request, Document $document): RedirectResponse
    {
        $request->user()->bookmarkedDocuments()->toggle($document->id);

        return $this->done();
    }
}
