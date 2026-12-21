// Batch12 bounded route contracts, reviewed against the actual page/API sources.
// Every unknown API read and every mutation fails closed. Refine observed legitimate reads
// against source contracts; do not add a generic [] / {} success fallback.
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { installPhase4Fixtures } from './phase4Fixtures.js';
import { phase8Fixtures } from './phase8Fixtures.js';
import { installBatch11Admin } from './batch11AdminFixtures.js';
import { uxPlans, uxTemplates } from './uxFixtures.js';

const creativeContract = JSON.parse(readFileSync(new URL('../../../../backend/src/main/resources/creative/contract-v1.json', import.meta.url), 'utf8'));
const features = ['PREMIUM_TEMPLATES','QR_INVITATIONS','QR_CHECK_IN','SEATING','ADVANCED_ANALYTICS','CUSTOM_BRANDING','TEAM_MEMBERS','AI_ASSISTANT','GUEST_IMPORT','PRE_WEDDING_VIDEO','COUPLE_MONOGRAM','ILLUSTRATED_VENUE_MAP'];
const account = { id:7, fullName:'Audit Host', email:'audit@example.test', role:'USER', status:'ACTIVE', phone:'012345678' };
const admin = { id:1101, fullName:'Batch 11 fictional account', email:'batch11@example.test', role:'ADMIN', status:'ACTIVE', active:true };
const organization = { id:11, name:'Batch12 owned team', ownerId:7, ownerUserId:7, role:'OWNER', myRole:'OWNER', members:[{id:71,userId:7,fullName:'Audit Host',email:'audit@example.test',role:'OWNER'}] };
const access = { owner:true, permissions:['MANAGE_INVITATION','MANAGE_GUESTS','MANAGE_RSVP','MANAGE_SEATING','MANAGE_CHECK_IN','VIEW_REPORTS'], ownerFeatures:features };
const totals = {guestRecords:2,reservedSeats:3,respondedRecords:1,confirmedAttendees:1,checkedInRecords:0};
const plan = {...uxPlans[1],active:true,publicVisible:true,purchasable:true,eligibleFeatures:features,maxGuests:2000};
const entitlements = {packagePlan:plan,features,quotas:{invitations:{used:2,limit:20,remaining:18},guests:{used:2,limit:2000,remaining:1998}}};
const invitation = { id:101,userId:7,title:'Dara & Sophea',eventType:'WEDDING',hostName:'Dara',groomName:'Dara',brideName:'Sophea',status:'PUBLISHED',templateId:30,templateCode:'event-essential',eventDate:'2027-12-20',eventTime:'17:30:00',venueName:'Phnom Penh',venueAddress:'Fictional venue address',visibility:'PUBLIC',slug:'audit-event',languageMode:'EN' };
const pendingOrder = {orderCode:'AUDIT',templateId:30,templateName:'Event Essential',packageName:'Template',amount:15,currency:'USD',status:'PENDING',provider:'ABA_PAYWAY',createdAt:'2026-11-05T08:00:00Z',paymentLink:'https://pay.ababank.com/batch12-fictional-checkout'};
const paidOrder = {...pendingOrder,orderCode:'AUDIT-PAID',status:'PAID',paidAmount:15,paidAt:'2026-11-05T08:10:00Z'};
const paymentCapabilities = [{ provider: 'ABA_PAYWAY_STATIC_TELEGRAM', enabled: true, mode: 'STATIC_LINK', checkoutUrlConfigured: true,
  merchantName: null, currency: 'USD', dynamicQr: false, statusVerification: false, automaticSettlement: false, requiresPayerDetails: true }];
const reportDefinition = {code:'executive',titleEn:'Executive Overview',titleKm:'Executive Overview',defaultDateDimension:'metric',dateDimensions:['metric'],filters:[],columns:[{key:'metric',labelEn:'Metric',labelKm:'Metric',type:'STRING'},{key:'value',labelEn:'Value',labelKm:'Value',type:'STRING'}],notes:[]};
const report = {definition:reportDefinition,metadata:{snapshotId:'batch12-fictional-snapshot',generatedAt:'2026-11-05T08:00:00Z',timezone:'Asia/Phnom_Penh',filters:{},sort:'metric',direction:'ASC'},report:'executive',filteredSummary:{totalInvitations:2,totalUsers:1,confirmedReceiptsByCurrency:{USD:15,KHR:0}},rows:[{id:1,metric:'Batch12 fixture metric',value:'2'}],series:[],notices:[],totalElements:1,totalPages:1,page:0,size:20};
const monitorEvent = {id:1201,requestId:'batch12-fictional-request',method:'GET',uri:'/api/v1/templates',path:'/api/v1/templates',endpoint:'GET /api/v1/templates',status:200,durationMs:25,timestamp:'2026-11-05T08:00:00Z',sqlQueryCount:1};
const monitorStats = {totalRequests:1,successCount:1,clientErrorCount:0,serverErrorCount:0,slowRequestsCount:0,avgDurationMs:25,p95DurationMs:25,totalSqlQueries:1,nPlusOneCount:0,topEndpoints:[]};
const telegramCopy = JSON.parse(readFileSync(new URL('../../../../../contracts/telegram/v71.json', import.meta.url), 'utf8')).locales;

/** Installs existing base fixture plus bounded, source-shaped read overrides. */
export async function installRouteContractFixtures(page, contract, {lang='en'}={}) {
  const unexpected = [], writes = [], errors = [];
  const isAdmin = contract.application === 'frontend-admin';
  const studio = contract.group === 'invitation';
  const telegram = contract.group === 'telegram-mini-app';
  // Storage seeds are test initialization, not application code. Sandboxed blank
  // child frames have opaque origins and cannot access Web Storage.
  const addInit = page.addInitScript.bind(page);
  page.addInitScript = (script,arg) => typeof script === 'function'
    ? addInit({content:`if (location.origin !== 'null') { (${script.toString()})(${JSON.stringify(arg)}); }`})
    : addInit(script,arg);
  let base;
  if (isAdmin) base = await installBatch11Admin(page,{lang});
  else if (studio) base = await phase8Fixtures(page,{lang});
  else base = await installPhase4Fixtures(page,{lang,count:2});
  // These scenarios intentionally complement the archived empty/unlinked states.
  if (contract.group === 'team') base.eventOverrides = { ...base.eventOverrides, organizationId: 11 };
  if (contract.group === 'seating') {
    base.tables = [
      {id:1101,invitationId:101,tableName:'Family Table',tableLabel:'Front row',capacity:10,sortOrder:0,notes:'Fictional family seating'},
      {id:1102,invitationId:101,tableName:'Friends Table',tableLabel:'Garden side',capacity:8,sortOrder:1,notes:'Fictional friends seating'},
    ];
    base.assignments = [{id:2101,guestId:501,guestName:'Review Guest 1',tableId:1101,tableName:'Family Table',seatLabel:'A1',seatCount:1,notes:''}];
  }
  page.on('pageerror',error=>errors.push(error.message));
  const png = `data:image/png;base64,${(await readFile(new URL('./fixtures/general-qr.png',import.meta.url))).toString('base64')}`;
  const design = {version:0,layout:'GOLD',accent:'#956d2c',font:'MOUL',frame:'DOUBLE',header:'Fictional invitation',footer:'Present at entrance',backgroundMediaId:null,coverMediaId:null,showGroup:false,showTable:true,showSeatCount:true};
  const appearance = {schemaVersion:1,design,backgroundUrl:null,coverUrl:null};
  const ticket = {kind:'GENERAL',title:'Dara & Sophea',hostName:'Dara',partnerName:'Sophea',eventDate:'2027-12-20',eventTime:'17:30:00',venueName:'Phnom Penh',invitationUrl:'https://koupreng.example/i/audit-event',qrPayload:'https://koupreng.example/i/audit-event',qrCodeDataUri:png,appearance};
  await page.addInitScript(({lang,anonymous,local})=>{
    localStorage.setItem('koupreng.lang',lang); localStorage.setItem('koupreng.admin.lang',lang);
    if (local) localStorage.setItem('koupreng.wedding.drafts',JSON.stringify({'wed-batch12':{id:'wed-batch12',ownerUserId:7,templateId:'silk-heritage',templateCode:'silk-heritage',title:'Batch12 local preview',couple:{groom:'Local Dara',bride:'Local Sophea'},event:{title:'Batch12 local preview',date:'2027-12-20',venueName:'Local fixture venue'},enabledSections:{rsvp:false},extras:{languageMode:'en'}}}));
    if (anonymous) for (const storage of [localStorage,sessionStorage]) {storage.removeItem('koupreng.auth');storage.removeItem('koupreng.admin.auth');}
  },{lang,anonymous:contract.group.startsWith('auth-') || telegram || ['event-welcome-hub', 'photographer-portal'].includes(contract.group),local:contract.group==='local-preview'});
  if (telegram) await page.addInitScript(() => {
    // Deliberately empty initData: this verifies the public locked entry only.
    window.Telegram = {WebApp:{initData:'',ready(){},expand(){},onEvent(){},offEvent(){}}};
  });
  page.addInitScript = addInit;
  const reply = (route,data,status=200)=>route.fulfill({status,json:{data}});
  await page.route('**/api/**',async route=>{
    const request=route.request(), url=new URL(request.url()), p=url.pathname, method=request.method();
    if (!p.startsWith('/api/')) return route.fallback();
    if (method!=='GET') {writes.push({method,path:p}); return route.fulfill({status:405,json:{message:'Read-only route smoke rejects mutations'}});}
    if (telegram) {
      const prefix = `/api/v1/telegram/experience/${isAdmin ? 'admin' : 'user'}/`;
      if (p===prefix+'config') return route.fulfill({json:{enabled:true,loginUrl:`http://127.0.0.1:${isAdmin ? 4174 : 4173}/login`}});
      if (p===prefix+'screen') return route.fulfill({status:401,json:{message:'Verified session required'}});
    }
    if (p.endsWith('/i18n/messages')) return reply(route,{messages:{}});
    // The served admin preview embeds the real user renderer and its catalog provider.
    // Exact fictional catalog reads for existing Event Essential and a new
    // record's default Celestial preview; other APIs still fail closed.
    if (isAdmin && contract.group.startsWith('admin-template-')) {
      if (p==='/api/v1/templates') return reply(route,uxTemplates);
      if (['/api/v1/templates/30','/api/v1/templates/event-essential','/api/v1/templates/slug/event-essential'].includes(p)) return reply(route,uxTemplates[0]);
      if (p==='/api/v1/admin/templates/creative/contract') return reply(route,creativeContract);
      if (['/api/v1/admin/templates/creative/assets','/api/v1/admin/templates/creative/presets','/api/v1/admin/templates/creative/30/versions'].includes(p)) return reply(route,[]);
      if (p==='/api/v1/admin/templates/creative/30') return reply(route,{
        template:{id:30,code:'event-essential',name:'Batch 11 fixture template',status:'ACTIVE'},
        draftName:'Batch 11 fixture template',revision:1,editable:true,
        document:{
          schemaVersion:1,rendererMode:'creative',theme:{},opening:{enabled:false},
          components:[{id:'fixture-cover',type:'HERO_COVER',props:{text:'Preview celebration'}}],
        },
      });
    }
    if (p==='/api/auth/me' || p==='/api/users/me') return route.fulfill({json:account});
    if (p==='/api/v1/me/entitlements') return reply(route,entitlements);
    if (p==='/api/v1/organizations') return reply(route,[organization]);
    if (p==='/api/v1/organizations/11') return reply(route,organization);
    if (p==='/api/v1/notifications') return reply(route,[{id:1201,title:'Batch12 unread notice',message:'Fictional notification',read:false,isRead:false,status:'SENT',createdAt:'2026-11-05T08:00:00Z'}]);
    if (p==='/api/v1/notifications/summary') return reply(route,{unread:1,sent:1,delivered:0,failed:0});
    // TelegramNotificationSettings renders the Telegram section when available is true (asserted in 'notifications' below).
    if (p==='/api/v1/telegram/user/settings') return reply(route,{available:true,connected:true});
    if (p==='/api/v1/templates/paid' || p==='/api/v1/me/templates/paid') return reply(route,[{templateId:30,templateCode:'event-essential',templateName:'Event Essential',accessType:'PURCHASED',createdAt:'2026-11-05T08:10:00Z'}]);
    if (p==='/api/v1/profile') return reply(route,account);
    if (p==='/api/v1/invitations/101/access') return reply(route,access);
    if (p === '/api/v1/invitations/101/analytics') {
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to');
      const dayMs = 86_400_000;
      const start = Date.parse(from);
      const span = (Date.parse(to) - start) / dayMs + 1;
      const days = Array.from({ length: span }, (_, index) => ({
        date: new Date(start + index * dayMs).toISOString().slice(0, 10),
        guestRecordsCreated: index === span - 1 ? 2 : 0,
        latestRsvpRecords: index === span - 1 ? 1 : 0,
        attendingRecords: index === span - 1 ? 1 : 0,
        declinedRecords: 0, maybeRecords: 0, activeCheckInRecords: 0,
      }));
      return reply(route, { from, to, timezone: 'Asia/Phnom_Penh', current: totals, days });
    }
    if (contract.group === 'event-welcome-hub' && url.searchParams.get('w') === 'welcome-token') {
      if (p === '/api/v1/public/welcome/audit-event') return reply(route, {
        slug: invitation.slug, title: invitation.title, groomName: invitation.groomName, brideName: invitation.brideName,
        eventDate: invitation.eventDate, eventTime: invitation.eventTime, venueName: invitation.venueName,
        languageMode: lang === 'en' ? 'EN' : 'KH', seatLookupMode: 'VERIFIED', memoriesEnabled: false,
        guestUploadsEnabled: false, approvedMemoriesCount: 0, contentJson: '{}',
      });
      if (p === '/api/v1/public/welcome/audit-event/wishes') return reply(route, []);
    }
    if (contract.group === 'photographer-portal' && p === '/api/v1/public/photographer/audit-event/memories'
      && url.searchParams.get('access') === 'photo-pass') {
      return reply(route, { slug: invitation.slug, title: invitation.title, passLabel: 'Batch12 fixture photographer', autoApprove: false, items: [] });
    }
    if (p==='/api/v1/invitations/101/ticket-design') return reply(route,appearance);
    if (p==='/api/v1/invitations/101/ticket') return reply(route,ticket);
    if (p==='/api/v1/invitations/101/qr') return reply(route,{...ticket,tokenType:'INVITATION'});
    if (p==='/api/v1/invitations/101/notifications') return reply(route,[]);
    if (p==='/api/v1/invitations/101/wishes') return reply(route,[{id:1201,guestName:'Review Guest 1',message:'Batch12 fixture wish',createdAt:'2026-11-05T08:00:00Z'}]);
    if (p==='/api/v1/invitations/101/gifts') return reply(route,[{id:601,name:'USD contributor',amount:25,currency:'USD',method:'Cash',date:'2026-11-05'},{id:602,name:'KHR contributor',amount:40000,currency:'KHR',method:'Cash',date:'2026-11-05'}]);
    if (p==='/api/v1/invitations/101/budget-items') return reply(route,[{id:801,itemName:'USD venue',category:'Venue & Transport',estimatedCost:100,actualCost:40,currency:'USD'},{id:802,itemName:'KHR flowers',category:'Decor & Flowers',estimatedCost:200000,actualCost:60000,currency:'KHR'}]);
    if (p==='/api/v1/invitations/101/budget') return reply(route,{items:[{id:801,itemName:'USD venue',estimatedCost:100,actualCost:40,currency:'USD'},{id:802,itemName:'KHR flowers',estimatedCost:200000,actualCost:60000,currency:'KHR'}]});
    if (p==='/api/v1/invitations/101/reports/guests') return reply(route,{totalGuests:2,sent:0,opened:0});
    if (p==='/api/v1/invitations/101/reports/rsvp') return reply(route,{yesCount:1,noCount:0,maybeCount:0,attendeeTotal:1,pendingCount:1});
    if (p==='/api/v1/invitations/101/check-in/summary') return reply(route,{totalGuests:2,checkedIn:0,attendingCheckedIn:0,remaining:2});
    if (p==='/api/v1/invitations/101/check-in/list') return reply(route,[]); // deliberate empty attendance
    if (p==='/api/v1/invitations/101/dashboard') return reply(route,{totalGuests:2,totalInvited:0,attending:1,declined:0,maybe:0,pending:1,deliverySent:0});
    if (p==='/api/v1/dashboard/summary') return reply(route,{totalInvitations:2,totalGuests:2,attending:1});
    if (p==='/api/v1/templates/browse' && contract.group==='catalog') {
      return reply(route,{items:uxTemplates,page:0,size:12,total:uxTemplates.length,totalPages:1});
    }
    if (p==='/api/v1/templates/version' && contract.group==='catalog') {
      return reply(route,{version:'batch12-catalog'});
    }
    if (p==='/api/v1/templates' && contract.group==='checkout') return reply(route,[{...uxTemplates[0],price:15,premium:true,checkoutEligible:true,checkoutAmount:'15.00',checkoutCurrency:'USD'}]);
    if (p==='/api/v1/templates/30' && contract.group==='checkout') return reply(route,{...uxTemplates[0],price:15,premium:true,checkoutEligible:true,checkoutAmount:'15.00',checkoutCurrency:'USD'});
    if (p === '/api/v1/payments/capabilities' && ['checkout', 'packages'].includes(contract.group)) return reply(route, paymentCapabilities);
    if (p==='/api/v1/template-payments/AUDIT') return reply(route,pendingOrder);
    if (p==='/api/v1/admin/users') return reply(route,[admin]);
    if (p==='/api/v1/admin/customers') return reply(route,{accounts:[admin],total:1,totalPages:1,totalAccounts:1,activeAccounts:1,staffAccounts:1});
    if (p==='/api/v1/admin/users/1101/invitations') return reply(route,[invitation]);
    if (p==='/api/v1/admin/payments') return reply(route,[pendingOrder,paidOrder]);
    if (p === '/api/v1/admin/payments/providers/health' && contract.group === 'admin-payments') return reply(route, paymentCapabilities);
    if (p === '/api/v1/admin/payments/reconciliation' && contract.group === 'admin-payments') return reply(route, { items: [], total: 0, page: 0, size: 20 });
    if (p === '/api/v1/admin/payments/webhooks/deliveries' && contract.group === 'admin-payments') return reply(route, { enabled: false, deliveries: [] });
    if (p==='/api/v1/admin/invitations') return reply(route,[invitation]);
    if (p==='/api/v1/admin/reports/platform') return reply(route,{summary:{totalInvitations:2},rows:[]});
    if (p==='/api/v1/admin/reports/system') return reply(route,{summary:{totalUsers:1,totalNotifications:0},rows:[]});
    if (p==='/api/v1/telegram/experience/admin/config' && isAdmin) return reply(route,{enabled:false});
    if (p==='/api/v1/admin/dashboard/summary') return reply(route,{totalUsers:1,activeUsers:1,totalTemplates:1,totalInvitations:2,totalGuests:2,totalPayments:2,totalRevenue:15,recentUsers:[admin],recentPayments:[pendingOrder,paidOrder],recentInvitations:[invitation]});
    if (/^\/api\/v1\/admin\/analytics\/(overview|revenue|templates|delivery|rsvp|check-in)$/.test(p)) return reply(route,{summary:{totalRsvps:1,attending:1,checkedIn:0,sent:0,opened:0,totalUsers:1},rows:[],series:[]});
    if (p==='/api/v1/admin/system-health') return reply(route,{summary:{status:'HEALTHY'},rows:[]});
    if (p==='/api/v1/admin/alerts' || p==='/api/v1/admin/audit-logs/recent') return reply(route,[]);
    if (p==='/api/v1/admin/reports/management/definitions') return reply(route,{definitions:[reportDefinition],metrics:[]});
    if (p==='/api/v1/admin/reports/management/executive') return reply(route,report);
    if (p==='/api/v1/admin/system-logs') return reply(route,[{id:1201,action:'BATCH12_FIXTURE_AUDIT',actorEmail:'batch12@example.test',description:'password=fictional-marker',metadataJson:'{"token":"fictional-marker"}',createdAt:'2026-11-05T08:00:00Z'}]);
    if (p==='/api/v1/admin/dev-monitor/events') return reply(route,[monitorEvent]);
    if (p==='/api/v1/admin/dev-monitor/stats') return reply(route,monitorStats);
    if (p==='/api/v1/admin/dev-monitor/stream') return route.fulfill({status:200,contentType:'text/event-stream',body:`event: init\ndata: ${JSON.stringify({events:[monitorEvent],stats:monitorStats})}\n\n`});
    // Existing helpers own these exact, inspected GET contracts. Any additional read fails.
    const baseKnown = isAdmin
      ? /^\/api\/v1\/admin\/(users\/1101|templates(?:\/30)?|packages|notifications)$/
      : /^\/api\/v1\/(templates(?:\/recommendations|\/event-essential|\/slug\/event-essential|\/30)?|public\/packages|packages|me\/subscriptions(?:\/current|\/orders\/[^/]+)?|me\/payments(?:\/AUDIT\/receipt)?|invitations\/my|invitations\/101(?:\/preview|\/guests(?:\/page|\/overview)?|\/rsvps(?:\/summary)?|\/media|\/seating(?:\/summary|\/layout)?|\/delivery\/(?:summary|events))?|public\/invitations\/audit-event(?:\/media|\/wishes|\/guest-view)?)$/;
    if (baseKnown.test(p)) return route.fallback();
    if (studio && /^\/api\/v1\/(templates(?:\/[^/]+|\/slug\/[^/]+)?|invitations\/101(?:\/preview|\/media)?|invitations\/my|public\/invitations\/review-celestial(?:\/media|\/wishes)?)$/.test(p)) return route.fallback();
    unexpected.push({method,path:p});
    return route.fulfill({status:501,json:{message:`Unspecified Batch12 fixture: ${method} ${p}`}});
  });
  page.addInitScript = addInit;
  return {base,unexpected,writes,errors,lang,eventTitle:studio?'Celestial celebration':'Dara & Sophea'};
}

/** Uses route-specific content/controls. Does not accept #admin-main or #event-module-content alone. */
export async function assertRouteContract(page, contract, state) {
  const copy = (en, km) => state.lang === 'km' ? km : en;
  await expect.poll(()=>new URL(page.url()).pathname).toBe(contract.expectedPathname);
  const visible = selector=>expect(page.locator(selector).first()).toBeVisible();
  const text = value=>expect(page.getByText(value,{exact:true}).first()).toBeVisible();
  const heading = name=>expect(page.getByRole('heading',{name,exact:true}).first()).toBeVisible();
  const button = name=>expect(page.getByRole('button',{name}).first()).toBeVisible();
  const legacyAdminGroups = { '/invitations':'admin-invitations', '/operations':'admin-operations', '/support':'admin-support' };
  const group = contract.group === 'admin-legacy-alias'
    ? legacyAdminGroups[contract.expectedPathname]
    : contract.group;
  switch (group) {
    case 'telegram-mini-app': {
      await visible('.tg-connect-card');
      const labels = telegramCopy[state.lang];
      await heading(labels[contract.application === 'frontend-admin' ? 'account.adminSignIn' : 'connect']);
      await expect(page.locator('.tg-connect-card a')).toHaveAttribute('href', /^http:\/\/127\.0\.0\.1:417[34]\/login$/);
      await expect(page.locator('.tg-metrics')).toHaveCount(0);
      break;
    }
    case 'home': await visible('.kp-landing h1'); await visible('.kp-landing a[href="/templates"]'); break;
    case 'catalog': await text('Event Essential'); if(contract.expectedPathname==='/templates/browse') {await visible('.tb-card .tb-btn--preview'); await visible('.tb-card .tb-btn--primary');} else await visible('a[href*="/templates/event-essential"], a[href*="/templates/30"]'); break;
    case 'pricing': await visible('.kp-plans-page'); await text('Pro'); await visible('.kp-plan-price'); break;
    case 'contact': {
      // Scope to form controls: the enclosing section also has a message label,
      // while field labels include an aria-hidden required asterisk.
      const form = page.locator('#contact-form form');
      await expect(form.getByLabel(copy('Full name','ឈ្មោះរបស់អ្នក'),{exact:false})).toBeVisible();
      await expect(form.getByLabel(copy('Message','សារ ឬសំណួររបស់អ្នក'),{exact:false})).toBeVisible();
      await expect(form.locator('button[type="submit"]')).toBeVisible(); break;
    }
    case 'venues': await visible('.venues-content .main-title'); await expect(page.locator('.venue-card')).toHaveCount(4); break;
    case 'venue-detail': await expect(page.getByRole('dialog')).toBeVisible(); await button(copy('Close venue details','បិទព័ត៌មានទីតាំង')); await visible('#public-venue-title'); break;
    case 'auth-login': await visible('input[autocomplete="username"]'); await visible('input[autocomplete="current-password"]'); await visible('form button[type="submit"]'); break;
    case 'auth-register': await visible('input[type="tel"]'); await visible('input[autocomplete="new-password"]'); await visible('form button[type="submit"]'); break;
    case 'auth-forgot': await visible('input[type="email"]'); await visible('.auth-form button[type="submit"]'); break;
    case 'auth-reset': await expect(page.locator('input[autocomplete="new-password"]')).toHaveCount(2); await visible('form button[type="submit"]'); break;
    case 'checkout': {
      await heading(copy('Review your template order','ពិនិត្យមុនទូទាត់')); await visible('.checkout-template-name');
      await expect(page.getByRole('button',{name:copy('Create payment order','បង្កើតការបញ្ជាទិញ'),exact:true})).toBeEnabled();
      // Currency symbol placement follows the browser's locale data (Khmer differs by engine).
      const amount = await page.evaluate(lang => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'km-KH', {style:'currency',currency:'USD'}).format(15), state.lang);
      await expect(page.locator('.checkout-summary-row dd').nth(1)).toHaveText(amount); break;
    }
    case 'template-demo': await visible('[data-template-renderer="event-essential"] h1'); await expect(page.getByText(/Template unavailable/)).toHaveCount(0); break;
    case 'birthday-preview': await visible('[data-template-renderer="birthday-la-vie"] .lv-wax-button'); break;
    case 'public-invitation': await visible('[data-template-renderer="event-essential"] h1'); await text('Dara & Sophea'); break;
    case 'local-preview': await visible('[data-template-renderer="silk-heritage"] .sh-cover'); await expect(page.locator('[data-template-renderer="silk-heritage"]')).toContainText('Local Dara'); break;
    case 'payment-status': await text('AUDIT'); await text(copy('Awaiting verification','រង់ចាំការផ្ទៀងផ្ទាត់')); await heading(copy('Review your payment','ពិនិត្យការទូទាត់របស់អ្នក')); break;
    case 'payment-return': await text('AUDIT'); await text(copy('PENDING','រង់ចាំ')); await heading(copy('Payment is being verified. Please wait.','កំពុងផ្ទៀងផ្ទាត់ការទូទាត់...')); break;
    case 'payment-cancel': await visible('.payment-page h1'); await visible('.payment-page a[href="/templates/browse"]'); break;
    case 'events': await visible('.event-card'); await text('Dara & Sophea'); await expect(page.locator('.events-create-btn')).toBeVisible(); await expect(page.locator('.events-create-btn')).toHaveAttribute('href','/app/events/new'); break;
    case 'create-event': {
      await heading(copy('Create an event', 'បង្កើតកម្មវិធី'));
      const wedding = page.getByRole('button', { name: copy('Wedding', 'អាពាហ៍ពិពាហ៍'), exact: true });
      await wedding.click();
      const next = page.getByRole('button', { name: copy('Next', 'បន្ត'), exact: true });
      await next.click();
      await heading(copy('Event essentials', 'ព័ត៌មានកម្មវិធី'));
      await visible('#event-title');
      await expect(next).toBeVisible();
      await page.getByRole('button', { name: copy('Back', 'ថយក្រោយ'), exact: true }).click();
      await expect(wedding).toBeVisible();
      break;
    }
    case 'dashboard':
      await heading(state.eventTitle);
      await page.locator('.overview-disclosure > summary').filter({ hasText: copy('Analytics', 'ការវិភាគ') }).click();
      await visible('.overview-trend .kp-chart-canvas svg');
      await expect(page.getByRole('link', { name: copy('Full analytics', 'វិភាគលម្អិត') })).toBeVisible();
      break;
    case 'invitation': await visible('.pe-editor-column input:not([type="checkbox"]):not([type="file"])'); await button(copy('Save','រក្សាទុក')); break;
    case 'settings': await expect(page.locator('#event-title')).toHaveValue(state.eventTitle); await visible('.event-settings button'); break;
    case 'ticket': {
      await heading(copy('Ticket designer','រចនាកាតអញ្ជើញ'));
      const preview = page.getByRole('button',{name:copy('Preview & export','មើល និងទាញយក'),exact:true});
      if (await preview.isVisible()) await preview.click();
      await visible('.ticket-preview canvas[role="img"]');
      const edit = page.getByRole('button',{name:copy('Edit','កែសម្រួល'),exact:true});
      if (await edit.isVisible()) await edit.click();
      await visible('.ticket-studio select'); break;
    }
    case 'analytics': await heading(copy('Attendance analytics','វិភាគការចូលរួម')); await heading(copy('Current event totals','ស្ថានភាពបច្ចុប្បន្នទាំងកម្មវិធី')); await visible('.analytics-table-scroll tbody tr'); break;
    case 'team': await heading(copy('Event team','ក្រុមកម្មវិធី')); await expect(page.getByRole('option',{name:'Batch12 owned team'})).toHaveCount(1); await expect(page.locator('.workspace-section select')).toHaveValue('11'); await expect(page.getByRole('link',{name:copy('View linked team','មើលក្រុមដែលភ្ជាប់')})).toHaveAttribute('href','/app/organizations/11'); break;
    case 'preview': await visible('.inv-preview-workspace'); await visible('[data-template-renderer="event-essential"] h1'); break;
    case 'guests': await visible('.guest-page-header'); await text('Review Guest 1'); await visible('table tbody tr'); break;
    case 'rsvp':
      await expect(page.getByRole('row', { name: /Review Guest 1.*See you soon/ })).toBeVisible();
      break;
    case 'gifts': await visible('.wg-page'); await text('USD contributor'); await text('KHR contributor'); break;
    case 'budget':
      await visible('.exp-page');
      await text('USD venue');
      await expect(page.getByText('KHR flowers', { exact: true })).toHaveCount(0);
      await page.getByRole('button', { name: /KHR$/ }).click();
      await text('KHR flowers');
      await expect(page.getByText('USD venue', { exact: true })).toHaveCount(0);
      break;
    case 'seating': {
      await visible('.seating-page');
      const mobileTabs = page.getByRole('group', { name: copy('Seating workspace', 'កន្លែងរៀបចំតុ') });
      if (await mobileTabs.isVisible()) await mobileTabs.getByRole('button', { name: copy('Tables', 'តុ'), exact: true }).click();
      await expect(page.locator('.seating-table-card').filter({hasText:'Family Table'})).toContainText('Review Guest 1');
      await expect(page.locator('.seating-table-card')).toHaveCount(2);
      if (await mobileTabs.isVisible()) await mobileTabs.getByRole('button', { name: copy('Assign guests', 'ចាត់ភ្ញៀវចូលតុ'), exact: true }).click();
      await page.getByRole('button', { name: /Review Guest 2/ }).click();
      const assignment = page.getByRole('dialog');
      await expect(assignment.locator('#seating-assignment-guest')).toHaveValue('502');
      await page.keyboard.press('Escape');
      await expect(assignment).toHaveCount(0);
      break;
    }
    case 'check-in': await visible('[data-testid="guest-roster-table"]'); await expect(page.getByTestId('guest-roster-table')).toContainText('Review Guest 1'); await button(copy('Check in','កត់ត្រាវត្តមាន')); break;
    case 'reports': await visible('.reports-content-container'); await visible('.owner-report-summary'); await visible('.reports-content-container button'); break;
    case 'delivery': await heading(copy('Recipients','អ្នកទទួល')); await expect(page.getByRole('checkbox',{name:/Review Guest 1/})).toBeVisible(); break;
    case 'media': await heading(copy('Invitation media','រូបភាព និងសំឡេងសំបុត្រអញ្ជើញ')); await button(copy('Upload file','បញ្ចូលឯកសារ')); break;
    case 'qr':
      await heading(copy('Public Invitation QR Code', 'QR សំបុត្រអញ្ជើញសាធារណៈ'));
      await expect(page.getByRole('tab', { selected: true })).toContainText(copy('1. Public Invitation QR', '១. QR ធៀបសាធារណៈ'));
      await visible('.qr-image');
      await expect(page.getByRole('button', { name: copy('Download QR Code (PNG)', 'ទាញយក QR Code (PNG)') })).toBeEnabled();
      break;
    case 'event-welcome-hub':
      await heading(invitation.title);
      await expect(page.getByLabel(copy('Full guest name', 'ឈ្មោះពេញរបស់ភ្ញៀវ'))).toBeVisible();
      await expect(page.getByRole('region', { name: copy('Wedding Wishes', 'សារជូនពរ') })).toBeVisible();
      break;
    case 'photographer-portal':
      await heading(invitation.title);
      await text('Batch12 fixture photographer');
      await expect(page.getByText(/Uploads enter the host moderation queue for approval\./)).toBeVisible();
      await text('Upload Event Photos (up to 10/batch)');
      await expect(page.getByLabel('Upload Event Photos (up to 10/batch)')).toHaveAttribute('multiple', '');
      break;
    case 'wishes': await heading(copy('Wishes from your guests','ពាក្យជូនពរពីភ្ញៀវ')); await text('Batch12 fixture wish'); break;
    case 'assistant': await heading(copy('Invitation writing helper','ជំនួយការសរសេរខ្លឹមសារសំបុត្រអញ្ជើញ')); await visible('.pe-ai-panel'); await visible('.pe-ai-panel button[type="submit"]'); break;
    case 'profile': await visible('.profile-page'); await expect(page.locator('.profile-page input[type="text"]').first()).toHaveValue('Audit Host'); break;
    case 'password': await heading(copy('Change password','ប្តូរពាក្យសម្ងាត់')); await expect(page.getByLabel(copy('Current password','ពាក្យសម្ងាត់បច្ចុប្បន្ន'),{exact:true})).toBeVisible(); await visible('form button[type="submit"]'); break;
    case 'notifications': await heading(copy('Notifications','ការជូនដំណឹង')); await text('Batch12 unread notice'); await button(copy('Mark all read','សម្គាល់ទាំងអស់ថាបានអាន')); await heading('Telegram'); break;
    case 'packages': await heading(copy('A plan for your next celebration','ជ្រើសរើសកញ្ចប់សេវាកម្ម')); await text('Pro'); await visible('.pkg-page button'); break;
    case 'payments':
      await heading(copy('Payment history','ប្រវត្តិការទូទាត់'));
      await text('AUDIT');
      await expect(page.getByRole('link', { name: copy('Receipt', 'បង្កាន់ដៃ'), exact: true })).toHaveAttribute('href', '/app/payments/AUDIT');
      break;
    case 'receipt': await heading('RECEIPT-AUDIT'); await text('Event Essential'); break;
    case 'organizations': await text('Batch12 owned team'); await visible('a[href="/app/organizations/11"],a[href="/dashboard/organizations/11"]'); break;
    case 'organization-detail': await expect(page.getByRole('heading',{name:/^Batch12 owned team/})).toBeVisible(); await text('audit@example.test'); break;
    case 'paid-templates': await text('Event Essential'); await visible('.paid-card-item'); break;
    case 'legacy-unsaved-editor': await heading(copy('Invitation studio','ស្ទូឌីយោសំបុត្រអញ្ជើញ')); await visible('.pe-editor-column input:not([type="checkbox"]):not([type="file"])'); await button(copy('Save','រក្សាទុក')); break;
    case 'not-found': await heading('404'); await expect(page.getByRole('link',{name:copy('Back to home','ត្រឡប់ទៅទំព័រដើម')})).toHaveAttribute('href','/'); break;
    case 'admin-not-found': await text('404'); await expect(page.getByRole('link', { name: copy('Return to Dashboard', 'ត្រឡប់ទៅផ្ទាំងគ្រប់គ្រង') })).toHaveAttribute('href', '/dashboard'); break;
    case 'admin-dashboard': await heading(copy('Dashboard','ផ្ទាំងគ្រប់គ្រង')); await heading(copy('Action Center','មជ្ឈមណ្ឌលសកម្មភាព')); await heading(copy('Operations','ប្រតិបត្តិការ')); await text(copy('Recent invitations','សំបុត្រអញ្ជើញថ្មីៗ')); await text('Dara & Sophea'); await text('batch11@example.test'); break;
    case 'admin-users': {
      const row = page.getByRole('table').getByRole('row', { name: /Batch 11 fictional account/ });
      const accountLink = row.getByRole('link', { name: 'Batch 11 fictional account', exact: true });
      await expect(accountLink).toBeVisible();
      await expect(accountLink).toHaveAttribute('href', '/users/1101');
      await expect(row.getByText('batch11@example.test', { exact: true })).toBeVisible();
      break;
    }
    case 'admin-user-detail': await heading('Batch 11 fictional account'); await text('batch11@example.test'); await text('Dara & Sophea'); break;
    case 'admin-templates':
      await text('Batch 11 fixture template');
      await button(copy('Edit Batch 11 fixture template', 'កែប្រែ Batch 11 fixture template'));
      await button(copy('Unpublished changes', 'ការកែប្រែមិនទាន់ផ្សាយ'));
      break;
    case 'admin-template-create':
      await heading(copy('New invitation template','គំរូសំបុត្រថ្មី'));
      await expect(page.getByRole('button', { name: copy('Khmer Royal Botanical','រុក្ខជាតិរាជវង្សខ្មែរ') })).toBeVisible();
      await button(copy('Continue','បន្ត'));
      break;
    case 'admin-template-edit': await heading('Batch 11 fixture template'); await button(copy('Save draft','រក្សាទុកព្រាង')); await button(copy('Publish','ផ្សាយ')); break;
    case 'admin-payments':
      await text('AUDIT');
      await text('AUDIT-PAID');
      await visible('table tbody tr');
      await heading(copy('Bank evidence requiring review', 'ភស្តុតាងធនាគារដែលត្រូវពិនិត្យ'));
      await expect(page.getByRole('status').filter({ hasText: copy('Delivery disabled', 'បានបិទការផ្ញើ') })).toBeVisible();
      break;
    case 'admin-packages': await heading(copy('Pricing & Packages','កញ្ចប់សេវាកម្ម')); await text('Fixture Basic'); await button(copy('Edit','កែសម្រួល')); break;
    case 'admin-notifications': {
      const composer = page.getByRole('button',{name:copy('Send Notification','ផ្ញើសារជូនដំណឹង')}).first();
      await composer.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByLabel(copy('Recipient User ID','User ID អ្នកទទួល'),{exact:false})).toBeVisible();
      await expect(dialog.getByLabel(copy('Action URL','តំណភ្ជាប់'),{exact:false})).toHaveCount(0);
      break;
    }
    case 'admin-logs': await text('BATCH12_FIXTURE_AUDIT'); await expect(page.locator('#admin-main')).not.toContainText('fictional-marker'); break;
    case 'admin-reports': await heading('Executive Overview'); await text('Batch12 fixture metric'); await expect(page.locator('#admin-main')).toContainText('batch12-fictional-snapshot'); break;
    case 'admin-monitor': await heading(copy('Developer API Monitor','ត្រួតពិនិត្យ API ផ្ទាល់')); await text('/api/v1/templates'); break;
    case 'admin-invitations': await heading(copy('Events & Invitations','កម្មវិធី និងសំបុត្រអញ្ជើញ')); await text('Dara & Sophea'); break;
    case 'admin-operations': await heading(copy('Platform Operations & Health','ប្រតិបត្តិការ និងសុខភាពប្រព័ន្ធ')); await heading(copy('Active Operational Alerts','ការជូនដំណឹងប្រតិបត្តិការ')); break;
    case 'admin-support': await heading(copy('Support & Intervention Queue','មជ្ឈមណ្ឌលគាំទ្រ និងដោះស្រាយបញ្ហា')); await button(copy('All queues','ជួរទាំងអស់')); break;
    default: throw new Error(`No bounded readiness assertion for ${contract.group}`);
  }
  expect(state.errors,`${contract.pattern}: JavaScript errors`).toEqual([]);
  expect(state.unexpected,`${contract.pattern}: unspecified API contracts`).toEqual([]);
  expect(state.writes,`${contract.pattern}: read-only smoke mutations`).toEqual([]);
}

export const routeContracts = JSON.parse(readFileSync(new URL('../../../../../docs/qa/batch12/route-matrix.json', import.meta.url), 'utf8')).routes;
