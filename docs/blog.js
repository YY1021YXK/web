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
const search = document.querySelector('input');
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
