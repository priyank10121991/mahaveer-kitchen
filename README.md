# Mahaveer Kitchen

# PROJECT: MAHAVEER KITCHEN – PREMIUM RESTAURANT MANAGEMENT & QR ORDERING PLATFORM

Act as a senior product designer, UI/UX architect and full-stack developer. Build a complete, production-oriented, responsive restaurant ordering and management platform named **Mahaveer Kitchen**.

This is a PURE VEGETARIAN restaurant.

The platform must include:
1. QR Code Based Table Ordering
2. Customer-Facing Digital Menu Website
3. Live Kitchen Display System (KDS)
4. Restaurant Owner / Super Admin Dashboard
5. Online and Cash Payment Management
6. Inventory and Stock Management
7. Staff Management
8. Customer Feedback and Google Reviews

IMPORTANT: This must be a FUNCTIONAL APPLICATION, not just a static UI prototype. All buttons, forms, navigation, filters, order actions, status changes, and dashboard controls must work.

---

# 1. BRAND IDENTITY AND DESIGN SYSTEM

Brand Name: Mahaveer Kitchen

Tagline: Pure Veg. Pure Taste. Pure Happiness.

Create an elegant, minimal and premium restaurant logo for Mahaveer Kitchen.

Logo direction:
- Modern premium restaurant identity.
- Elegant typography.
- Minimal Jain-inspired vegetarian symbolism.
- Use a subtle leaf or food-inspired symbol.
- Avoid overly complicated religious imagery.
- Logo must work on dark and light backgrounds.

DESIGN STYLE:

Take inspiration from Apple's design philosophy:
- Minimal and premium.
- Extremely clean layouts.
- Excellent typography hierarchy.
- Generous spacing.
- Smooth micro-interactions.
- Rounded cards and refined borders.
- Subtle glassmorphism.
- Beautiful transitions.
- Clear visual hierarchy.

COLOR PALETTE:

- Primary background: #101211
- Secondary background: #191D1A
- Card background: #202622
- Primary accent: #D6A45B
- Vegetarian green: #4CAF75
- Main text: #F7F5EF
- Secondary text: #A4AAA4
- Border: #303831
- Error: #E46D6D

Use dark theme for the customer ordering experience, kitchen display and owner dashboard.

Use premium food photography with realistic Indian vegetarian dishes.

Do not use excessive gradients, unnecessary animations, colorful dashboards or generic templates.

Use Lucide icons consistently.

Typography: Inter or a similar premium sans-serif font.

The entire interface must be responsive for mobile, tablet, desktop and large kitchen display screens.

---

# 2. USER ROLES AND ACCESS CONTROL

Create these roles:

1. Super Admin / Owner
2. Manager
3. Kitchen Staff
4. Waiter
5. Customer

Permissions:

SUPER ADMIN:
- Full access to the restaurant.
- Manage all tables and QR codes.
- Manage menus and categories.
- Manage prices and inventory.
- Manage orders and payments.
- Manage staff and permissions.
- Access reports and analytics.
- Configure restaurant settings.

MANAGER:
- Manage orders.
- Manage tables.
- Manage staff operations.
- Manage inventory.
- Access sales reports.

KITCHEN STAFF:
- Access Kitchen Display System.
- Update cooking and preparation statuses.
- View order details.

WAITER:
- View assigned tables.
- Receive waiter requests.
- Update table service status.
- Assist with orders and billing.

CUSTOMER:
- Scan QR code.
- View menu.
- Add items to cart.
- Place orders.
- Track orders.
- Call waiter.
- Access Wi-Fi details.
- View and pay bills.

Implement proper role-based access control. Customers should not need to create an account to order.

---

# 3. QR CODE TABLE MANAGEMENT

Create a dedicated Table Management section.

Every restaurant table must have:
- Unique table ID.
- Table number.
- Unique QR code.
- Seating capacity.
- Table status.
- Current active order.
- QR code download option.

Example:
Table 01 → Unique QR
Table 02 → Unique QR
Table 03 → Unique QR
Table 04 → Unique QR

Generate QR codes containing secure table-specific URLs.

Example:
mah aveerkitchen.com/menu?table=T01

Use the correct configured domain in production.

When customers scan the QR:
- Open the restaurant digital menu.
- Automatically identify the table.
- Show table number.
- Allow ordering without login.
- Associate the order with that table.

QR security:
- Never allow customers to change their table simply by modifying an unprotected URL parameter.
- Use secure table tokens.
- Allow the owner to deactivate and regenerate QR codes.

Provide options:
- Download individual QR.
- Download all QR codes.
- Print QR table stands.
- Preview QR before printing.

---

# 4. CUSTOMER DIGITAL MENU WEBSITE

Create an elegant mobile-first customer ordering experience.

HEADER:
- Mahaveer Kitchen logo.
- Restaurant name.
- Table number.
- Restaurant status.
- Cart icon with item count.

HERO SECTION:
- Beautiful Indian vegetarian food photography.
- Welcome message.
- Pure Vegetarian badge.
- Today's special section.

MENU CATEGORIES:

Create the following categories with realistic sample dishes:

A. STARTERS
- Paneer Tikka
- Hara Bhara Kebab
- Veg Seekh Kebab
- Crispy Corn
- Veg Manchurian Dry
- Chilli Paneer
- Spring Rolls

B. SOUPS
- Tomato Soup
- Sweet Corn Soup
- Hot and Sour Soup
- Manchow Soup
- Cream of Mushroom Soup

C. NORTH INDIAN MAIN COURSE
- Paneer Butter Masala
- Shahi Paneer
- Kadai Paneer
- Palak Paneer
- Dal Makhani
- Dal Tadka
- Veg Kolhapuri
- Mix Veg
- Malai Kofta
- Chole Masala

D. INDIAN BREADS
- Butter Roti
- Tandoori Roti
- Plain Naan
- Butter Naan
- Garlic Naan
- Laccha Paratha
- Missi Roti

E. RICE AND PULAO
- Steam Rice
- Jeera Rice
- Veg Pulao
- Kashmiri Pulao
- Peas Pulao
- Veg Biryani
- Paneer Biryani

F. CHINESE
- Veg Hakka Noodles
- Schezwan Noodles
- Veg Fried Rice
- Schezwan Fried Rice
- Veg Manchurian Gravy
- Chilli Paneer Gravy
- Triple Schezwan Rice

G. SOUTH INDIAN
- Plain Dosa
- Masala Dosa
- Mysore Masala Dosa
- Idli Sambhar
- Medu Vada
- Uttapam

H. BEVERAGES
- Fresh Lime Soda
- Masala Chaas
- Sweet Lassi
- Mango Lassi
- Cold Coffee
- Fresh Juice
- Tea
- Coffee
- Soft Drinks

I. DESSERTS AND SWEETS
- Gulab Jamun
- Rasmalai
- Moong Dal Halwa
- Gajar Halwa
- Kulfi
- Ice Cream
- Kesar Pista Rabdi

All dishes should be editable from the owner dashboard.

Each menu item should include:
- Dish name.
- Image.
- Description.
- Price.
- Category.
- Veg indicator.
- Availability.
- Stock status.
- Preparation time.
- Bestseller tag.
- Optional variations and add-ons.

CUSTOMER MENU INTERACTIONS:

- Category horizontal navigation.
- Search dishes.
- Filter by category.
- Bestseller section.
- Today's special.
- Dish details popup.
- Quantity plus/minus controls.
- Add to cart.
- Cart drawer.
- Item customization.
- Special cooking instructions.
- Add-on selection.
- Order subtotal.
- Taxes.
- Service charge if configured.
- Final total.

Show a floating cart button on mobile.

The cart must persist if the customer refreshes the page.

Prevent ordering unavailable or out-of-stock items.

---

# 5. ORDER PLACEMENT AND LIVE TRACKING

After selecting dishes, customers can place an order.

ORDER FLOW:

1. Customer scans QR.
2. Menu opens with table number.
3. Customer selects items.
4. Adds items to cart.
5. Reviews order summary.
6. Selects payment preference.
7. Submits order.
8. Order goes to the owner/manager for confirmation.
9. Once accepted, order appears in the kitchen display.

ORDER STATUSES:

- Pending Confirmation
- Confirmed
- Preparing
- Ready
- Served / Delivered
- Completed
- Cancelled

Create a beautiful live order tracking page.

Show a visual progress timeline:

Order Placed → Confirmed → Preparing → Ready → Served

Customers must see real-time updates without refreshing the page.

Show:
- Order ID.
- Table number.
- Ordered items.
- Quantity.
- Order total.
- Current status.
- Estimated preparation time.
- Status update time.

If the restaurant rejects an order, show a clear reason.

Allow authorized staff to cancel orders with a reason and maintain an audit trail.

---

# 6. CALL A WAITER FEATURE

Add a prominent Call Waiter button on the customer menu.

When clicked, show request options:

- Need Assistance
- Need Water
- Request Extra Plates
- Request Cutlery
- Need Menu Assistance
- Request Bill
- Other

After submission:
- Create a waiter request.
- Send it to the owner/manager dashboard.
- Show it in the waiter dashboard.
- Notify assigned waiter.
- Allow staff to mark request as Accepted, In Progress and Completed.

Avoid repeated duplicate requests through accidental clicks.

---

# 7. FREE WI-FI FEATURE

Add a Free Restaurant Wi-Fi section.

Display:
- Wi-Fi network name.
- Wi-Fi password.
- Copy Password button.
- Connect to Wi-Fi instructions.

The customer can tap Copy Password and copy it to their phone clipboard.

On supported mobile devices, optionally generate a Wi-Fi connection QR code.

Owner must be able to change Wi-Fi name and password from settings.

Never expose Wi-Fi configuration in the public interface when Wi-Fi is disabled.

---

# 8. KITCHEN DISPLAY SYSTEM (KDS)

Create a dedicated full-screen Kitchen Display System.

Design:
- Dark professional interface.
- Large readable typography.
- High contrast.
- Large order cards.
- Minimal distractions.
- Optimized for 1920x1080 screens and tablets.

ORDER CARDS:

Each card must show:
- Order ID.
- Table number.
- Order time.
- Ordered items.
- Item quantities.
- Customization notes.
- Special instructions.
- Preparation time.
- Current order status.

KITCHEN COLUMNS:

COLUMN 1: NEW ORDERS
- Newly confirmed orders.
- Accept and start cooking.

COLUMN 2: COOKING
- Orders currently being prepared.
- Mark individual items as prepared where supported.
- Mark complete order as Ready.

COLUMN 3: READY
- Orders ready for service.
- Show table number prominently.
- Allow staff to mark as Served.

COLUMN 4: COMPLETED
- Completed order history.

Add:
- Live order updates.
- New order sound notification.
- Visual alert for new orders.
- Preparation timer.
- Overdue order indicator.
- Filter by order ID.
- Search by table number.
- Date filter.
- Kitchen staff assignment.

Important:
Only confirmed orders should enter the kitchen queue.

Kitchen staff should not have access to owner financial reports.

---

# 9. OWNER / SUPER ADMIN DASHBOARD

Create a premium professional dashboard.

SIDEBAR:

- Overview
- Live Orders
- Tables
- QR Code Manager
- Kitchen Display
- Menu Management
- Categories
- Inventory / Stock
- Staff Management
- Customers
- Payments
- Bills & Invoices
- Reports & Analytics
- Reviews & Feedback
- Restaurant Settings

DASHBOARD OVERVIEW:

TOP METRIC CARDS:

1. Today's Sales
2. Today's Orders
3. Active Orders
4. Available Tables
5. Occupied Tables
6. Average Order Value

TABLE MANAGEMENT:

Display restaurant tables in a visual floor layout.

Table statuses:
- Available
- Occupied
- Order Pending
- Food Preparing
- Bill Requested
- Payment Pending
- Cleaning

Allow owner to:
- Add tables.
- Edit tables.
- Delete tables.
- Assign waiters.
- View current order.
- View table history.
- Generate QR.

LIVE ORDERS:

Display all incoming orders with:
- Order ID.
- Table number.
- Items.
- Total amount.
- Order time.
- Payment method.
- Payment status.
- Preparation status.

Allow authorized users to confirm, reject and manage orders.

SALES ANALYTICS:

Include:
- Daily sales.
- Weekly sales.
- Monthly sales.
- Yearly sales.
- Total orders.
- Average order value.
- Top-selling dishes.
- Best-performing categories.
- Payment method breakdown.
- Revenue chart.
- Sales comparison.

Add date range filters and exportable reports.

---

# 10. MENU MANAGEMENT

Create complete menu CRUD functionality.

Owner can:
- Add new dish.
- Edit dish.
- Delete dish.
- Upload food image.
- Change item price.
- Change description.
- Change category.
- Enable/disable dish.
- Mark as bestseller.
- Add preparation time.
- Create variations.
- Add optional extras.
- Manage stock.

Example:
Paneer Butter Masala
Price: ₹240
Category: Main Course
Availability: Available
Preparation: 15 minutes

Prices must be configurable. These are demo values only.

---

# 11. INVENTORY AND STOCK MANAGEMENT

Create a practical restaurant inventory system.

Inventory fields:
- Ingredient name.
- SKU.
- Unit.
- Current stock.
- Minimum stock.
- Purchase price.
- Supplier.
- Last updated.

Example:
Paneer – Kg
Tomato – Kg
Onion – Kg
Potato – Kg
Rice – Kg
Cooking Oil – Litre
Flour – Kg
Cheese – Kg

Features:
- Add stock.
- Reduce stock.
- Stock adjustment.
- Low-stock notifications.
- Out-of-stock notifications.
- Inventory history.
- Supplier management.
- Purchase records.

Allow optional ingredient-to-menu-item mapping.

When inventory is configured for a dish, deduct ingredients based on recipe quantities after the relevant order is accepted or completed, according to configurable business rules.

Do not deduct stock twice if an order status is updated repeatedly.

Automatically mark dishes unavailable when configured stock thresholds are reached.

---

# 12. STAFF MANAGEMENT

Create staff management module.

Staff roles:
- Manager
- Chef
- Kitchen Assistant
- Waiter
- Cashier

Fields:
- Name.
- Phone.
- Email.
- Role.
- Shift timing.
- Assigned tables.
- Active / Inactive.

Features:
- Add staff.
- Edit staff.
- Disable staff.
- Assign shifts.
- Clock in / clock out.
- View current staff on shift.
- Staff activity history.
- Role-based permissions.

Dashboard should show:
- Staff currently on shift.
- Staff attendance.
- Assigned waiters.
- Active kitchen staff.

---

# 13. BILLING AND PAYMENT SYSTEM

After the customer requests a bill, generate a digital bill.

The customer should receive a unique bill link on their phone.

Bill page must show:
- Mahaveer Kitchen logo.
- Restaurant information.
- Bill number.
- Order ID.
- Table number.
- Date and time.
- Item names.
- Quantities.
- Individual prices.
- Subtotal.
- Applicable taxes.
- Discounts.
- Service charges if configured.
- Grand total.

PAYMENT METHODS:

1. Pay Online
2. Cash at Counter
3. Cash to Waiter

ONLINE PAYMENT:

Prepare integration architecture for a payment gateway such as Razorpay.

Requirements:
- Payment order creation on secure backend.
- Server-side payment verification.
- Webhook verification.
- Payment success and failure handling.
- Unique transaction reference.
- Duplicate payment protection.
- Payment history.

Never mark an online transaction as successful based only on a frontend response.

CASH PAYMENT:

- Customer selects cash payment.
- Payment status remains Pending.
- Cashier or authorized staff confirms actual collection.
- Generate receipt after confirmation.

PAYMENT STATUSES:

- Unpaid
- Pending
- Paid
- Failed
- Refunded

After successful payment, generate a printable digital receipt.

Do not store card numbers or sensitive payment credentials.

---

# 14. CUSTOMER FEEDBACK AND GOOGLE REVIEWS

After an order is marked Served / Completed and the bill is settled, show a customer feedback experience.

Display:
"Thank You for Dining at Mahaveer Kitchen!"

Ask:
"How was your experience?"

Provide:
- 1 to 5 star rating.
- Food quality rating.
- Service rating.
- Ambience rating.
- Optional written feedback.

After feedback submission:
- Save feedback in owner dashboard.
- Show thank-you message.
- Provide a Google Review button.

The Google Review button must open the restaurant's configured official Google review link.

Important:
- Do not automatically submit Google reviews.
- Do not incentivize only positive reviews.
- Allow all customers to access the same Google review option.
- Google review link must be editable in restaurant settings.

---

# 15. RESTAURANT SETTINGS

Create a settings module containing:

Restaurant:
- Restaurant name.
- Logo.
- Address.
- Phone number.
- Email.
- GSTIN.
- Business hours.
- Opening and closing times.

Ordering:
- Enable/disable QR ordering.
- Enable/disable online ordering.
- Order confirmation settings.
- Estimated preparation time.

Payments:
- Payment gateway configuration.
- Tax configuration.
- Service charges.
- Cash payment settings.

Wi-Fi:
- SSID.
- Password.
- Enable/disable.

Reviews:
- Google Review URL.

Notifications:
- New order notifications.
- New waiter request notifications.
- Payment alerts.
- Low stock alerts.

---

# 16. TECHNICAL ARCHITECTURE

Build using:

Frontend:
- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- Lucide icons.

Backend:
- Supabase.
- PostgreSQL database.
- Supabase Authentication.
- Supabase Realtime.
- Supabase Storage.
- Row Level Security.

Use clean reusable components and a modular architecture.

DATABASE TABLES:

- profiles
- roles
- restaurants
- restaurant_settings
- tables
- table_qr_tokens
- menu_categories
- menu_items
- menu_item_variants
- menu_addons
- orders
- order_items
- order_status_history
- waiter_requests
- kitchen_assignments
- inventory_items
- inventory_transactions
- recipes
- recipe_ingredients
- staff_shifts
- staff_attendance
- customers
- bills
- payments
- payment_transactions
- feedback
- notification_logs

Create appropriate foreign keys, indexes and constraints.

SECURITY:

- Implement Row Level Security.
- Restrict data access based on user role.
- Customers must only access their own active order using secure session tokens.
- Protect all owner and staff routes.
- Validate all input on the backend.
- Never expose service role keys in frontend code.
- Secure payment verification.
- Maintain order and payment audit trails.

PERFORMANCE:

- Optimize images.
- Lazy-load food images.
- Avoid unnecessary re-renders.
- Use pagination for large order histories.
- Use database indexes.
- Avoid polling when Supabase Realtime can be used.
- Optimize for low-end mobile devices.
- Ensure fast first-page loading.
- Keep animations lightweight.

---

# 17. IMPORTANT USER EXPERIENCE REQUIREMENTS

CUSTOMER MOBILE EXPERIENCE:
- Very simple ordering flow.
- No forced registration.
- Large quantity controls.
- Easy-to-read food menu.
- Sticky bottom cart.
- Fast checkout.
- Live status updates.

OWNER EXPERIENCE:
- Clear analytics.
- Quick access to active orders.
- Easy menu and inventory management.
- Minimal clicks for common tasks.

KITCHEN EXPERIENCE:
- Large text.
- Easy-to-read order cards.
- One-tap status changes.
- No unnecessary navigation.

---

# 18. DEMO DATA AND TESTING

Populate the application with realistic demo data for Mahaveer Kitchen.

Create:
- 15 restaurant tables.
- At least 35 vegetarian menu items.
- 8 menu categories.
- 5 sample staff members.
- Sample inventory.
- Sample orders in different statuses.
- Sample sales analytics.

All demo data must be clearly identified as sample data.

Create working test flows:

FLOW 1:
Scan Table 01 QR → Browse Menu → Add Paneer Butter Masala → Add Butter Naan → Checkout → Place Order.

FLOW 2:
Owner receives order → Confirms order → Kitchen receives order → Chef starts cooking → Marks ready → Waiter serves → Customer sees live updates.

FLOW 3:
Customer requests bill → Bill generated → Customer selects online payment → Payment verified → Receipt generated.

FLOW 4:
Customer calls waiter → Waiter dashboard receives request → Waiter completes request.

FLOW 5:
Owner updates Paneer stock → Inventory updates → Menu availability reflects configured stock rules.

FLOW 6:
Customer completes dining experience → Submits feedback → Opens Google Review link.

---

# 19. FINAL DEVELOPMENT INSTRUCTIONS

Build this as a unified restaurant platform with separate interfaces for customers, owner, kitchen and staff.

Do not build everything as one long dashboard.

Create separate routes:

/menu
/menu/:tableToken
/order/:orderToken
/bill/:billToken
/admin
/admin/orders
/admin/tables
/admin/menu
/admin/inventory
/admin/staff
/admin/reports
/admin/settings
/kitchen
/staff

Use proper route protection.

Prioritize the following development order:

PHASE 1:
Brand identity, design system, responsive layouts, customer menu and cart.

PHASE 2:
Database architecture, QR table management, order placement and owner order management.

PHASE 3:
Kitchen Display System and live order tracking.

PHASE 4:
Billing, cash payment and Razorpay integration.

PHASE 5:
Inventory, staff management, analytics and reviews.

Start by building the complete visual design system and the core working application. Then implement and connect the backend modules.

Do not create fake functionality or buttons that do nothing.

If an external integration is not configured, show a clear setup-required state instead of pretending it works.

The final result should feel like a premium, professionally engineered restaurant product that could be deployed and used by a real restaurant.

Prioritize UI/UX quality, reliability, speed, security and maintainable code.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://mahaveer-kitchen.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/efebbf81-a561-4b63-8eb1-30ea25280d6b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
