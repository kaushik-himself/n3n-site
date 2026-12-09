import datetime as dt
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import sync_ai_news as news


PUBLIC = '''# Private digest
Private scheduling instructions must not publish.
## Product updates
1. **Codex adds checkpoints — December 1 · beta.** **Key insight:** Checkpoints restore work. Availability is limited to beta users. [Release](https://github.com/openai/codex/releases/tag/v1).
## Research & reports
No qualifying items.
## Papers
1. **A safety benchmark — preprint.** **Key insight:** Authors measure failures. These are author-reported results. [Paper](https://arxiv.org/abs/2612.12345v1).
## Stockduty
1. **Private financial selection.** Never publish this. [News](https://example.com/news).
## Coverage notes
1. **Local log.** /Users/neha/private, internal paths and selection notes.
'''


class NewsTests(unittest.TestCase):
    def test_allowlist_excludes_operations_and_finance(self):
        stories = news.parse_edition(PUBLIC, '2026-12-01')
        self.assertEqual(len(stories), 2)
        text = json.dumps(stories)
        self.assertNotIn('Private', text)
        self.assertNotIn('/Users/', text)
        self.assertNotIn('Stockduty', text)
        self.assertIn('Availability is limited', text)
        self.assertIn('author-reported', text)
        self.assertEqual(stories[0]['dateNote'], 'December 1 · beta.')

    def test_later_unknown_heading_stops_publication(self):
        text = PUBLIC.replace('## Stockduty', '## Agent selections')
        self.assertEqual(len(news.parse_edition(text, '2026-12-01')), 2)

    def test_unsafe_sources_and_private_text_fail_closed(self):
        for url in ['javascript:alert(1)', 'http://localhost/test', 'http://192.168.1.1/test',
                    'https://github.com/neha-nupoor/daily-ai-digest/blob/main/private.md']:
            with self.subTest(url=url):
                self.assertIsNone(news.safe_url(url))
        with self.assertRaises(ValueError):
            news.parse_edition(PUBLIC.replace('Checkpoints restore work.', '/Users/neha/private'), '2026-12-01')

    def test_plain_text_not_executable_markup(self):
        with self.assertRaises(ValueError):
            news.parse_edition(PUBLIC.replace('Checkpoints restore work.', '<script>alert(1)</script>'), '2026-12-01')

    def test_duplicate_dates_merge_and_arxiv_revisions_keep_identity(self):
        first = news.parse_edition(PUBLIC, '2026-12-01')
        second = news.parse_edition(PUBLIC.replace('2612.12345v1', '2612.12345v2'), '2026-12-02')
        merged = news.merge_stories(first, second)
        self.assertEqual(len(merged), 2)
        self.assertTrue(all(s['coveredDates'] == ['2026-12-01','2026-12-02'] for s in merged))

    def test_generic_changelog_does_not_collapse_distinct_stories(self):
        one = news.source_identity('https://example.com/changelog', 'One change')
        two = news.source_identity('https://example.com/changelog', 'Another change')
        self.assertNotEqual(one, two)

    def run_import(self, root, classifier, edition_fetch=None):
        today = dt.date.today()
        end = today - dt.timedelta(days=today.weekday())
        start = end - dt.timedelta(days=7)
        def github(path):
            return {'default_branch':'main'} if path.endswith(news.REPOSITORY) else {'sha':'frozen-revision'}
        with patch.object(news,'ROOT',root), patch.object(news,'DEST',root/'content/ai-news.json'), \
             patch.object(news,'gh',side_effect=github), patch.object(news,'classify',side_effect=classifier), \
             patch.object(news,'fetch_edition',side_effect=edition_fetch or (lambda date,revision:(date,PUBLIC))), \
             patch.dict('os.environ',{'JEV_API_KEY':'test-only'}), patch('sys.argv',['sync','--since',str(start),'--until',str(end)]), \
             patch('sys.stdout',new_callable=io.StringIO):
            news.main()

    def test_import_is_idempotent_and_reuses_classifications(self):
        calls = []
        def classify(item, key):
            calls.append(item['id'])
            return {'company':'openai','topic':'coding-agents','model':'jev-test','confidence':{'company':1,'topic':1},'taxonomyVersion':news.VERSION}, {}
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            self.run_import(root,classify)
            before=(root/'content/ai-news.json').read_bytes()
            self.run_import(root,classify)
            self.assertEqual(before,(root/'content/ai-news.json').read_bytes())
            self.assertEqual(len(calls),2)

    def test_incomplete_week_keeps_existing_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory); (root/'content').mkdir()
            original=json.dumps({'stories':[],'weeks':[]})
            (root/'content/ai-news.json').write_text(original)
            with self.assertRaises(OSError):
                self.run_import(root,lambda *a:None,lambda *a:(_ for _ in ()).throw(OSError('missing edition')))
            self.assertEqual((root/'content/ai-news.json').read_text(),original)

    def test_low_confidence_does_not_publish_but_preserves_successful_calls(self):
        def classify(*args):
            return {'company':'openai','topic':'coding-agents','model':'jev-test','confidence':{'company':.3,'topic':1}}, {}
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            with self.assertRaises(SystemExit):
                self.run_import(root,classify)
            self.assertFalse((root/'content/ai-news.json').exists())
            self.assertTrue((root/'src/generated/ai-news-classifications.json').exists())
            self.assertTrue(json.loads((root/'src/generated/ai-news-review.json').read_text())['needsReview'])


if __name__=='__main__':
    unittest.main()
