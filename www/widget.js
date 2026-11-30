// Sends tasks to the Android home screen widget.
(function () {
  const cap = window.Capacitor;
  const available = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const native = (method, options) => cap.nativePromise('ChoresWidget', method, options);

  window.Widget = {
    update(data) {
      if (available) native('update', { data: JSON.stringify(data) }).catch(e => console.warn('Widget update failed', e));
    },
    start() {
      const button = document.getElementById('addWidget');
      const status = document.getElementById('widgetStatus');
      button.hidden = !available;
      if (!available) status.textContent = 'The widget works in the Android app.';
      button.onclick = () => native('pin', {}).catch(() => {
        status.textContent = "Add it from your home screen: press and hold an empty space, choose Widgets, then My Chores.";
      });
    }
  };
})();
