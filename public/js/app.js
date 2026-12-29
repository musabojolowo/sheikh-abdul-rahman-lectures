// Application entry point. Boots shared UI, then loads only the current page's module.

import { initNav } from "./modules/ui/nav.js";
import { initAuthControls } from "./modules/ui/auth-controls.js";
import { showToast } from "./modules/ui/toast.js";

const PAGE_MODULES = {
  home: () => import("./pages/home.js"),
  lectures: () => import("./pages/lectures.js"),
  admin: () => import("./pages/admin.js"),
};

async function boot() {
  initNav();
  initAuthControls();

  const pageName = document.body.dataset.page;
  const loadPage = PAGE_MODULES[pageName];
  if (loadPage) {
    const page = await loadPage();
    await page.init();
  }
}

boot().catch((error) => {
  console.error(error);
  showToast("Something went wrong while loading this page.", "error");
});
