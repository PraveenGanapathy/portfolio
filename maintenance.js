// When env-config.js sets MAINTENANCE_MODE, replace the page with a short notice.
if (window.ENV && window.ENV.MAINTENANCE_MODE === true) {
  addEventListener("DOMContentLoaded", () => {
    document.body.innerHTML = "<main><h1>Back soon</h1><p>I'm making some improvements. Please check back shortly.</p></main>";
  });
}
