(() => {
  const directions = {'←':'left','→':'right','↗':'up-right','↙':'down-left','›':'right','↑':'up','↓':'down','➜':'right','➞':'right','↻':'loop'};
  const pattern = /[←→↗↙›↑↓➜➞↻]/g;
  const excluded = 'script,style,textarea,input,select,option,svg,math,code,pre,kbd,[contenteditable],.sr-only,.site-arrow,.site-arrow-loop';
  function arrow(direction) {
    const img = document.createElement('img');
    img.src = 'icons/site-arrow.png';
    img.className = 'site-arrow site-arrow-' + direction;
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    return img;
  }
  function replace(node) {
    if (!node.parentElement || node.parentElement.closest(excluded)) return;
    const value = node.nodeValue;
    pattern.lastIndex = 0;
    if (!pattern.test(value)) return;
    pattern.lastIndex = 0;
    const fragment = document.createDocumentFragment();
    let previous = 0;
    for (const match of value.matchAll(pattern)) {
      fragment.append(value.slice(previous, match.index));
      const direction = directions[match[0]];
      if (direction === 'loop') {
        const loop = document.createElement('span');
        loop.className = 'site-arrow-loop';
        loop.setAttribute('aria-hidden', 'true');
        loop.append(arrow('right'), arrow('left'));
        fragment.append(loop);
      } else fragment.append(arrow(direction));
      previous = match.index + match[0].length;
    }
    fragment.append(value.slice(previous));
    node.replaceWith(fragment);
  }
  function scan(root) {
    if (root.nodeType === Node.TEXT_NODE) return replace(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(replace);
  }
  scan(document.body);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') replace(record.target);
      else record.addedNodes.forEach(scan);
    }
  }).observe(document.body, {childList:true, subtree:true, characterData:true});
})();
