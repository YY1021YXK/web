(() => {
  const status = document.querySelector('#visits-status');
  const visits = document.querySelector('#busuanzi_value_site_pv');
  const visitors = document.querySelector('#busuanzi_value_site_uv');
  if (!status || !visits || !visitors) return;

  // Busuanzi identifies the site from the browser's Referer header.
  const callback = 'ShuyunVisits_' + Date.now();
  const request = document.createElement('script');
  const endpoint = new URL('https://busuanzi.ibruce.info/busuanzi');
  endpoint.searchParams.set('jsonpCallback', callback);
  request.src = endpoint.href;
  request.async = true;
  request.referrerPolicy = 'strict-origin-when-cross-origin';

  function cleanup() {
    clearTimeout(timeout);
    request.remove();
    delete window[callback];
  }

  function fail(message) {
    cleanup();
    status.textContent = message;
  }

  window[callback] = data => {
    if (!data || !Number.isSafeInteger(data.site_pv) || data.site_pv < 0 ||
        !Number.isSafeInteger(data.site_uv) || data.site_uv < 0) {
      fail('访问统计返回异常');
      return;
    }
    visits.textContent = data.site_pv.toLocaleString('zh-CN');
    visitors.textContent = data.site_uv.toLocaleString('zh-CN');
    document.querySelector('#busuanzi_container_site_pv').style.display = 'inline';
    document.querySelector('#busuanzi_container_site_uv').style.display = 'inline';
    status.hidden = true;
    cleanup();
  };

  const timeout = setTimeout(() => fail('统计服务响应超时'), 15000);
  request.onerror = () => fail('暂时无法连接统计服务');
  document.head.append(request);
})();
