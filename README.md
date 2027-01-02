# web

一个用于分享学习经验和个人经历的网站

希望能帮助到大家

### 浏览器与发布安全

构建时由 `security.py` 为页面添加 CSP 和 Referrer Policy。脚本仅允许站内文件及构建时计算出的内联脚本哈希，连接仅允许本站与 GitHub API。页面禁用插件、内嵌框架、内联事件处理和 base 标签。修改知识库 HTML 后运行 `python build.py` 会更新许可。

现有课程排版和动画依赖内联样式，因此样式策略保留 `'unsafe-inline'`。远程图片、额外 API 和 Waline CDN 当前不在许可中，接入时需要在 `security.py` 中核对并添加具体来源。

GitHub Pages 使用页面内的 CSP meta 标签。阻止其他网站嵌入本站所需的 `frame-ancestors` 和其他 HTTP 安全响应头需要由支持自定义响应头的托管或代理设置。

Actions 已固定到官方仓库的具体提交，checkout 完成后不保留 Git 凭据。升级时需核对新的提交版本。
