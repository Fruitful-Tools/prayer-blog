const address = document.querySelector('#rss-url');
const copy = document.querySelector('#rss-copy');
const status = document.querySelector('#rss-copy-status');

if (navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      status.textContent = '已複製訂閱網址。';
    } catch {
      address.focus();
      address.select();
      status.textContent = '請手動複製訂閱網址。';
    }
  });
}
