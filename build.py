from html.parser import HTMLParser
from math import ceil
from hashlib import sha256
from pathlib import Path
from html import escape
from datetime import date
import markdown
from security import protect_page

root = Path(__file__).parent
out = root / 'docs'
course_page = out / 'courses/cv.html'
course_page.write_text(protect_page(course_page.read_text(encoding='utf-8')), encoding='utf-8')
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
progress_css, progress_js = map(asset, ('reading-progress.css', 'reading-progress.js'))
visits_js = asset('visits.js')

def page(name, title, hero, content, kind):
    prefix = '../' if kind == 'post' else './'
    html = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · 舒云</title>
<link rel="stylesheet" href="{prefix}{css}">
<link rel="stylesheet" href="{prefix}{progress_css}">
<script defer src="{prefix}{progress_js}"></script>
<script defer src="{prefix}{js}"></script></head>
<body class="{kind}">
<header><a class="brand" href="{prefix}index.html">舒云</a>
<time id="site-clock" hidden></time>
<nav><a href="{prefix}index.html#posts">文章</a><a href="{prefix}index.html#categories">分类</a><a href="{prefix}about.html">关于</a>
<button id="theme" aria-label="切换明暗主题">☾</button>
<button id="trail-toggle" popovertarget="trail-panel" aria-label="流光设置" title="流光设置">
<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/></svg>
</button></nav></header>
<div id="trail-panel" popover role="dialog" aria-labelledby="trail-heading">
<div class="trail-row"><strong id="trail-heading">流光设置</strong><button popovertarget="trail-panel" aria-label="关闭设置">×</button></div>
<div style="background:linear-gradient(120deg,#101e36,#284366);border-radius:12px;margin:10px 0"><canvas id="trail-sample" width="600" height="148" aria-label="鼠标拖尾样式预览"></canvas></div>
<label class="trail-row">跟随昼夜配色<input type="checkbox" id="trail-auto" checked></label>
<label class="trail-row">星尘粒子<input type="checkbox" id="trail-dust" checked></label>
<label class="trail-row">轨迹颜色<span><output id="trail-hex"></output><input type="color" id="trail-color" aria-label="自选颜色"></span></label>
<label for="trail-width" class="trail-row">粗细<output id="width-value"></output></label>
<input type="range" id="trail-width" min="1" max="10" step="0.2">
<label for="trail-alpha" class="trail-row">透明度<output id="alpha-value"></output></label>
<input type="range" id="trail-alpha" min="0" max="100">
<div class="trail-row"><small id="trail-status" role="status">自动保存在本机浏览器</small><button id="trail-reset">恢复默认</button></div>
</div>
<main><div class="cover"><img src="{prefix}{sky}" alt="">
<canvas aria-hidden="true"></canvas><script defer src="{prefix}{animation}"></script>
<div class="intro">{hero}</div></div>
<div class="board">{content}</div></main>
<footer>© {author} · <a href="https://github.com/{author}">GitHub ↗</a>
<div class="visit-counts" aria-label="访问统计">
<span id="busuanzi_container_site_pv" style="display:none">总访问量 <span id="busuanzi_value_site_pv"></span> 次</span>
<span id="busuanzi_container_site_uv" style="display:none">总访客数 <span id="busuanzi_value_site_uv"></span> 人次</span>
<span id="visits-status" role="status">访问统计加载中…</span>
</div></footer><script defer src="{prefix}{visits_js}"></script></body></html>"""
    target = out / name
    target.parent.mkdir(parents=True, exist_ok=True)
    html = protect_page(html)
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
elective = '专业选修课'
categories = sorted({p[3] for p in posts} | {elective, '保研经验分享'})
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

reading = ''.join(f'<li><a href="{links[slug]}">{title}</a></li>'
                  for _, slug, title, *_ in posts if slug == 'walk')
page('about.html', '关于我', '<h1>关于我</h1>', f"""<article>
<h2>你好，我是 {author}。</h2>
<p>欢迎来到舒云。这里有我整理的课堂笔记，也有写给自己的生活随笔。</p>
<p>这个网站用 Markdown 写作，用 Python 生成网页，再交给 GitHub Pages 发布。</p>
<h2>推荐阅读</h2><ul>{reading}<li><a href="courses.html">计算机视觉</a></li></ul>
<a class="back" href="https://github.com/{author}">我的 GitHub ↗</a></article>""", 'about')

cv = asset('courses/cv.html')
chapters = [
    ('01', '摄影几何与相机模型', '外参把世界坐标转换到相机坐标，透视投影再用深度归一化，最后通过内参得到像素位置。'),
    ('02', '兴趣点检测与描述', 'Harris 用窗口沿不同方向移动时的灰度变化找角点。SIFT 在多个尺度上找关键点，再用局部梯度描述它们。'),
    ('04', '拟合与对齐', '匹配点中混有误匹配时，RANSAC 反复抽样估计模型，按重投影误差筛选内点，再用内点重新拟合。'),
    ('07', 'Canny 边缘检测', '高斯平滑后计算梯度，沿梯度方向做非极大值抑制来细化边缘，再用双阈值和连通性保留可信的弱边缘。'),
    ('09', '特征跟踪与光流', '单个像素的亮度变化不足以确定二维速度。Lucas–Kanade 假设邻域内运动一致，用多个像素联合求解。'),
    ('10', 'R-CNN 目标检测', '从候选框提取特征，判断类别并修正位置。用 IoU 衡量框的重叠程度，再用非极大值抑制去掉重复检测。'),
    ('11', '视频理解与行为识别', '单帧能看到姿态，连续帧才能区分起身和坐下。I3D 把二维卷积核扩展到时间维度，同时学习外观和运动。'),
    ('12', '图像分割', '语义分割给每个像素分类，实例分割还要区分同类个体。U-Net 通过跳跃连接把浅层空间细节传给解码器。'),
    ('13', '视觉语言模型', 'CLIP 将图像和文本映射到同一特征空间。零样本分类时，把类别写成提示语，选出与图像最相似的一项。'),
]
overview = ''.join(
    f'<li><a href="{cv}#ch{number}"><b>{number}</b>{title} ↗</a><p>{summary}</p></li>'
    for number, title, summary in chapters
)
course_version = page('courses.html', '计算机视觉', '<span>专业选修课</span><h1>计算机视觉</h1>', f"""
<div class="course">
<small>COMPUTER VISION</small>
<h2>期末复习指南</h2>
<p>相机如何把三维世界投到平面上？怎样在连续画面里跟踪同一个人？这九章从成像和特征匹配讲起，逐步进入目标检测、视频理解和图文匹配。</p>
<div class="study"><strong>期末复习重点</strong>
<p>按资料中的考试提示，选择与简答约占 70%，大题约占 30%。建议先看第 10–13 章，练习画模型结构、解释各步作用，再回顾前五章的公式和算法流程。</p>
<p>26年试卷整体偏简单，大题主要考点就是R-CNN，U-net，（零样本）CLIP；建议是课前可以看PPT，否则上课跟不上</p>
<a href="{cv}#check">78 条考点清单</a> · <a href="{cv}#quick">考前十分钟速记</a></div>
<h3>章节概览</h3>
<ul class="chapters">{overview}</ul>
<h3>补充知识与练习</h3>
<p><a href="{cv}#extra">滤波与频域</a>　比较平滑与锐化对图像细节的影响，结合图像金字塔理解多尺度处理，再看 JPEG 如何利用频率信息压缩图像。</p>
<p><a href="{cv}#quiz">142 道自测题</a>　先做一组 10 题，核对答案后回到对应章节查漏补缺。</p>
<p><a href="{cv}#big">10 道专项大题与模拟卷</a>　重点练习 R-CNN、U-Net、3D 卷积和 CLIP，按输入、处理流程、输出组织答案。</p>
<div class="actions"><a href="{cv}">进入复习知识库 →</a>
<a href="{asset('courses/cv.zip')}" download="计算机视觉期末复习网页资料包.zip">下载完整资料包 ↓</a></div>
<p>资料包约 1 MB，含离线网页、Markdown 正文、JSON 数据和 13 张示意图。</p>
</div>""", "courses")

chapter_text = ' '.join(f'{title} {summary}' for _, title, summary in chapters)
items.insert(0, f"""<section data-category="{elective}">
<div class="meta">{elective}　/　期末复习指南</div>
<h3><a href="courses.html?v={course_version}">计算机视觉</a></h3>
<p>九章知识点、考试重点与 142 道自测题，附模拟卷和离线资料包。</p>
<template>{escape(chapter_text)}</template></section>""")

experiences = [
    ('2023届 · 计科学长', '知乎', 'https://zhuanlan.zhihu.com/p/2087154080200274712'),
    ('2023届 · 数据学长', '知乎', 'https://zhuanlan.zhihu.com/p/2086209289526560214'),
    ('2023届 · 数据学长', '知乎', 'https://zhuanlan.zhihu.com/p/2087297708558119123'),
    ('2022届 · 数据学长', '个人博客 · 经验帖合集', 'https://aaaaazbx.github.io/categories/Life%20Moments/%E4%BF%9D%E7%A0%94%E7%BB%8F%E9%AA%8C%E8%B4%B4/'),
]
for label, source, url in experiences:
    items.append(f"""<section class="experience" data-category="保研经验分享">
<div class="meta">保研经验分享　/　{escape(source)}</div>
<h3><a href="{escape(url)}" target="_blank" rel="noopener noreferrer">{escape(label)}<span aria-hidden="true"> ↗</span></a></h3>
<template>{escape(label.replace(" · ", ""))} {escape(url)}</template></section>""")

buttons = ''.join(f'<button data-filter="{c}">{c}</button>' for c in categories)
page('index.html', '首页', '<h1>舒云</h1><svg class="cloud-mark" aria-hidden="true" viewBox="0 0 200 22" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M4 14h79m34 0h79" opacity=".65"/><path d="M90 14h15q5 0 5-4a4 4 0 0 0-5-4A7 7 0 0 0 92 9a4 4 0 0 0-4 7q2 2 6 2h20M98 10h4" stroke-width="1.5"/></svg><p><span id="motto">记录学习和成长。</span></p>', f"""
<div id="posts"><h2>文章 <small>{len(items)}</small></h2><input type="search" placeholder="搜索标题或正文" aria-label="搜索文章"></div>
<div id="categories"><button data-filter="" aria-pressed="true">全部</button>{buttons}</div>
{''.join(items)}<p id="empty" role="status" hidden>没有找到相关文章，试试其他关键词。</p>""", 'home')
