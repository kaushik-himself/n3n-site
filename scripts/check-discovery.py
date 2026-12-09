"""Check the built site's public discovery contract without running JavaScript."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import json
import xml.etree.ElementTree as ET

class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.meta={}; self.links=[]; self.canonical=None; self.h1=0; self.refresh=False; self.schema=[]; self.json_buffer=None; self.text=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='meta':
            self.meta[a.get('name',a.get('property',''))]=a.get('content','')
            if a.get('http-equiv','').lower()=='refresh': self.refresh=True
        if tag=='link' and a.get('rel')=='canonical': self.canonical=a.get('href')
        if tag=='a': self.links.append(a.get('href',''))
        if tag=='h1': self.h1+=1
        if tag=='script' and a.get('type')=='application/ld+json': self.json_buffer=''
    def handle_data(self, data):
        if self.json_buffer is not None: self.json_buffer+=data
        else: self.text.append(data)
    def handle_endtag(self, tag):
        if tag=='script' and self.json_buffer is not None:
            self.schema.append(json.loads(self.json_buffer)); self.json_buffer=None

base='https://n3n.lol'
root=Path('dist')
urls=[node.text for node in ET.parse(root/'sitemap.xml').findall('{*}url/{*}loc')]
assert len(urls)==len(set(urls)), 'Duplicate sitemap URLs'
assert base+'/writing/' in urls
assert base+'/writing/build-with-an-ai-agent/' in urls
assert 'Sitemap: '+base+'/sitemap.xml' in (root/'robots.txt').read_text()
assert not (root/'_redirects').read_text().strip().startswith('/writing'), 'Writing still redirects'
for url in urls:
    assert url.startswith(base+'/'), url
    path=urlparse(url).path
    source=(root/path.lstrip('/')/'index.html').read_text()
    page=Page();page.feed(source)
    assert page.h1==1, (path,'Expected one H1')
    assert page.meta.get('description'), (path,'Missing description')
    assert page.canonical==url, (path,'Wrong canonical')
    assert 'noindex' not in page.meta.get('robots','').lower(), path
    assert not page.refresh, (path,'Unexpected browser redirect')
    graph=page.schema[0]['@graph']
    assert any(item['@type']=='Person' for item in graph), path
    if path.startswith('/writing/') and path!='/writing/':
        article=next(item for item in graph if item['@type']=='BlogPosting')
        assert article['headline'] and article['datePublished'] and article['author']['@id'], path
        assert page.meta.get('article:published_time'), path
    print('PASS',path)
index=Page();index.feed((root/'writing/index.html').read_text())
article_paths={urlparse(url).path for url in urls if urlparse(url).path.startswith('/writing/') and urlparse(url).path!='/writing/'}
assert article_paths.issubset(set(index.links)), 'Articles absent from writing index'
assert not (root/'writing/making-n3n/index.html').exists(), 'Old slug still generated'
assert not (root/'writing/hello-world/index.html').exists(), 'Deleted article still generated'
assert not any('hello-world' in url for url in urls + index.links), 'Deleted article still linked'
assert 'Hello, World' not in (root/'writing/index.html').read_text(), 'Deleted article still in Writing'
snapshot=json.loads(Path('src/generated/substack.json').read_text())
assert snapshot, 'Substack snapshot empty'
for post in snapshot:
    assert post['url'] in index.links, ('Substack post absent from initial HTML',post['title'])
    assert post['url'] not in urls, 'External post in local sitemap'
print('PASS Substack posts in initial HTML and Hello, World removed')
print('PASS sitemap, robots, local index links, initial HTML, canonicals, and structured data')

# Prevent a metadata-only deployment from leaving the old homepage in place.
desktop_routes={'/':'home','/writing/':'writing','/reading/':'reading','/agents-skills/':'products'}
desktop_routes.update({path:path.strip('/').split('/')[-1] for path in article_paths})
for path,view in desktop_routes.items():
    source=(root/path.lstrip('/')/'index.html').read_text()
    assert 'id="n3n-desktop"' in source, (path,'Desktop shell absent')
    assert 'data-initial-view="'+view+'"' in source, (path,'Wrong initial app')
    assert 'id="n3n-routes"' in source, (path,'Published route map absent')
    assert '127.0.0.1' not in source, (path,'Preview-only URL in production')
    assert 'codex-visualization' not in source, (path,'Prototype wrapper in production')
assert (root/'art-assets/fonts/manrope-latin-400.woff2').exists()
assert 'https://reading.nehanupoor.com/#journey' in (root/'reading/index.html').read_text()
print('PASS production desktop, deterministic initial routes, local fonts, and public Reading Room')

# News must be discoverable in the initial HTML, with stable public-only details.
news=json.loads(Path('content/ai-news.json').read_text())
news_index=Page();news_index.feed((root/'ai-news/index.html').read_text())
news_archive=Page();news_archive.feed((root/'ai-news/archive/index.html').read_text())
assert base+'/ai-news/' in urls
home=Page();home.feed((root/'index.html').read_text())
assert '/ai-news/' in home.links, 'News route is orphaned from homepage'
news_paths={urlparse(url).path for url in urls if '/ai-news/' in url}
titles=set()
descriptions=set()
for path in news_paths:
    source=(root/path.lstrip('/')/'index.html').read_text()
    page=Page();page.feed(source)
    assert len(page.schema)>=2, (path,'Missing breadcrumb data')
    assert page.schema[1]['@type']=='BreadcrumbList', path
    title=source.split('<title>')[1].split('</title>')[0]
    assert title not in titles, (path,'Duplicate title')
    titles.add(title)
    assert page.meta['description'] not in descriptions, (path,'Duplicate description')
    descriptions.add(page.meta['description'])
    assert '/Users/' not in source and 'localhost' not in source and '127.0.0.1' not in source, (path,'Private local data in public HTML')
    for href in page.links:
        if href.startswith('/ai-news/') and not href.endswith('.xml'):
            assert href.split('#')[0] in news_paths, (path,'Broken news link',href)
for story in news['stories']:
    path='/ai-news/story/'+story['slug']+'/'
    assert path in news_paths, (path,'Missing story sitemap entry')
    source=(root/path.lstrip('/')/'index.html').read_text()
    page=Page();page.feed(source)
    assert all(citation['url'] in page.links for citation in story['sources']), path
    assert ' '.join(story['body'].removeprefix('Key insight: ').split()) in ' '.join(' '.join(page.text).split()), (path,'Full story missing from initial HTML')
    assert any(item['@type']=='BlogPosting' for item in page.schema[0]['@graph']), path
    article=next(item for item in page.schema[0]['@graph'] if item['@type']=='BlogPosting')
    assert article['headline']==story['title'], (path,'Structured headline differs from edited story title')
    assert path in news_archive.links, (path,'Story absent from complete archive')
for week in news['weeks']:
    path='/ai-news/'+week['slug']+'/'
    source=(root/path.lstrip('/')/'index.html').read_text()
    page=Page();page.feed(source)
    expected={'/ai-news/story/'+s['slug']+'/' for s in news['stories'] if s['id'] in week['storyIds']}
    assert expected.issubset(set(page.links)), (path,'Weekly stories absent without JavaScript')
for month in {s['coveredDates'][0][:7] for s in news['stories']}:
    path='/ai-news/month/'+month+'/'
    assert path in news_paths, (path,'Missing month sitemap entry')
    page=Page();page.feed((root/path.lstrip('/')/'index.html').read_text())
    expected={'/ai-news/story/'+s['slug']+'/' for s in news['stories'] if s['coveredDates'][0].startswith(month)}
    assert expected.issubset(set(page.links)), (path,'Monthly stories absent without JavaScript')
for day in news.get('days', []):
    path='/ai-news/day/'+day['date']+'/'
    assert path in news_paths, (path,'Missing daily sitemap entry')
    page=Page();page.feed((root/path.lstrip('/')/'index.html').read_text())
    expected={'/ai-news/story/'+s['slug']+'/' for s in news['stories'] if s['id'] in day['storyIds']}
    assert expected.issubset(set(page.links)), (path,'Daily stories absent without JavaScript')
for slug,section in [('hardware','Hardware projects'),('github','Trending GitHub repos'),('hacker-news','Hacker News & launches')]:
    path='/ai-news/section/'+slug+'/'
    assert path in news_paths, (path,'Missing project/community sitemap entry')
    page=Page();page.feed((root/path.lstrip('/')/'index.html').read_text())
    assert all('/ai-news/story/'+s['slug']+'/' in page.links for s in news['stories'] if s['section']==section), path
source=(root/'ai-news/archive/index.html').read_text()
assert all('id="'+field+'"' in source for field in ['filter-company','filter-topic','filter-type','filter-month'])
landing=(root/'ai-news/index.html').read_text()
assert 'Weekly AI News</h1>' in landing and 'id="top-news-title"' in landing
assert 'AI news, worth your time' not in landing and 'class="news-breadcrumb"' not in landing
assert '/ai-news/archive/' in news_index.links
if news.get('days'):
    assert 'data-daily-preview' in landing or not news['days'][0]['storyIds']
    assert '/ai-news/day/'+news['days'][0]['date']+'/' in news_index.links
    assert 'id="weekly-news-title"' not in landing, 'Extra weekly list remains below top weekly stories'
for path in news_paths:
    assert 'name="astro-view-transitions-enabled"' in (root/path.lstrip('/')/'index.html').read_text(), (path,'Client router absent')
highlights=json.loads(Path('content/ai-news-highlights.json').read_text())
for pick in highlights.get(news['weeks'][0]['slug'],[]):
    story=next(s for s in news['stories'] if s['id']==pick['id'])
    assert story['id'] in news['weeks'][0]['storyIds'] and '/ai-news/story/'+story['slug']+'/' in news_index.links
feed=ET.parse(root/'ai-news/rss.xml')
assert feed.findall('./channel/item'), 'Empty news RSS'
print(f'PASS {len(news_paths)} static news pages, citations, unique titles, breadcrumbs, no-JS weekly links, RSS and public-only HTML')
