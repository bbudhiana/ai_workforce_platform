<?php

namespace App\Support;

/**
 * Minimal Markdown → HTML for AI output and notes. Escapes first, all raw HTML is dropped.
 */
class Markdown
{
    public static function toHtml(?string $text): string
    {
        $html = e($text ?? '');
        $lines = explode("\n", str_replace("\r\n", "\n", $html));
        $out = [];
        $inList = false;
        $paragraph = [];

        foreach ($lines as $line) {
            $trimmed = trim($line);

            if ($trimmed === '') {
                self::flushParagraph($out, $paragraph);
                if ($inList) {
                    $out[] = '</ul>';
                    $inList = false;
                }

                continue;
            }

            if (preg_match('/^(#{1,3})\s+(.+)$/', $trimmed, $match)) {
                self::flushParagraph($out, $paragraph);
                if ($inList) {
                    $out[] = '</ul>';
                    $inList = false;
                }
                $level = min(4, strlen($match[1]) + 2);
                $out[] = "<h{$level} class=\"md-h\">".self::inline($match[2])."</h{$level}>";

                continue;
            }

            if (preg_match('/^[-*]\s+(.+)$/', $trimmed, $match)) {
                self::flushParagraph($out, $paragraph);
                if (! $inList) {
                    $out[] = '<ul class="md-ul">';
                    $inList = true;
                }
                $out[] = '<li>'.self::inline($match[1]).'</li>';

                continue;
            }

            if ($inList) {
                $out[] = '</ul>';
                $inList = false;
            }
            $paragraph[] = self::inline($trimmed);
        }

        self::flushParagraph($out, $paragraph);
        if ($inList) {
            $out[] = '</ul>';
        }

        return implode("\n", $out);
    }

    /**
     * @param  array<int, string>  $out
     * @param  array<int, string>  $paragraph
     */
    private static function flushParagraph(array &$out, array &$paragraph): void
    {
        if ($paragraph !== []) {
            $out[] = '<p class="md-p">'.implode('<br>', $paragraph).'</p>';
            $paragraph = [];
        }
    }

    private static function inline(string $text): string
    {
        $text = preg_replace('/\*\*(.+?)\*\*/', '<strong>$1</strong>', $text);
        $text = preg_replace('/`(.+?)`/', '<code class="md-code">$1</code>', $text);

        return (string) $text;
    }

    public static function excerpt(string $text, int $limit = 160): string
    {
        $plain = trim(preg_replace('/\s+/', ' ', strip_tags(self::toHtml($text))) ?: '');

        return mb_strlen($plain) > $limit ? mb_substr($plain, 0, $limit - 1).'…' : $plain;
    }
}
