'use strict';
(() => {
  const selectors = '#dh-explanation-content, #dsa-explanation-content, #ecc-e, #hash-explanation, #threat-explanation';
  document.querySelectorAll(selectors).forEach((list) => {
    const format = () => {
      const terms = [...list.children].filter((element) => element.tagName === 'DT');
      terms.forEach((term) => {
        const description = term.nextElementSibling;
        if (!description || description.tagName !== 'DD') return;
        const item = document.createElement('div');
        item.className = 'step-explanation-item';
        term.before(item);
        item.append(term, description);
      });
    };
    new MutationObserver(format).observe(list, { childList: true });
    format();
  });
})();
