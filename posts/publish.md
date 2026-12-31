title: 五个绿色对勾，为什么文章还是旧的？
date: 2026-12-31
category: 项目
summary: GitHub Pages 连续部署成功，改过的文章却没出现。最后在文件路径里找到了两层重复的目录。

## 先看绿色对勾旁边的字

那天我改了文章的摘要和正文，打开 Actions，前后五次运行都是绿色。再点开博客，文章还是老样子。

回头看截图，最有用的线索就在对勾旁边。五行写的都是 `pages build and deployment`，左侧也只有这一个名字。我刚加的工作流叫 `Publish blog`，它一次都没出现过。

## 第一次发布和第一次自动构建

刚搭博客时，我在 Settings → Pages 里选了 main 分支和 /docs 目录。这个办法很快就让我看到了自己的网页。问题是，后来我只改了 `posts/walk.md`，发布目录里的网页还停在上一次生成的版本。

要让 GitHub 帮我运行 Python，我把 Pages 的 Source 切换到 GitHub Actions，又加了一份工作流。检查仓库时才发现它被放在了这里：

```text
.github/workflows/.github/workflows/pages.yml
```

路径从头读到尾，竟然有两遍相同的目录。把文件移到 [.github/workflows/pages.yml](https://github.com/YY1021YXK/web/blob/main/.github/workflows/pages.yml) 后，左侧终于出现了 Publish blog。

## 这一次，两个步骤都跑完了

[第一次成功的运行记录](https://github.com/YY1021YXK/web/actions/runs/52896345303)里有两项任务。

1. **build** 安装 Markdown，清理临时构建目录里旧的文章网页，再执行 `python build.py`。这样删掉的文章也不会留在发布包里。
2. **deploy** 把刚生成的 docs 目录发布到 GitHub Pages。

这里还有个容易误会的地方。构建发生在 GitHub 的临时机器里，生成的网页直接拿去发布，仓库里的 HTML 文件不会随之改写。

## 下次我会这样查

先在 [Actions](https://github.com/YY1021YXK/web/actions/workflows/pages.yml) 找到对应提交，核对工作流名字。再分别看 build 和 deploy，哪一步出现红叉就展开哪一步的日志。如果两步都成功，首页也变了，只有文章里没变，那就轮到[检查浏览器缓存](cache.html)了。
