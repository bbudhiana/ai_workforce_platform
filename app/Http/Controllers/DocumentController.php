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

        $sections = (array) $data['sections'];

        $document = DB::transaction(function () use ($data, $sections) {
            $words = 0;
            foreach ($sections as $section) {
                if (! is_array($section)) {
                    continue;
                }
                $parts = preg_split('/\s+/', trim((string) ($section['body'] ?? '')), -1, PREG_SPLIT_NO_EMPTY);
                $words += is_array($parts) ? count($parts) : 0;
            }

            $document = Document::create([
                'id' => 'doc-'.Str::lower((string) Str::ulid()),
                'title' => $data['title'],
                'excerpt' => trim($data['excerpt'] ?? '') ?: 'Added by the Founder.',
                'category' => $data['category'],
                'author_agent_id' => 'dian',
                'updated_label' => 'Today',
                'read_minutes' => max(2, (int) ceil($words / 180)),
            ]);

            foreach ($sections as $index => $section) {
                if (! is_array($section)) {
                    continue;
                }
                $document->sections()->create([
                    'heading' => (string) ($section['heading'] ?? ''),
                    'body' => (string) ($section['body'] ?? ''),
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
