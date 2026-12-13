// Read by maintenance.js and main.js. The "Maintenance mode" workflow flips MAINTENANCE_MODE.
// BOARD_URL is the sticky-note board's Cloudflare Worker (board/); leave it empty to hide the board.
window.ENV = {
  MAINTENANCE_MODE: false,
  BOARD_URL: "https://portfolio-board.praveen007.workers.dev",
};
