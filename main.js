import Lenis from 'lenis';

console.log(
  `%c
  ███╗   ███╗██╗   ██╗██╗  ██╗█████╗ ███╗   ███╗█████╗ ██████╗ 
  ████╗ ████║██║   ██║██║  ██║██╔══██╗████╗ ████║██╔══██╗██╔══██╗
  ██╔████╔██║██║   ██║███████║███████║██╔████╔██║███████║██║  ██║
  ██║╚██╔╝██║██║   ██║██╔══██║██╔══██║██║╚██╔╝██║██╔══██║██║  ██║
  ██║ ╚═╝ ██║╚██████╔╝██║  ██║██║  ██║██║ ╚═╝ ██║██║  ██║██████╔╝
  ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝╚═╝  ╚═╝╚═════╝ 

  █████╗ ██╗     ██████╗ ██╗█████╗ ███╗   ██╗███████╗██╗   ██╗█████╗ ██╗  ██╗
 ██╔══██╗██║     ██╔══██╗██║██╔══██╗████╗  ██║██╔════╝╚██╗ ██╔╝██╔══██╗██║  ██║
 ███████║██║     ██║  ██║██║███████║██╔██╗ ██║███████╗ ╚████╔╝ ███████║███████║
 ██╔══██║██║     ██║  ██║██║██╔══██║██║╚██╗██║╚════██║  ╚██╔╝  ██╔══██║██╔══██║
 ██║  ██║███████╗██████╔╝██║██║  ██║██║ ╚████║███████║   ██║   ██║  ██║██║  ██║
 ╚═╝  ╚═╝╚══════╝╚═════╝ ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝
  `,
  "color: #00d2ff; font-weight: bold; background: #080d1a; font-family: monospace; text-shadow: 0 0 10px #00d2ff; line-height: 1.1;"
);

console.log(
  "%c 💻 DEVELOPER %c MUHAMAD ALDIANSYAH ",
  "background: #00d2ff; color: #000000; font-size: 13px; font-weight: 900; font-family: monospace; padding: 4px 10px; border-radius: 4px 0 0 4px;",
  "background: #0f172a; color: #00d2ff; font-size: 13px; font-weight: 800; font-family: monospace; padding: 4px 12px; border: 1px solid #00d2ff; border-radius: 0 4px 4px 0;"
);

const TOTAL_FRAMES = 240;
const PRIORITY_FRAMES = 15;
const BATCH_CONCURRENCY = 6; // Balanced concurrency so background decode never blocks 60fps scroll

const canvas = document.getElementById('animationCanvas');
const ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;
const loadingOverlay = document.getElementById('loading');
const loadPercentageEl = document.getElementById('loadPercentage');
const loaderProgressBarEl = document.getElementById('loaderProgressBar');

const frames = new Array(TOTAL_FRAMES);
let loadedCount = 0;
let isOverlayHidden = false;
let isLoopRunning = false;
let currentFrameFloat = 0;
let targetFrame = 0;
let lastRenderedFrame = -1;
let cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

function updateMaxScroll() {
  cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  calculateTargetFrame();
}

// Responsive Canvas Sizing
function resizeCanvas() {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  updateMaxScroll();

  if (lastRenderedFrame >= 0) {
    renderFrame(lastRenderedFrame);
  }
}

let resizeTimer = null;
function handleResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resizeCanvas();
    updateCarouselPosition();
  }, 100);
}

window.addEventListener('resize', handleResize, { passive: true });
window.addEventListener('orientationchange', resizeCanvas, { passive: true });

if (typeof ResizeObserver !== 'undefined') {
  const bodyObserver = new ResizeObserver(updateMaxScroll);
  bodyObserver.observe(document.body);
}

// Initialize Lenis smooth scroll
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
  syncTouch: true,
});

// Smooth scroll to anchor links
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const targetId = this.getAttribute('href');
    if (targetId === '#') return;
    const targetElement = document.querySelector(targetId);
    if (targetElement) {
      lenis.scrollTo(targetElement, { offset: -60, duration: 1.5 });
    }
  });
});

// Update active navigation link using IntersectionObserver (zero layout reflow on scroll)
const sections = document.querySelectorAll('section[id]');
const allNavLinks = document.querySelectorAll('.nav-link, .mobile-bottom-link');

function setActiveNav(sectionId) {
  allNavLinks.forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === `#${sectionId}`);
  });
}

if (sections.length > 0) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveNav(entry.target.id);
        }
      });
    },
    { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
  );
  sections.forEach((sec) => navObserver.observe(sec));
}

// Generate frame image path
function getFramePath(index) {
  const frameNumber = String(index + 1).padStart(3, '0');
  return `./Cyber_Aldy/ezgif-frame-${frameNumber}.jpg`;
}

// Single frame loader with progress notification
function loadFrame(index) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = getFramePath(index);
    img.onload = async () => {
      try {
        frames[index] = await createImageBitmap(img);
      } catch {
        frames[index] = img;
      }
      onFrameLoaded();
      resolve();
    };
    img.onerror = () => {
      console.warn(`Failed to load frame ${index + 1}`);
      onFrameLoaded();
      resolve();
    };
  });
}

// Progress Bar & Percentage Counter Update (only while overlay is visible)
function onFrameLoaded() {
  loadedCount++;
  if (isOverlayHidden) return;
  const percent = Math.min(100, Math.floor((loadedCount / PRIORITY_FRAMES) * 100));

  if (loadPercentageEl) {
    loadPercentageEl.textContent = percent;
  }
  if (loaderProgressBarEl) {
    loaderProgressBarEl.style.width = `${percent}%`;
  }
}

// Instant initial launch preloader (Priority frames 0-15 load fast)
async function preloadFrames() {
  const priorityPromises = [];
  for (let i = 0; i < PRIORITY_FRAMES; i++) {
    priorityPromises.push(loadFrame(i));
  }
  await Promise.all(priorityPromises);

  // Set initial canvas resolution
  resizeCanvas();
  renderFrame(0);
  lastRenderedFrame = 0;

  if (loadPercentageEl) loadPercentageEl.textContent = '100';
  if (loaderProgressBarEl) loaderProgressBarEl.style.width = '100%';

  setTimeout(() => {
    isOverlayHidden = true;
    if (loadingOverlay) {
      loadingOverlay.classList.add('hidden');
    }
    startMainLoop();
  }, 100);

  // Phase 2: Stream remaining 225 frames silently in background using O(1) index pointer
  let nextIndex = PRIORITY_FRAMES;
  const workers = Array.from({ length: BATCH_CONCURRENCY }, async () => {
    while (nextIndex < TOTAL_FRAMES) {
      const idx = nextIndex++;
      await loadFrame(idx);
    }
  });

  await Promise.all(workers);
}

const darkOverlayEl = document.querySelector('.dark-overlay');
let lastDimValue = -1;

// Calculate target frame & dynamic background dim from scroll using cached maxScroll
function calculateTargetFrame() {
  const scrollTop = window.scrollY || window.pageYOffset || 0;
  let scrollFraction = 0;
  if (cachedMaxScroll > 0) {
    scrollFraction = Math.max(0, Math.min(1, scrollTop / cachedMaxScroll));
    targetFrame = scrollFraction * (TOTAL_FRAMES - 1);
  } else {
    targetFrame = 0;
  }

  // Progressively dim background canvas/photo from 0.25 (Hero) to 0.90 (Projects/News/Contact)
  if (darkOverlayEl) {
    const dim = Math.min(0.90, 0.25 + Math.min(1, scrollFraction * 2.8) * 0.65);
    if (Math.abs(dim - lastDimValue) > 0.015) {
      lastDimValue = dim;
      darkOverlayEl.style.setProperty('--scroll-dim', dim.toFixed(2));
    }
  }
}

// Scroll Listeners
window.addEventListener('scroll', calculateTargetFrame, { passive: true });
lenis.on('scroll', calculateTargetFrame);

// Fullscreen Cover Mode Image Drawing
function drawImageCover(img, targetWidth, targetHeight) {
  if (!ctx) return;
  const imgWidth = img.width || 1920;
  const imgHeight = img.height || 1080;
  const imgRatio = imgWidth / imgHeight;
  const targetRatio = targetWidth / targetHeight;

  let dw, dh, dx, dy;

  if (targetRatio > imgRatio) {
    dw = targetWidth;
    dh = targetWidth / imgRatio;
    dx = 0;
    dy = (targetHeight - dh) / 2;
  } else {
    dh = targetHeight;
    dw = targetHeight * imgRatio;
    dx = (targetWidth - dw) / 2;
    dy = 0;
  }

  ctx.drawImage(img, dx, dy, dw, dh);
}

function renderFrame(index) {
  if (!ctx || !canvas) return;
  const frame = frames[index];
  if (frame) {
    ctx.fillStyle = '#030305';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawImageCover(frame, canvas.width, canvas.height);
  }
}

// Unified high-performance RAF loop (Lenis + Canvas interpolation)
function mainLoop(time) {
  if (document.hidden) {
    isLoopRunning = false;
    return;
  }

  lenis.raf(time);

  const delta = targetFrame - currentFrameFloat;
  if (Math.abs(delta) > 0.01) {
    currentFrameFloat += delta * 0.16;
    const frameToRender = Math.min(
      TOTAL_FRAMES - 1,
      Math.max(0, Math.round(currentFrameFloat))
    );

    if (frameToRender !== lastRenderedFrame && frames[frameToRender]) {
      renderFrame(frameToRender);
      lastRenderedFrame = frameToRender;
    }
  }

  requestAnimationFrame(mainLoop);
}

function startMainLoop() {
  if (isLoopRunning) return;
  isLoopRunning = true;
  requestAnimationFrame(mainLoop);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopProjectsAutoplay();
  } else {
    if (isOverlayHidden) startMainLoop();
    startProjectsAutoplay();
  }
});

// Start Preloading
preloadFrames();

// Helper HTML Escaper for XSS Prevention
function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Dynamic Ticking / Count-Up & Scramble Animation for Stats Section
function animateStats() {
  const statNumbers = document.querySelectorAll('.stat-number');

  statNumbers.forEach((el) => {
    const morph = el.dataset.morph;
    const target = el.dataset.target;
    const suffix = el.dataset.suffix || '';
    const textTarget = el.dataset.text;

    if (morph === 'percent-to-text') {
      animateMorphCard(el, false);
    } else if (target) {
      const endVal = parseInt(target, 10);
      const duration = 1600; // ms
      const startTime = performance.now();
      const scrambleChars = '0123456789!@#$%&';

      el.classList.add('ticking');

      function updateCounter(currentTime) {
        const elapsedTime = currentTime - startTime;
        const progress = Math.min(elapsedTime / duration, 1);
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        const currentVal = Math.floor(easeProgress * endVal);

        // Add cyber flicker effect while counting up
        if (progress < 1 && Math.random() < 0.3) {
          const fakeChar = scrambleChars[Math.floor(Math.random() * scrambleChars.length)];
          el.textContent = `${currentVal}${fakeChar}`;
        } else {
          el.textContent = `${currentVal}${suffix}`;
        }

        if (progress < 1) {
          requestAnimationFrame(updateCounter);
        } else {
          el.textContent = `${endVal}${suffix}`;
          el.classList.remove('ticking');
        }
      }

      requestAnimationFrame(updateCounter);
    } else if (textTarget) {
      morphToWord(el, textTarget, 1200);
    }
  });
}

// Morphing function: 0% -> 100% -> Morph into "Full"
function animateMorphCard(el, isFast = false) {
  const finalWord = el.dataset.text || 'Full';
  const countDuration = isFast ? 600 : 1200;
  const startTime = performance.now();
  el.classList.add('ticking');

  function countUp(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / countDuration, 1);
    const easeProgress = 1 - Math.pow(1 - progress, 3);
    const currentVal = Math.floor(easeProgress * 100);

    el.textContent = `${currentVal}%`;

    if (progress < 1) {
      requestAnimationFrame(countUp);
    } else {
      el.textContent = '100%';
      // Brief pause at 100%, then scramble morph to target word
      setTimeout(() => {
        morphToWord(el, finalWord, isFast ? 350 : 600);
      }, 150);
    }
  }

  requestAnimationFrame(countUp);
}

// Rapid character scramble morph to final text
function morphToWord(el, word, duration) {
  const chars = '!@#$%^&*0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const startTime = performance.now();
  el.classList.add('ticking');

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);

    if (progress < 1) {
      let result = '';
      for (let i = 0; i < word.length; i++) {
        if (i < Math.floor(progress * word.length)) {
          result += word[i];
        } else {
          result += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      el.textContent = result;
      requestAnimationFrame(step);
    } else {
      el.textContent = word;
      el.classList.remove('ticking');
    }
  }

  requestAnimationFrame(step);
}

// Re-trigger ticking counter effect when hovered for interactive responsiveness
document.querySelectorAll('.stat-card').forEach((card) => {
  card.addEventListener('mouseenter', () => {
    const numEl = card.querySelector('.stat-number');
    if (!numEl || numEl.classList.contains('ticking')) return;

    const morph = numEl.dataset.morph;
    const target = numEl.dataset.target;
    const suffix = numEl.dataset.suffix || '';
    const textTarget = numEl.dataset.text;

    if (morph === 'percent-to-text') {
      animateMorphCard(numEl, true);
    } else if (target) {
      const endVal = parseInt(target, 10);
      const duration = 600;
      const startTime = performance.now();
      numEl.classList.add('ticking');

      function quickTick(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const currentVal = Math.floor(progress * endVal);
        numEl.textContent = `${currentVal}${suffix}`;
        if (progress < 1) {
          requestAnimationFrame(quickTick);
        } else {
          numEl.textContent = `${endVal}${suffix}`;
          numEl.classList.remove('ticking');
        }
      }
      requestAnimationFrame(quickTick);
    } else if (textTarget) {
      morphToWord(numEl, textTarget, 400);
    }
  });
});

// IntersectionObserver to trigger animation when stats section enters view
const statsGridEl = document.querySelector('.stats-grid');
if (statsGridEl) {
  let hasAnimated = false;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !hasAnimated) {
          hasAnimated = true;
          animateStats();
        }
      });
    },
    { threshold: 0.2 }
  );
  observer.observe(statsGridEl);
}

// ==========================================================================
// Vercel Postgres News Integration
// ==========================================================================
const newsGrid = document.getElementById('newsGrid');

// Render News Items to DOM (XSS Safe & Clickable)
function renderNewsCards(articles) {
  if (!newsGrid) return;
  if (!articles || articles.length === 0) {
    newsGrid.innerHTML = `
      <div class="news-loading">
        <p>Belum ada artikel berita yang dipublikasikan.</p>
      </div>
    `;
    return;
  }

  newsGrid.innerHTML = articles.map(item => `
    <a href="./berita.html?id=${encodeURIComponent(item.id)}" class="news-card-link">
      <article class="news-card">
        <div class="news-card-img-wrapper">
          <img src="${escapeHTML(item.image_url || item.imageUrl)}" alt="${escapeHTML(item.title)}" class="news-card-img" loading="lazy">
          <span class="news-category-tag">${escapeHTML(item.category || 'Berita')}</span>
        </div>
        <div class="news-card-body">
          <span class="news-card-date">${escapeHTML(item.date || 'Terbaru')}</span>
          <h3 class="news-card-title">${escapeHTML(item.title)}</h3>
          <p class="news-card-desc">${escapeHTML(item.content)}</p>
        </div>
      </article>
    </a>
  `).join('');
}

// Load News from API endpoint
async function loadNews() {
  if (!newsGrid) return;
  try {
    const res = await fetch('/api/berita');
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      renderNewsCards(json.data);
    } else {
      renderNewsCards([]);
    }
  } catch (err) {
    console.error('Gagal mengambil berita:', err);
    renderNewsCards([]);
  }
}

// Contact Form Handler (Saves to Admin Dashboard & Database)
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const message = document.getElementById('message').value.trim();
    const submitBtn = contactForm.querySelector('.btn-submit');

    try {
      if (submitBtn) submitBtn.disabled = true;
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageData: { name, email, message }
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert('Pesan Anda telah berhasil terkirim dan disimpan! Terima kasih.');
        contactForm.reset();
      } else {
        alert(data.error || 'Gagal mengirim pesan. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Contact form error:', err);
      alert('Gagal terhubung ke server. Pastikan koneksi internet Anda stabil dan coba lagi.');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

// Anti-spam protected email (assembled dynamically, never exposed as raw text in HTML)
let activeContactEmail = ['muhamadaldiansyah100797', 'gmail.com'].join('@');

// Apply social media links dynamically to landing page icons
function applySocialLinks(social) {
  if (!social) return;
  if (social.email) {
    activeContactEmail = social.email.replace(/^mailto:/i, '').trim() || activeContactEmail;
  }
  const mappings = {
    github: social.github,
    linkedin: social.linkedin,
    instagram: social.instagram,
    facebook: social.facebook,
    twitter: social.twitter,
    whatsapp: social.whatsapp ? (social.whatsapp.startsWith('http') ? social.whatsapp : `https://wa.me/${social.whatsapp.replace(/[^0-9]/g, '')}`) : null,
  };

  Object.entries(mappings).forEach(([key, url]) => {
    if (!url) return;
    const targets = document.querySelectorAll(`.social-${key}-link`);
    targets.forEach((el) => {
      el.href = url;
    });
  });
}

// Click-to-Copy Email (Anti-Spam Scraping)
function handleCopyEmail(e) {
  if (e) e.preventDefault();
  const copyTextEl = document.getElementById('copyEmailText');
  const contactSection = document.getElementById('contact');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(activeContactEmail).then(() => {
      if (copyTextEl) {
        copyTextEl.textContent = `Tersalin: ${activeContactEmail}`;
        setTimeout(() => {
          copyTextEl.textContent = 'Klik untuk menyalin email';
        }, 3500);
      } else {
        alert(`Alamat email disalin ke clipboard:\n${activeContactEmail}`);
      }
    }).catch(() => {
      if (contactSection) lenis.scrollTo(contactSection, { offset: -60, duration: 1.2 });
    });
  } else if (contactSection) {
    lenis.scrollTo(contactSection, { offset: -60, duration: 1.2 });
  }
}

const copyEmailBtn = document.getElementById('copyEmailBtn');
if (copyEmailBtn) copyEmailBtn.addEventListener('click', handleCopyEmail);
document.querySelectorAll('.copy-email-trigger').forEach((el) => {
  el.addEventListener('click', handleCopyEmail);
});

// Download / Print CV (PDF) Handler
const downloadCvBtn = document.getElementById('downloadCvBtn');
if (downloadCvBtn) {
  downloadCvBtn.addEventListener('click', () => {
    const cvWin = window.open('', '_blank', 'width=850,height=1000');
    if (!cvWin) {
      alert('Pop-up diblokir browser. Izinkan pop-up untuk mengunduh/mencetak CV (PDF).');
      return;
    }
    const cvHtml = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>CV - Muhamad Aldiansyah</title>
    <style>
      body{font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;margin:0;padding:40px;line-height:1.55;max-width:800px;margin:auto;}
      h1{margin:0;font-size:26px;color:#0f172a;} .role{color:#ff5500;font-weight:700;font-size:15px;margin:4px 0 12px;}
      .meta{font-size:13px;color:#475569;border-bottom:2px solid #e2e8f0;padding-bottom:14px;margin-bottom:20px;}
      h2{font-size:15px;text-transform:uppercase;letter-spacing:0.8px;color:#0f172a;border-left:4px solid #ff5500;padding-left:10px;margin:22px 0 10px;}
      p,li{font-size:13.5px;color:#334155;} ul{padding-left:18px;margin:6px 0;}
      .tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}
      .tag{background:#f1f5f9;border:1px solid #cbd5e1;padding:4px 10px;border-radius:6px;font-size:12px;font-weight:600;}
      @media print{body{padding:20px;}}
    </style></head><body>
      <h1>Muhamad Aldiansyah</h1>
      <div class="role">Digital System Architect &amp; Solution Creator</div>
      <div class="meta">Indonesia &bull; Email: ${escapeHTML(activeContactEmail)} &bull; muhamadaldiansyah.my.id</div>
      <h2>Ringkasan Profil</h2>
      <p>Digital System Architect &amp; Solution Creator yang berperan aktif di bidang Administrasi Perencanaan Desa Cimanggu I dengan pengalaman lebih dari 4 tahun dalam tata kelola perencanaan, pemetaan alur data, desain antarmuka (UI/UX), dan perancangan sistem digital terintegrasi.</p>
      <h2>Pengalaman &amp; Karya Utama</h2>
      <ul>
        <li><strong>Portal Resmi Desa Cimanggu I (SISTEM DIGITALISASI DESA)</strong> — Merancang arsitektur portal informasi publik serta layanan administrasi masyarakat berbasis web yang terstruktur.</li>
        <li><strong>Nexa Creative Studio</strong> — Perancangan produk digital interaktif dengan fokus performa tinggi dan pengalaman visual modern.</li>
        <li><strong>Cyber Shield Dashboard</strong> — Desain antarmuka pemantauan telemetri keamanan sistem secara real-time.</li>
      </ul>
      <h2>Keahlian &amp; Spesialisasi</h2>
      <div class="tags">
        <span class="tag">Perencanaan &amp; Tata Kelola</span><span class="tag">Arsitektur Sistem Digital</span><span class="tag">Desain UI/UX</span>
        <span class="tag">Digitalisasi Data &amp; Administrasi</span><span class="tag">Rapid Web Prototyping</span><span class="tag">Otomasi Alur Kerja</span>
        <span class="tag">Desain Grafis &amp; Visual</span>
      </div>
      <script>window.onload=function(){setTimeout(function(){window.print();},250);};<\/script>
    </body></html>`;
    cvWin.document.open();
    cvWin.document.write(cvHtml);
    cvWin.document.close();
  });
}

// Projects Carousel State & Logic (3D Coverflow Infinite Autoplay Mode)
let projectsCarouselState = {
  currentIndex: 0,
  totalProjects: 0,
  startX: 0,
  isDragging: false,
  autoPlayTimer: null
};

function startProjectsAutoplay() {
  stopProjectsAutoplay();
  projectsCarouselState.autoPlayTimer = setInterval(() => {
    if (projectsCarouselState.totalProjects > 1) {
      projectsCarouselState.currentIndex = (projectsCarouselState.currentIndex + 1) % projectsCarouselState.totalProjects;
      updateCarouselPosition();
    }
  }, 3500);
}

function stopProjectsAutoplay() {
  if (projectsCarouselState.autoPlayTimer) {
    clearInterval(projectsCarouselState.autoPlayTimer);
    projectsCarouselState.autoPlayTimer = null;
  }
}

function getCircularDiff(idx, activeIndex, total) {
  if (total <= 0) return 0;
  let diff = (idx - activeIndex) % total;
  if (diff < -Math.floor(total / 2)) diff += total;
  if (diff > Math.floor(total / 2)) diff -= total;
  return diff;
}

function updateCarouselPosition() {
  const track = document.getElementById('projectsCarouselTrack');
  const prevBtn = document.getElementById('projPrevBtn');
  const nextBtn = document.getElementById('projNextBtn');

  if (!track) return;

  const cards = Array.from(track.children);
  if (cards.length === 0) return;

  const total = cards.length;
  projectsCarouselState.totalProjects = total;

  // Wrap around index safely
  projectsCarouselState.currentIndex = ((projectsCarouselState.currentIndex % total) + total) % total;
  const activeIndex = projectsCarouselState.currentIndex;

  cards.forEach((card, idx) => {
    // Reset state classes
    card.classList.remove(
      'coverflow-center',
      'coverflow-left-1',
      'coverflow-right-1',
      'coverflow-far-left',
      'coverflow-far-right'
    );

    const diff = getCircularDiff(idx, activeIndex, total);

    if (diff === 0) {
      card.classList.add('coverflow-center');
    } else if (diff === -1) {
      card.classList.add('coverflow-left-1');
    } else if (diff === 1) {
      card.classList.add('coverflow-right-1');
    } else if (diff < 0) {
      card.classList.add('coverflow-far-left');
    } else {
      card.classList.add('coverflow-far-right');
    }

    // Allow clicking side cards to bring them into center focus
    card.onclick = (e) => {
      if (idx !== projectsCarouselState.currentIndex) {
        if (e.target.closest('a')) {
          e.preventDefault();
        }
        projectsCarouselState.currentIndex = idx;
        updateCarouselPosition();
        startProjectsAutoplay();
      }
    };
  });

  if (prevBtn) prevBtn.disabled = false;
  if (nextBtn) nextBtn.disabled = false;
}

function initProjectsCarousel() {
  const prevBtn = document.getElementById('projPrevBtn');
  const nextBtn = document.getElementById('projNextBtn');
  const container = document.querySelector('.projects-carousel-container');

  if (prevBtn) {
    prevBtn.onclick = () => {
      if (projectsCarouselState.totalProjects > 0) {
        projectsCarouselState.currentIndex = (projectsCarouselState.currentIndex - 1 + projectsCarouselState.totalProjects) % projectsCarouselState.totalProjects;
        updateCarouselPosition();
        startProjectsAutoplay();
      }
    };
  }

  if (nextBtn) {
    nextBtn.onclick = () => {
      if (projectsCarouselState.totalProjects > 0) {
        projectsCarouselState.currentIndex = (projectsCarouselState.currentIndex + 1) % projectsCarouselState.totalProjects;
        updateCarouselPosition();
        startProjectsAutoplay();
      }
    };
  }

  if (container) {
    container.addEventListener('mouseenter', () => {
      stopProjectsAutoplay();
    });

    container.addEventListener('mouseleave', () => {
      startProjectsAutoplay();
    });

    container.addEventListener('touchstart', (e) => {
      stopProjectsAutoplay();
      projectsCarouselState.startX = e.touches[0].clientX;
      projectsCarouselState.isDragging = true;
    }, { passive: true });

    container.addEventListener('touchend', (e) => {
      if (!projectsCarouselState.isDragging) return;
      projectsCarouselState.isDragging = false;
      const endX = e.changedTouches[0].clientX;
      const diffX = endX - projectsCarouselState.startX;

      if (diffX < -40) {
        projectsCarouselState.currentIndex = (projectsCarouselState.currentIndex + 1) % projectsCarouselState.totalProjects;
        updateCarouselPosition();
      } else if (diffX > 40) {
        projectsCarouselState.currentIndex = (projectsCarouselState.currentIndex - 1 + projectsCarouselState.totalProjects) % projectsCarouselState.totalProjects;
        updateCarouselPosition();
      }
      startProjectsAutoplay();
    }, { passive: true });
  }

  updateCarouselPosition();
  startProjectsAutoplay();
}

// Projects Store & Case Study Modal Logic
let loadedProjectsData = [
  {
    id: 1,
    tag: 'SISTEM DIGITALISASI DESA (SDD)',
    title: 'Portal Resmi Desa Cimanggu I',
    desc: 'Website portal resmi Desa Cimanggu I yang memadukan sistem digitalisasi administrasi desa, transparansi informasi publik, serta integrasi layanan masyarakat yang responsif dan mudah diakses.',
    tech: ['Digitalisasi Desa', 'Arsitektur Web', 'Desain UI/UX & Integrasi Sistem'],
    url: 'https://www.desacimanggusatu.web.id',
    theme: 'theme-desa',
    caseStudy: {
      problem: 'Pelayanan administrasi surat-menyurat dan penyampaian informasi publik desa masih dilakukan secara manual sehingga memakan waktu dan kurang transparan.',
      solution: 'Merancang arsitektur portal web terintegrasi dengan modul informasi publik, profil desa, dan alur layanan administrasi digital yang mudah diakses warga dari ponsel.',
      impact: 'Mempercepat proses layanan administrasi warga serta meningkatkan transparansi data pembangunan dan informasi desa secara real-time.'
    }
  },
  {
    id: 2,
    tag: 'Pengembangan Web',
    title: 'Nexa Creative Studio',
    desc: 'Website studio kreatif dengan animasi 3D interaktif dan performa kecepatan akses maksimum.',
    tech: ['Arsitektur Web', 'Desain Interaktif 3D', 'Performa Tinggi'],
    url: '#',
    theme: 'theme-nexa',
    caseStudy: {
      problem: 'Agensi kreatif membutuhkan etalase digital yang menonjolkan visual 3D interaktif tanpa mengorbankan kecepatan muat di perangkat mobile.',
      solution: 'Merancang sistem antarmuka 3D interaktif dengan optimasi aset dan arsitektur web modern untuk menjaga frame rate tetap stabil di 60 FPS.',
      impact: 'Meningkatkan durasi kunjungan rata-rata dan konversi permintaan proyek dari klien potensial.'
    }
  },
  {
    id: 3,
    tag: 'Keamanan & Data',
    title: 'Cyber Shield Dashboard',
    desc: 'Platform pemantauan ancaman keamanan siber secara real-time dengan antarmuka futuristik dan analisis AI.',
    tech: ['Desain Antarmuka', 'Telemetri Real-Time', 'Keamanan Sistem'],
    url: '#',
    theme: 'theme-shield',
    caseStudy: {
      problem: 'Tim operasional kesulitan memantau log anomali dan status keamanan jaringan dari berbagai sumber secara cepat dan terpusat.',
      solution: 'Merancang dashboard telemetri real-time dengan visualisasi metrik yang jelas, filter insiden prioritas, dan ringkasan analisis otomatis.',
      impact: 'Memangkas waktu deteksi dini insiden serta mempermudah pelaporan status keamanan harian.'
    }
  }
];

function buildProjectMockupHTML(p, idx) {
  if (p.image) {
    return `
      <div class="project-mockup has-image">
        <img src="${escapeHTML(p.image)}" alt="Preview ${escapeHTML(p.title)}" loading="lazy">
      </div>
    `;
  }
  const themes = ['theme-desa', 'theme-nexa', 'theme-shield'];
  const themeClass = p.theme || themes[idx % themes.length];
  let hostLabel = 'portfolio.app';
  if (p.url && p.url !== '#') {
    try {
      hostLabel = new URL(p.url).hostname.replace(/^www\./, '');
    } catch {
      hostLabel = p.url;
    }
  }
  return `
    <div class="project-mockup ${escapeHTML(themeClass)}">
      <div class="mockup-topbar">
        <span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span>
        <span class="mockup-url">${escapeHTML(hostLabel)}</span>
      </div>
      <div class="mockup-body">
        <div class="mockup-badge">${escapeHTML((p.tag || 'PROYEK').toUpperCase())}</div>
        <div class="mockup-headline">${escapeHTML(p.title)}</div>
        <div class="mockup-bars"><span></span><span></span></div>
      </div>
    </div>
  `;
}

function openCaseStudyModal(idx) {
  const project = loadedProjectsData[idx];
  const modal = document.getElementById('caseStudyModal');
  if (!project || !modal) return;

  const cs = project.caseStudy || {};
  document.getElementById('caseModalTag').textContent = project.tag || 'Proyek';
  document.getElementById('caseModalTitle').textContent = project.title || 'Detail Proyek';
  document.getElementById('caseModalVisual').innerHTML = buildProjectMockupHTML(project, idx);
  document.getElementById('caseModalProblem').textContent = cs.problem || project.desc || 'Kebutuhan digitalisasi proses dan peningkatan pengalaman pengguna yang lebih terstruktur.';
  document.getElementById('caseModalSolution').textContent = cs.solution || 'Merancang arsitektur antarmuka modern, responsif, dan terintegrasi dengan alur data yang efisien.';
  document.getElementById('caseModalImpact').textContent = cs.impact || 'Meningkatkan efisiensi operasional, keterbacaan informasi, dan kemudahan akses pengguna.';

  const techList = Array.isArray(project.tech) ? project.tech : (project.tech ? [project.tech] : []);
  document.getElementById('caseModalTech').innerHTML = techList.map(t => `<span>${escapeHTML(t)}</span>`).join('');

  const visitLink = document.getElementById('caseModalVisitLink');
  if (visitLink) {
    if (project.url && project.url !== '#') {
      visitLink.href = project.url;
      visitLink.classList.remove('hidden');
    } else {
      visitLink.classList.add('hidden');
    }
  }

  modal.classList.remove('hidden');
  stopProjectsAutoplay();
}

function closeCaseStudyModal() {
  const modal = document.getElementById('caseStudyModal');
  if (modal) modal.classList.add('hidden');
  startProjectsAutoplay();
}

const caseModalEl = document.getElementById('caseStudyModal');
const closeCaseModalBtn = document.getElementById('closeCaseModalBtn');
const caseModalCloseSecondary = document.getElementById('caseModalCloseSecondary');
if (closeCaseModalBtn) closeCaseModalBtn.addEventListener('click', closeCaseStudyModal);
if (caseModalCloseSecondary) caseModalCloseSecondary.addEventListener('click', closeCaseStudyModal);
if (caseModalEl) {
  caseModalEl.addEventListener('click', (e) => {
    if (e.target === caseModalEl) closeCaseStudyModal();
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && caseModalEl && !caseModalEl.classList.contains('hidden')) {
    closeCaseStudyModal();
  }
});

// Bind delegation for Case Study buttons on static or dynamic cards
const projectsTrackEl = document.getElementById('projectsCarouselTrack');
if (projectsTrackEl) {
  projectsTrackEl.addEventListener('click', (e) => {
    const caseBtn = e.target.closest('.project-case-btn');
    if (caseBtn) {
      e.stopPropagation();
      const idx = parseInt(caseBtn.getAttribute('data-case-idx'), 10);
      if (!Number.isNaN(idx)) openCaseStudyModal(idx);
    }
  });
}

// Render Projects Cards dynamically if updated from Admin Panel
function renderProjectsCards(projects) {
  const track = document.getElementById('projectsCarouselTrack') || document.querySelector('.projects-grid');
  if (!track || !Array.isArray(projects) || projects.length === 0) return;

  loadedProjectsData = projects;

  track.innerHTML = projects.map((p, idx) => {
    const isFeatured = idx === 0 || (p.url && p.url.includes('desacimanggusatu'));
    const techSpans = Array.isArray(p.tech) ? p.tech.map(t => `<span>${escapeHTML(t)}</span>`).join('') : (p.tech ? `<span>${escapeHTML(p.tech)}</span>` : '');
    const hasUrl = p.url && p.url !== '#';

    return `
      <div class="glass-card project-card ${isFeatured ? 'featured-card' : ''}" data-project-idx="${idx}">
        ${buildProjectMockupHTML(p, idx)}
        <div class="project-header">
          <span class="project-tag">${escapeHTML(p.tag || 'Proyek')}</span>
          ${hasUrl ? `
            <a href="${escapeHTML(p.url)}" target="_blank" rel="noopener noreferrer" class="project-arrow-btn" aria-label="${escapeHTML(p.title)}" title="${escapeHTML(p.title)}">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
            </a>
          ` : `
            <div class="project-arrow-btn disabled">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
            </div>
          `}
        </div>
        <h3 class="project-title">
          ${hasUrl ? `<a href="${escapeHTML(p.url)}" target="_blank" rel="noopener noreferrer" class="project-title-link">${escapeHTML(p.title)}</a>` : escapeHTML(p.title)}
        </h3>
        <p class="project-desc">${escapeHTML(p.desc)}</p>
        <div class="project-footer">
          <div class="project-tech">
            ${techSpans}
          </div>
          <div class="project-actions-row">
            <button type="button" class="project-case-btn" data-case-idx="${idx}">
              <i class="fas fa-book-open"></i>
              <span>Studi Kasus</span>
            </button>
            ${hasUrl ? `
              <a href="${escapeHTML(p.url)}" target="_blank" rel="noopener noreferrer" class="project-visit-btn">
                <span>Kunjungi</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </a>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');

  updateCarouselPosition();
}

// Sync Landing Page Content & Social Links from API / LocalStorage
async function syncLandingContent() {
  // First load from local storage if available for instant UI update
  try {
    const localSocial = localStorage.getItem('admin_social_data');
    if (localSocial) {
      applySocialLinks(JSON.parse(localSocial));
    }
  } catch (e) {
    console.warn('LocalStorage social read error:', e);
  }

  try {
    const res = await fetch('/api/content');
    const json = await res.json();
    if (json.success && json.data) {
      if (json.data.hero) {
        const { hero } = json.data;
        const subtitleEl = document.querySelector('.hero-subtitle');
        const titleEl = document.querySelector('.hero-title');
        const taglineEl = document.querySelector('.hero-tagline');
        const descEl = document.querySelector('.hero-description');

        if (subtitleEl && hero.subtitle) subtitleEl.textContent = hero.subtitle;
        if (titleEl && hero.titleLine1) titleEl.innerHTML = `${escapeHTML(hero.titleLine1)}<br>${escapeHTML(hero.titleLine2 || '')}`;
        if (taglineEl && hero.tagline) taglineEl.textContent = hero.tagline;
        if (descEl && hero.description) descEl.textContent = hero.description;
      }

      if (json.data.projects) {
        renderProjectsCards(json.data.projects);
      }

      if (json.data.social) {
        applySocialLinks(json.data.social);
      }
    }
  } catch (e) {
    // Keep default content if offline
  }
}

// Initial load
loadNews();
syncLandingContent();
initProjectsCarousel();


