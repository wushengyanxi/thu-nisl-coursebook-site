'use strict';

(() => {
  document.documentElement.classList.add('book-js');
  const sidebar = document.querySelector('.book-sidebar');
  if (!sidebar) return;

  const button = sidebar.querySelector('.book-sidebar-toggle');
  const mobile = window.matchMedia('(max-width: 1199px)');
  const close = () => {
    sidebar.classList.remove('is-open');
    button.setAttribute('aria-expanded', 'false');
  };

  button.addEventListener('click', () => {
    const open = sidebar.classList.toggle('is-open');
    button.setAttribute('aria-expanded', String(open));
    if (open && mobile.matches) {
      const activeLink = sidebar.querySelector('a.is-current-parent')
        || sidebar.querySelector('a[aria-current="location"]')
        || sidebar.querySelector('a[aria-current="page"]');
      if (activeLink) {
        const top = activeLink.getBoundingClientRect().top - sidebar.getBoundingClientRect().top;
        sidebar.scrollTop += top - button.offsetHeight - 12;
      }
    }
  });
  sidebar.querySelectorAll('nav a').forEach((link) => {
    link.addEventListener('click', () => {
      if (mobile.matches) close();
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobile.matches && sidebar.classList.contains('is-open')) {
      close();
      button.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (mobile.matches && !sidebar.contains(event.target)) close();
  });

  const links = [...sidebar.querySelectorAll('.book-chapter-sections a')];
  if (!links.length) return;
  const sections = links.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  let scheduled = false;
  let currentIndex = -1;

  const keepVisible = (link) => {
    if (mobile.matches && !sidebar.classList.contains('is-open')) return;
    const frame = sidebar.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    const top = frame.top + (mobile.matches ? button.offsetHeight + 12 : 12);
    if (item.top < top) sidebar.scrollTop -= top - item.top;
    else if (item.bottom > frame.bottom - 12) sidebar.scrollTop += item.bottom - frame.bottom + 12;
  };

  const updateCurrentSection = () => {
    scheduled = false;
    if (mobile.matches && sidebar.classList.contains('is-open')) return;
    const readingLine = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
      + parseFloat(getComputedStyle(sections.find(Boolean)).scrollMarginTop) + 1;
    let current = 0;
    sections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= readingLine) current = index;
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
      current = sections.length - 1;
    }
    if (current === currentIndex) return;
    currentIndex = current;
    const parentLink = links[current].closest('.book-chapter-subsections')?.previousElementSibling;
    links.forEach((link, index) => {
      link.classList.toggle('is-current-parent', link === parentLink);
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    keepVisible(links[current]);
  };
  window.addEventListener('scroll', () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateCurrentSection);
    }
  }, { passive: true });
  window.addEventListener('resize', updateCurrentSection);
  window.addEventListener('hashchange', updateCurrentSection);
  updateCurrentSection();
})();

// A quiet particle cloud for unpublished chapters; the heading stays ordinary HTML.
(() => {
  const canvas = document.querySelector('.book-particles');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const points = Array.from({ length: 640 }, () => {
    const longitude = Math.random() * Math.PI * 2;
    const latitude = Math.acos(2 * Math.random() - 1);
    const radius = Math.cbrt(Math.random());
    return {
      x: radius * Math.sin(latitude) * Math.cos(longitude),
      y: radius * Math.cos(latitude),
      z: radius * Math.sin(latitude) * Math.sin(longitude),
      size: .55 + Math.random() * .85
    };
  });
  const edges = [];
  points.forEach((point, index) => {
    if (index % 12) return;
    let nearest = -1;
    let distance = .22;
    points.forEach((other, next) => {
      const gap = Math.hypot(point.x - other.x, point.y - other.y, point.z - other.z);
      if (next !== index && gap < distance) {
        distance = gap;
        nearest = next;
      }
    });
    if (nearest >= 0) edges.push([index, nearest]);
  });
  const crystals = [
    { x: -.42, y: -.38, z: .1, size: .17 },
    { x: .4, y: -.12, z: -.2, size: .22 },
    { x: -.18, y: .4, z: .35, size: .19 },
    { x: .28, y: .45, z: -.5, size: .12 }
  ];
  const vertices = [[0, -1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1, 0]];
  const crystalEdges = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4], [4, 1], [5, 1], [5, 2], [5, 3], [5, 4]];
  let width = 420;
  let height = 360;
  let elapsed = 0;
  let lastTime = 0;
  let frame = 0;
  let visible = true;

  function draw() {
    context.clearRect(0, 0, width, height);
    const angle = elapsed * .11;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const scale = Math.min(width, height) * .43;
    const project = (point) => {
      const x = point.x * cosine + point.z * sine;
      const z = point.z * cosine - point.x * sine;
      const perspective = 3.6 / (3.6 + z);
      return { x: width / 2 + x * scale * perspective, y: height / 2 + point.y * scale * perspective, depth: (1 - z) / 2 };
    };
    const projected = points.map(project);
    context.lineWidth = .6;
    context.strokeStyle = 'rgba(83, 125, 166, .14)';
    context.beginPath();
    edges.forEach(([from, to]) => {
      context.moveTo(projected[from].x, projected[from].y);
      context.lineTo(projected[to].x, projected[to].y);
    });
    context.stroke();
    projected.forEach((point, index) => {
      context.fillStyle = `rgba(67, 113, 160, ${.16 + point.depth * .5})`;
      context.beginPath();
      context.arc(point.x, point.y, points[index].size * (.7 + point.depth * .5), 0, Math.PI * 2);
      context.fill();
    });
    crystals.forEach((crystal, index) => {
      const turn = elapsed * .22 + index;
      const corners = vertices.map(([x, y, z]) => project({
        x: crystal.x + (x * Math.cos(turn) - z * Math.sin(turn)) * crystal.size,
        y: crystal.y + y * crystal.size,
        z: crystal.z + (z * Math.cos(turn) + x * Math.sin(turn)) * crystal.size
      }));
      context.strokeStyle = 'rgba(67, 113, 160, .32)';
      context.beginPath();
      crystalEdges.forEach(([from, to]) => {
        context.moveTo(corners[from].x, corners[from].y);
        context.lineTo(corners[to].x, corners[to].y);
      });
      context.stroke();
    });
  }

  function animate(time) {
    if (lastTime) elapsed += Math.min(time - lastTime, 50) / 1000;
    lastTime = time;
    draw();
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    lastTime = 0;
    draw();
    if (visible && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(animate);
  }
  new ResizeObserver(() => {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    sync();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  reducedMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
})();
