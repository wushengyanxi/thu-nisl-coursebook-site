'use strict';

document.querySelectorAll('dialog[data-sandbox-demo]').forEach((dialog) => {
  const topic = dialog.dataset.sandboxDemo;
  const lessonData = dialog.querySelector('[data-sb-lessons]');
  if (!lessonData) return;
  const lessons = JSON.parse(lessonData.textContent);
  const $ = (selector) => dialog.querySelector(selector);
  const setText = (selector, value) => {
    const node = $(selector);
    if (node.textContent !== value) node.textContent = value;
  };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const clock = (value) => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(Math.floor(value % 60)).padStart(2, '0');
  let index = 0;
  let time = 0;
  let playing = false;
  let frame = null;
  let stamp = null;
  let trigger = null;
  let scrubbing = false;
  let resumeAfterScrub = false;

  const lesson = () => lessons[topic];
  const steps = () => lesson().steps;
  const total = () => steps().reduce((sum, step) => sum + step.duration, 0);
  const elapsed = () => steps().slice(0, index).reduce((sum, step) => sum + step.duration, time);
  const reached = (value, fraction) => {
    const [step, progress = 0] = value.split(':').map(Number);
    return index > step || (index === step && fraction >= progress);
  };

  function render() {
    const step = steps()[index];
    const fraction = clamp(time / step.duration);
    setText('[data-sb-counter]', '步骤 ' + String(index + 1).padStart(2, '0') + ' / ' + String(steps().length).padStart(2, '0'));
    setText('[data-sb-title]', step.title);
    setText('[data-sb-description]', step.description);
    setText('[data-sb-caption]', fraction >= .78 ? step.result : step.caption);
    $('[data-sb-time]').textContent = clock(elapsed());
    $('[data-sb-scrubber]').value = String(Math.round(elapsed() / total() * 1000));
    $('[data-sb-prev]').disabled = index === 0;
    $('[data-sb-next]').disabled = index === steps().length - 1;
    const atEnd = time >= step.duration;
    $('[data-sb-pause]').disabled = atEnd && (index === steps().length - 1 || $('[data-sb-mode]').value === 'manual');
    $('[data-sb-pause]').textContent = playing ? '暂停' : atEnd ? (index === steps().length - 1 ? '已结束' : '本段结束') : time > 0 ? '继续' : '播放本段';
    $('[data-sb-steps]').querySelectorAll('button').forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      button.classList.toggle('is-complete', i < index);
    });
    const scene = $('[data-sb-scene]');
    scene.querySelectorAll('[data-sb-show], [data-sb-hide]').forEach((node) => {
      const shown = !node.dataset.sbShow || reached(node.dataset.sbShow, fraction);
      const hidden = node.dataset.sbHide && reached(node.dataset.sbHide, fraction);
      node.style.display = shown && !hidden ? '' : 'none';
    });
    scene.querySelectorAll('[data-sb-focus]').forEach((node) => node.classList.toggle('sb-active', node.dataset.sbFocus === step.focus));
    const flow = scene.querySelector('[data-sb-flow]');
    const traveler = scene.querySelector('[data-sb-traveler]');
    const route = step.route && scene.querySelector('[data-sb-route="' + step.route + '"]');
    scene.querySelectorAll('[data-sb-route]').forEach((path) => { path.style.display = path === route ? '' : 'none'; });
    setText('[data-sb-packet-label]', step.packet || '');
    if (flow && traveler) {
      flow.style.display = traveler.style.display = route && fraction >= .12 ? '' : 'none';
      if (route) {
        const progress = clamp((fraction - .12) / .58);
        const eased = progress * progress * (3 - 2 * progress);
        const length = route.getTotalLength();
        flow.setAttribute('d', route.getAttribute('d'));
        flow.style.strokeDasharray = String(length);
        flow.style.strokeDashoffset = String(length * (1 - eased));
        flow.style.stroke = step.tone === 'blocked' ? '#c45c51' : step.tone === 'allowed' ? '#29845b' : '#167abd';
        flow.setAttribute('marker-end', progress >= 1 && step.tone !== 'blocked' ? 'url(#' + flow.dataset.sbArrow + ')' : '');
        const point = route.getPointAtLength(length * eased);
        traveler.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
        traveler.style.display = fraction >= .75 ? 'none' : '';
        traveler.querySelector('circle').style.fill = flow.style.stroke;
      }
    }
  }

  function stop() {
    playing = false;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    stamp = null;
  }

  function tick(now) {
    if (!playing || !dialog.open) return;
    if (stamp !== null) time += Math.min(.1, (now - stamp) / 1000) * Number($('[data-sb-speed]').value);
    stamp = now;
    if (time >= steps()[index].duration) {
      if ($('[data-sb-mode]').value === 'manual' || index === steps().length - 1) {
        time = steps()[index].duration;
        stop();
      } else {
        time -= steps()[index].duration;
        index += 1;
      }
    }
    render();
    if (playing) frame = requestAnimationFrame(tick);
  }

  function play() {
    if (playing) return;
    if (reducedMotion.matches) {
      time = steps()[index].duration;
      render();
      return;
    }
    playing = true;
    stamp = null;
    render();
    frame = requestAnimationFrame(tick);
  }

  function jump(nextIndex, resume = true) {
    stop();
    index = Math.max(0, Math.min(steps().length - 1, nextIndex));
    time = 0;
    $('.sb-body').scrollTop = 0;
    render();
    if (resume) play();
  }

  function initialize() {
    stop();
    $('[data-sb-premise]').textContent = lesson().premise;
    $('[data-sb-note]').textContent = lesson().note;
    $('[data-sb-sources]').replaceChildren();
    lesson().sources.forEach(([label, href], i) => {
      const link = document.createElement('a');
      link.textContent = label;
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      if (i) $('[data-sb-sources]').append('；');
      $('[data-sb-sources]').append(link);
    });
    $('[data-sb-scene]').replaceChildren($('template[data-sb-diagram="' + topic + '"]').content.cloneNode(true));
    $('[data-sb-total]').textContent = clock(total());
    $('[data-sb-steps]').replaceChildren();
    steps().forEach((step, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      const number = document.createElement('span');
      number.textContent = String(i + 1).padStart(2, '0');
      button.append(number, step.label);
      button.setAttribute('aria-label', '第 ' + (i + 1) + ' 段：' + step.title);
      button.addEventListener('click', () => jump(i));
      $('[data-sb-steps]').append(button);
    });
    $('.sb-body').scrollTop = 0;
    jump(0, false);
  }

  initialize();
  document.querySelectorAll('[data-sandbox-open="' + topic + '"]').forEach((button) => button.addEventListener('click', () => {
    trigger = button;
    jump(0, false);
    dialog.showModal();
    document.body.classList.add('sandbox-demo-open');
  }));
  $('[data-sb-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    stop();
    scrubbing = false;
    resumeAfterScrub = false;
    document.body.classList.remove('sandbox-demo-open');
    if (trigger) trigger.focus();
  });
  $('[data-sb-restart]').addEventListener('click', () => jump(0));
  $('[data-sb-pause]').addEventListener('click', () => { if (playing) { stop(); render(); } else play(); });
  $('[data-sb-prev]').addEventListener('click', () => jump(index - 1));
  $('[data-sb-next]').addEventListener('click', () => jump(index + 1));
  $('[data-sb-mode]').addEventListener('change', render);
  $('.sb-details').addEventListener('toggle', (event) => { if (event.target.open) { stop(); render(); } });
  $('[data-sb-scrubber]').addEventListener('input', (event) => {
    if (!scrubbing) { resumeAfterScrub = playing; scrubbing = true; }
    stop();
    let nextTime = Number(event.target.value) / 1000 * total();
    index = 0;
    while (index < steps().length - 1 && nextTime >= steps()[index].duration) {
      nextTime -= steps()[index].duration;
      index += 1;
    }
    time = nextTime;
    render();
  });
  $('[data-sb-scrubber]').addEventListener('change', () => {
    scrubbing = false;
    if (resumeAfterScrub && elapsed() < total()) play();
    resumeAfterScrub = false;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && dialog.open) { stop(); render(); } });
});
