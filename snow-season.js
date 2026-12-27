(function () {
  const style = document.createElement("style");
  style.textContent = `
    .hero-snow {
      position: absolute !important;
      inset: 0 !important;
      z-index: 5 !important;
      pointer-events: none !important;
      overflow: hidden !important;
      container-type: size;
    }
    .hero-snow .snowflake {
      position: absolute !important;
      top: -14px !important;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 0 4px rgba(255, 255, 255, 0.85);
      animation-name: hero-snow-fall-full !important;
      animation-timing-function: linear !important;
      animation-iteration-count: infinite !important;
    }
    @keyframes hero-snow-fall-full {
      0% {
        transform: translateY(0) translateX(0);
      }
      50% {
        transform: translateY(52cqh) translateX(12px);
      }
      100% {
        transform: translateY(calc(100cqh + 28px)) translateX(-8px);
      }
    }
    @supports not (height: 1cqh) {
      @keyframes hero-snow-fall-full {
        0% {
          transform: translateY(0) translateX(0);
        }
        50% {
          transform: translateY(360px) translateX(12px);
        }
        100% {
          transform: translateY(720px) translateX(-8px);
        }
      }
    }
  `;
  document.head.appendChild(style);

  const DEFAULT_LOGO = new URL("images/logo.png", document.baseURI).href;
  const SNOW_LOGO = new URL("images/logo_snow.png", document.baseURI).href;
  const DEFAULT_HILLS = new URL("images/header_bg.png", document.baseURI).href;
  const SNOW_HILLS = new URL("images/header_bg_snow.png", document.baseURI).href;

  function preloadOptional(url, onOk) {
    const probe = new Image();
    probe.onload = () => onOk();
    probe.src = url;
  }

  function applySeasonalArt(isSnowOn) {
    const hero = document.getElementById("heroSky");
    if (!hero) return;
    const logoImg = hero.querySelector(".main-logo-img");
    const hillsEl = hero.querySelector(".hero-hills");

    if (!isSnowOn) {
      if (logoImg) logoImg.src = DEFAULT_LOGO;
      if (hillsEl) hillsEl.style.setProperty("background-image", `url("${DEFAULT_HILLS}")`, "important");
      return;
    }

    if (logoImg) {
      preloadOptional(SNOW_LOGO, () => {
        if (document.getElementById("heroSnowLayer")) {
          logoImg.src = SNOW_LOGO;
        }
      });
    }
    if (hillsEl) {
      preloadOptional(SNOW_HILLS, () => {
        if (document.getElementById("heroSnowLayer")) {
          hillsEl.style.setProperty("background-image", `url("${SNOW_HILLS}")`, "important");
        }
      });
    }
  }

  function syncWithSnowLayer() {
    applySeasonalArt(Boolean(document.getElementById("heroSnowLayer")));
  }

  const hero = document.getElementById("heroSky");
  if (hero) {
    const observer = new MutationObserver(syncWithSnowLayer);
    observer.observe(hero, { childList: true });
    syncWithSnowLayer();
  }
})();
