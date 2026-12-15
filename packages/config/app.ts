/** Names, domains and ports shared by apps/site, apps/api and apps/admin. */
export const BRAND = "Hi Shivam";

export const SITE_DOMAIN = "hishivam.com";
export const ADMIN_DOMAIN = `admin.${SITE_DOMAIN}`;
export const SITE_URL = `https://${SITE_DOMAIN}`;
export const ADMIN_URL = `https://${ADMIN_DOMAIN}`;

/** Local dev ports; nginx proxies /api to API_PORT in production. */
export const PORTS = { site: 4322, api: 4380, admin: 4369 } as const;
