// content.js - Ultra-minimal version to fix stuck status (no delays, no observers)

console.log('content.js loaded - extension active');

// Show status immediately
showTranslationStatus('Preparing translation...');

function showTranslationStatus(message, isFinal = false) {
  let overlay = document.getElementById('manhwa-translation-status');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'manhwa-translation-status';
    overlay.style.cssText = `
      position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
      background: rgba(0,0,0,0.85); color: white; padding: 12px 24px;
      border-radius: 8px; z-index: 999999; font-family: Arial; font-weight: bold;
      box-shadow: 0 4px 12px rgba(0,0,0,0.5); pointer-events: none;
      white-space: nowrap; max-width: 90vw;
    `;
    if (document.body) {
      document.body.appendChild(overlay);
    }
  }
  overlay.textContent = message;

  if (isFinal) {
    setTimeout(() => {
      if (overlay && overlay.parentNode) overlay.remove();
    }, 5000);
  }
}

// Run translation as soon as possible (no delay)
function startTranslation() {
  console.log('startTranslation called');

  showTranslationStatus('Scanning for images...');

  const candidates = [];
  document.querySelectorAll('img').forEach(img => {
    const w = img.width || 0;
    const h = img.height || 0;
    if (w > 200 && h > 200 && img.src && !img.src.startsWith('data:')) {
      candidates.push(img);
    }
  });

  console.log('Found candidates:', candidates.length);

  const imageUrls = candidates.map(img => img.src).filter(Boolean).slice(0, 8);

  if (imageUrls.length === 0) {
    console.log('No images found');
    showTranslationStatus('No images detected.', true);
    return;
  }

  console.log('Sending images to background:', imageUrls);

  chrome.runtime.sendMessage({
    action: 'translateImages',
    imageUrls
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('Messaging error:', chrome.runtime.lastError.message);
      showTranslationStatus('Communication error: ' + chrome.runtime.lastError.message, true);
      return;
    }

    if (response?.error) {
      showTranslationStatus('Translation error: ' + response.error, true);
    } else if (response?.structuredData) {
      applyTranslations(response.structuredData, candidates);
      showTranslationStatus('Translation complete!', true);
    } else {
      showTranslationStatus('No translation data.', true);
    }
  });
}

// Start immediately (no waiting for load/DOMContentLoaded)
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  startTranslation();
} else {
  document.addEventListener('DOMContentLoaded', startTranslation);
}

// Placeholder for overlay function (keep your actual canvas code here)
function applyTranslations(structuredData, imageElements) {
  console.log('Applying translations');
  // Your canvas overlay code...
}