(() => {
  const status = document.querySelector('#visits-status');
  const visits = document.querySelector('#busuanzi_value_site_pv');
  const visitors = document.querySelector('#busuanzi_value_site_uv');
  if (!status || !visits || !visitors) return;

  const timeout = setTimeout(unavailable, 10000);
  function unavailable() {
    status.textContent = '访问统计暂不可用';
  }

  const observer = new MutationObserver(() => {
    if (visits.textContent.trim() && visitors.textContent.trim()) {
      clearTimeout(timeout);
      status.hidden = true;
      observer.disconnect();
    }
  });
  observer.observe(status.parentElement, {childList: true, subtree: true});

  const script = document.createElement('script');
  script.src = 'https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js';
  script.async = true;
  script.onerror = () => {
    clearTimeout(timeout);
    unavailable();
  };
  document.head.append(script);
})();
