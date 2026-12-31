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

def page(name, title, content, prefix='./'):
    html = f"""<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · {author}</title>
<link rel="stylesheet" href="{prefix}style.css">
<script defer src="{prefix}blog.js"></script>
<header><a class="brand" href="{prefix}index.html">{author}<b>.</b></a>
<nav><a href="{prefix}index.html#posts">文章</a><a href="{prefix}index.html#categories">分类</a><a href="{prefix}about.html">关于</a>
<button id="theme" aria-label="切换明暗主题">☾</button></nav></header>
<main>{content}</main><footer>© {author} · <a href="https://github.com/{author}">GitHub ↗</a></footer></html>"""
    target = out / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html,encoding='utf-8')
    return sha256(html.encode('utf-8')).hexdigest()[:12]

items = []
categories = sorted({p[3] for p in posts})
for published, slug, title, category, summary, body, toc in posts:
    version = page(f'posts/{slug}.html', title, f"""<a href="../index.html#posts">← 返回文章</a>
<h1>{title}</h1><time>{published} · {category}</time>
<details open><summary>文章目录</summary>{toc}</details><article>{body}</article>""",'../')
    items.append(f"""<section data-category="{category}"><time>{published}</time>
<div><a class="title" href="posts/{slug}.html?v={version}">{title}</a><p>{summary}</p></div>
<small>{category}</small><template>{body}</template></section>""")

buttons = ''.join(f'<button data-filter="{c}">{c}</button>' for c in categories)
page('index.html','首页',f"""<div class="cover">
<img src="sky.jpg" width="1280" height="960" alt="蓝天里的白云，电线下的路灯和树影">
<div class="cover-text">
<h1>舒云</h1><p>记录学习和成长。</p>
</div></div>
<div id="posts"><h2>文章</h2><input type="search" placeholder="搜索文章…" aria-label="搜索文章"></div>
<div id="categories"><button data-filter="" aria-pressed="true">全部</button>{buttons}</div>
{''.join(items)}<p id="empty" hidden>没有找到相关文章，试试其他关键词。</p>""")
page('about.html','关于',f"""<h1>关于我</h1><p>你好，我是 {author}。这里是我的个人博客，收集学习笔记、项目记录和生活随笔。</p>
<a href="https://github.com/{author}">查看我的 GitHub ↗</a>""")
