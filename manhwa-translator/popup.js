// popup.js (simplified version for auto-translation extension)
// This popup now just shows a status message since translation starts automatically on page load

document.addEventListener('DOMContentLoaded', () => {
  const statusDiv = document.getElementById('status');
  if (statusDiv) {
    statusDiv.textContent = 'Extension active – auto-translating manhwa pages on load.';
  }
});