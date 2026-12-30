const $ = (id) => document.getElementById(id);
function fail(message) {
  $('problem').textContent = message;
  $('problem').hidden = false;
}

let noticeTimer;
function note(text) {
  $('notice').textContent = text;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($('notice').hidden = true), 2800);
}
function formatTime(s) {
  const ticks = Math.round(100 * s);
  return `${String(Math.floor(ticks / 6000)).padStart(2, '0')}:${((ticks % 6000) / 100).toFixed(2).padStart(5, '0')}`;
}

export { $, formatTime, note, fail };
