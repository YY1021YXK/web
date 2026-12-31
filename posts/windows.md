title: Python 明明装好了，为什么找不到 build.py？
date: 2026-12-31
category: 学习笔记
summary: 在 Windows 上运行博客脚本时，我同时遇到了文件名拼错和目录不对两个问题。

## 先读报错里的路径

那次我先运行了 `pip install markdown`。终端告诉我 `Requirement already satisfied`，接着运行脚本，却又出现了 `No such file or directory`。

我把当时的命令重新看了一遍：

```text
python bulid.py
```

单词中间的 i 和 l 写反了。更容易忽略的是，报错里还写着 Python 去哪里找了这个文件。它去的是我的用户目录，项目却在另一个文件夹里。就算把字母换回来，路径依然不对。

## 最省事的打开方法

如果是从 GitHub 下载的 ZIP，先解压。一直点进文件夹，直到能在同一个窗口里看到 `build.py`、`posts` 和 `docs`。然后点资源管理器顶部的地址栏，输入 `cmd`，按回车。

在弹出的窗口里逐行运行：

```bat
dir build.py
python -m pip install Markdown==3.8.2
python build.py
start docs\index.html
```

第一行就能确认有没有走对目录。第二行用运行脚本的那个 Python 安装依赖，版本和博客的自动构建保持一致。最后一行打开本地首页，可以点进文章核对标题和正文。

## 怎么判断下一步

- 看到 `can't open file`，先对照文件名和所在目录。
- 看到 `No module named 'markdown'`，检查运行脚本的 Python 是否安装了 Markdown。
- 本地页面变了，线上没变，看看改过的源文件有没有提交到 main。

现在日常写文章已经用不上这几条命令了。想改首页布局、先在自己的电脑上看看效果时，它们仍然很方便。
