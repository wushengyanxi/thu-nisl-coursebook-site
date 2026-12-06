'use strict';

(() => {
  const hero = document.querySelector('.home-hero');
  if (!hero) return;

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionPreference.matches;
  const body = document.body;
  const pendingEntrances = new Set(document.querySelectorAll('[data-enter]'));
  const entering = new Map();
  const entranceTiming = {duration: 560, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards'};
  let introAnimations = [];
  let caret;
  const gallery = document.querySelector('.chapter-gallery');
  const gallerySticky = document.querySelector('.gallery-sticky');
  const galleryStrip = document.querySelector('.gallery-strip');
  const chapters = Array.from(document.querySelectorAll('.gallery-panel'));
  const details = Array.from(document.querySelectorAll('.gallery-detail'));
  const covers = chapters.map(chapter => chapter.querySelector('.gallery-panel-image'));
  const numbers = chapters.map(chapter => chapter.querySelector('.gallery-panel-number'));
  const titles = chapters.map(chapter => chapter.querySelector('.gallery-panel-title'));
  const chapterDuration = 760;
  let activeChapter = 0;
  let chapterAnimation = null;
  let wheelSteps = 0;
  let galleryRange;

  function clamp01(value) {
    return value < 0 ? 0 : value > 1 ? 1 : value;
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function finishIntro() {
    introAnimations.forEach(animation => { animation.onfinish = null; animation.cancel(); });
    introAnimations = [];
    if (caret) { caret.remove(); caret = null; }
  }

  function startIntro() {
    const title = document.querySelector('.home-title-text');
    if (!title || reducedMotion || !title.animate || location.hash || document.visibilityState === 'hidden') return;
    // Reveal a complete, pre-laid-out title. Chinese glyphs keep their original spacing.
    const steps = Array.from(title.textContent.trim()).length;
    const typing = {duration: 720, delay: 320, easing: `steps(${steps}, end)`, fill: 'backwards'};
    caret = document.createElement('span');
    caret.className = 'home-title-caret';
    caret.setAttribute('aria-hidden', 'true');
    title.parentElement.append(caret);
    introAnimations.push(
      title.animate([{clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)'}], typing),
      caret.animate([{transform: 'translateX(0)'}, {transform: `translateX(${title.getBoundingClientRect().width}px)`}], {...typing, fill: 'both'}),
      caret.animate([{opacity: 1, offset: 0}, {opacity: 0, offset: .08}, {opacity: 1, offset: .16},
        {opacity: 0, offset: .24}, {opacity: 1, offset: .26}, {opacity: 1, offset: .9}, {opacity: 0, offset: 1}],
      {duration: 1240, easing: 'steps(1, end)', fill: 'forwards'})
    );
    document.querySelectorAll('[data-intro]').forEach(element => {
      introAnimations.push(element.animate([{opacity: 0, transform: 'translateY(12px)'}, {opacity: 1, transform: 'none'}],
        {...entranceTiming, delay: Number(element.dataset.intro)}));
    });
    introAnimations[introAnimations.length - 1].onfinish = finishIntro;
  }

  function finishEntrance(element) {
    pendingEntrances.delete(element);
    const animation = entering.get(element);
    if (animation) { animation.onfinish = null; animation.cancel(); entering.delete(element); }
    element.dataset.enterState = 'done';
  }

  function showEntrances(root) {
    for (const element of new Set([...pendingEntrances, ...entering.keys()])) {
      if (root.contains(element)) finishEntrance(element);
    }
  }

  function revealEntrances() {
    // Scroll only starts an animation. Its clock, not the scroll position, finishes it.
    // A fast jump past a section marks it read, so returning never adds another wait.
    for (const element of pendingEntrances) {
      const rect = element.getBoundingClientRect();
      if (!reducedMotion && rect.top >= window.innerHeight - 24) continue;
      pendingEntrances.delete(element);
      if (reducedMotion || rect.bottom <= 0 || !element.animate) { finishEntrance(element); continue; }
      element.dataset.enterState = 'playing';
      const animation = element.animate([{opacity: 0, transform: 'translateY(14px)'}, {opacity: 1, transform: 'none'}],
        {...entranceTiming, delay: Number(element.dataset.enter)});
      entering.set(element, animation);
      animation.onfinish = () => finishEntrance(element);
    }
    if (introAnimations.length && window.scrollY > 24) finishIntro();
  }

  function setChapter(index) {
    activeChapter = index;
    chapters.forEach((chapter, current) => {
      chapter.classList.toggle('is-active', current === index);
      chapter.setAttribute('aria-pressed', String(current === index));
      details[current].hidden = current !== index;
      details[current].inert = current !== index;
      details[current].setAttribute('aria-hidden', String(current !== index));
    });
  }

  function finishChapter() {
    const transition = chapterAnimation;
    chapterAnimation = null;
    if (transition) transition.animations.forEach(animation => {
      animation.onfinish = null;
      animation.cancel();
    });
    wheelSteps = 0;
    gallery.classList.toggle('is-animating', false);
    setChapter(activeChapter);
  }

  function animateChapter(index) {
    if (chapterAnimation || index === activeChapter) return;
    showEntrances(gallerySticky);
    if (reducedMotion || !gallery.animate) { setChapter(index); return; }
    const from = activeChapter;
    const before = chapters.map(chapter => chapter.getBoundingClientRect());
    setChapter(index);
    details[from].hidden = false;
    details[index].inert = true;
    const after = chapters.map(chapter => chapter.getBoundingClientRect());
    const transition = {animations: []};
    chapterAnimation = transition;
    gallery.classList.toggle('is-animating', true);
    wheelSteps = 0;
    const timing = {duration: chapterDuration, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both'};
    const play = (element, frames, options = timing) => {
      const animation = element.animate(frames, options);
      transition.animations.push(animation);
      return animation;
    };

    // Lay out the destination once. Playback changes only compositor properties;
    // SVG covers keep a fixed raster size throughout the transition.
    chapters.forEach((chapter, current) => {
      const a = before[current], b = after[current];
      const sx = a.width / b.width, sy = a.height / b.height;
      const x = a.left - b.left, y = a.top - b.top;
      if (Math.abs(x) < .01 && Math.abs(y) < .01 && Math.abs(sx - 1) < .001 && Math.abs(sy - 1) < .001) return;
      play(chapter, [
        {transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})`, opacity: current === from ? 1 : .42},
        {transform: 'translate(0, 0) scale(1, 1)', opacity: current === index ? 1 : .42}
      ]);
      if (current !== from && current !== index) return;
      const coverFrames = [], numberFrames = [], titleFrames = [];
      // Precompute inverse scaling so images and lettering never stretch.
      for (let frame = 0; frame <= 60; frame++) {
        const t = frame / 60, ix = 1 / (sx + (1 - sx) * t), iy = 1 / (sy + (1 - sy) * t);
        coverFrames.push({offset: t, transform: `translateX(-50%) scale(${ix}, ${iy})`});
        numberFrames.push({offset: t, transform: `translate(${17 * (ix - 1)}px, ${18 * (iy - 1)}px) scale(${ix}, ${iy})`});
        const opacity = current === from ? 1 - smoothstep(clamp01(t * 2)) : smoothstep(clamp01(t * 2 - 1));
        titleFrames.push({offset: t, transform: `translate(${27 * (ix - 1)}px, ${25 * (1 - iy)}px) scale(${ix}, ${iy})`, opacity});
      }
      play(covers[current], coverFrames);
      play(numbers[current], numberFrames);
      play(titles[current], titleFrames);
    });
    play(details[from], [{opacity: 1, transform: 'translateY(0)'}, {opacity: 0, transform: reducedMotion ? 'none' : 'translateY(-8px)'}],
      {duration: chapterDuration * .45, easing: 'ease-in-out', fill: 'both'});
    const incoming = play(details[index], [{opacity: 0, transform: reducedMotion ? 'none' : 'translateY(8px)'}, {opacity: 1, transform: 'translateY(0)'}],
      {duration: chapterDuration * .55, delay: chapterDuration * .45, easing: 'ease-in-out', fill: 'both'});
    incoming.onfinish = () => {
      if (chapterAnimation !== transition) return;
      finishChapter();
      requestTick();
    };
  }

  function measureGallery() {
    galleryRange = {
      start: gallery.offsetTop - parseFloat(window.getComputedStyle(gallerySticky).top),
      distance: Math.max(1, gallery.offsetHeight - gallerySticky.offsetHeight)
    };
    galleryStrip.style.setProperty('--gallery-cover-width', `${chapters[activeChapter].offsetWidth}px`);
    galleryStrip.style.setProperty('--gallery-cover-height', `${galleryStrip.offsetHeight}px`);
  }

  function chapterScrollTop(index) {
    const {start, distance} = galleryRange;
    return start + distance * index / (chapters.length - 1);
  }

  function goToChapter(index, animate = true) {
    if (chapterAnimation && animate) return;
    showEntrances(gallerySticky);
    if (!animate || window.innerWidth <= 680) {
      finishChapter();
      setChapter(index);
    } else {
      animateChapter(index);
    }
    if (window.innerWidth > 680) {
      window.scrollTo({top: chapterScrollTop(index), behavior: 'instant'});
    } else {
      const chapter = chapters[index];
      galleryStrip.scrollTo({left: chapter.offsetLeft - (galleryStrip.clientWidth - chapter.clientWidth) / 2,
        behavior: reducedMotion ? 'instant' : 'smooth'});
    }
  }

  chapters.forEach((chapter, index) => chapter.addEventListener('click', () => goToChapter(index)));

  function onGalleryWheel(event) {
    // Preserve browser zoom and horizontal gestures; capture only the pinned gallery.
    if (!gallery || window.innerWidth <= 680 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
      || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const {start, distance} = galleryRange;
    const y = window.scrollY;
    if (y < start - 1 || y > start + distance + 1) {
      wheelSteps = 0;
      return;
    }
    showEntrances(gallerySticky);
    if (chapterAnimation) {
      event.preventDefault();
      wheelSteps = 0;
      return;
    }
    const direction = Math.sign(event.deltaY);
    const next = activeChapter + direction;
    if (next < 0 || next >= chapters.length) {
      wheelSteps = 0;
      const edge = chapterScrollTop(activeChapter);
      if ((edge - y) * direction > 0) window.scrollTo({top: edge, behavior: 'instant'});
      return;
    }
    event.preventDefault();
    if (Math.sign(wheelSteps) !== direction) wheelSteps = 0;
    wheelSteps += direction;
    if (Math.abs(wheelSteps) >= 3) goToChapter(next);
  }

  function followChapterHash() {
    const match = location.hash.match(/^#ch-(0[1-9])$/);
    if (!match) return;
    const index = Number(match[1]) - 1;
    goToChapter(index, false);
  }

  window.addEventListener('hashchange', followChapterHash);
  if (location.hash) requestAnimationFrame(followChapterHash);

  let ticking = false;

  function renderFrame() {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    body.classList.toggle('is-scrolled', scrollY > 16);
    revealEntrances();

    if (gallery && window.innerWidth > 680 && !chapterAnimation) {
      const {start, distance} = galleryRange;
      const progress = clamp01((scrollY - start) / distance);
      // Scrollbar, keyboard and restored positions also resolve to a complete card.
      animateChapter(Math.round(progress * (chapters.length - 1)));
    }
  }

  function requestTick() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(renderFrame);
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('wheel', onGalleryWheel, { passive: false });
  window.addEventListener('resize', () => {
    finishIntro();
    if (gallery) {
      finishChapter();
      measureGallery();
    }
    requestTick();
  }, { passive: true });
  window.addEventListener('focusin', event => {
    if (hero.contains(event.target)) finishIntro();
    for (const element of entering.keys()) if (element.contains(event.target)) finishEntrance(element);
  });
  motionPreference.addEventListener?.('change', event => {
    reducedMotion = event.matches;
    if (reducedMotion) {
      finishIntro();
      showEntrances(body);
      if (gallery) finishChapter();
    }
  });
  if (gallery) {
    gallery.classList.toggle('is-ready', true);
    setChapter(activeChapter);
    measureGallery();
  }
  startIntro();
  renderFrame();
})();
