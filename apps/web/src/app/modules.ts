/** The registry: adding a feature means adding its module folder and one line here. */
import { routes as access } from '../modules/access';
import { routes as adminAccess } from '../modules/admin-access';
import { routes as adminBusinesses } from '../modules/admin-businesses';
import { routes as adminDashboard } from '../modules/admin-dashboard';
import { routes as adminMetaApp } from '../modules/admin-meta-app';
import { routes as adminPlans } from '../modules/admin-plans';
import { routes as adminPricing } from '../modules/admin-pricing';
import { routes as aiSettings } from '../modules/ai-settings';
import { routes as analytics } from '../modules/analytics';
import { routes as announcements } from '../modules/announcements';
import { routes as autoReply } from '../modules/auto-reply';
import { routes as billing } from '../modules/billing';
import { routes as channels } from '../modules/channels';
import { routes as documents } from '../modules/documents';
import { routes as faqs } from '../modules/faqs';
import { routes as history } from '../modules/history';
import { routes as inbox } from '../modules/inbox';
import { routes as learned } from '../modules/learned';
import { routes as overview } from '../modules/overview';
import { routes as products } from '../modules/products';
import { routes as settings } from '../modules/settings';
import { routes as staff } from '../modules/staff';
import { routes as webSources } from '../modules/web-sources';

export const allRoutes = [
  overview, inbox, history, analytics, products, announcements, faqs, learned, documents, webSources, channels, autoReply, aiSettings, billing, staff, access, settings,
  adminDashboard, adminBusinesses, adminPlans, adminPricing, adminMetaApp, adminAccess,
].flat();
