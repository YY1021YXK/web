const panel = document.querySelector('#comments');
const {server, post} = panel.dataset;
const fallback = document.querySelector('#github-comments');

async function startComments() {
  if (server) {
    fallback.hidden = true;
    const cdn = 'https://cdn.jsdelivr.net/npm/@waline/client@3.18.0/dist/waline';
    try {
      const style = document.createElement('link');
      style.rel = 'stylesheet';
      style.href = cdn + '.css';
      document.head.append(style);
      const {init} = await import(cdn + '.js');
      init({el:'#waline', serverURL:server, path:location.pathname, dark:'html.dark',
            lang:'zh-CN', meta:['nick','mail','link'], login:'enable', commentSorting:'latest'});
      panel.querySelector('h2').hidden = true;
      return;
    } catch {
      document.querySelector('#waline').textContent = '评论组件加载失败，可改用 GitHub 留言。';
      fallback.hidden = false;
    }
  }
  githubComments();
}

function githubComments() {
  const repo = 'YY1021YXK/web';
  const issues = 'https://github.com/' + repo + '/issues';
  const api = 'https://api.github.com/repos/' + repo;
  const title = '[舒云] posts/' + post + '.html';
  const form = panel.querySelector('form');
  const field = form.querySelector('textarea');
  const messages = panel.querySelector('#messages');
  const thread = panel.querySelector('.thread');
  const buttons = panel.querySelectorAll('[data-order]');
  let discussion;
  let entries = [];
  let order = 'first';

  function update() {
    panel.querySelector('#count').textContent = Array.from(field.value).length + ' 字';
    form.querySelector('button').disabled = !field.value.trim();
  }
  field.oninput = update;
  update();
  form.onsubmit = event => {
    event.preventDefault();
    const body = field.value.trim();
    if (!body) return;
    if (discussion) {
      const manual = () => {
        field.select();
        panel.querySelector('.hint').textContent = '请手动复制留言，再到 GitHub 粘贴并提交。';
      };
      if (navigator.clipboard) navigator.clipboard.writeText(body).catch(manual);
      else manual();
      window.open(discussion.html_url + '#new_comment_field', '_blank', 'noopener');
    } else {
      const params = new URLSearchParams({title, body});
      window.open(issues + '/new?' + params, '_blank', 'noopener');
    }
  };

  function render() {
    messages.replaceChildren();
    if (!entries.length) messages.textContent = '还没有评论，欢迎写下第一条。';
    const time = entry => Date.parse(entry.created_at);
    const heat = entry => entry.reactions?.total_count || 0;
    entries.sort((a,b) => order === 'hot' ? heat(b)-heat(a) :
      order === 'first' ? time(a)-time(b) : time(b)-time(a));
    for (const entry of entries) {
      const item = document.createElement('div');
      item.className = 'message';
      const link = document.createElement('a');
      link.href = entry.html_url;
      link.textContent = (entry.user?.login || '已注销') + ' · ' +
        new Date(time(entry)).toLocaleDateString('zh-CN') + ' · ' + heat(entry) + ' 个回应';
      const body = document.createElement('p');
      body.textContent = entry.body;
      item.append(link, body);
      messages.append(item);
    }
  }

  async function read(path) {
    const response = await fetch(api + path, {cache:'no-cache'});
    if (!response.ok) throw Error(response.status);
    return response.json();
  }
  async function load() {
    try {
      const found = [];
      for (let page = 1; ; page++) {
        const batch = await read('/issues?state=all&per_page=100&page=' + page);
        found.push(...batch.filter(i => !i.pull_request && i.title === title));
        if (batch.length < 100) break;
      }
      discussion = found.find(i => i.state === 'open' && !i.locked);
      if (discussion) {
        thread.href = discussion.html_url;
        form.querySelector('button').textContent = '复制并前往讨论 ↗';
        panel.querySelector('.hint').textContent = '在 GitHub 讨论框粘贴并确认发布。留言将公开显示。';
      }
      const all = [...found];
      for (const issue of found) {
        for (let page = 1; page <= Math.ceil(issue.comments / 100); page++) {
          all.push(...await read('/issues/' + issue.number + '/comments?per_page=100&page=' + page));
        }
      }
      entries = all;
      render();
      for (const button of buttons) button.onclick = () => {
        order = button.dataset.order;
        buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
        render();
      };
    } catch {
      messages.textContent = '暂时无法读取评论，请在 GitHub 查看讨论。';
    }
  }
  load();
}

// Avoid fetching third-party content until readers approach the comments.
const observer = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    observer.disconnect();
    startComments();
  }
}, {rootMargin:'500px'});
observer.observe(panel);
