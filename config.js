/* =====================================================================
   AKAI HUB — SETTINGS  (everything you can change lives here)
   ---------------------------------------------------------------------
   Two ways to change things:
     1. Admin console inside the app (recommended) → saved to the HUB
        Google Sheet and pushed to every installed phone and computer.
     2. Edit this file and upload it. Raise VERSION (1.0.0 → 1.0.1) so
        every device picks up the new file.
   Values saved from the Admin console override the defaults below.
   ===================================================================== */
self.AKAI_CONFIG = {

  APP_NAME: "AKAI DISTRIBUTORS",
  VERSION:  "5.1.0",

  /* The watch animation on the opening and sign-in screens is icons/watch-loop.mp4 (6-second loop, 720 x 720, 60 frames a second),
     with icons/watch-poster.webp as its still picture. */

  /* ---------- 1. GOOGLE SHEET LINKS (Apps Script /exec links) ----------
     One link per Google Sheet. The same links your old websites used,
     so all data keeps going to the same sheets. */
  URLS: {
    CHALLAN: "https://script.google.com/macros/s/AKfycbw52RkUkhpDN7ayj5K06d2WySSAtWWvUSH5dOkcFGLCP8M1EMZnaxHGlzOJ1zoYUA1W/exec",   // Sales sheet, new link 11 Dec 2026
    MATCH:   "https://script.google.com/macros/s/AKfycbyr15NLx-RCwmqEhKt1L4UnNrn1_TjU-GGXpyZwKYKrmsilZViLwKiKWxDuOAT6C0au/exec",   // new link 11 Dec 2026
    ORDER:   "https://script.google.com/macros/s/AKfycbx8IA_aq1feOgIWnXB3gF_VuS-bNi7ACaNobZdlj8CfYTbOGfAmrK6E63ehRUBEID7p/exec",
    SERVICE: "https://script.google.com/macros/s/AKfycbzJ-95mWhpaUXAnfa8HMjdMVhGkJHsvikhrsCr5fSMZAw3t2nX1_C1CFTyLaUg69U4RKg/exec",   // new link 11 Dec 2026
    TVA:     "https://script.google.com/macros/s/AKfycbzA5FoK_Rz1y5Qh9i4InkbowjdKg2iXAC6WdeVrl-zdYd5dLCqrJ8tU_D6zArVu79mh/exec",
    LABELS:  "https://script.google.com/macros/s/AKfycbxxiExDBQcwv49N_O18ZM_xBscOk5NtiSY5FAAbIlnbTGdABft5HprkU7lr7zGcDD22/exec",   // new link 11 Dec 2026

    /* The AKAI Hub sheet (apps-script/AKAI_Hub.gs). Needed for the Admin
       console to save for everyone, for access codes kept in a sheet, and
       for the Backup tab. This one link can only be changed here. */
    HUB: "https://script.google.com/macros/s/AKfycbx9374maRuHW2lBmP9DVyNqxhrMy0lpK1ruClogTlGyOt2co-PNOb5hYULfABExRPEdkA/exec"
  },

  /* When you change links in this file, set this to now. Links saved earlier in the
     Admin console then stop overriding them (a later Admin console save wins again). */
  URLS_DATE: "2026-12-11T19:30:00+05:30",

  /* ---------- 2. SHEET NAMES shown in the Admin console ---------- */
  URL_LABELS: {
    CHALLAN: "Approval Challan sheet", MATCH: "Match sheet (Spare, SDB, Allocation)",
    ORDER: "Product Showcase / Order sheet", SERVICE: "Service sheet",
    TVA: "Target vs Achievement sheet", LABELS: "Labels sheet"
  },

  /* ---------- 3. SECTIONS (each one is its own small website) ----------
     module = which page file runs it, view = which inner page of it,
     uses   = which sheet link above it reads and writes,
     link   = optional: a different sheet for THIS section only.         */
  GROUPS: [
    { id:"sales",   title:"Sales and dispatch" },
    { id:"match",   title:"Stock match" },
    { id:"service", title:"Service centre" },
    { id:"perf",    title:"Targets and performance" },
    { id:"tools",   title:"Office tools" }
  ],
  SECTIONS: [
    { id:"challan-entry",   module:"challan", view:"entry",      uses:"CHALLAN", group:"sales",   icon:"challan", title:"Sales",               sub:"Scan watches, submit and download the approval challan" },
    { id:"challan-confirm", module:"challan", view:"confirm",    uses:"CHALLAN", group:"sales",   icon:"confirm", title:"Confirmation",        sub:"Find a challan, add photo or signature, download bills" },
    { id:"order",           module:"order",   view:"",           uses:"ORDER",   group:"sales",   icon:"order",   title:"Product showcase",    sub:"Scan products and place a dealer order" },
    { id:"match-spare",     module:"match",   view:"spare",      uses:"MATCH",   group:"match",   icon:"spare",   title:"Spare match",         sub:"Tick off spare parts by invoice number" },
    { id:"match-allocation",module:"match",   view:"allocation", uses:"MATCH",   group:"match",   icon:"alloc",   title:"Allocation match",    sub:"Tick off a dealer's allocation" },
    { id:"match-sdb",       module:"match",   view:"sdb",        uses:"MATCH",   group:"match",   icon:"sdb",     title:"SDB match",           sub:"Tick off SDB stock by invoice number" },
    { id:"service-entry",   module:"office",  view:"receipt",    uses:"SERVICE", group:"service", icon:"service", title:"New service entry",   sub:"Record a watch received for service" },
    { id:"service-query",   module:"office",  view:"srf",        uses:"SERVICE", group:"service", icon:"query",   title:"Service query",       sub:"Look up a watch by its SRF number" },
    { id:"service-status",  module:"dealer",  view:"srf",        uses:"SERVICE", group:"service", icon:"status",  title:"My service status",   sub:"Where a customer's watch is, by SRF number" },
    { id:"tva",             module:"office",  view:"tva",        uses:"TVA",     group:"perf",    icon:"tva",     title:"Target vs achievement", sub:"Dealers by name, with SO totals" },
    { id:"abm",             module:"office",  view:"abm",        uses:"TVA",     group:"perf",    icon:"abm",     title:"ABM target",          sub:"Every dealer under an ABM" },
    { id:"my-target",       module:"dealer",  view:"tva",        uses:"TVA",     group:"perf",    icon:"target",  title:"My target",           sub:"This month's target, brand by brand" },
    { id:"labels",          module:"labels",  view:"",           uses:"LABELS",  group:"tools",   icon:"labels",  title:"Address labels",      sub:"Print A4 sheets of 16 labels" }
  ],

  /* ---------- 4. ROLES: which sections each kind of user gets ---------- */
  ROLES: {
    admin:  ["challan-entry","challan-confirm","order","match-spare","match-allocation","match-sdb","service-entry","service-query","service-status","tva","abm","my-target","labels"],
    office: ["challan-entry","challan-confirm","order","match-spare","match-allocation","match-sdb","service-entry","service-query","tva","labels"],
    sales:  ["challan-entry","challan-confirm","order","service-entry","service-query","tva","my-target"],
    abm:    ["abm"],
    dealer: ["service-status","my-target"]
  },

  /* ---------- 5. ACCESS CODES that work without the HUB sheet ----------
     Stored only as fingerprints. Make new lines in Admin console →
     Access codes → "Code line for config.js". */
  CODES: [
    { hash:"06e261083f6a789f123de0f94c0a038a98dccef0058e6620876ec7f0dd1f2bf1", name:"Owner", role:"admin" }
  ],

  /* ---------- 6. LISTS used inside the sections ---------- */
  LISTS: {
    serviceDealers: ["A.C BANERJEE & SONS","AKAI DISTRIBUTORS","AKAI ELECTRONICS","ANANDA WATCH CO.","ASHALATA WATCH","BANIK WATCH","BASAK RADIO & WATCH","BERIWAL DISTRIBUTOR","BISHNU WATCH CO","BUNTY WATCH CO","CALCUTTA WATCH TRADING CO","CAPITAL WATCH CO. (DHP)","CHATTERJEE WATCH CO.","EASTERN WATCH CO.","FASHION SQUARE","GANESH WATCH CO","GHARI HOUSE","GHARI MAHAL ( BLG)","GHARI MAHAL (MLD)","GUPTA ELECTRONICS","GUPTA WATCH CO.","HIND WATCH CO.","HIND WATCH CO. (RAI)","JANATA WATCH CO.","JAY GURU TIME CO.","KOHINOOR WATCH MAKERS","LITON WATCH CO","M.B. WATCH ENTERPRISE","M/s B.ROY","M/S SONY TIMES","MANGALDEEP","MAPLE WATCH WORLD","MAYA WATCH CO","MAZUMDAR WATCH","MODERN WATCH CO","MUKUL WATCH CO","NEW GENEVA WATCH CO.","NEW RATAN WATCH CO.","NEW RUBY WATCH","NEW TIME AND SOUND","NORTH BENGAL WATCH & ELECTRICALS","ORIENT GLOBAL PVT LTD(RAI)","ORIENT GLOBAL PVT.LTD.(ALP)","ORIENT WATCH & RADIO CO","PANDIT SUDAMA MISHRA","PAUL BROTHER","PAUL WATCH CO","POPULAR WATCH CO.","PRANAB & BROTHERS","PRISTINE","PURANMAL RADHAKISHAN","RAHUL ENTERPRISE","RAJ KUMARI DEVI","RAJ WATCH CO (SLG)","RAJ WATCH CO.","REGENT WATCH CO.","ROYAL WATCH CO (SLG)","ROYAL'S COLLECTION","RUBY WATCH CO (D)","SAHA ELECTRONICS","SAHA WATCH CO.","SARKAR WATCH CENTRE","SARWAN WATCH CENTER","SIDARTH COMMUNICATION","SINGTAM WATCH HOUSE","SOUMIK ENTERPRISE","SRI KRISHNA WATCH CO.","STYLO","SWISS WATCH CO","THE MAPLE","TIME CENTRE","TIME HOUSE","TIME HOUSE (MATIGARA)","TIME HOUSE & OPTICALS","TIME KING","TIME MONARCH","UNION ENTERPRISE","WATCH AND OPTIC CENTRE"],
    salesExecutives: ["SAMARENDRA CHANDRA SARKA","AJAY SINGHA","SOMEN DAS","CHANDAN DAS"],
    complaints: ["STRAP BROKEN","STOP","SPEAKER ISSUE","RUNNING SLOW","NOTIFICATION ISSUE","M.G CHANGE","LOCK PROBLEM","LIGHT ISSUE","HANDS PROBLEM","DISPLAY PROBLEM","DIGITAL PROBLEM","DAY DATE PROBLEM","DAIL SPOT","CROWN ISSUE","CHARGING ISSUE","CHAIN DISCOLOUR","CASE/CHAIN DISCOLOUR","CASE STONE MISSING","CASE DISCOLOUR","BEZEL MISSING/LOOSE","BATTARY DRAINING VERY FAST"],
    jobPrefix: "JOAE34526270",
    officeBrands: ["Titan","Sonata","Fastrack","WK","WN","Clock","LB","Edge","Xylus"],
    dealerBrands: ["Titan","Sonata","Fastrack","FT Smart","Titan Smart","Clock","International Brands","Edge","Xylus"],
    challanBillOffset: 0
  },

  /* ---------- 7. SPEED & OFFLINE (safe defaults) ---------- */
  LIST_MAX_AGE_HOURS: 6,      // lists open instantly from the device, refreshed quietly in the background
  NETWORK_TIMEOUT_MS: 15000,  // a lookup slower than this shows the saved copy instead
  RECHECK_CODE_HOURS: 12,     // how often a device re-checks that its code is still active
  KEEP_OPEN_SECTIONS: 6       // sections kept open in memory for instant switching
};
