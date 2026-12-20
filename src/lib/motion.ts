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
