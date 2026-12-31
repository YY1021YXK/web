title: 从一篇 Markdown 到个人博客
date: 2026-12-20
category: 项目
summary: 记录这个博客如何把一份文本变成网页。

## 写下第一篇文章

文章开头写标题、日期、分类和简介。正文用 Markdown 排版，两个井号可以标记小标题。

## 生成网页

在项目目录运行下面的命令，首页和文章页就会一起更新。

```sh
python build.py
```

## 本地预览

打开 docs 目录下的 index.html，试试按分类筛选文章。
