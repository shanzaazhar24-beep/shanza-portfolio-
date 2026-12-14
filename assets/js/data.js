/* ==========================================================================
   data.js — all editable page content. Change text here, not in the HTML.
   ========================================================================== */

/* About: highlight cards [icon, label] */
const HL=[['layers','Full-Stack Development'],['bulb','Custom Business Solutions'],['phone','Responsive Web Design'],['db','Database-Driven Applications'],['zap','Problem Solving'],['book','Continuous Learning']];

/* Tools: [name in logos.js, label, isLearning] */
const TOOLS=[['HTML5','HTML5'],['CSS','CSS3'],['JavaScript','JavaScript'],['Supabase','Supabase'],['PostgreSQL','PostgreSQL'],['WordPress','WordPress'],['Git','Git'],['GitHub','GitHub'],['Vercel','Vercel'],['React','React.js',1],['Node.js','Node.js',1]];

/* Skills: groups [title, items] */
const SK=[['Front end and CMS',['Responsive Web Design','WordPress Customization']],['Back end, data and deployment',['Database Management','User Authentication','CRUD Operations','Version Control']],['Forms and business tools',['Custom Forms','Multi-Step Forms','Conditional Logic','Form Validation','Quotation Calculators','Booking Systems','Admin Dashboards']]];

/* Services [icon, title, description, ideal for, what you get] */
const SV=[['globe','Business websites','Fast, responsive websites built around your brand, your services and how customers contact you.','Shops, clinics, restaurants, academies and local services',['Mobile-first layout','Contact or inquiry form','Launch on Vercel']],
['monitor','WordPress websites','Easy-to-manage WordPress sites with a custom design that you can update yourself without touching code.','Businesses that want to edit their own pages',['Custom design','Editable content','Responsive layout']],
['cart','E-commerce websites','Clean online stores that present your products clearly, organised into collections and categories.','Fashion, jewellery and product sellers',['Product collections','Category pages','Responsive layout']],
['calc','Forms, bookings and quotation calculators','Guided multi-step forms, online booking and calculators that give customers an instant estimate.','Hotels, guest houses and businesses that quote prices',['Step-by-step validation','Instant price estimates','Requests saved to a database']],
['dash','Management systems and admin dashboards','Replace paperwork and spreadsheets with one secure system: user login, a database and an admin dashboard.','Teams tracking bookings, orders or inquiries',['User login','Supabase and PostgreSQL','Search, filter and update records']]];

/* Projects. t=title, c=categories, d=description, s=stack, k=key features, pr=problem, so=solution,
   cs=case-study page (projects with one are shown as case studies, the rest under "More work").
   Add live (website), gh (code) and shot (screenshot path, e.g. 'assets/img/work/restaurant.jpg').
   Leave a field empty if it is not available: its button or image is simply not shown. */
const PJ=[
{t:'Hotel Management System',c:['Full-Stack Applications','Management Systems'],cs:'work/hotel-management-system',d:'Full-stack system for managing hotel operations from one secure admin panel.',s:['Supabase','GitHub','Vercel'],k:['Bookings and rooms','Admin dashboard','User login'],pr:'Hotels often track bookings and rooms across paper and spreadsheets, which is slow and error-prone.',so:'A database-driven system with login and an admin dashboard that keeps hotel records in one place.',live:'',gh:'',shot:''},
{t:'Quotation Calculator',c:['Full-Stack Applications','Forms & Calculators'],cs:'work/quotation-calculator',d:'Multi-step price calculator for windows and doors with an admin dashboard.',s:['HTML','CSS','JavaScript'],k:['Multi-step form','Instant price estimate','Admin dashboard'],pr:'Customers wanted a price estimate without waiting for a manual quotation.',so:'A guided multi-step form that calculates an estimate instantly, with an admin view of requests.',live:'',gh:'',shot:''},
{t:'Restaurant Website',c:['Business Websites'],d:'Website for a Mirpur restaurant with breakfast, lunch, brunch and dinner menus.',s:['HTML','CSS'],k:['Desi, English, continental and Chinese menu','Responsive layout'],live:'',gh:'',shot:''},
{t:'Women’s Bag Store',c:['E-commerce'],d:'Online collection of 14 bag styles with a pink theme and clean collection layout.',s:['HTML','CSS'],k:['14 bag styles','Collection-style layout'],live:'',gh:'',shot:''},
{t:'Skin Specialist Website',c:['Business Websites'],d:'Professional website presenting a skin specialist’s qualifications and treatments.',s:['HTML','CSS'],k:['Doctor profile','Treatment services'],live:'',gh:'',shot:''},
{t:'Jewellery Store',c:['E-commerce'],d:'Pakistani jewellery collection with necklaces, earrings, rings and bridal sets.',s:['HTML','CSS'],k:['Bridal and daily wear categories','Product collections'],live:'',gh:'',shot:''},
{t:'Academy Website',c:['Business Websites'],d:'Website for an academy offering computer and English courses.',s:['HTML','CSS'],k:['Course listings','Home and About pages'],live:'',gh:'',shot:''},
{t:'WordPress Business Website',c:['WordPress','Business Websites'],d:'Easy-to-edit WordPress website with a custom design.',s:['WordPress'],k:['Editable content','Custom design'],live:'',gh:'',shot:''}];
const CATS=['All Projects','Business Websites','E-commerce','WordPress'];   // filters for "More work"

/* Development process [step, description] */
const PR=[['Discovery','Understand the client’s business and requirements.'],['Planning','Define features, functionality, and project structure.'],['Design','Create modern, user-friendly interfaces.'],['Development','Build the frontend, backend, and database.'],['Testing','Check functionality, responsiveness, and performance.'],['Deployment','Launch the website and discuss ongoing support.']];

/* Why work with me [icon, title, description] */
const WY=[['msg','Clear communication','Plain updates at every stage of the project.'],['phone','Mobile-first development','Designed for phones first, then larger screens.'],['lock','Secure development practices','Careful handling of data, login and access.'],['code','Clean, maintainable code','Organized code that is easy to update later.']];

/* FAQ [question, answer] */
const FQ=[['What types of websites do you develop?','Business websites, WordPress sites, online stores, booking sites and custom web applications.'],['Do you build custom management systems?','Yes. I build database-driven systems with user login and admin dashboards, such as hotel or booking management.'],['Can you create multi-step forms and quotation calculators?','Yes. I build guided multi-step forms with validation and calculators that give instant estimates.'],['Do you develop WordPress websites?','Yes, including customization so you can manage content yourself.'],['Will my website be mobile-friendly?','Yes. Every site I build is responsive and tested on different screen sizes.'],['Can you integrate a database and user authentication?','Yes. I use Supabase and PostgreSQL for data storage and secure authentication.'],['How long does website development take?','It depends on the scope and features. After I understand your requirements, I can suggest a realistic timeline.'],['How much does a website cost?','Cost depends on the type of project and features needed. Send me your requirements and I will provide a quote.'],['Do you provide hosting and deployment?','Yes. I deploy projects on Vercel with GitHub version control and can discuss ongoing support.'],['Can you update an existing website?','Yes. I can redesign, fix or add features to an existing website.']];

/* "Start a Project" form: project type options */
const TYPES=['Business Website','WordPress Website','E-commerce Website','Management System','Custom Web Application','Custom Form','Multi-Step Form','Booking System','Quotation Calculator','Other'];

/* Quotation demo: services {name: [base, per page]} and extras [name, price], in units of PKR 10 (quote.js multiplies by 10) */
const QS={'Business website':[300,40],'WordPress website':[250,35],'E-commerce website':[500,60],'Custom web application':[800,90]};
const QX=[['Admin dashboard',250],['User login',150],['Multi-step form',120],['Booking feature',200]];

/* Admin dashboard demo: fictional sample records [id, client, type, status, date] */
const DB=[['D-101','Demo Cafe','Business Website','new','2026-11-02'],['D-102','Sample Boutique','E-commerce Website','pending','2026-11-05'],['D-103','Example Clinic','Business Website','completed','2026-10-21'],['D-104','Test Academy','WordPress Website','pending','2026-11-10'],['D-105','Sample Resort','Management System','new','2026-11-14'],['D-106','Demo Jewellers','E-commerce Website','completed','2026-10-02'],['D-107','Example Traders','Quotation Calculator','new','2026-11-18'],['D-108','Sample Salon','Booking System','pending','2026-11-20']];

/* Testimonials: add genuine feedback here, e.g. {q:'Feedback text',n:'Client name',r:'Role or business'}. Section stays hidden while empty. */
const TESTI=[];
