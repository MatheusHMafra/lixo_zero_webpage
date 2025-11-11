// constants.js
export const SELECTORS = {
  heroQr: "#heroQr",
  projectGrid: "#project-grid",
  projectFilters: "#project-filters",
  projectSearch: "#project-search",
  projectEmpty: "#project-empty",
  mapFilters: "#map-filters",
  mapList: "#map-list",
  mapCanvas: "#map",
  agendaList: "#agenda-list",
  agendaCta: "#agenda-cta",
  partnerSection: "#parceiro",
  partnerImage: "#partner-image",
  partnerFallback: "#partner-fallback",
  partnerTitle: "#partner-title",
  partnerAbout: "#partner-about",
  partnerMaps: "#partner-maps",
  partnerSite: "#partner-site",
  partnerTips: "#partner-tips",
  partnerTipsCard: "#partner-tips-card",
  teamList: "#team-list",
  termLabel: "#term-label",
  courseLabel: "#course-label",
  referencesList: "#references-list",
  navList: ".nav ul",
};

export const STORAGE_KEYS = {
  projectTags: "lz-project-tags",
  projectSearch: "lz-project-search",
};

export const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);
