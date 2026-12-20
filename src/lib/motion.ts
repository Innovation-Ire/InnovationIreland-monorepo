import type { Action } from 'svelte/action';

const reducedMotion = () =>
	typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fades/slides an element in the first time it enters the viewport. `index` staggers siblings. */
export const reveal: Action<HTMLElement, number | undefined> = (node, index = 0) => {
	if (reducedMotion() || typeof IntersectionObserver === 'undefined') return;

	node.style.setProperty('--i', String(index));
	node.setAttribute('data-reveal', '');

	const io = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					node.setAttribute('data-shown', '');
					io.disconnect();
				}
			}
		},
		{ rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
	);
	io.observe(node);

	return { destroy: () => io.disconnect() };
};

/* One shared scroll/resize listener drives every `scrollProgress` element. */
const tracked = new Set<HTMLElement>();
let frame = 0;

function update() {
	frame = 0;
	const vh = window.innerHeight;
	for (const node of tracked) {
		const r = node.getBoundingClientRect();
		const p = (vh - r.top) / (vh + r.height);
		node.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(4));
	}
}

function schedule() {
	if (!frame) frame = requestAnimationFrame(update);
}

/**
 * Writes `--p` on the element: 0 as its top enters the bottom of the viewport,
 * 1 once its bottom leaves the top. CSS turns that into transforms.
 */
export const scrollProgress: Action<HTMLElement> = (node) => {
	if (reducedMotion()) {
		node.style.setProperty('--p', '0.5');
		return;
	}
	if (tracked.size === 0) {
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule);
	}
	tracked.add(node);
	schedule();

	return {
		destroy() {
			tracked.delete(node);
			if (tracked.size === 0) {
				window.removeEventListener('scroll', schedule);
				window.removeEventListener('resize', schedule);
			}
		}
	};
};

/* shared so the last sticker picked up always lands on top of the others */
let topLayer = 10;

/**
 * Lets the pointer pick an element up and move it around inside the nearest
 * `[data-drag-area]` (or its positioned parent). Moves with `translate`, so it never
 * fights the element's own transform. Sets `data-dragging` while held.
 */
export const drag: Action<HTMLElement, boolean | undefined> = (node, enabled = true) => {
	if (!enabled) return;
	let startX = 0;
	let startY = 0;
	let x = 0;
	let y = 0;
	let bounds = { left: 0, right: 0, top: 0, bottom: 0 };

	function down(e: PointerEvent) {
		if (e.button !== 0) return;
		e.preventDefault();
		node.setPointerCapture(e.pointerId);
		startX = e.clientX - x;
		startY = e.clientY - y;
		const area = (
			node.closest('[data-drag-area]') ?? node.offsetParent ?? document.body
		).getBoundingClientRect();
		const r = node.getBoundingClientRect();
		// how far it can travel from where it is now before leaving the parent
		bounds = {
			left: x - (r.left - area.left),
			right: x + (area.right - r.right),
			top: y - (r.top - area.top),
			bottom: y + (area.bottom - r.bottom)
		};
		node.style.zIndex = String(++topLayer);
		node.setAttribute('data-dragging', '');
	}

	function move(e: PointerEvent) {
		if (!node.hasPointerCapture(e.pointerId)) return;
		x = Math.min(bounds.right, Math.max(bounds.left, e.clientX - startX));
		y = Math.min(bounds.bottom, Math.max(bounds.top, e.clientY - startY));
		node.style.translate = `${x}px ${y}px`;
	}

	function up(e: PointerEvent) {
		if (node.hasPointerCapture(e.pointerId)) node.releasePointerCapture(e.pointerId);
		node.removeAttribute('data-dragging');
	}

	node.addEventListener('pointerdown', down);
	node.addEventListener('pointermove', move);
	node.addEventListener('pointerup', up);
	node.addEventListener('pointercancel', up);

	return {
		destroy() {
			node.removeEventListener('pointerdown', down);
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerup', up);
			node.removeEventListener('pointercancel', up);
		}
	};
};

/** Pointer-driven 3D tilt. Sets `--rx`/`--ry` in degrees; the element's CSS applies them. */
export const tilt: Action<HTMLElement, number | undefined> = (node, max = 8) => {
	if (reducedMotion()) return;

	function move(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		const r = node.getBoundingClientRect();
		const x = (e.clientX - r.left) / r.width - 0.5;
		const y = (e.clientY - r.top) / r.height - 0.5;
		node.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
		node.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
		node.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`);
		node.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`);
	}

	function leave() {
		node.style.setProperty('--rx', '0deg');
		node.style.setProperty('--ry', '0deg');
		node.style.removeProperty('--mx');
		node.style.removeProperty('--my');
	}

	node.addEventListener('pointermove', move);
	node.addEventListener('pointerleave', leave);

	return {
		destroy() {
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerleave', leave);
		}
	};
};
