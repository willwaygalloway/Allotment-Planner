/* Apply the chosen look (Settings › Colours and style) before the page is drawn. Kept as a file, not
   inline in index.html, so the site's content security policy can allow scripts from this address only. */
try{ var l = localStorage.getItem("allotment-simple:look"); if(l && l !== "bench") document.documentElement.dataset.look = l; }catch(e){}
/* and the text size (Settings › Text size) */
try{ var t = localStorage.getItem("allotment-simple:text"); if(t) document.documentElement.dataset.text = t; }catch(e){}
