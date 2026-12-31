const contents = document.querySelector("aside details");
if (contents && matchMedia("(max-width:800px)").matches) contents.open = false;
const theme = document.querySelector('#theme');
function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  theme.textContent = dark ? '☀' : '☾';
}
setTheme(localStorage.getItem('theme') === 'dark');
theme.onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  setTheme(dark);
  localStorage.setItem('theme', dark ? 'dark' : 'light');
};
const search = document.querySelector('#posts input');
if (search) {
  const buttons = document.querySelectorAll('[data-filter]');
  const posts = document.querySelectorAll('[data-category]');
  function filter() {
    const category = document.querySelector('[aria-pressed=true]').dataset.filter;
    const query = search.value.trim().toLowerCase();
    for (const post of posts) {
      const content = post.textContent + post.querySelector('template').content.textContent;
      post.hidden = (category && post.dataset.category !== category) || !content.toLowerCase().includes(query);
    }
    document.querySelector('#empty').hidden = [...posts].some(post => !post.hidden);
  }
  search.oninput = filter;
  for (const button of buttons) {
    button.onclick = () => {
      for (const item of buttons) item.setAttribute('aria-pressed', item === button);
      filter();
    };
  }
}

if (contents) {
  const links = [...contents.querySelectorAll('a[href^="#"]')];
  const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  let active;
  function highlight() {
    const index = headings.findLastIndex(h => h && h.getBoundingClientRect().top <= 100);
    const next = links[Math.max(0, index)];
    if (!next || next === active) return;
    active?.removeAttribute('aria-current');
    active = next;
    active.setAttribute('aria-current', 'location');
    const aside = contents.parentElement;
    if (aside.scrollHeight > aside.clientHeight) {
      aside.scrollTop += active.getBoundingClientRect().top - aside.getBoundingClientRect().top - aside.clientHeight / 2;
    }
  }
  window.addEventListener('scroll', highlight, {passive:true});
  window.addEventListener('resize', highlight);
  highlight();
}
