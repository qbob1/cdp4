browser.launch
"https://news.ycombinator.com/newest" page.goto
drop
"Array.from(document.querySelectorAll('.athing .titleline > a')).slice(0, 10).map((link, index) => ({ rank: index + 1, title: link.textContent?.trim() ?? '', url: link.href }))" js.eval
browser.close
