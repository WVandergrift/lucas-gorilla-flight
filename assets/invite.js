(() => {
  const notice = document.getElementById('notice');
  let timer;
  function announce(message) {
    clearTimeout(timer);
    notice.textContent = message;
    timer = setTimeout(() => { notice.textContent = ''; }, 3200);
  }
  document.querySelector('[data-share]')?.addEventListener('click', async () => {
    const url = document.querySelector('link[rel=canonical]').href;
    try {
      if (navigator.share) {
        await navigator.share({title: document.title, url});
        return;
      }
      await navigator.clipboard.writeText(url);
      announce('Invite link copied');
    } catch (error) {
      if (error.name === 'AbortError') return;
      const input = document.getElementById('share-url');
      input.value = url;
      document.getElementById('share-dialog').showModal();
      input.focus();
      input.select();
    }
  });
  document.querySelectorAll('[data-stamp]').forEach(button => button.addEventListener('click', () => {
    const stamp = document.querySelector('.stamp-button');
    stamp.classList.remove('stamped');
    void stamp.offsetWidth;
    stamp.classList.add('stamped');
    document.querySelector('[data-stamp-label]').textContent = 'Stamp it again';
    announce('Postmarked for Lucas’s birthday!');
  }));
  document.getElementById('wish')?.addEventListener('click', () => {
    const sky = document.querySelector('.wish-sky');
    sky.replaceChildren();
    for (let i = 0; i < 10; i++) {
      const star = document.createElement('i');
      star.style.setProperty('--x', (10 + Math.random() * 75) + '%');
      star.style.setProperty('--y', (6 + Math.random() * 52) + '%');
      star.style.setProperty('--delay', (i * .09) + 's');
      sky.append(star);
    }
    announce('A birthday wish for Lucas!');
  });
})();
