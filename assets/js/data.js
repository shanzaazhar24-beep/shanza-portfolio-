/* ==========================================================================
   data.js — all editable page content. Change text here, not in the HTML.
   ========================================================================== */

/* About: highlight cards [icon, label] */
const HL=[['layers','Full-Stack Development'],['bulb','Custom Business Solutions'],['phone','Responsive Web Design'],['db','Database-Driven Applications'],['zap','Problem Solving'],['book','Continuous Learning']];

/* Skills: brand colours for logo badges, and skill groups [title, items, isLearning] */
const COL={HTML5:'#e34f26',CSS3:'#1572b6',JavaScript:'#d4b700',Supabase:'#3ecf8e',PostgreSQL:'#336791',WordPress:'#21759b',Git:'#f05032',GitHub:'#24292f',Vercel:'#000','React.js':'#0ea5c4','Node.js':'#339933'};
const SK=[['Frontend Development',['HTML5','CSS3','JavaScript','Responsive Web Design']],['Backend & Database',['Supabase','PostgreSQL','Database Management','User Authentication','CRUD Operations']],['CMS Development',['WordPress','WordPress Customization']],['Forms & Business Solutions',['Custom Forms','Multi-Step Forms','Conditional Logic','Form Validation','Quotation Calculators','Booking Systems','Admin Dashboards']],['Development & Deployment',['Git','GitHub','Vercel','Version Control']],['Currently Learning',['React.js','Node.js'],1]];

/* Services [icon, title, description] */
const SV=[['globe','Custom Website Development','Fast, branded websites that make a strong first impression and turn visitors into customers.'],['monitor','WordPress Development','Easy-to-manage WordPress sites you can update yourself without touching code.'],['cart','E-commerce Websites','Clean online stores that present your products clearly and make buying simple.'],['layers','Full-Stack Web Applications','Complete apps with front end, database and login, built around your workflow.'],['dash','Management Systems','Replace paperwork and spreadsheets with one organized, secure system.'],['form','Custom & Multi-Step Forms','Guided forms that collect the right information and reduce abandoned submissions.'],['cal','Booking & Reservation Systems','Let customers book online while you track every reservation in one place.'],['calc','Quotation & Price Calculators','Give customers instant estimates and capture qualified leads automatically.'],['dash','Admin Dashboard Development','Clear dashboards to view, search and manage your data without technical help.'],['db','Database & Authentication','Secure user login and reliable data storage using Supabase and PostgreSQL.'],['phone','Responsive Website Design','Layouts that look and work great on phones, tablets and desktops.'],['cloud','Hosting & Deployment','Launch on Vercel with GitHub version control for smooth, safe updates.']];

/* Projects. t=title, c=categories, f=featured, d=description, s=stack, k=key features,
   pr=problem, so=solution. Add live/gh links and shot (image URL) here. Leave empty if not available. */
const PJ=[
{t:'Hotel Management System',c:['Full-Stack Applications','Management Systems'],f:1,d:'Full-stack system for managing hotel operations from one secure admin panel.',s:['Supabase','GitHub','Vercel'],k:['Bookings and rooms','Admin dashboard','User login'],pr:'Hotels often track bookings and rooms across paper and spreadsheets, which is slow and error-prone.',so:'A database-driven system with login and an admin dashboard that keeps hotel records in one place.',live:'',gh:'',shot:''},
{t:'Quotation Calculator',c:['Full-Stack Applications','Forms & Calculators'],f:1,d:'Multi-step price calculator for windows and doors with an admin dashboard.',s:['HTML','CSS','JavaScript'],k:['Multi-step form','Instant price estimate','Admin dashboard'],pr:'Customers wanted a price estimate without waiting for a manual quotation.',so:'A guided multi-step form that calculates an estimate instantly, with an admin view of requests.',live:'',gh:'',shot:''},
{t:'Restaurant Website',c:['Business Websites'],d:'Website for a Mirpur restaurant with breakfast, lunch, brunch and dinner menus.',s:['HTML','CSS'],k:['Desi, English, continental and Chinese menu','Responsive layout'],live:'',gh:'',shot:''},
{t:'Women’s Bag Store',c:['E-commerce'],d:'Online collection of 14 bag styles with a pink theme and clean collection layout.',s:['HTML','CSS'],k:['14 bag styles','Collection-style layout'],live:'',gh:'',shot:''},
{t:'Skin Specialist Website',c:['Business Websites'],d:'Professional website presenting a skin specialist’s qualifications and treatments.',s:['HTML','CSS'],k:['Doctor profile','Treatment services'],live:'',gh:'',shot:''},
{t:'Jewellery Store',c:['E-commerce'],d:'Pakistani jewellery collection with necklaces, earrings, rings and bridal sets.',s:['HTML','CSS'],k:['Bridal and daily wear categories','Product collections'],live:'',gh:'',shot:''},
{t:'Academy Website',c:['Business Websites'],d:'Website for an academy offering computer and English courses.',s:['HTML','CSS'],k:['Course listings','Home and About pages'],live:'',gh:'',shot:''},
{t:'WordPress Business Website',c:['WordPress','Business Websites'],d:'Easy-to-edit WordPress website with a custom design.',s:['WordPress'],k:['Editable content','Custom design'],live:'',gh:'',shot:''}];
const CATS=['All Projects','Business Websites','WordPress','Full-Stack Applications','Forms & Calculators','E-commerce','Management Systems'];

/* Development process [step, description] */
const PR=[['Discovery','Understand the client’s business and requirements.'],['Planning','Define features, functionality, and project structure.'],['Design','Create modern, user-friendly interfaces.'],['Development','Build the frontend, backend, and database.'],['Testing','Check functionality, responsiveness, and performance.'],['Deployment','Launch the website and discuss ongoing support.']];

/* Why work with me [icon, title, description] */
const WY=[['code','Clean & Maintainable Code','Organized code that is easy to update later.'],['phone','Mobile-First Development','Designed for phones first, then larger screens.'],['bulb','Customized Business Solutions','Built around your needs, not a generic template.'],['lock','Secure Development Practices','Careful handling of data, login and access.'],['monitor','User-Friendly Interfaces','Simple, clear layouts your customers can use easily.'],['eye','Attention to Detail','Consistent spacing, typography and behavior.'],['db','Database Integration','Reliable data storage with Supabase and PostgreSQL.'],['zap','Performance-Focused','Light pages that load quickly.'],['msg','Clear Communication','Plain updates at every stage of the project.']];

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
