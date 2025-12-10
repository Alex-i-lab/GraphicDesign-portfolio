document.addEventListener('DOMContentLoaded', () => {
	const form = document.getElementById('contact-form');
	const feedback = document.getElementById('contact-feedback');
	const yearEl = document.getElementById('year');

	if (yearEl) yearEl.textContent = new Date().getFullYear();

	// quick page-load reveal: add `.page-loaded` to body to trigger a short entrance
	setTimeout(() => document.body.classList.add('page-loaded'), 20);

	// Reveal-on-scroll: add .reveal to commonly animated blocks and use IntersectionObserver
	(function setupReveals(){
		const selectors = [
			'header.site-header',
			'.hero-title',
			'.hero-split-content',
			'.logo-grid .logo-item',
			'.project-case-study',
			'.masonry-grid .poster-item',
			'.case-study-visual',
			'.contact-form-container',
			'.skill-item'
		].join(', ');

		const nodes = Array.from(document.querySelectorAll(selectors));
		nodes.forEach(n => n.classList.add('reveal'));

		if ('IntersectionObserver' in window) {
			const io = new IntersectionObserver((entries, obs) => {
				entries.forEach(entry => {
					if (entry.isIntersecting) {
						entry.target.classList.add('is-visible');
						obs.unobserve(entry.target);
					}
				});
			}, { threshold: 0.12 });
			nodes.forEach(n => io.observe(n));
		} else {
			// fallback: make them visible immediately
			nodes.forEach(n => n.classList.add('is-visible'));
		}
	})();

	// ===== Mobile sliders and hamburger menu (only active on small screens) =====

	function initMobileUI() {
		const isMobile = window.matchMedia('(max-width: 768px)').matches;
		// Burger menu toggle
		const navToggle = document.getElementById('nav-toggle');
		const mainNav = document.getElementById('main-navigation');
		if (navToggle && mainNav) {
			// Ensure nav is hidden by default on mobile via inline style (defensive)
			if (isMobile) {
				mainNav.style.display = mainNav.classList.contains('open') ? 'flex' : 'none';
				navToggle.setAttribute('aria-expanded', mainNav.classList.contains('open') ? 'true' : 'false');
			} else {
				// reset styles for desktop
				mainNav.style.display = '';
				mainNav.classList.remove('open');
				navToggle.setAttribute('aria-expanded', 'false');
			}

			navToggle.addEventListener('click', () => {
				const isOpen = mainNav.classList.toggle('open');
				// toggle inline display to ensure visibility regardless of CSS specificity
				mainNav.style.display = isOpen ? 'flex' : 'none';
				navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
			});
		}

		// Setup sliders on mobile
		const sliderSelectors = [
			'.logo-grid',
			'.project-mockups-grid'
		];

		sliderSelectors.forEach(sel => {
			const container = document.querySelector(sel);
			if (!container) return;
			// mark as mobile slider only when mobile
			if (isMobile) container.classList.add('mobile-slider'); else container.classList.remove('mobile-slider');
		});

		// Add simple prev/next controls if on mobile and not already added
		if (isMobile) {
			sliderSelectors.forEach(sel => {
				const container = document.querySelector(sel);
				if (!container) return;
				if (container._mobileControlsAdded) return;
				const controls = document.createElement('div');
				controls.className = 'slider-controls';
				const prev = document.createElement('button');
				prev.className = 'slider-btn';
				prev.innerText = '‹';
				const next = document.createElement('button');
				next.className = 'slider-btn';
				next.innerText = '›';
				controls.appendChild(prev);
				controls.appendChild(next);
				container.parentNode.insertBefore(controls, container.nextSibling);
				// handlers: scroll by container width * 0.85
				prev.addEventListener('click', () => {
					container.scrollBy({ left: -Math.floor(container.clientWidth * 0.85), behavior: 'smooth' });
				});
				next.addEventListener('click', () => {
					container.scrollBy({ left: Math.floor(container.clientWidth * 0.85), behavior: 'smooth' });
				});
				container._mobileControlsAdded = true;
			});
		}
	}

	// Initialize now and on resize
	initMobileUI();
	let resizeTimer;
	window.addEventListener('resize', () => {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(initMobileUI, 220);
	});

	// ===== LIGHTBOX SETUP =====
	const lightbox = document.getElementById('lightbox-modal');
	const lightboxImage = document.querySelector('.lightbox-image');
	const lightboxClose = document.querySelector('.lightbox-close');
	const lightboxPrev = document.querySelector('.lightbox-prev');
	const lightboxNext = document.querySelector('.lightbox-next');
	
	let currentImageIndex = 0;
	let allImages = [];

	/*function openLightbox(imgElement) {
		allImages = Array.from(document.querySelectorAll('.logo-item img, .poster-item img, .large-mockup, .final-logo-mark'));
		currentImageIndex = allImages.indexOf(imgElement);
		if (currentImageIndex === -1) currentImageIndex = 0;

		// Try to use a higher-resolution image when available
		const fullSrc = (imgElement.dataset && imgElement.dataset.full) ? imgElement.dataset.full : getHighResSrc(imgElement.src);

		// preload the high-res image for a crisper view
		const preload = new Image();
		preload.onload = () => {
			lightboxImage.src = preload.src;
			lightboxImage.alt = imgElement.alt || '';
			lightbox.style.display = 'flex';
			document.body.style.overflow = 'hidden';
		};
		preload.onerror = () => {
			// fallback to the original src if high-res fails
			lightboxImage.src = imgElement.src;
			lightboxImage.alt = imgElement.alt || '';
			lightbox.style.display = 'flex';
			document.body.style.overflow = 'hidden';
		};
		preload.src = fullSrc;
	}
	*/

	// Heuristic to convert small thumbnail URLs (e.g. /200, /300x400) to a larger size for better lightbox clarity.
	function getHighResSrc(src) {
		try {
			let s = src;

			// If it's a picsum.photos URL, replace the size portion while preserving query string.
			if (/picsum\.photos/.test(s)) {
				// preserve any query params (e.g. ?random=31)
				const parts = s.split('?');
				const base = parts[0];
				const query = parts[1] ? `?${parts[1]}` : '';
				// If base ends with '/<number>' or '/<number>x<number>' replace with larger size
				const replaced = base.replace(/(\/)(\d{2,4})(x(\d{2,4}))?$/, (m, p, w, xh) => {
					if (xh) return `/1600x1200`;
					return `/1600`;
				});
				// If no numeric size at end, just append a large size
				if (replaced === base) s = `${base}/1600${query}`; else s = `${replaced}${query}`;
				return s;
			}

			// Generic replacements for other thumbnail patterns like '/300/400' or '/300x400' or '/300?'
			s = s.replace(/\/(\d{2,4})\/(\d{2,4})(?=\?|$)/, '/1600/1200');
			s = s.replace(/\/(\d{2,4})x(\d{2,4})(?=\?|$)/, '/1600x1200');
			s = s.replace(/\/(\d{2,4})(?=\?|$)/, '/1600');

			return s;
		} catch (err) {
			return src;
		}
	}

	function closeLightbox() {
		lightbox.style.display = 'none';
		document.body.style.overflow = 'auto';
	}

	function showNextImage() {
		currentImageIndex = (currentImageIndex + 1) % allImages.length;
		lightboxImage.src = allImages[currentImageIndex].src;
		lightboxImage.alt = allImages[currentImageIndex].alt;
	}

	function showPrevImage() {
		currentImageIndex = (currentImageIndex - 1 + allImages.length) % allImages.length;
		lightboxImage.src = allImages[currentImageIndex].src;
		lightboxImage.alt = allImages[currentImageIndex].alt;
	}

	// Helper: bind listeners to images (explicit img selectors) and report binding count
	function bindImageListeners() {
		const selector = '.logo-item img, .poster-item img, img.large-mockup, img.final-logo-mark';
		const nodes = Array.from(document.querySelectorAll(selector));
		if (!nodes.length) console.warn('Lightbox: no images found with selector', selector);
		nodes.forEach(img => {
			try {
				img.style.cursor = 'zoom-in';
				img.addEventListener('click', () => {
					console.debug('Lightbox: image clicked', img.src);
					openLightbox(img);
				});
				img.addEventListener('dblclick', () => {
					if (lightbox && lightbox.style.display === 'flex') {
						if (lightboxImage.classList.contains('zoomed')) {
							lightboxImage.classList.remove('zoomed');
						} else {
							lightboxImage.classList.add('zoomed');
						}
					}
				});
			} catch (err) {
				console.error('Lightbox: failed to bind image listener', err, img);
			}
		});
		return nodes.length;
	}

	// Add click listeners to all portfolio images
	// Disable original anchor navigation for logo links so click only opens lightbox
	document.querySelectorAll('.logo-item').forEach(anchor => {
		if (anchor && anchor.tagName === 'A') anchor.removeAttribute('href');
	});

	try {
		const count = bindImageListeners();
		console.debug('Lightbox: bound listeners to', count, 'images');
	} catch (err) {
		console.error('Lightbox: error binding image listeners', err);
	}


	// allow double-click on the lightbox image itself to toggle zoom
	if (lightboxImage) {
		lightboxImage.addEventListener('dblclick', () => {
			if (lightboxImage.classList.contains('zoomed')) lightboxImage.classList.remove('zoomed');
			else lightboxImage.classList.add('zoomed');
		});
	}

	// Lightbox controls
	if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
	if (lightboxPrev) lightboxPrev.addEventListener('click', showPrevImage);
	if (lightboxNext) lightboxNext.addEventListener('click', showNextImage);
	
	// Close on background click
	lightbox.addEventListener('click', (e) => {
		if (e.target === lightbox) closeLightbox();
	});

	// Keyboard navigation
	document.addEventListener('keydown', (e) => {
		if (lightbox.style.display === 'flex') {
			if (e.key === 'ArrowRight') showNextImage();
			if (e.key === 'ArrowLeft') showPrevImage();
			if (e.key === 'Escape') closeLightbox();
		}
	});

	if (!form) return;

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		feedback.textContent = 'Sending your message...';
		feedback.style.color = '#666';

		const nameInput = document.getElementById('name');
		const emailInput = document.getElementById('email');
		const messageInput = document.getElementById('message');

		const name = (nameInput && nameInput.value) ? nameInput.value.trim() : '';
		const email = (emailInput && emailInput.value) ? emailInput.value.trim() : '';
		const message = (messageInput && messageInput.value) ? messageInput.value.trim() : '';

		if (!name || !email || !message) {
			feedback.textContent = 'Please fill in your name, email and message.';
			feedback.style.color = '#d32f2f';
			return;
		}

		try {
			const formData = new FormData();
			formData.append('name', name);
			formData.append('email', email);
			formData.append('message', message);

			const response = await fetch('https://formspree.io/f/mldqlvba', {
				method: 'POST',
				body: formData,
				headers: {
					'Accept': 'application/json'
				}
			});

			if (response.ok) {
				feedback.textContent = '✓ Message sent successfully! I\'ll get back to you soon.';
				feedback.style.color = '#2e7d32';
				form.reset();
			} else {
				feedback.textContent = 'Error sending message. Please try again or email me directly at lexykwizera@gmail.com';
				feedback.style.color = '#d32f2f';
			}
		} catch (error) {
			feedback.textContent = 'Network error. Please check your connection and try again.';
			feedback.style.color = '#d32f2f';
			console.error('Form submission error:', error);
		}
	});
});
