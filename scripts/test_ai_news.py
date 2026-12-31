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
    def test_release_does_not_reuse_repository_spotlight_identity(self):
        spotlight = "## Trending GitHub repos\n1. **Project spotlight — December 8.** **Key insight:** Existing project. [Repo](https://github.com/acme/model)."
        release = "## Trending GitHub repos\n1. **New release — December 12.** **Key insight:** Fixes memory errors. [Repo](https://github.com/acme/model). [Release](https://github.com/acme/model/releases/tag/v2)."
        old = news.parse_edition(spotlight, '2026-12-08')[0]
        new = news.parse_edition(release, '2026-12-12')[0]
        self.assertNotEqual(old['id'], new['id'])
        self.assertEqual(news.story_identity(new['sources'], new['title']),
                         'github.com/acme/model/releases/tag/v2')
        merged = news.merge_stories([old], [new])
        self.assertEqual(len(merged), 2)
        self.assertEqual(merged[0], old)
        self.assertEqual(new['sources'][0]['url'], 'https://github.com/acme/model')

    def test_repository_identity_stays_stable_without_matching_release(self):
        sources = [{'url': 'https://github.com/acme/model'}]
        expected = news.source_identity(sources[0]['url'], 'Project')
        self.assertEqual(news.story_identity(sources, 'Project'), expected)
        sources.append({'url': 'https://github.com/other/model/releases/tag/v2'})
        self.assertEqual(news.story_identity(sources, 'Project'), expected)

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

    def test_project_and_community_sections_are_explicit_public_sections(self):
        for section in ['Hardware projects', 'Trending GitHub repos', 'Hacker News & launches']:
            text = PUBLIC.replace('## Product updates', '## ' + section)
            stories = news.parse_edition(text, '2026-12-01')
            self.assertEqual(len(stories), 2)
            self.assertEqual(stories[0]['section'], section)
            self.assertEqual(stories[0]['sectionRank'], 1)
            self.assertNotIn('Private', json.dumps(stories))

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

    def test_nested_changelog_preserves_previous_release(self):
        def edition(title, date, anchor):
            text = (f"## Product updates\n1. **{title} — {date}.** "
                    f"**Key insight:** Release fixes. "
                    f"[Notes](https://claude.com/docs/cowork/changelog#{anchor}).")
            return news.parse_edition(text, date)[0]

        old = edition('Desktop draft recovery', '2026-12-30', 'v20-10192-0')
        new = edition('Desktop browser and data fixes', '2026-12-31', 'v20-12914-0')
        self.assertNotEqual(old['id'], new['id'])
        merged = news.merge_stories([old], [new])
        self.assertEqual(len(merged), 2)
        self.assertEqual(merged[0], old)
        repeat = edition('Desktop browser and data fixes', '2027-01-01', 'v20-12914-0')
        again = news.merge_stories(merged, [repeat])
        self.assertEqual(len(again), 2)
        self.assertEqual(again[0], old)
        self.assertEqual(again[1]['coveredDates'], ['2026-12-31', '2027-01-01'])

    def test_editorial_copy_preserves_urls_sources_dates_and_survives_reimport(self):
        story=news.parse_edition(PUBLIC,'2026-12-01')[0]
        edit={'sourceTextHash':news.editorial_source_hash(story),'title':'OpenAI Codex checkpoints: beta release',
              'summary':'Codex checkpoints restore work for eligible beta users.',
              'body':'OpenAI Codex adds checkpoints for restoring work. Availability is limited to beta users.'}
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'edits.json';path.write_text(json.dumps({story['id']:edit}))
            result=news.apply_editorial([story],path,require=True)[0]
            for field in ('id','slug','sources','coveredDates','dateNote'):
                self.assertEqual(result[field],story[field])
            self.assertEqual(news.apply_editorial([result],path,require=True)[0],result)
            self.assertEqual(result['title'],edit['title'])
            path.write_text(json.dumps({story['id']:{**edit,'sourceTextHash':'different-source'}}))
            with self.assertRaises(ValueError):news.apply_editorial([story],path,require=True)

    def test_stockduty_export_is_explicit_and_relevance_is_not_a_keyword_match(self):
        self.assertEqual(len(news.parse_edition(PUBLIC,'2026-12-01')),2)
        rows=news.parse_edition(PUBLIC,'2026-12-01',include_stockduty=True)
        self.assertEqual(len(rows),3)
        with tempfile.TemporaryDirectory() as directory,patch.object(news,'ROOT',Path(directory)), \
             patch.object(news,'stockduty_relevance',return_value={'probability':.01,'model':'jev-test'}):
            self.assertEqual(len(news.filter_stockduty(rows,'test',{})),2)

    def test_uncertain_stockduty_is_held_until_explicit_review(self):
        rows=news.parse_edition(PUBLIC,'2026-12-01',include_stockduty=True)
        stock=next(s for s in rows if s['section']=='Stockduty')
        with tempfile.TemporaryDirectory() as directory,patch.object(news,'ROOT',Path(directory)), \
             patch.object(news,'stockduty_relevance',return_value={'probability':.5,'model':'jev-test'}):
            with self.assertRaises(ValueError):news.filter_stockduty(rows,'test',{})
            review={stock['id']:{'includeInAINews':False,'reason':'General financial news, with no substantive AI development.'}}
            self.assertEqual(len(news.filter_stockduty(rows,'test',review)),2)

    def test_required_missing_editorial_copy_fails_before_publication(self):
        with tempfile.TemporaryDirectory() as directory,patch.object(news,'ROOT',Path(directory)):
            with self.assertRaises(ValueError):news.apply_editorial(news.parse_edition(PUBLIC,'2026-12-01'),Path(directory)/'missing.json',require=True)

    def test_stockduty_provenance_does_not_replace_existing_editorial_text(self):
        original=news.parse_edition(PUBLIC,'2026-12-01')[0]
        edited={**original,'title':'Reviewed Codex title','body':'Reviewed beta explanation.'}
        discovered={**original,'coveredDates':['2026-12-02'],'discovery':'Stockduty and official sources',
                    'sources':original['sources']+[{'label':'Stockduty feed','url':'https://stockduty.xyz/'}]}
        result=news.merge_stories([edited],[discovered])[0]
        self.assertEqual(result['title'],'Reviewed Codex title')
        self.assertEqual(result['body'],'Reviewed beta explanation.')
        self.assertEqual(result['coveredDates'],['2026-12-01','2026-12-02'])
        self.assertEqual(result['discovery'],'Stockduty and official sources')
        self.assertEqual(result['sources'][-1]['url'],'https://stockduty.xyz/')

    def run_import(self, root, classifier, edition_fetch=None, daily=None, missing_date=None):
        today = dt.date.today()
        end = today - dt.timedelta(days=today.weekday())
        start = end - dt.timedelta(days=7)
        if missing_date == 'Tuesday':
            missing_date = (start + dt.timedelta(days=1)).isoformat()
        def github(path):
            if '/git/trees/' in path:
                return {'truncated': False, 'tree': [
                    {'type':'blob', 'path':f'editions/{day}.md'}
                    for i in range(7)
                    if (day := (start + dt.timedelta(days=i)).isoformat()) != missing_date
                ]}
            return {'default_branch':'main'} if path.endswith(news.REPOSITORY) else {'sha':'frozen-revision'}
        with patch.object(news,'ROOT',root), patch.object(news,'DEST',root/'content/ai-news.json'), \
             patch.object(news,'gh',side_effect=github), patch.object(news,'classify',side_effect=classifier), \
             patch.object(news,'fetch_edition',side_effect=edition_fetch or (lambda date,revision:(date,PUBLIC))), \
             patch.dict('os.environ',{'JEV_API_KEY':'test-only'}), patch('sys.argv',['sync','--date',daily] if daily else ['sync','--since',str(start),'--until',str(end)] + (['--allow-missing-editions'] if missing_date else [])), \
             patch('sys.stdout',new_callable=io.StringIO):
            news.main()

    def test_daily_import_keeps_week_boundary_and_is_idempotent(self):
        date = dt.datetime.now(news.ZoneInfo('America/Los_Angeles')).date().isoformat()
        def classify(*args):
            return {'company':'openai','topic':'coding-agents','model':'jev-test','confidence':{'company':1,'topic':1}}, {}
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'content').mkdir()
            weeks=[{'slug':'2026-week-49','start':'2026-11-30','end':'2026-12-06','storyIds':[]}]
            (root/'content/ai-news.json').write_text(json.dumps({'stories':[],'weeks':weeks}))
            self.run_import(root,classify,daily=date)
            data=json.loads((root/'content/ai-news.json').read_text())
            self.assertEqual(data['weeks'],weeks)
            self.assertEqual(data['days'][0]['date'],date)
            self.assertEqual(len(data['days'][0]['storyIds']),2)
            before=(root/'content/ai-news.json').read_bytes()
            self.run_import(root,classify,daily=date)
            self.assertEqual((root/'content/ai-news.json').read_bytes(),before)

    def test_quiet_daily_edition_does_not_borrow_other_stories_from_that_date(self):
        date = dt.datetime.now(news.ZoneInfo('America/Los_Angeles')).date().isoformat()
        def classify(*args):
            return {'company':'openai','topic':'coding-agents','model':'jev-test','confidence':{'company':1,'topic':1}}, {}
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            self.run_import(root,classify,daily=date)
            self.run_import(root,classify,lambda day,revision:(day,'## Papers\nNo qualifying new stories.'),daily=date)
            data=json.loads((root/'content/ai-news.json').read_text())
            self.assertEqual(len(data['stories']),2)
            self.assertEqual(data['days'][0]['storyIds'],[])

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

    def test_reimport_preserves_reviewed_company_grouping_after_title_rewrite(self):
        def classify(*args):
            return {'company':'openai','topic':'coding-agents','model':'jev-test','confidence':{'company':1,'topic':1},'taxonomyVersion':news.VERSION}, {}
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);self.run_import(root,classify)
            path=root/'content/ai-news.json';data=json.loads(path.read_text())
            data['stories'][0]['title']='OpenAI tools on AWS: reviewed integration headline'
            path.write_text(json.dumps(data));id=data['stories'][0]['id']
            self.run_import(root,classify)
            result=next(s for s in json.loads(path.read_text())['stories'] if s['id']==id)
            self.assertEqual(result['classification']['companies'],['openai'])

    def test_incomplete_week_keeps_existing_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory); (root/'content').mkdir()
            original=json.dumps({'stories':[],'weeks':[]})
            (root/'content/ai-news.json').write_text(original)
            with self.assertRaises(OSError):
                self.run_import(root,lambda *a:None,lambda *a:(_ for _ in ()).throw(OSError('missing edition')))
            self.assertEqual((root/'content/ai-news.json').read_text(),original)

    def test_weekly_override_records_gaps_without_creating_missing_daily_page(self):
        def classify(*args):
            return {'company':'openai','topic':'coding-agents','model':'jev-test',
                    'confidence':{'company':1,'topic':1}}, {}
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.run_import(root, classify, missing_date='Tuesday')
            snapshot = json.loads((root/'content/ai-news.json').read_text())
            week = snapshot['weeks'][0]
            tuesday = (dt.date.fromisoformat(week['start']) + dt.timedelta(days=1)).isoformat()
            self.assertEqual(week['missingDates'], [tuesday])
            self.assertEqual(len(snapshot['days']), 6)
            self.assertNotIn(tuesday, [day['date'] for day in snapshot['days']])
            self.assertTrue(week['storyIds'])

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
