const form = document.querySelector('#prayer-search');
const input = document.querySelector('#search-text');
const status = document.querySelector('#search-status');
const list = document.querySelector('#search-results');

let searchIndex;
let requestNumber = 0;

function showResult(result) {
  const url = new URL(result.url, location.origin);
  if (url.origin !== location.origin || !url.pathname.startsWith('/prayer/'))
    return;
  const row = document.createElement('li');
  const title = document.createElement('a');
  title.href = url.pathname;
  title.textContent = result.meta.title;
  const text = document.createElement('p');
  // Pagefind escapes document text and emits only marks for search matches.
  text.innerHTML = result.excerpt;
  row.append(title, text);
  list.append(row);
}

form.hidden = false;
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = input.value.trim();
  const current = ++requestNumber;
  list.replaceChildren();
  if (!query) {
    status.textContent = '請輸入搜尋文字。';
    return;
  }
  status.textContent = '搜尋中…';
  try {
    searchIndex ??= import('/pagefind/pagefind.js').then(async (pagefind) => {
      await pagefind.init();
      return pagefind;
    });
    const pagefind = await searchIndex;
    const search = await pagefind.search(query);
    const results = await Promise.all(
      search.results.slice(0, 30).map((result) => result.data()),
    );
    if (current !== requestNumber) return;
    for (const result of results) showResult(result);
    status.textContent = results.length
      ? `找到 ${search.results.length} 篇禱告${search.results.length > results.length ? '，顯示前 30 篇' : ''}。`
      : '找不到符合的禱告。';
  } catch {
    searchIndex = undefined;
    if (current === requestNumber)
      status.textContent = '無法載入搜尋資料。請重新連線再試。';
  }
});
