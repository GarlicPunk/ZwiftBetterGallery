// ==UserScript==
// @name         Zwift Better Gallery (Next/Prev)
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  Adds Next/Prev buttons, keyboard navigation, and full-size media resolution to Zwift activity pages
// @author       You
// @match        *://*.zwift.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    let mediaItems = [];
    let currentIndex = 0;
    let overlay = null;

    function isLikelyMediaUrl(url) {
        return /\.(jpe?g|png|webp|gif|mp4|webm|mov)(\?|$)/i.test(url) || /^https?:\/\//i.test(url);
    }

    function stripSizeSuffix(urlStr) {
        try {
            const parsed = new URL(urlStr, location.href);
            // Strip trailing _256, _512, _1024, etc. at the end of the path or before an extension
            parsed.pathname = parsed.pathname.replace(/_\d+(?=(?:\.[^./]+)?$)/, '');
            return parsed.toString();
        } catch {
            return urlStr.replace(/_\d+(?=(?:\.[^./?#]+)?(?:[?#]|$))/, '');
        }
    }

    function resolveFullUrl(el, rawSrc) {
        if (!rawSrc) return '';

        // 1. Check if wrapped in a link pointing directly to a media file
        const link = el.closest('a[href]');
        if (link && link.href && /\.(jpe?g|png|webp|gif|mp4|webm|mov)(\?|$)/i.test(link.href)) {
            return link.href;
        }

        // 2. Check common data-* attributes used for full-res images/videos
        const dataAttrs = ['data-full', 'data-src', 'data-original', 'data-large', 'data-url', 'data-video-src'];
        for (const attr of dataAttrs) {
            const val = el.getAttribute(attr) || (link && link.getAttribute(attr));
            if (val && isLikelyMediaUrl(val)) {
                try {
                    return stripSizeSuffix(new URL(val, location.href).href);
                } catch {
                    // Ignore malformed URLs and continue
                }
            }
        }

        // 3. Pick the widest image from srcset if available
        if (el.srcset) {
            const candidates = el.srcset
                .split(',')
                .map(part => part.trim().split(/\s+/))
                .map(([url, descriptor]) => ({
                    url,
                    width: descriptor && descriptor.endsWith('w') ? parseInt(descriptor, 10) : 0
                }))
                .filter(item => item.url);

            if (candidates.length) {
                candidates.sort((a, b) => b.width - a.width);
                try {
                    return new URL(candidates[0].url, location.href).href;
                } catch {
                    return candidates[0].url;
                }
            }
        }

        // 4. Fallback: strip Zwift's _256-style size suffix while keeping query params intact
        try {
            return stripSizeSuffix(new URL(rawSrc, location.href).href);
        } catch {
            return stripSizeSuffix(rawSrc);
        }
    }

    function createOverlay() {
        if (overlay) return;

        overlay = document.createElement('div');
        overlay.id = 'zwift-custom-lightbox';
        overlay.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.9);
            display: none;
            align-items: center;
            justify-content: center;
            z-index: 999999;
            user-select: none;
            font-family: sans-serif;
        `;

        overlay.innerHTML = `
            <button id="zlb-prev" title="Previous (Left Arrow)" style="
                position: absolute; left: 20px; top: 50%; transform: translateY(-50%);
                background: rgba(255,255,255,0.15); color: #fff; border: none;
                font-size: 32px; width: 52px; height: 52px; border-radius: 50%;
                cursor: pointer; display: flex; align-items: center; justify-content: center;
            ">&#10094;</button>

            <div id="zlb-content" style="
                max-width: 85vw; max-height: 85vh; display: flex;
                align-items: center; justify-content: center;
            "></div>

            <button id="zlb-next" title="Next (Right Arrow)" style="
                position: absolute; right: 20px; top: 50%; transform: translateY(-50%);
                background: rgba(255,255,255,0.15); color: #fff; border: none;
                font-size: 32px; width: 52px; height: 52px; border-radius: 50%;
                cursor: pointer; display: flex; align-items: center; justify-content: center;
            ">&#10095;</button>

            <button id="zlb-close" title="Close (Esc)" style="
                position: absolute; top: 20px; right: 24px;
                background: rgba(255,255,255,0.15); color: #fff; border: none;
                font-size: 24px; width: 42px; height: 42px; border-radius: 50%;
                cursor: pointer;
            ">&times;</button>

            <div id="zlb-counter" style="
                position: absolute; bottom: 20px; color: #ddd;
                font-size: 14px; background: rgba(0,0,0,0.5);
                padding: 4px 12px; border-radius: 12px;
            "></div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector('#zlb-prev').addEventListener('click', (e) => {
            e.stopPropagation();
            showMedia(currentIndex - 1);
        });

        overlay.querySelector('#zlb-next').addEventListener('click', (e) => {
            e.stopPropagation();
            showMedia(currentIndex + 1);
        });

        overlay.querySelector('#zlb-close').addEventListener('click', closeOverlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeOverlay();
        });

        document.addEventListener('keydown', (e) => {
            if (overlay.style.display !== 'flex') return;
            if (e.key === 'ArrowRight') showMedia(currentIndex + 1);
            if (e.key === 'ArrowLeft') showMedia(currentIndex - 1);
            if (e.key === 'Escape') closeOverlay();
        });
    }

    function showMedia(index) {
        if (!mediaItems.length) return;
        currentIndex = (index + mediaItems.length) % mediaItems.length;
        const item = mediaItems[currentIndex];
        const container = overlay.querySelector('#zlb-content');
        const counter = overlay.querySelector('#zlb-counter');

        container.innerHTML = '';

        if (item.type === 'video') {
            const video = document.createElement('video');
            video.src = item.src;
            video.controls = true;
            video.autoplay = true;
            video.loop = true;
            video.style.cssText = 'max-width: 85vw; max-height: 85vh; border-radius: 6px; box-shadow: 0 8px 30px rgba(0,0,0,0.6);';
            container.appendChild(video);
        } else {
            const img = document.createElement('img');
            img.src = item.src;
            img.style.cssText = 'max-width: 85vw; max-height: 85vh; border-radius: 6px; box-shadow: 0 8px 30px rgba(0,0,0,0.6); object-fit: contain;';
            container.appendChild(img);
        }

        counter.textContent = `${currentIndex + 1} / ${mediaItems.length}`;
        overlay.style.display = 'flex';
    }

    function closeOverlay() {
        if (!overlay) return;
        const video = overlay.querySelector('video');
        if (video) video.pause();
        overlay.style.display = 'none';
    }

    function scanMedia() {
        const candidates = Array.from(document.querySelectorAll('main img, main video, [class*="activity"] img, [class*="activity"] video, [class*="media"] img, [class*="media"] video'));
        const found = [];
        const seenSrc = new Set();

        candidates.forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.width < 120 || rect.height < 80) return;

            let rawSrc = '';
            let type = 'image';

            if (el.tagName.toLowerCase() === 'video') {
                type = 'video';
                const sourceEl = el.querySelector('source');
                rawSrc = el.currentSrc || el.src || (sourceEl ? (sourceEl.src || sourceEl.getAttribute('src') || '') : '');
            } else {
                // Skip unloaded or broken images
                if (!el.complete || el.naturalWidth === 0) return;
                rawSrc = el.currentSrc || el.src || el.getAttribute('src') || '';
            }

            rawSrc = (rawSrc || '').trim();
            if (
                !rawSrc ||
                rawSrc === 'about:blank' ||
                rawSrc.startsWith('data:') ||
                rawSrc.startsWith('blob:') ||
                /\/images\/blank\.png|blank\.png/i.test(rawSrc)
            ) return;

            // Keep Zwift media assets and skip unrelated graphics
            if (type === 'image' && !/zwift\.com|amazonaws\.com/i.test(rawSrc)) return;

            const src = resolveFullUrl(el, rawSrc);
            if (!src || seenSrc.has(src)) return;
            seenSrc.add(src);

            found.push({ el, src, type });

            if (!el.dataset.zlbBound) {
                el.dataset.zlbBound = 'true';
                el.style.cursor = 'pointer';
                el.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    scanMedia();
                    const idx = mediaItems.findIndex(m => m.src === src);
                    showMedia(idx >= 0 ? idx : 0);
                }, true);
            }
        });

        mediaItems = found;
        console.log('Zwift Lightbox items:', mediaItems);
    }

    createOverlay();
    const observer = new MutationObserver(() => scanMedia());
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(scanMedia, 1500);
})();
