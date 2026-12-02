'use strict';

document.documentElement.classList.add('js-enabled');

const NAVIGATION_SCROLL_OFFSET = 40;
const BACK_TO_TOP_SCROLL_OFFSET = 400;
const RIPPLE_DURATION_MS = 550;
const SUCCESS_MESSAGE_DURATION_MS = 5000;
const MOBILE_MENU_BREAKPOINT = 860;
const MINIMUM_MESSAGE_LENGTH = 10;
const WHATSAPP_NUMBER = '5519989106545';
const WORD_REVEAL_START = 0.85;
const WORD_REVEAL_END = 0.5;
const PIXEL_REVEAL_COLUMNS = 12;
const PIXEL_REVEAL_ROWS = 9;
const PIXEL_REVEAL_DURATION_MS = 700;
const DECK_THROW_THRESHOLD = 90;
const DECK_THROW_DURATION_MS = 380;
const DECK_THROW_LIFT = 60;
const DECK_THROW_ROTATION = 24;
const DECK_DRAG_ROTATION = 0.05;
const DECK_DRAG_VERTICAL_FACTOR = 0.35;
const DECK_TILT_ANGLE = 12;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const siteNavigation = document.getElementById('siteNavigation');
const mobileMenuToggle = document.getElementById('mobileMenuToggle');
const mobileMenu = document.getElementById('mobileMenu');
const mobileMenuLinks = document.querySelectorAll('.mobile-menu__link');
const backToTopButton = document.getElementById('backToTopButton');
const revealElements = document.querySelectorAll('.reveal-on-scroll, .reveal-stagger');
const staggerGroups = document.querySelectorAll('.reveal-stagger, .project__content');
const heroSection = document.getElementById('inicio');
const wordRevealElement = document.querySelector('[data-word-reveal]');
const devcomiaScreen = document.getElementById('devcomiaScreen');
const animatedButtons = document.querySelectorAll('.btn, .back-to-top');
const contactForm = document.getElementById('contactForm');
const contactSubjectInput = document.getElementById('contactSubject');
const contactSuccessMessage = document.getElementById('contactSuccessMessage');
const footerCurrentYear = document.getElementById('footerCurrentYear');
const projectsDeck = document.getElementById('projectsDeck');
const projectItems = Array.from(document.querySelectorAll('.projects-deck__item'));
const projectCards = projectItems.map((item) => item.querySelector('.project__card'));
const projectsCounter = document.getElementById('projectsCounter');
const projectsStatus = document.getElementById('projectsStatus');
const projectsPreviousButton = document.getElementById('projectsPreviousButton');
const projectsNextButton = document.getElementById('projectsNextButton');
const projectOrder = [...projectItems.keys()];

const contactFields = [
	{
		input: document.getElementById('contactName'),
		error: document.getElementById('contactNameError'),
		isValid: (value) => value.length > 0,
		message: 'Informe seu nome.'
	},
	{
		input: document.getElementById('contactMessage'),
		error: document.getElementById('contactMessageError'),
		isValid: (value) => value.length >= MINIMUM_MESSAGE_LENGTH,
		message: `A mensagem precisa ter pelo menos ${MINIMUM_MESSAGE_LENGTH} caracteres.`
	}
];

let revealWords = [];
let isScrollUpdateScheduled = false;
let isDeckAnimating = false;
let cardDrag = null;

function updateScrollState() {
	const scrollPosition = window.scrollY;

	siteNavigation?.classList.toggle('scrolled', scrollPosition > NAVIGATION_SCROLL_OFFSET);
	backToTopButton?.classList.toggle('show', scrollPosition > BACK_TO_TOP_SCROLL_OFFSET);
}

function clamp(value, minimum, maximum) {
	return Math.min(Math.max(value, minimum), maximum);
}

function updateScrollProgress() {
	const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
	const pageProgress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
	const heroProgress = heroSection ? window.scrollY / heroSection.offsetHeight : 1;

	document.documentElement.style.setProperty('--scroll-progress', clamp(pageProgress, 0, 1).toFixed(4));
	document.documentElement.style.setProperty('--hero-progress', clamp(heroProgress, 0, 1).toFixed(4));
}

function splitIntoWords(element) {
	Array.from(element.childNodes).forEach((node) => {
		if (node.nodeType === Node.ELEMENT_NODE) {
			splitIntoWords(node);
			return;
		}

		if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) {
			return;
		}

		const fragment = document.createDocumentFragment();

		node.textContent.match(/^\s+|\S+\s*/g).forEach((part) => {
			if (!part.trim()) {
				fragment.append(part);
				return;
			}

			const word = document.createElement('span');

			word.className = 'reveal-word';
			word.textContent = part;
			fragment.append(word);
		});

		node.replaceWith(fragment);
	});
}

function updateWordReveal() {
	if (revealWords.length === 0) {
		return;
	}

	const bounds = wordRevealElement.getBoundingClientRect();
	const startLine = window.innerHeight * WORD_REVEAL_START;
	const endLine = window.innerHeight * WORD_REVEAL_END;
	const progress = clamp((startLine - bounds.top) / (startLine - endLine + bounds.height), 0, 1);
	const litWordsCount = Math.round(progress * revealWords.length);

	revealWords.forEach((word, index) => {
		word.classList.toggle('is-lit', index < litWordsCount);
	});
}

function updateScrollEffects() {
	updateScrollState();
	updateScrollProgress();
	updateWordReveal();
	isScrollUpdateScheduled = false;
}

function scheduleScrollEffects() {
	if (isScrollUpdateScheduled) {
		return;
	}

	isScrollUpdateScheduled = true;
	requestAnimationFrame(updateScrollEffects);
}

function startWordReveal() {
	if (!wordRevealElement || prefersReducedMotion) {
		return;
	}

	splitIntoWords(wordRevealElement);
	revealWords = Array.from(wordRevealElement.querySelectorAll('.reveal-word'));
}

function createPixelReveal() {
	if (!devcomiaScreen || prefersReducedMotion) {
		return;
	}

	const pixelLayer = document.createElement('div');

	pixelLayer.className = 'devcomia__pixels';
	pixelLayer.setAttribute('aria-hidden', 'true');

	for (let index = 0; index < PIXEL_REVEAL_COLUMNS * PIXEL_REVEAL_ROWS; index++) {
		const pixel = document.createElement('span');

		pixel.className = 'devcomia__pixel';
		pixel.style.setProperty('--pixel-delay', `${Math.round(Math.random() * PIXEL_REVEAL_DURATION_MS)}ms`);
		pixelLayer.append(pixel);
	}

	devcomiaScreen.append(pixelLayer);
}

function prepareStaggerGroups() {
	staggerGroups.forEach((group) => {
		Array.from(group.children).forEach((child, index) => {
			child.style.setProperty('--stagger-index', index);
		});
	});
}

function scrollToTop() {
	window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
}

function setMobileMenuState(isOpen) {
	if (!mobileMenu || !mobileMenuToggle) {
		return;
	}

	mobileMenu.classList.toggle('open', isOpen);
	mobileMenu.setAttribute('aria-hidden', String(!isOpen));
	mobileMenuToggle.setAttribute('aria-expanded', String(isOpen));
	mobileMenuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
	document.body.style.overflow = isOpen ? 'hidden' : '';
}

function toggleMobileMenu() {
	const isMenuOpen = mobileMenu?.classList.contains('open');

	setMobileMenuState(!isMenuOpen);
}

function closeMobileMenu() {
	setMobileMenuState(false);
}

function closeMobileMenuOnEscape(event) {
	if (event.key === 'Escape' && mobileMenu?.classList.contains('open')) {
		closeMobileMenu();
		mobileMenuToggle.focus();
	}
}

function closeMobileMenuOnDesktop() {
	if (window.innerWidth > MOBILE_MENU_BREAKPOINT) {
		closeMobileMenu();
	}
}

function handleResize() {
	closeMobileMenuOnDesktop();
	scheduleScrollEffects();
}

function revealElement(element) {
	element.classList.add('visible');
}

function handleRevealIntersection(entries, observer) {
	entries.forEach((entry) => {
		if (!entry.isIntersecting) {
			return;
		}

		revealElement(entry.target);
		observer.unobserve(entry.target);
	});
}

function startScrollAnimations() {
	if (prefersReducedMotion || !('IntersectionObserver' in window)) {
		revealElements.forEach(revealElement);
		return;
	}

	const revealObserver = new IntersectionObserver(handleRevealIntersection, {
		threshold: 0.1,
		rootMargin: '0px 0px -40px 0px'
	});

	revealElements.forEach((element) => revealObserver.observe(element));
}

function createButtonRipple(event) {
	if (prefersReducedMotion) {
		return;
	}

	const button = event.currentTarget;
	const buttonBounds = button.getBoundingClientRect();
	const rippleSize = Math.max(buttonBounds.width, buttonBounds.height);
	const ripple = document.createElement('span');

	ripple.className = 'button-ripple';
	ripple.style.width = `${rippleSize}px`;
	ripple.style.height = `${rippleSize}px`;
	ripple.style.left = `${event.clientX - buttonBounds.left - rippleSize / 2}px`;
	ripple.style.top = `${event.clientY - buttonBounds.top - rippleSize / 2}px`;

	button.appendChild(ripple);

	ripple.animate(
		[
			{ transform: 'scale(0)', opacity: 0.35 },
			{ transform: 'scale(2.2)', opacity: 0 }
		],
		{ duration: RIPPLE_DURATION_MS, easing: 'ease-out' }
	).onfinish = () => ripple.remove();
}

function formatProjectNumber(number) {
	return String(number).padStart(2, '0');
}

function getTopProjectCard() {
	return projectCards[projectOrder[0]];
}

function renderProjectsDeck() {
	const topProjectIndex = projectOrder[0];
	const topProjectTitle = projectItems[topProjectIndex].querySelector('.project__title').textContent;

	projectOrder.forEach((projectIndex, position) => {
		const item = projectItems[projectIndex];

		item.style.setProperty('--deck-position', position);
		item.classList.toggle('is-active', position === 0);
		item.inert = position !== 0;
	});

	projectsCounter.textContent = `${formatProjectNumber(topProjectIndex + 1)} / ${formatProjectNumber(projectItems.length)}`;
	projectsStatus.textContent = `Projeto ${topProjectIndex + 1} de ${projectItems.length}: ${topProjectTitle}`;
}

function setCardOffset(card, offsetX, offsetY, rotation) {
	card.style.setProperty('--drag-x', `${offsetX}px`);
	card.style.setProperty('--drag-y', `${offsetY}px`);
	card.style.setProperty('--drag-rotate', `${rotation}deg`);
}

function clearCardOffset(card) {
	card.style.removeProperty('--drag-x');
	card.style.removeProperty('--drag-y');
	card.style.removeProperty('--drag-rotate');
}

function resetCardTilt(card) {
	card.classList.remove('is-tilting');
	card.style.removeProperty('--tilt-x');
	card.style.removeProperty('--tilt-y');
}

function markProjectsDeckAsTouched() {
	projectsDeck.classList.add('projects-deck--touched');
}

function sendTopCardToBack() {
	projectOrder.push(projectOrder.shift());
	renderProjectsDeck();
}

function throwTopCard(direction) {
	if (isDeckAnimating) {
		return;
	}

	const card = getTopProjectCard();

	markProjectsDeckAsTouched();
	resetCardTilt(card);

	if (prefersReducedMotion) {
		sendTopCardToBack();
		return;
	}

	isDeckAnimating = true;
	setCardOffset(card, direction * projectsDeck.offsetWidth, -DECK_THROW_LIFT, direction * DECK_THROW_ROTATION);

	setTimeout(() => {
		clearCardOffset(card);
		sendTopCardToBack();
		isDeckAnimating = false;
	}, DECK_THROW_DURATION_MS);
}

function bringBackLastCard() {
	if (isDeckAnimating) {
		return;
	}

	markProjectsDeckAsTouched();
	resetCardTilt(getTopProjectCard());
	projectOrder.unshift(projectOrder.pop());

	const card = getTopProjectCard();

	if (!prefersReducedMotion) {
		card.classList.add('is-entering');
		setCardOffset(card, -projectsDeck.offsetWidth, -DECK_THROW_LIFT, -DECK_THROW_ROTATION);
		card.getBoundingClientRect();
		card.classList.remove('is-entering');
		clearCardOffset(card);
	}

	renderProjectsDeck();
}

function showNextProject() {
	throwTopCard(-1);
}

function showPreviousProject() {
	bringBackLastCard();
}

function handleProjectsKeydown(event) {
	if (event.key === 'ArrowLeft') {
		event.preventDefault();
		showPreviousProject();
	}

	if (event.key === 'ArrowRight') {
		event.preventDefault();
		showNextProject();
	}
}

function tiltCard(event) {
	const card = event.currentTarget;
	const bounds = card.getBoundingClientRect();
	const pointerX = (event.clientX - bounds.left) / bounds.width;
	const pointerY = (event.clientY - bounds.top) / bounds.height;

	card.classList.add('is-tilting');
	card.style.setProperty('--tilt-x', `${(0.5 - pointerY) * DECK_TILT_ANGLE}deg`);
	card.style.setProperty('--tilt-y', `${(pointerX - 0.5) * DECK_TILT_ANGLE}deg`);
	card.style.setProperty('--glare-x', `${pointerX * 100}%`);
	card.style.setProperty('--glare-y', `${pointerY * 100}%`);
}

function startCardDrag(event) {
	const card = event.currentTarget;

	if (event.button !== 0 || isDeckAnimating) {
		return;
	}

	cardDrag = { card, startX: event.clientX, startY: event.clientY };
	card.setPointerCapture(event.pointerId);
	resetCardTilt(card);
	card.classList.add('is-dragging');
}

function moveCard(event) {
	if (cardDrag) {
		const offsetX = event.clientX - cardDrag.startX;
		const offsetY = (event.clientY - cardDrag.startY) * DECK_DRAG_VERTICAL_FACTOR;

		setCardOffset(cardDrag.card, offsetX, offsetY, offsetX * DECK_DRAG_ROTATION);
		return;
	}

	if (event.pointerType === 'mouse' && !prefersReducedMotion && !isDeckAnimating) {
		tiltCard(event);
	}
}

function endCardDrag(event) {
	if (!cardDrag) {
		return;
	}

	const { card, startX } = cardDrag;
	const offsetX = event.clientX - startX;

	cardDrag = null;
	card.classList.remove('is-dragging');

	if (event.type === 'pointerup' && Math.abs(offsetX) > DECK_THROW_THRESHOLD) {
		throwTopCard(Math.sign(offsetX));
		return;
	}

	clearCardOffset(card);
}

function startProjectsDeck() {
	projectsDeck.style.setProperty('--deck-count', projectItems.length);
	projectsDeck.classList.add('projects-deck--ready');
	projectsDeck.addEventListener('keydown', handleProjectsKeydown);
	projectsPreviousButton?.addEventListener('click', showPreviousProject);
	projectsNextButton?.addEventListener('click', showNextProject);

	projectCards.forEach((card) => {
		card.addEventListener('pointerdown', startCardDrag);
		card.addEventListener('pointermove', moveCard);
		card.addEventListener('pointerup', endCardDrag);
		card.addEventListener('pointercancel', endCardDrag);
		card.addEventListener('pointerleave', () => resetCardTilt(card));
	});

	renderProjectsDeck();
}

function showFieldError(field) {
	field.input.classList.add('error');
	field.input.setAttribute('aria-invalid', 'true');
	field.error.textContent = field.message;
	field.error.classList.add('show');
}

function clearFieldError(field) {
	field.input.classList.remove('error');
	field.input.setAttribute('aria-invalid', 'false');
	field.error.textContent = '';
	field.error.classList.remove('show');
}

function validateContactForm() {
	let isFormValid = true;

	contactFields.forEach((field) => {
		clearFieldError(field);

		if (!field.isValid(field.input.value.trim())) {
			showFieldError(field);
			isFormValid = false;
		}
	});

	return isFormValid;
}

function buildWhatsAppMessage() {
	const [nameField, messageField] = contactFields;
	const subject = contactSubjectInput?.value.trim();
	const lines = [`Olá, Guilherme! Meu nome é ${nameField.input.value.trim()}.`];

	if (subject) {
		lines.push(`Assunto: ${subject}`);
	}

	lines.push('', messageField.input.value.trim());

	return lines.join('\n');
}

function hideSuccessMessage() {
	contactSuccessMessage.classList.remove('show');
}

function openWhatsApp() {
	const whatsAppUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage())}`;

	window.open(whatsAppUrl, '_blank', 'noopener');
	contactForm.reset();
	contactSuccessMessage.textContent = 'Abrimos o WhatsApp com a sua mensagem pronta. É só tocar em enviar.';
	contactSuccessMessage.classList.add('show');
	setTimeout(hideSuccessMessage, SUCCESS_MESSAGE_DURATION_MS);
}

function handleContactSubmit(event) {
	event.preventDefault();

	if (!validateContactForm()) {
		const firstInvalidField = contactFields.find((field) => field.input.classList.contains('error'));

		firstInvalidField.input.focus();
		return;
	}

	openWhatsApp();
}

function updateFooterYear() {
	if (footerCurrentYear) {
		footerCurrentYear.textContent = new Date().getFullYear();
	}
}

window.addEventListener('scroll', scheduleScrollEffects, { passive: true });
window.addEventListener('resize', handleResize);
document.addEventListener('keydown', closeMobileMenuOnEscape);
backToTopButton?.addEventListener('click', scrollToTop);
mobileMenuToggle?.addEventListener('click', toggleMobileMenu);
mobileMenuLinks.forEach((link) => link.addEventListener('click', closeMobileMenu));
animatedButtons.forEach((button) => button.addEventListener('pointerdown', createButtonRipple));

if (contactForm && contactSuccessMessage && contactFields.every((field) => field.input && field.error)) {
	contactForm.addEventListener('submit', handleContactSubmit);
	contactFields.forEach((field) => {
		field.input.addEventListener('input', () => clearFieldError(field));
	});
}

if (projectsDeck && projectsCounter && projectsStatus && projectItems.length > 0) {
	startProjectsDeck();
}

startWordReveal();
createPixelReveal();
prepareStaggerGroups();
updateScrollEffects();
updateFooterYear();
startScrollAnimations();