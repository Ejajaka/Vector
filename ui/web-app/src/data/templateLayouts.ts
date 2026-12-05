import type { CanvasItem, CanvasItemType } from './canvas.ts';

/**
 * Hand-composed canvas layouts.
 *
 * A template is not "some blocks stacked vertically" â€” opening one should show
 * the design you previewed. These are explicit coordinates on the 1200Ã—800
 * artboard, using the same styled variants as the palette so the result is
 * editable and the prompt reads correctly.
 */

let seq = 0;
function el(
  type: CanvasItemType,
  variant: string,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  color?: string
): CanvasItem {
  seq += 1;
  return { id: `lay_${seq}_${Math.random().toString(36).slice(2, 7)}`, type, variant, x, y, w, h, label, color };
}

const VIOLET = '#7C5CFF';
const BLUE = '#4D7CFE';
const CYAN = '#22D3EE';
const CORAL = '#FF7A59';
const SUN = '#FFC53D';

const LAYOUTS: Record<string, CanvasItem[]> = {
  /* ------------------------------------------------------- dashboards */
  'saas-dashboard': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', VIOLET),
    el('card', 'card-outline', 40, 88, 220, 660, 'Navigation'),
    el('card', 'card-stat', 284, 88, 205, 120, 'Revenue', VIOLET),
    el('card', 'card-stat', 504, 88, 205, 120, 'Churn', CYAN),
    el('card', 'card-stat', 724, 88, 205, 120, 'Signups', BLUE),
    el('card', 'card-stat', 944, 88, 205, 120, 'MRR', CORAL),
    el('chart', 'chart-bars', 284, 232, 865, 210, 'Revenue by month', VIOLET),
    el('text', 'text-h3', 284, 466, 300, 28, 'Recent orders'),
    el('table', 'table-default', 284, 504, 865, 244, 'Orders'),
  ],

  /* --------------------------------------------------------- commerce */
  'commerce-product': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Atelier', CORAL),
    el('image', 'image-rounded', 40, 100, 520, 440, 'Merino wool coat', CORAL),
    el('image', 'image-rounded', 40, 556, 120, 100, 'Detail 1', CORAL),
    el('image', 'image-rounded', 174, 556, 120, 100, 'Detail 2', CORAL),
    el('image', 'image-rounded', 308, 556, 120, 100, 'Detail 3', CORAL),
    el('image', 'image-rounded', 442, 556, 118, 100, 'Detail 4', CORAL),
    el('text', 'text-h2', 600, 108, 540, 44, 'Merino Wool Coat'),
    el('text', 'text-h3', 600, 168, 240, 30, 'â‚¹8,400'),
    el('text', 'text-body', 600, 214, 500, 66, 'Double-faced merino, cut relaxed, finished with horn buttons. Made in a small run of 120.'),
    el('input', 'input-labelled', 600, 306, 360, 64, 'Size'),
    el('button', 'btn-dark', 600, 392, 520, 56, 'Add to bag'),
    el('text', 'text-caption', 600, 468, 420, 22, 'Free returns Â· Ships in 2 days'),
    el('badge', 'badge-soft', 600, 510, 92, 28, 'Low stock', CORAL),
  ],

  /* ------------------------------------------------------------- auth */
  'auth-suite': [
    el('card', 'card-gradient', 40, 40, 480, 720, 'Northwind', '#4F46E5'),
    el('text', 'text-display', 80, 120, 400, 120, 'Build interfaces that hold up.', '#FFFFFF'),
    el('text', 'text-body', 80, 270, 380, 80, 'Sign in to pick up your projects and specifications.', '#E0E7FF'),
    el('badge', 'badge-soft', 80, 400, 150, 28, 'SOC 2 ready', '#FFFFFF'),
    el('card', 'card-elevated', 600, 120, 520, 560, 'Sign in'),
    el('text', 'text-h2', 640, 170, 440, 40, 'Welcome back'),
    el('text', 'text-body', 640, 220, 440, 44, 'Sign in to continue to your workspace.'),
    el('input', 'input-labelled', 640, 290, 440, 64, 'Work email'),
    el('input', 'input-float', 640, 374, 440, 56, 'Password'),
    el('button', 'btn-solid', 640, 460, 440, 48, 'Sign in', VIOLET),
    el('button', 'btn-ghost', 640, 520, 440, 40, 'Forgot password?'),
    el('text', 'text-caption', 640, 570, 440, 22, 'By continuing you agree to the terms.'),
  ],

  /* ---------------------------------------------------------- pricing */
  'pricing-page': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', VIOLET),
    el('text', 'text-display', 40, 108, 760, 60, 'Simple pricing'),
    el('text', 'text-body', 40, 176, 560, 44, 'Two projects free. Upgrade when the work grows.'),
    el('card', 'card-outline', 40, 250, 350, 420, 'Starter'),
    el('text', 'text-h3', 68, 286, 240, 28, 'Starter'),
    el('text', 'text-display', 68, 322, 240, 52, 'â‚¹0'),
    el('button', 'btn-outline', 68, 596, 294, 48, 'Start free'),
    el('card', 'card-elevated', 414, 232, 372, 456, 'Pro'),
    el('badge', 'badge-solid', 430, 258, 70, 26, 'Popular', VIOLET),
    el('text', 'text-h3', 446, 300, 240, 28, 'Pro'),
    el('text', 'text-display', 446, 336, 240, 52, 'â‚¹499'),
    el('button', 'btn-gradient', 446, 604, 308, 52, 'Choose Pro'),
    el('card', 'card-outline', 810, 250, 350, 420, 'Team'),
    el('text', 'text-h3', 838, 286, 240, 28, 'Team'),
    el('text', 'text-display', 838, 322, 240, 52, 'â‚¹1,499'),
    el('button', 'btn-outline', 838, 596, 294, 48, 'Talk to us'),
    el('text', 'text-caption', 40, 690, 400, 22, 'Prices exclude GST. Cancel any time.'),
  ],

  /* --------------------------------------------------------- landing */
  'landing-hero': [
    el('navbar', 'nav-dark', 40, 0, 1120, 64, 'Northwind', CYAN),
    el('text', 'text-display', 40, 122, 640, 116, 'Design at the speed of thought'),
    el('text', 'text-body', 40, 252, 520, 66, 'Turn an idea into a complete, reviewed interface brief in minutes. No blank page, no guessing.'),
    el('button', 'btn-gradient', 40, 340, 210, 52, 'Start free'),
    el('button', 'btn-outline', 266, 340, 180, 52, 'Watch demo'),
    el('text', 'text-caption', 40, 416, 420, 22, 'Trusted by 4,000 product teams'),
    el('image', 'image-rounded', 700, 122, 460, 380, 'Product preview', VIOLET),
    el('card', 'card-stat', 40, 476, 200, 120, 'Time saved', CYAN),
    el('card', 'card-stat', 256, 476, 200, 120, 'Rework', VIOLET),
    el('card', 'card-stat', 472, 476, 200, 120, 'Adoption', BLUE),
    el('footer', 'footer-default', 40, 640, 1120, 90, 'Northwind'),
  ],

  /* ------------------------------------------------------- admin table */
  'admin-table': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', BLUE),
    el('text', 'text-h2', 40, 96, 500, 44, 'Orders'),
    el('text', 'text-body', 40, 148, 520, 24, '1,284 orders this month'),
    el('input', 'input-search', 40, 190, 380, 44, 'Search orders'),
    el('badge', 'badge-dot', 436, 198, 108, 26, 'Live', CYAN),
    el('button', 'btn-solid', 1000, 190, 160, 44, 'Export CSV', BLUE),
    el('table', 'table-default', 40, 258, 1120, 400, 'Orders'),
    el('footer', 'footer-default', 40, 682, 1120, 84, 'Northwind'),
  ],

  /* ------------------------------------------------------------- chat */
  'chat-interface': [
    el('card', 'card-outline', 40, 40, 280, 720, 'Threads'),
    el('input', 'input-search', 60, 64, 240, 40, 'Search'),
    el('text', 'text-h3', 64, 124, 220, 26, 'Design review'),
    el('text', 'text-caption', 64, 156, 220, 20, '3 members'),
    el('text', 'text-h3', 360, 60, 340, 28, 'Design review'),
    el('card', 'card-elevated', 360, 116, 520, 92, 'Can we tighten the pricing table?'),
    el('card', 'card-gradient', 640, 228, 520, 92, 'Yes â€” merging the last two rows.'),
    el('card', 'card-elevated', 360, 340, 560, 92, 'Ship it after the a11y pass.'),
    el('text', 'text-caption', 360, 456, 300, 20, 'Roshna is typingâ€¦'),
    el('input', 'input-labelled', 360, 690, 640, 56, 'Message'),
    el('button', 'btn-solid', 1024, 690, 136, 56, 'Send', VIOLET),
  ],

  /* ----------------------------------------------------------- mobile */
  'mobile-feed': [
    el('card', 'card-outline', 420, 40, 360, 720, 'Feed'),
    el('image', 'image-rounded', 444, 96, 312, 260, 'Todayâ€™s picks', CORAL),
    el('text', 'text-h3', 444, 380, 312, 30, 'Linen, in four colours'),
    el('text', 'text-body', 444, 416, 312, 60, 'A quiet capsule for the shoulder season. Cut relaxed, washed twice.'),
    el('button', 'btn-pill', 444, 496, 148, 44, 'Save', CORAL),
    el('button', 'btn-ghost', 604, 496, 152, 44, 'Share'),
    el('badge', 'badge-dot', 444, 566, 108, 26, 'In stock', CYAN),
    el('input', 'input-search', 444, 660, 312, 44, 'Search the feed'),
  ],

  /* --------------------------------------------------------- settings */
  'settings-panel': [
    el('card', 'card-outline', 40, 40, 260, 720, 'Settings'),
    el('text', 'text-h2', 340, 64, 480, 44, 'Profile'),
    el('text', 'text-caption', 340, 122, 300, 22, 'Account details'),
    el('input', 'input-labelled', 340, 160, 420, 64, 'Full name'),
    el('input', 'input-labelled', 340, 240, 420, 64, 'Email'),
    el('input', 'input-float', 340, 320, 420, 56, 'Password'),
    el('button', 'btn-dark', 340, 400, 220, 48, 'Save changes'),
    el('card', 'card-elevated', 800, 160, 360, 250, 'Danger zone'),
    el('text', 'text-body', 824, 208, 312, 64, 'Deleting the account removes every project, prompt and deployment.'),
    el('button', 'btn-outline', 824, 300, 312, 48, 'Delete account', CORAL),
  ],

  /* -------------------------------------------------------- portfolio */
  'portfolio-grid': [
    el('text', 'text-display', 40, 72, 700, 60, 'Your Name'),
    el('text', 'text-body', 40, 148, 520, 44, 'Product designer working on developer tools and design systems.'),
    el('text', 'text-caption', 40, 214, 300, 22, 'Selected work'),
    el('image', 'image-rounded', 40, 250, 540, 220, 'Northwind dashboard', VIOLET),
    el('image', 'image-rounded', 600, 250, 540, 220, 'Atelier storefront', CORAL),
    el('image', 'image-rounded', 40, 490, 540, 220, 'Chat product', CYAN),
    el('image', 'image-rounded', 600, 490, 540, 220, 'Pricing page', BLUE),
    el('button', 'btn-dark', 40, 726, 200, 44, 'Get in touch'),
  ],
  /* ------------------------------------------------------- bookings */
  'booking-flow': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', VIOLET),
    el('text', 'text-display', 40, 110, 520, 70, 'Book a session'),
    el('text', 'text-body', 40, 190, 480, 60, 'Pick a time that works. We will email the confirmation and a calendar invite.'),
    el('card', 'card-elevated', 40, 280, 520, 390, 'Booking form'),
    el('input', 'input-labelled', 70, 320, 460, 56, 'Date'),
    el('input', 'input-select', 70, 392, 460, 56, 'Time'),
    el('input', 'input-labelled', 70, 464, 460, 56, 'Guests'),
    el('button', 'btn-solid', 70, 548, 220, 48, 'Confirm booking', VIOLET),
    el('card', 'card-outline', 600, 110, 560, 470, 'Availability'),
    el('text', 'text-h3', 630, 140, 300, 30, 'This week'),
    el('card', 'card-stat', 630, 190, 240, 110, 'Tue 12', CYAN),
    el('card', 'card-stat', 890, 190, 240, 110, 'Wed 13', CYAN),
    el('card', 'card-stat', 630, 320, 240, 110, 'Thu 14', BLUE),
    el('card', 'card-stat', 890, 320, 240, 110, 'Fri 15', BLUE),
    el('badge', 'badge-soft', 630, 460, 140, 28, '2 slots left', CORAL),
    el('footer', 'footer-default', 40, 700, 1120, 64, 'Footer'),
  ],

  /* ----------------------------------------------------------- CRM */
  'crm-contacts': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', BLUE),
    el('card', 'card-outline', 40, 88, 220, 640, 'Workspace'),
    el('text', 'text-h2', 284, 96, 400, 40, 'Contacts'),
    el('input', 'input-search', 284, 150, 380, 44, 'Search contacts'),
    el('button', 'btn-solid', 944, 150, 216, 44, 'Add contact', BLUE),
    el('table', 'table-default', 284, 220, 865, 360, 'Contacts'),
    el('card', 'card-profile', 284, 600, 420, 130, 'Selected contact'),
    el('badge', 'badge-dot', 724, 616, 100, 26, 'Active', CYAN),
    el('text', 'text-body', 724, 652, 400, 60, 'Product lead Â· last active 2h ago Â· 6 open deals'),
    el('footer', 'footer-default', 40, 745, 1120, 48, 'Footer'),
  ],

  /* -------------------------------------------------------- kanban */
  'kanban-board': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', CYAN),
    el('text', 'text-h2', 40, 96, 420, 40, 'Product board'),
    el('badge', 'badge-soft', 320, 104, 110, 26, 'Sprint 14', CYAN),
    el('button', 'btn-solid', 940, 96, 220, 44, 'Add task', VIOLET),
    el('card', 'card-outline', 40, 160, 350, 600, 'Backlog'),
    el('card', 'card-list', 60, 210, 310, 110, 'Saved views'),
    el('card', 'card-list', 60, 340, 310, 110, 'Invite flow'),
    el('card', 'card-list', 60, 470, 310, 110, 'Export CSV'),
    el('card', 'card-outline', 415, 160, 350, 600, 'In progress'),
    el('card', 'card-list', 435, 210, 310, 110, 'Risk scoring'),
    el('card', 'card-list', 435, 340, 310, 110, 'Team roles'),
    el('card', 'card-outline', 790, 160, 350, 600, 'Done'),
    el('card', 'card-list', 810, 210, 310, 110, 'Auth screen'),
    el('card', 'card-list', 810, 340, 310, 110, 'Pricing page'),
    el('badge', 'badge-dot', 810, 470, 120, 26, 'Shipped', CYAN),
  ],

  /* ------------------------------------------------------ calendar */
  'calendar-scheduler': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', VIOLET),
    el('text', 'text-h2', 40, 96, 420, 40, 'Schedule'),
    el('button', 'btn-solid', 940, 96, 220, 44, 'New event', VIOLET),
    el('card', 'card-outline', 40, 160, 214, 600, 'Mon'),
    el('text', 'text-caption', 60, 176, 120, 22, 'Mon 12'),
    el('card', 'card-list', 60, 210, 174, 90, 'Standup'),
    el('card', 'card-list', 60, 320, 174, 90, 'Design review'),
    el('card', 'card-outline', 270, 160, 214, 600, 'Tue'),
    el('text', 'text-caption', 290, 176, 120, 22, 'Tue 13'),
    el('card', 'card-list', 290, 210, 174, 90, 'Client call'),
    el('card', 'card-outline', 500, 160, 214, 600, 'Wed'),
    el('text', 'text-caption', 520, 176, 120, 22, 'Wed 14'),
    el('card', 'card-list', 520, 210, 174, 90, 'Sprint planning'),
    el('card', 'card-outline', 730, 160, 214, 600, 'Thu'),
    el('text', 'text-caption', 750, 176, 120, 22, 'Thu 15'),
    el('card', 'card-list', 750, 210, 174, 90, 'Research'),
    el('card', 'card-outline', 960, 160, 214, 600, 'Fri'),
    el('text', 'text-caption', 980, 176, 120, 22, 'Fri 16'),
    el('card', 'card-list', 980, 210, 174, 90, 'Demo day'),
  ],

  /* --------------------------------------------------- help center */
  'help-center': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', CYAN),
    el('text', 'text-display', 40, 110, 640, 70, 'How can we help?'),
    el('input', 'input-search-large', 40, 200, 600, 56, 'Search help articles'),
    el('card', 'card-elevated', 40, 300, 350, 180, 'Getting started'),
    el('card', 'card-elevated', 414, 300, 350, 180, 'Billing'),
    el('card', 'card-elevated', 788, 300, 350, 180, 'API'),
    el('table', 'table-default', 40, 520, 1120, 200, 'Popular articles'),
    el('footer', 'footer-default', 40, 750, 1120, 48, 'Footer'),
  ],

  /* --------------------------------------------------------- blog */
  'blog-editorial': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', CORAL),
    el('text', 'text-eyebrow', 40, 100, 300, 22, 'Insights'),
    el('text', 'text-display', 40, 130, 700, 90, 'The state of AI design'),
    el('text', 'text-body', 40, 230, 520, 50, 'By Sanjeev Â· 8 min read Â· December 2026'),
    el('image', 'image-rounded', 40, 300, 700, 330, 'Featured image', VIOLET),
    el('text', 'text-h3', 780, 300, 340, 30, 'Latest'),
    el('card', 'card-list', 780, 340, 340, 100, 'Designing for review'),
    el('card', 'card-list', 780, 460, 340, 100, 'Prompt completeness'),
    el('card', 'card-list', 780, 580, 340, 100, 'Accessibility first'),
    el('footer', 'footer-default', 40, 745, 1120, 48, 'Footer'),
  ],

  /* ------------------------------------------------------ invoice */
  'invoice-receipt': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', BLUE),
    el('card', 'card-elevated', 220, 90, 760, 620, 'Invoice'),
    el('text', 'text-h2', 260, 130, 400, 40, 'Invoice #1042'),
    el('text', 'text-caption', 260, 180, 400, 22, 'Billed to Northwind Â· December 2026'),
    el('table', 'table-compact', 260, 230, 680, 180, 'Line items'),
    el('text', 'text-body', 700, 440, 200, 30, 'Subtotal'),
    el('text', 'text-body', 700, 480, 200, 30, 'Tax'),
    el('text', 'text-h3', 700, 530, 200, 30, 'Total'),
    el('badge', 'badge-soft', 260, 600, 120, 28, 'Paid', CYAN),
    el('button', 'btn-solid', 700, 590, 200, 44, 'Download PDF', BLUE),
  ],

  /* ------------------------------------------------------ waitlist */
  'waitlist-page': [
    el('card', 'card-elevated', 300, 120, 600, 520, 'Waitlist'),
    el('badge', 'badge-dot', 340, 160, 130, 26, 'Coming soon', CORAL),
    el('text', 'text-display', 340, 210, 520, 100, 'Get early access'),
    el('text', 'text-body', 340, 330, 480, 60, 'Join the private beta and help shape the next version.'),
    el('input', 'input-email', 340, 420, 360, 52, 'Work email'),
    el('button', 'btn-solid', 716, 420, 140, 52, 'Join', VIOLET),
    el('avatar', 'avatar-initials', 340, 510, 44, 44, 'A'),
    el('avatar', 'avatar-initials', 392, 510, 44, 44, 'B', CYAN),
    el('avatar', 'avatar-initials', 444, 510, 44, 44, 'C', CORAL),
    el('text', 'text-caption', 504, 520, 220, 22, '1,240 people joined'),
    el('footer', 'footer-default', 40, 740, 1120, 48, 'Footer'),
  ],

  /* ------------------------------------------------- file manager */
  'file-manager': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', BLUE),
    el('card', 'card-outline', 40, 88, 240, 640, 'Folders'),
    el('input', 'input-search', 304, 96, 420, 44, 'Search files'),
    el('button', 'btn-solid', 944, 96, 216, 44, 'Upload', BLUE),
    el('card', 'card-media', 304, 170, 270, 200, 'Documents'),
    el('card', 'card-media', 594, 170, 270, 200, 'Images', CYAN),
    el('card', 'card-media', 884, 170, 270, 200, 'Videos', CORAL),
    el('card', 'card-media', 304, 400, 270, 200, 'Contracts'),
    el('card', 'card-media', 594, 400, 270, 200, 'Brand', VIOLET),
    el('card', 'card-media', 884, 400, 270, 200, 'Archive'),
  ],

  /* --------------------------------------------------- directory */
  'team-directory': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', CYAN),
    el('text', 'text-h2', 40, 96, 400, 40, 'Team'),
    el('input', 'input-search', 40, 150, 380, 44, 'Search people'),
    el('card', 'card-profile', 40, 220, 350, 190, 'Roshna George'),
    el('card', 'card-profile', 414, 220, 350, 190, 'Sanjeev Vakalapudi'),
    el('card', 'card-profile', 788, 220, 350, 190, 'Sreepada Gandrala'),
    el('card', 'card-profile', 40, 440, 350, 190, 'Nandu C. Nair'),
    el('card', 'card-profile', 414, 440, 350, 190, 'Design team'),
    el('card', 'card-profile', 788, 440, 350, 190, 'Engineering'),
    el('badge', 'badge-soft', 40, 660, 120, 26, '12 people', CYAN),
  ],

  /* --------------------------------------------------- inventory */
  'inventory-manager': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', SUN),
    el('text', 'text-h2', 40, 96, 400, 40, 'Inventory'),
    el('button', 'btn-solid', 944, 96, 216, 44, 'Add product', BLUE),
    el('card', 'card-stat', 40, 150, 350, 110, '1,284 SKUs'),
    el('card', 'card-stat', 414, 150, 350, 110, '18 low stock', CORAL),
    el('card', 'card-stat', 788, 150, 350, 110, 'â‚¹4.2L value', CYAN),
    el('table', 'table-default', 40, 300, 1120, 380, 'Products'),
    el('footer', 'footer-default', 40, 745, 1120, 48, 'Footer'),
  ],

  /* --------------------------------------------------- analytics */
  'analytics-report': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', BLUE),
    el('text', 'text-h2', 40, 96, 420, 40, 'Monthly report'),
    el('input', 'input-select', 900, 100, 260, 44, 'Last 30 days'),
    el('card', 'card-stat', 40, 160, 260, 110, 'Revenue', VIOLET),
    el('card', 'card-stat', 320, 160, 260, 110, 'Churn', CORAL),
    el('card', 'card-stat', 600, 160, 260, 110, 'Signups', CYAN),
    el('card', 'card-stat', 880, 160, 260, 110, 'MRR', BLUE),
    el('chart', 'chart-line', 40, 300, 700, 300, 'Revenue', VIOLET),
    el('chart', 'chart-donut', 780, 300, 380, 300, 'Breakdown', CYAN),
    el('table', 'table-compact', 40, 630, 1120, 120, 'Top pages'),
  ],

  /* ------------------------------------------------------ console */
  'admin-console': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', VIOLET),
    el('card', 'card-outline', 40, 88, 240, 640, 'Admin'),
    el('text', 'text-h2', 304, 96, 420, 40, 'Console'),
    el('card', 'card-elevated', 304, 150, 860, 170, 'General'),
    el('input', 'input-labelled', 334, 200, 400, 52, 'Workspace name'),
    el('input', 'input-toggle', 334, 270, 300, 32, 'Public workspace'),
    el('card', 'card-elevated', 304, 345, 860, 170, 'Security'),
    el('input', 'input-toggle', 334, 395, 400, 32, 'Require two-factor authentication'),
    el('button', 'btn-solid', 334, 445, 200, 44, 'Save changes', VIOLET),
    el('card', 'card-outline', 304, 540, 860, 170, 'Danger zone'),
    el('button', 'btn-danger', 334, 600, 200, 44, 'Delete workspace'),
  ],

  /* ------------------------------------------------ mobile checkout */
  'mobile-checkout': [
    el('card', 'card-elevated', 390, 60, 420, 680, 'Checkout'),
    el('text', 'text-h3', 430, 100, 300, 30, 'Checkout'),
    el('text', 'text-caption', 430, 140, 300, 22, 'Order summary'),
    el('card', 'card-list', 430, 180, 340, 60, 'Merino wool coat'),
    el('card', 'card-list', 430, 250, 340, 60, 'Shipping'),
    el('card', 'card-list', 430, 320, 340, 60, 'Tax'),
    el('input', 'input-labelled', 430, 410, 340, 52, 'Promo code'),
    el('text', 'text-h3', 430, 480, 200, 30, 'Total'),
    el('text', 'text-display', 430, 510, 300, 60, 'â‚¹18,400'),
    el('button', 'btn-solid', 430, 580, 340, 52, 'Pay now', CORAL),
    el('text', 'text-caption', 430, 650, 300, 22, 'Secure payment Â· 256-bit TLS'),
  ],

  /* --------------------------------------------------- team feed */
  'team-activity': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', VIOLET),
    el('card', 'card-outline', 40, 88, 240, 640, 'Filters'),
    el('text', 'text-h2', 304, 96, 420, 40, 'Activity'),
    el('button', 'btn-solid', 944, 96, 216, 44, 'Export', BLUE),
    el('badge', 'badge-dot', 1060, 160, 100, 26, 'Live', CYAN),
    el('card', 'card-list', 304, 150, 860, 110, 'Roshna approved 4 requirements'),
    el('card', 'card-list', 304, 280, 860, 110, 'Sanjeev compiled a new prompt'),
    el('card', 'card-list', 304, 410, 860, 110, 'Nandu reviewed acceptance criteria'),
    el('card', 'card-list', 304, 540, 860, 110, 'Design system updated'),
  ],

  /* ------------------------------------------------ customer portal */
  'customer-portal': [
    el('navbar', 'nav-light', 40, 0, 1120, 64, 'Northwind', BLUE),
    el('text', 'text-display', 40, 110, 600, 70, 'Welcome back'),
    el('text', 'text-body', 40, 190, 520, 50, 'Your projects, invoices and support in one place.'),
    el('card', 'card-elevated', 40, 270, 350, 220, 'Project Alpha'),
    el('card', 'card-elevated', 414, 270, 350, 220, 'Project Beta'),
    el('card', 'card-elevated', 788, 270, 350, 220, 'Project Gamma'),
    el('badge', 'badge-soft', 60, 300, 110, 26, 'In review', CORAL),
    el('badge', 'badge-soft', 434, 300, 110, 26, 'Approved', CYAN),
    el('card', 'card-outline', 820, 540, 340, 180, 'Account'),
    el('card', 'card-elevated', 40, 540, 760, 180, 'Support'),
    el('input', 'input-labelled', 70, 600, 460, 52, 'Describe the issue'),
    el('button', 'btn-solid', 550, 600, 200, 52, 'Send', BLUE),
  ],

};


const TEMPLATE_BACKGROUNDS: Record<string, string> = {
  'saas-dashboard': '#DCE9E2',
  'commerce-product': '#F4F5F7',
  'auth-suite': '#DDE9F7',
  'pricing-page': '#F5EAD3',
  'landing-hero': '#E7DDF7',
  'admin-table': '#E1E9EE',
  'chat-interface': '#DDF0E7',
  'mobile-feed': '#F8E8D5',
  'settings-panel': '#F0E9D8',
  'portfolio-grid': '#F6EDDD',
  'booking-flow': '#E3E8F7',
  'crm-contacts': '#DFEAF2',
  'kanban-board': '#E4EEDF',
  'calendar-scheduler': '#EAE3F7',
  'help-center': '#DFEBF6',
  'blog-editorial': '#F8ECDD',
  'invoice-receipt': '#F3EEE3',
  'waitlist-page': '#F3E2F7',
  'file-manager': '#E2EAF2',
  'team-directory': '#E2EAF3',
  'inventory-manager': '#E2F0E8',
  'analytics-report': '#E2E6F8',
  'admin-console': '#E2EAF3',
  'mobile-checkout': '#FBE8D9',
  'team-activity': '#EAE3F8',
  'customer-portal': '#DFEDF7',
};

const TEMPLATE_ACCENTS: Record<string, string> = {
  'saas-dashboard': '#7C5CFF',
  'commerce-product': '#FF7A59',
  'auth-suite': '#7C5CFF',
  'pricing-page': '#7C5CFF',
  'landing-hero': '#22D3EE',
  'admin-table': '#4D7CFE',
  'chat-interface': '#7C5CFF',
  'mobile-feed': '#FF7A59',
  'settings-panel': '#4D7CFE',
  'portfolio-grid': '#FFC53D',
  'booking-flow': '#4F46E5',
  'crm-contacts': '#0EA5E9',
  'kanban-board': '#10B981',
  'calendar-scheduler': '#8B5CF6',
  'help-center': '#06B6D4',
  'blog-editorial': '#F97316',
  'invoice-receipt': '#3B82F6',
  'waitlist-page': '#EC4899',
  'file-manager': '#0EA5E9',
  'team-directory': '#14B8A6',
  'inventory-manager': '#F59E0B',
  'analytics-report': '#6366F1',
  'admin-console': '#7C3AED',
  'mobile-checkout': '#F97316',
  'team-activity': '#8B5CF6',
  'customer-portal': '#0284C7',
};


const DARK_NAV = new Set([
  'saas-dashboard', 'admin-table', 'settings-panel', 'analytics-report',
  'admin-console', 'crm-contacts', 'file-manager', 'inventory-manager',
  'team-activity', 'team-directory', 'calendar-scheduler', 'kanban-board',
]);

const KPI_LABEL = /revenue|churn|signups|mrr|sku|value|stock|total|subtotal|tax|kpi|metric|churn|active|shipped/i;
const SIDEBAR_LABEL = /workspace|admin|filters|folders|navigation/i;

/** Apply the template palette to its hand-composed layout. */
export function themeLayout(id: string, items: CanvasItem[]): CanvasItem[] {
  const accent = TEMPLATE_ACCENTS[id] || VIOLET;
  return items.map((item) => {
    const next: CanvasItem = { ...item };
    if (next.type === 'navbar') {
      next.variant = DARK_NAV.has(id) ? 'nav-dark' : 'nav-light';
      next.color = accent;
    }
    if (next.type === 'card') {
      if (SIDEBAR_LABEL.test(next.label)) {
        next.variant = 'card-gradient';
        next.fill = '#111827';
      } else if (KPI_LABEL.test(next.label)) {
        next.fill = `${accent}40`;
        next.color = accent;
      } else if (!next.fill) {
        next.fill = `${accent}0D`;
      }
    }
    if (next.type === 'chart') next.color = accent;
    if (next.type === 'button' && !next.color) next.color = accent;
    if (next.type === 'badge' && !next.color) next.color = accent;
    if ((next.type === 'image' || next.type === 'avatar') && !next.color) next.color = accent;
    return next;
  });
}

export const templateBackground = (id: string): string => TEMPLATE_BACKGROUNDS[id] || '#F4F5F7';

/** Returns the composed layout for a template, or null when there is none. */
export function layoutForTemplate(id: string): CanvasItem[] | null {
  const layout = LAYOUTS[id];
  if (!layout) return null;
  // Clone so an editing session never mutates the shared definition.
  return themeLayout(
    id,
    layout.map((item) => ({ ...item, id: `el_${Math.random().toString(36).slice(2, 9)}` })),
  );
}

export const HAS_LAYOUT = (id: string): boolean => !!LAYOUTS[id];

export const LAYOUT_ACCENTS: Record<string, string> = {  'saas-dashboard': VIOLET,
  'commerce-product': CORAL,
  'auth-suite': VIOLET,
  'pricing-page': VIOLET,
  'landing-hero': CYAN,
  'admin-table': BLUE,
  'chat-interface': VIOLET,
  'mobile-feed': CORAL,
  'settings-panel': BLUE,
  'portfolio-grid': SUN,
  'booking-flow': VIOLET,
  'crm-contacts': BLUE,
  'kanban-board': CYAN,
  'calendar-scheduler': VIOLET,
  'help-center': CYAN,
  'blog-editorial': CORAL,
  'invoice-receipt': BLUE,
  'waitlist-page': CORAL,
  'file-manager': BLUE,
  'team-directory': CYAN,
  'inventory-manager': SUN,
  'analytics-report': BLUE,
  'admin-console': VIOLET,
  'mobile-checkout': CORAL,
  'team-activity': VIOLET,
  'customer-portal': BLUE,
};

/* ------------------------------------------------------------------ */
/* Device-aware starters                                               */
/* ------------------------------------------------------------------ */

export const DEVICE_FRAMES: Record<'desktop' | 'tablet' | 'mobile', { width: number; height: number }> = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 834, height: 1194 },
  mobile: { width: 390, height: 844 },
};

/**
 * One-column layout for narrow frames. A 1200px dashboard does not fit a phone,
 * so the block list is re-flowed instead of cropped.
 */
export function stackItems(
  blocks: Array<{ type: string; label: string }>,
  width: number,
  height: number,
  accent = VIOLET
): CanvasItem[] {
  const pad = 16;
  const inner = width - pad * 2;
  const items: CanvasItem[] = [];
  let y = 0;
  let counter = 0;
  // Taller device frames get proportionally taller blocks, so a phone or
  // tablet does not look like a desktop page pinned to the top.
  const stretch = Math.max(1, Math.min(1.5, height / 844));

  const push = (type: CanvasItem['type'], variant: string, w: number, h: number, label: string, color?: string) => {
    counter += 1;
    const blockHeight = type === 'navbar' ? h : Math.round(h * stretch);
    items.push({
      id: `stack_${counter}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      variant,
      x: pad,
      y,
      w,
      h: blockHeight,
      label,
      color,
    });
    y += blockHeight + 12;
  };

  blocks.forEach((block) => {
    switch (block.type) {
      case 'navbar':
        push('navbar', 'nav-light', inner, 56, block.label, accent);
        break;
      case 'heading':
        push('text', 'text-h2', inner, 40, block.label);
        break;
      case 'text':
        push('text', 'text-body', inner, 52, block.label);
        break;
      case 'button':
        push('button', 'btn-solid', Math.min(inner, 220), 48, block.label, accent);
        break;
      case 'input':
      case 'dropdown':
      case 'checkbox':
        push('input', 'input-labelled', inner, 56, block.label);
        break;
      case 'image':
        push('image', 'image-rounded', inner, 180, block.label, accent);
        break;
      case 'chart':
        push('chart', 'chart-bars', inner, 150, block.label, accent);
        break;
      case 'table':
        push('table', 'table-default', inner, 170, block.label);
        break;
      case 'card':
      case 'sidebar':
        push('card', 'card-elevated', inner, 130, block.label, accent);
        break;
      case 'modal':
        push('modal', 'modal-default', inner, 190, block.label);
        break;
      case 'footer':
        break;
      default:
        push('card', 'card-outline', inner, 120, block.label);
    }
  });

  const lastBottom = items.reduce((max, item) => Math.max(max, item.y + item.h), 0);
  const gapCount = Math.max(1, items.length - 1);
  const extra = Math.max(0, Math.min(60, (height - pad - lastBottom) / gapCount));
  items.forEach((item, index) => {
    item.y += Math.round(index * extra);
  });

  return items.filter((item) => item.y + item.h <= height + 80);
}




