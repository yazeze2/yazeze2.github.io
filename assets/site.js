'use strict';
(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navigation');
  const setMenu = open => {
    nav.classList.toggle('visible', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => {
    const open = !nav.classList.contains('visible');
    setMenu(open);
    if (open) nav.querySelector('a').focus({preventScroll:true});
  });
  window.matchMedia('(max-width:760px)').addEventListener('change', () => setMenu(false));
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('visible')) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (nav.classList.contains('visible') && !e.target.closest('header')) setMenu(false);
  });
  if (document.body.classList.contains('home')) {
    const links = [...nav.querySelectorAll('a')];
    const sections = links.map(a => document.getElementById(a.dataset.section));
    let previous = null;
    function highlight() {
      const line = window.innerHeight * 0.33;
      const active = sections.filter(s => s.getBoundingClientRect().top < line).pop() || sections[0];
      if (active === previous) return;
      previous = active;
      links.forEach(link => {
        if (link.dataset.section === active.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', highlight, {passive:true});
    window.addEventListener('resize', highlight);
    highlight();
  }
  const $ = id => document.getElementById(id);
  const slider = $('threshold');
  if (slider) {
    const update = () => {
      const value = Number(slider.value);
      $('cutoff').textContent = value.toFixed(2);
      $('ab').classList.toggle('off', value > 0.97);
      $('bc').classList.toggle('off', value > 0.96);
      $('group').textContent = value <= 0.96 ?
        'A, B and C form one group. B connects the other two even though A and C fall below the threshold.' :
        value <= 0.97 ? 'A and B form a pair. C falls below the threshold for both, so it stands alone.' :
        'No pair reaches this threshold. All three photos remain separate.';
    };
    slider.addEventListener('input', update);
    update();
  }
  document.querySelectorAll('.switch').forEach(group => {
    group.addEventListener('click', e => {
      const picked = e.target.closest('button');
      if (!picked) return;
      group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === picked)));
      if (picked.dataset.unit) {
        const seconds = picked.dataset.unit === '60';
        document.querySelectorAll('[data-minutes]').forEach(label => {
          const t = Number(label.dataset.minutes);
          label.textContent = seconds ? (t * 60).toFixed(1) + ' s' : t.toFixed(2) + ' min';
        });
      }
      if (picked.dataset.trace) {
        const trace = $('line-' + picked.dataset.trace);
        trace.closest('svg').classList.add('changed');
        document.querySelectorAll('.trace').forEach(s => s.classList.toggle('selected', s === trace));
        $('snr').textContent = trace.dataset.score.replace('-', '−') + ' dB';
      }
    });
  });
})();
