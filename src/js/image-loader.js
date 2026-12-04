/**
 * Elegant Skeleton Shimmer & Progressive Blur-Up Image Loader
 * Ultra-lightweight, GPU-accelerated, zero-dependency.
 * Prevents jagged / line-by-line chunk rendering with smooth blur transition.
 */

export function setupImageSkeleton(img) {
  if (!img || img.dataset.skeletonInit === 'true') return;
  img.dataset.skeletonInit = 'true';

  // Do not interfere with special animated hero photo in about page (has its own delayed entrance)
  if (img.classList.contains('about-hero-photo') || img.closest('.about-photo-entrance')) {
    img.classList.add('is-loaded');
    return;
  }

  img.classList.add('skeleton-img');

  const parent = img.parentElement;
  if (parent && !parent.classList.contains('skeleton-wrap')) {
    parent.classList.add('skeleton-wrap');
  }

  const markLoaded = (instant = false) => {
    if (instant) {
      img.classList.add('is-instant');
    }
    img.classList.add('is-loaded');
    if (parent) parent.classList.add('is-loaded');
  };

  // If already fully loaded from cache
  if (img.complete && img.naturalWidth > 0) {
    markLoaded(true);
    return;
  }

  // Handle load with off-thread decode to prevent main-thread jank
  const onLoad = () => {
    if ('decode' in img) {
      img.decode()
        .then(() => markLoaded(false))
        .catch(() => markLoaded(false));
    } else {
      markLoaded(false);
    }
  };

  img.addEventListener('load', onLoad, { once: true });
  img.addEventListener('error', () => markLoaded(false), { once: true });
}

export function setupVideoSkeleton(video) {
  if (!video || video.dataset.skeletonInit === 'true') return;
  video.dataset.skeletonInit = 'true';

  video.classList.add('skeleton-img');

  const parent = video.parentElement;
  if (parent && !parent.classList.contains('skeleton-wrap')) {
    parent.classList.add('skeleton-wrap');
  }

  let marked = false;
  const markLoaded = (instant = false) => {
    if (marked) return;
    marked = true;
    if (instant) {
      video.classList.add('is-instant');
    }
    video.classList.add('is-loaded');
    if (parent) parent.classList.add('is-loaded');
  };

  const previewTime = parseFloat(video.dataset.previewTime || '');
  const hasPreviewSeek = Number.isFinite(previewTime);

  if (video.readyState >= 2 && (!hasPreviewSeek || Math.abs(video.currentTime - previewTime) < 0.5)) {
    markLoaded(true);
    return;
  }

  if (hasPreviewSeek) {
    // Wait until browser finishes seeking to previewTime (e.g. 4s) so the exact preview frame fades in
    video.addEventListener('seeked', () => markLoaded(false), { once: true });
    // Safety fallback if loadeddata fires without seeked
    setTimeout(() => {
      if (video.readyState >= 2) markLoaded(false);
    }, 1500);
  } else {
    video.addEventListener('loadeddata', () => markLoaded(false), { once: true });
  }

  video.addEventListener('error', () => markLoaded(false), { once: true });
}

export function initImageSkeletonLoading(root = document) {
  if (!root) return;
  root.querySelectorAll('img').forEach(setupImageSkeleton);
  root.querySelectorAll('video').forEach(setupVideoSkeleton);
}

// Global MutationObserver to automatically catch dynamically rendered images & videos
let observerInitialized = false;
export function initSkeletonObserver() {
  if (observerInitialized || typeof window === 'undefined') return;
  observerInitialized = true;

  initImageSkeletonLoading(document);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.tagName === 'IMG') {
            setupImageSkeleton(node);
          } else if (node.tagName === 'VIDEO') {
            setupVideoSkeleton(node);
          } else if (node.querySelectorAll) {
            node.querySelectorAll('img').forEach(setupImageSkeleton);
            node.querySelectorAll('video').forEach(setupVideoSkeleton);
          }
        }
      }
    }
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }
}
