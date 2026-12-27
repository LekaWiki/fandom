const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');

if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
        navLinks.classList.toggle('active');
    });
}

function updateClock() {
    const clockElement = document.getElementById('site-clock');
    const hero = document.getElementById('heroSky');
    if (!clockElement) return;

    const now = new Date();
    clockElement.textContent = now.toLocaleTimeString('ru-RU', {
        timeZone: 'Asia/Yekaterinburg',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    const hour = parseInt(now.toLocaleTimeString('ru-RU', {
        timeZone: 'Asia/Yekaterinburg',
        hour: '2-digit',
        hour12: false
    }), 10);

    if (!hero) return;
    hero.querySelectorAll('.sky-layer').forEach((el) => {
        el.style.opacity = '0';
    });
    const stars = hero.querySelector('.sky-stars');

    if (hour >= 6 && hour < 11) {
        hero.querySelector('.sky-morning')?.style.setProperty('opacity', '1');
        if (stars) stars.style.display = 'none';
        hero.classList.remove('is-glow');
    } else if (hour >= 11 && hour < 17) {
        hero.querySelector('.sky-day')?.style.setProperty('opacity', '1');
        if (stars) stars.style.display = 'none';
        hero.classList.remove('is-glow');
    } else if (hour >= 17 && hour < 21) {
        hero.querySelector('.sky-evening')?.style.setProperty('opacity', '1');
        if (stars) stars.style.display = 'none';
        hero.classList.add('is-glow');
    } else {
        hero.querySelector('.sky-night')?.style.setProperty('opacity', '1');
        if (stars) stars.style.display = 'block';
        hero.classList.add('is-glow');
    }
}

updateClock();
setInterval(updateClock, 1000);

const themeBtn = document.getElementById('themeBtn');
const themeIcon = document.getElementById('themeIcon');
const htmlEl = document.documentElement;
const moonImg = 'images/moon.png';
const sunImg = 'images/sun.png';

if (localStorage.getItem('theme') === 'dark') {
    htmlEl.setAttribute('data-theme', 'dark');
    if (themeIcon) themeIcon.src = sunImg;
}

if (themeBtn) {
    themeBtn.addEventListener('click', () => {
        const isDark = htmlEl.getAttribute('data-theme') === 'dark';
        if (isDark) {
            htmlEl.removeAttribute('data-theme');
            if (themeIcon) themeIcon.src = moonImg;
            localStorage.setItem('theme', 'light');
        } else {
            htmlEl.setAttribute('data-theme', 'dark');
            if (themeIcon) themeIcon.src = sunImg;
            localStorage.setItem('theme', 'dark');
        }
    });
}
