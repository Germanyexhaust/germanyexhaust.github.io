const PIN_BASE = 'https://assets.pinterest.com/ext/embed.html?id=';
const WHATSAPP_SHARE = 'https://wa.me/?text=';

const PRODUCTS = [
  {
    name: 'Valvetronic Exhaust System Kit',
    category: 'valvetronic-muffler',
    categoryLabel: 'Valvetronic & mufflers',
    make: 'BMW / Mercedes-Benz / multi-brand',
    fitment: 'Universal / multiple German models',
    partBrand: 'Custom',
    pin: '848998967278472664',
    tags: ['BMW', 'Mercedes-Benz', 'Multi-brand']
  },
  {
    name: 'High-Quality Performance Exhaust System',
    category: 'exhaust',
    categoryLabel: 'Performance exhaust',
    make: 'BMW / Mercedes-Benz / Volkswagen / Porsche',
    fitment: 'Multiple models · confirm vehicle fitment',
    partBrand: 'Custom',
    pin: '848998967278472559',
    tags: ['BMW', 'Mercedes-Benz', 'VW', 'Porsche']
  },
  {
    name: 'BMW E36 Performance Exhaust System',
    category: 'exhaust',
    categoryLabel: 'Performance exhaust',
    make: 'BMW',
    fitment: 'BMW 3 Series E36 · 1990–2000',
    partBrand: 'Custom',
    pin: '848998967278562172',
    tags: ['BMW E36', '1990–2000']
  },
  {
    name: 'Dual M Style Silver Engraved Exhaust Tips',
    category: 'bodykit-accessory',
    categoryLabel: 'Bodykit & accessories',
    make: 'BMW',
    fitment: 'BMW M-Sport / multiple BMW models',
    partBrand: 'Custom',
    pin: '848998967266356760',
    tags: ['BMW', 'M-Sport']
  },
  {
    name: 'BMW 3 Series B48 Stainless Steel Downpipe',
    category: 'downpipe',
    categoryLabel: 'Racing downpipe',
    make: 'BMW',
    fitment: 'BMW 3 Series F30 / G20 B48 · 2015–2023',
    partBrand: 'VRSF',
    pin: '848998967266356793',
    tags: ['BMW F30 / G20', 'B48', '2015–2023']
  },
  {
    name: 'VRSF 3″ Cast Stainless Steel Downpipe Upgrade N54 V2',
    category: 'downpipe',
    categoryLabel: 'Racing downpipe',
    make: 'BMW',
    fitment: 'BMW 135i / 335i / 535i / Z4 N54 · 2007–2016',
    partBrand: 'VRSF',
    pin: '848998967266356732',
    tags: ['BMW N54', '2007–2016']
  }
];

const BUILDS = [
  { title: '340i Sports Exhaust', label: 'BMW · SPORTS EXHAUST', video: 'MPGXylhKG2w' },
  { title: 'Golf GTI', label: 'VOLKSWAGEN · GTI', video: 'wGgSFNfxUcU' },
  { title: 'BMW X4 Valvetronic', label: 'BMW · VALVETRONIC', video: 'svx-G10mCpY' }
];

const VIDEOS = [
  { title: '340i Sports Exhaust', id: 'MPGXylhKG2w' },
  { title: 'Golf GTI', id: 'wGgSFNfxUcU' },
  { title: 'BMW X4 Valvetronic', id: 'svx-G10mCpY' },
  { title: 'CUPRA Leon Racing Downpipe', id: 'EIVKuQVP6mA' },
  { title: 'Golf 7 Sport Exhaust Upgrade', id: 'eKKw1HvBu2o' }
];

const productGrid = document.querySelector('#product-grid');
const buildGrid = document.querySelector('#featured-builds');
const videoGrid = document.querySelector('#video-grid');

const hero = document.querySelector('.hero');
const heroVideo = document.querySelector('#hero-video');
const hearButton = document.querySelector('.hear-button');
const hearLabel = hearButton.querySelector('.hear-label');
const playIcon = hearButton.querySelector('.play-icon');
const audioToggle = document.querySelector('.hero-audio-toggle');
let heroPlayer;
let playerReady = false;
let videoMuted = false;

function updateAudioControls() {
  const label = videoMuted ? 'Hear the difference' : 'Mute';
  hearLabel.textContent = label;
  hearButton.setAttribute('aria-pressed', String(!videoMuted));
  playIcon.textContent = videoMuted ? '▶' : 'Ⅱ';
  audioToggle.setAttribute('aria-label', videoMuted ? 'Unmute video' : 'Mute video');
  audioToggle.setAttribute('title', videoMuted ? 'Unmute video' : 'Mute video');
  audioToggle.setAttribute('aria-pressed', String(!videoMuted));
}

function setVideoMuted(muted) {
  videoMuted = muted;
  updateAudioControls();

  if (!playerReady) return;
  if (muted) {
    heroPlayer.mute();
  } else {
    heroPlayer.unMute();
    heroPlayer.setVolume(100);
  }
}

function unmuteHeroVideo() {
  hero.removeEventListener('click', unmuteHeroVideo);
  hero.removeEventListener('touchstart', unmuteHeroVideo);
  setVideoMuted(false);
}

function initializeHeroPlayer() {
  heroPlayer = new window.YT.Player(heroVideo, {
    events: {
      onReady() {
        playerReady = true;
        if (videoMuted) {
          heroPlayer.mute();
        } else {
          heroPlayer.unMute();
          heroPlayer.setVolume(100);
        }
      }
    }
  });
}

window.onYouTubeIframeAPIReady = initializeHeroPlayer;
const youtubeApi = document.createElement('script');
youtubeApi.src = 'https://www.youtube.com/iframe_api';
document.head.append(youtubeApi);

hero.addEventListener('click', unmuteHeroVideo);
hero.addEventListener('touchstart', unmuteHeroVideo, { passive: true });
hearButton.addEventListener('click', () => setVideoMuted(!videoMuted));
audioToggle.addEventListener('click', () => setVideoMuted(!videoMuted));
updateAudioControls();

function renderProducts(filter = 'all') {
  const visibleProducts = filter === 'all'
    ? PRODUCTS
    : PRODUCTS.filter((product) => product.category === filter);

  productGrid.innerHTML = visibleProducts.map((product) => {
    const inquiry = `Hi Germany Exhaust Shop, I'm interested in the ${product.name}. My car is: `;
    return `
      <article class="product-card">
        <div class="product-photo">
          <iframe title="Product photo: ${product.name}" src="${PIN_BASE}${product.pin}" loading="lazy" scrolling="no" allowtransparency="true"></iframe>
        </div>
        <div class="product-info">
          <span class="product-type">${product.categoryLabel} · ${product.partBrand}</span>
          <h3>${product.name}</h3>
          <p class="product-meta">${product.make}<br>${product.fitment}</p>
          <div class="product-tags">${product.tags.map((tag) => `<span>${tag}</span>`).join('')}</div>
          <a class="product-cta" href="${WHATSAPP_SHARE}${encodeURIComponent(inquiry)}" target="_blank" rel="noopener noreferrer">
            Ask about this item <span aria-hidden="true">↗</span>
          </a>
        </div>
      </article>`;
  }).join('');
}

function renderBuilds() {
  buildGrid.innerHTML = BUILDS.map((build) => `
    <article class="build-card">
      <img src="https://img.youtube.com/vi/${build.video}/hqdefault.jpg" alt="${build.title} video thumbnail" loading="lazy">
      <div class="build-card-copy">
        <span>${build.label}</span>
        <h3>${build.title}</h3>
        <a href="https://www.youtube.com/watch?v=${build.video}" target="_blank" rel="noopener noreferrer">WATCH THE BUILD ↗</a>
      </div>
    </article>`).join('');
}

function renderVideos() {
  videoGrid.innerHTML = VIDEOS.map((video) => `
    <article class="video-card">
      <div class="video-frame">
        <iframe src="https://www.youtube-nocookie.com/embed/${video.id}" title="${video.title} by Germany Exhaust Shop" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
      </div>
      <h3>${video.title}</h3>
    </article>`).join('');
}

document.querySelectorAll('.filter-button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.filter-button').forEach((option) => {
      const selected = option === button;
      option.classList.toggle('active', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
    renderProducts(button.dataset.filter);
  });
});

document.querySelector('#inquiry-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const details = [
    'Hi Germany Exhaust Shop, I would like a fitment quote.',
    `Name: ${formData.get('name')}`,
    `Vehicle: ${formData.get('vehicle')}`,
    `Upgrade: ${formData.get('upgrade')}`,
    formData.get('message') ? `Details: ${formData.get('message')}` : ''
  ].filter(Boolean).join('\n');
  window.open(`${WHATSAPP_SHARE}${encodeURIComponent(details)}`, '_blank', 'noopener,noreferrer');
});

const menuToggle = document.querySelector('.menu-toggle');
const primaryNav = document.querySelector('#primary-nav');
menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  primaryNav.classList.toggle('open', open);
});
primaryNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    primaryNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
  });
});

document.querySelector('#year').textContent = new Date().getFullYear();
renderProducts();
renderBuilds();
renderVideos();
