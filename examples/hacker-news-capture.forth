browser.launch
"about:blank" page.goto
drop
"examples/artifacts/star-wars-dom-intro.mp4" capture.start-screencast
"document.head.innerHTML='<style>html,body{margin:0;height:100%;overflow:hidden;background:radial-gradient(circle at center,#111 0%,#000 60%);font-family:Arial,sans-serif}body{display:flex;align-items:center;justify-content:center;perspective:520px}.stars{position:fixed;inset:0;background-image:radial-gradient(#fff 0.8px,transparent 1px);background-size:24px 24px;opacity:.35}.intro{position:absolute;top:12%;font-size:18px;letter-spacing:.32em;color:#4bd5ee;text-transform:uppercase;opacity:0;animation:fade 3s linear forwards}.crawl{position:absolute;bottom:-70%;width:72%;max-width:760px;color:#f6d33b;font-weight:700;font-size:38px;line-height:1.28;text-align:justify;transform-origin:50% 100%;animation:crawl 3s linear forwards;text-shadow:0 0 10px rgba(246,211,59,.18)}.title{display:block;text-align:center;font-size:68px;line-height:1;margin-bottom:22px}p{margin:0 0 22px}@keyframes fade{0%{opacity:0}10%{opacity:1}30%{opacity:1}55%{opacity:0}100%{opacity:0}}@keyframes crawl{0%{transform:rotateX(24deg) translateY(44%) translateZ(0) scale(1.06)}100%{transform:rotateX(24deg) translateY(-168%) translateZ(-280px) scale(.38)}} </style>';document.body.innerHTML='<div class=\"stars\"></div><div class=\"intro\">A long time ago in a browser far, far away....</div><div class=\"crawl\"><span class=\"title\">CDP FORTH</span><p>Episode IV</p><p>A NEW STACK</p><p>Hello from CDP Forth. This intro is made entirely with DOM nodes, CSS, and browser-driven screen capture.</p><p>The crawl scrolls because the page itself is animated, while the recorder simply watches the browser paint each frame.</p></div>';'star-wars-ready'" js.eval
drop
3200 page.wait
"examples/artifacts/star-wars-dom-intro.png" capture.screenshot
capture.stop-screencast
browser.close
