from html.parser import HTMLParser
from math import ceil
from hashlib import sha256
from pathlib import Path
from html import escape
from datetime import date
import markdown

root = Path(__file__).parent
out = root / 'docs'
author = 'YY1021YXK'
posts = []
for file in (root / 'posts').glob('*.md'):
    parser = markdown.Markdown(extensions=['meta', 'toc', 'tables', 'fenced_code'])
    body = parser.convert(file.read_text(encoding='utf-8'))
    title, published, category, summary = (escape(parser.Meta[k][0]) for k in ('title','date','category','summary'))
    posts.append((date.fromisoformat(published), file.stem, title, category, summary, body, parser.toc))
posts.sort(reverse=True)


class Text(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.parts = []
        self.feed(html)

    def handle_data(self, data):
        self.parts.append(data)

def asset(name):
    version = sha256((out / name).read_bytes()).hexdigest()[:12]
    return f'{name}?v={version}'

css, js, sky = map(asset, ('style.css', 'blog.js', 'sky.jpg'))
animation = asset("sky.js")

def page(name, title, hero, content, kind):
    prefix = '../' if kind == 'post' else './'
    html = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · 舒云</title>
<link rel="stylesheet" href="{prefix}{css}">
<script defer src="{prefix}{js}"></script></head>
<body class="{kind}">
<header><a class="brand" href="{prefix}index.html">舒云</a>
<nav><a href="{prefix}index.html#posts">文章</a><a href="{prefix}index.html#categories">分类</a><a href="{prefix}about.html">关于</a>
<button id="theme" aria-label="切换明暗主题">☾</button></nav></header>
<main><div class="cover"><img src="{prefix}{sky}" alt="">
<canvas aria-hidden="true"></canvas><script defer src="{prefix}{animation}"></script>
<div class="intro">{hero}</div></div>
<div class="board">{content}</div></main>
<footer>© {author} · <a href="https://github.com/{author}">GitHub ↗</a></footer></body></html>"""
    target = out / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding='utf-8')
    return sha256(html.encode('utf-8')).hexdigest()[:12]

# Set to your public Waline HTTPS endpoint to enable guest comments.
waline_server = ''
comments_js = asset('comments.js')

def discussion(slug):
    return f"""<div id="comments" data-server="{escape(waline_server)}" data-post="{escape(slug)}">
<h2>评论</h2>
<div id="waline"></div>
<div id="github-comments">
<form id="composer">
<textarea required maxlength="1000" aria-label="留言" placeholder="欢迎留言，支持 Markdown…"></textarea>
<div class="actions"><span id="count">0 字</span><button type="submit" disabled>前往 GitHub 发布 ↗</button></div>
</form>
<p class="hint">使用 GitHub 账号公开留言，在新页面确认提交。请勿填写邮箱等隐私信息。</p>
<div class="sort" role="group" aria-label="评论排序">
<button data-order="first" aria-pressed="true">按正序</button>
<button data-order="last" aria-pressed="false">按倒序</button>
<button data-order="hot" aria-pressed="false">按热度</button></div>
<div id="messages" aria-live="polite">正在读取评论…</div>
<a class="thread" href="https://github.com/{author}/web/issues">在 GitHub 查看讨论 ↗</a>
</div></div><script defer src="../{comments_js}"></script>"""

items = []
links = {}
categories = sorted({p[3] for p in posts})
for published, slug, title, category, summary, body, toc in posts:
    text = ''.join(Text(body).parts)
    minutes = max(1, ceil(len(''.join(text.split())) / 350))
    hero = f"""<span>{category}</span><h1>{title}</h1>
<time>{published}</time>　·　约 {minutes} 分钟阅读"""
    sidebar = f'<aside><details open><summary>文章目录</summary>{toc}</details></aside>' if '<li>' in toc else ''
    version = page(f'posts/{slug}.html', title, hero, f"""
<article>{body}<a class="back" href="../index.html#posts">← 返回全部文章</a>{discussion(slug)}</article>{sidebar}""", 'post')
    links[slug] = f'posts/{slug}.html?v={version}'
    items.append(f"""<section data-category="{category}">
<div class="meta">{category}　/　<time>{published}</time>　·　{minutes} 分钟</div>
<h3><a href="{links[slug]}">{title}</a></h3><p>{summary}</p>
<template>{escape(text)}</template></section>""")

buttons = ''.join(f'<button data-filter="{c}">{c}</button>' for c in categories)
page('index.html', '首页', '<h1>舒云</h1><p>记录学习和成长。</p>', f"""
<div id="posts"><h2>文章 <small>{len(posts)}</small></h2><input type="search" placeholder="搜索标题或正文" aria-label="搜索文章"></div>
<div id="categories"><button data-filter="" aria-pressed="true">全部</button>{buttons}</div>
{''.join(items)}<p id="empty" hidden>没有找到相关文章，试试其他关键词。</p>""", 'home')

reading = ''.join(f'<li><a href="{links[slug]}">{title}</a></li>'
                  for _, slug, title, *_ in posts if slug in ('walk', 'blog', 'notes'))
page('about.html', '关于我', '<h1>关于我</h1>', f"""<article>
<h2>你好，我是 {author}。</h2>
<p>欢迎来到舒云。这里有我整理的课堂笔记、搭建这个博客时遇到的问题，也有写给自己的生活随笔。</p>
<p>这个网站用 Markdown 写作，用 Python 生成网页，再交给 GitHub Pages 发布。首页的天空照片也出现在一篇插图笔记里。</p>
<h2>第一次来，可以从这几篇读起</h2><ul>{reading}</ul>
<a class="back" href="https://github.com/{author}">我的 GitHub ↗</a></article>""", 'about')
