'use strict';
/* Dynamic login + role-based dynamic dashboard. No hero page. */
const USERS={
 admin:{username:'admin',password:'admin',name:'Administrator',role:'admin',label:'Admin'},
 user:{username:'user',password:'user',name:'Shop Staff',role:'user',label:'User'}
};
const today=()=>new Date().toISOString().slice(0,10);
const daysAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)};
const seed=()=>({
 customers:[
  {id:'c1',name:'Ahmed Khan',phone:'0300-1234567',email:'ahmed@example.com',city:'Lahore',date:daysAgo(20)},
  {id:'c2',name:'Fatima Noor',phone:'0321-7654321',email:'fatima@example.com',city:'Karachi',date:daysAgo(12)},
  {id:'c3',name:'Bilal Hussain',phone:'0333-5550199',email:'bilal@example.com',city:'Islamabad',date:daysAgo(4)}],
 tests:[
  {id:'t1',customer:'Ahmed Khan',date:daysAgo(2),right:'-1.25 / -0.50 x 90',left:'-1.50 / -0.25 x 85',pd:'63 mm',notes:'Single vision, anti-glare'},
  {id:'t2',customer:'Fatima Noor',date:daysAgo(1),right:'+0.75',left:'+1.00',pd:'60 mm',notes:'Reading glasses'},
  {id:'t3',customer:'Bilal Hussain',date:today(),right:'-2.00',left:'-2.25',pd:'65 mm',notes:'Blue-cut lenses advised'}],
 items:[
  {id:'i1',name:'Ray-Ban Aviator RB3025',type:'Frame',brand:'Ray-Ban',price:18500,stock:8},
  {id:'i2',name:'Oakley Holbrook',type:'Frame',brand:'Oakley',price:22000,stock:5},
  {id:'i3',name:'Essilor Crizal 1.56',type:'Lens',brand:'Essilor',price:9500,stock:24},
  {id:'i4',name:'Blue-Cut Lens 1.60',type:'Lens',brand:'Hoya',price:12500,stock:3},
  {id:'i5',name:'Polarized Sunglasses',type:'Sunglasses',brand:'Polaroid',price:8500,stock:12}],
 lab:[
  {id:'l1',customer:'Ahmed Khan',item:'Ray-Ban Aviator + Crizal',date:daysAgo(2),due:daysAgo(-1),status:'In Lab',amount:28000,advance:10000},
  {id:'l2',customer:'Fatima Noor',item:'Reading glasses',date:daysAgo(1),due:today(),status:'Ready',amount:12000,advance:12000},
  {id:'l3',customer:'Bilal Hussain',item:'Oakley + Blue-Cut',date:today(),due:daysAgo(-3),status:'Pending',amount:34500,advance:15000}],
 sales:[
  {id:'s1',customer:'Ahmed Khan',item:'Ray-Ban Aviator RB3025',date:daysAgo(6),qty:1,amount:18500,payment:'Cash'},
  {id:'s2',customer:'Fatima Noor',item:'Essilor Crizal 1.56',date:daysAgo(4),qty:2,amount:19000,payment:'Card'},
  {id:'s3',customer:'Bilal Hussain',item:'Polarized Sunglasses',date:daysAgo(1),qty:1,amount:8500,payment:'Cash'},
  {id:'s4',customer:'Walk-in',item:'Blue-Cut Lens 1.60',date:today(),qty:1,amount:12500,payment:'Transfer'}],
 expenses:[
  {id:'e1',title:'Shop rent',category:'Rent',date:daysAgo(8),amount:45000},
  {id:'e2',title:'Lens stock purchase',category:'Stock',date:daysAgo(3),amount:38000},
  {id:'e3',title:'Electricity bill',category:'Utilities',date:daysAgo(1),amount:9200}]
});
const KEY='optician-eye-care-v2';
let db;try{db=JSON.parse(localStorage.getItem(KEY))||seed()}catch(e){db=seed()}
const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
let session=null;try{session=JSON.parse(sessionStorage.getItem('optician-session'))}catch(e){}
let view='dashboard',query='',filter='All';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'Rs '+Number(n||0).toLocaleString('en-PK');
const isAdmin=()=>session&&session.role==='admin';
function toast(m){const t=$('#toast');t.textContent=m;t.classList.remove('hidden');setTimeout(()=>t.classList.add('hidden'),2800)}
/* ---------- Login ---------- */
function showLogin(){$('#loginScreen').classList.remove('hidden');$('#app').classList.add('hidden');setTimeout(()=>$('#username').focus(),50)}
function showApp(){
 $('#loginScreen').classList.add('hidden');$('#app').classList.remove('hidden');
 $('#whoName').textContent=session.name;$('#whoRole').innerHTML='<span class="badge'+(isAdmin()?'':' staff')+'">'+esc(session.label)+' · '+esc(session.username)+'</span>';
 buildNav();render();
}
$('#loginForm').addEventListener('submit',e=>{e.preventDefault();
 const u=$('#username').value.trim().toLowerCase(),p=$('#password').value;
 const rec=USERS[u];
 if(!rec||rec.password!==p){const er=$('#loginError');er.textContent='Invalid username or password. Use admin / admin or user / user.';er.classList.remove('hidden');return}
 $('#loginError').classList.add('hidden');
 session={username:rec.username,name:rec.name,role:rec.role,label:rec.label};
 sessionStorage.setItem('optician-session',JSON.stringify(session));
 view='dashboard';showApp();toast('Welcome, '+session.name+' ('+session.label+')');
});
document.querySelectorAll('[data-fill]').forEach(b=>b.addEventListener('click',()=>{const r=USERS[b.dataset.fill];$('#username').value=r.username;$('#password').value=r.password;$('#loginError').classList.add('hidden')}));
$('#togglePw').addEventListener('click',()=>{const p=$('#password');p.type=p.type==='password'?'text':'password'});
$('#logoutBtn').addEventListener('click',()=>{session=null;sessionStorage.removeItem('optician-session');$('#password').value='';showLogin();toast('Logged out')});
$('#themeBtn').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem('optician-theme',document.body.classList.contains('dark')?'dark':'light')});
if(localStorage.getItem('optician-theme')==='dark')document.body.classList.add('dark');
/* ---------- Navigation (dynamic by role) ---------- */
const NAV=[['dashboard','📊','Dashboard'],['customers','👥','Customers'],['tests','👁️','Eye Tests'],['items','👓','Frames & Lenses'],['lab','🔬','Lab Orders'],['sales','🧾','Sales'],['expenses','💸','Expenses','admin'],['reports','📈','Reports','admin']];
function buildNav(){$('#nav').innerHTML=NAV.filter(n=>!n[3]||isAdmin()).map(n=>'<button class="navbtn'+(view===n[0]?' on':'')+'" data-view="'+n[0]+'">'+n[1]+' '+n[2]+'</button>').join('');
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;query='';filter='All';buildNav();render()})}
/* ---------- Generic dynamic collections ---------- */
const CFG={
 customers:{title:'Customers',sub:'Customer records update the dashboard automatically.',cols:[['name','Name'],['phone','Phone'],['email','Email'],['city','City'],['date','Joined']],fields:[['name','Full name','text'],['phone','Phone','text'],['email','Email','email'],['city','City','text'],['date','Date','date']]},
 tests:{title:'Eye Tests & Prescriptions',sub:'Vision history for every customer.',cols:[['customer','Customer'],['date','Date'],['right','Right eye (OD)'],['left','Left eye (OS)'],['pd','PD'],['notes','Notes']],fields:[['customer','Customer','text'],['date','Date','date'],['right','Right eye','text'],['left','Left eye','text'],['pd','PD','text'],['notes','Notes','text']]},
 items:{title:'Frames & Lenses',sub:'Live stock — low stock is flagged automatically.',cols:[['name','Item'],['type','Type'],['brand','Brand'],['price','Price','money'],['stock','Stock','stock']],fields:[['name','Item name','text'],['type','Type','select:Frame,Lens,Sunglasses,Accessory'],['brand','Brand','text'],['price','Price (PKR)','number'],['stock','Stock qty','number']],filters:['All','Frame','Lens','Sunglasses','Accessory']},
 lab:{title:'Lab Orders',sub:'Track orders from pending to delivered; balances are calculated.',cols:[['customer','Customer'],['item','Item'],['due','Due'],['status','Status','pill'],['amount','Total','money'],['advance','Advance','money'],['balance','Balance','balance']],fields:[['customer','Customer','text'],['item','Item / job','text'],['date','Order date','date'],['due','Due date','date'],['status','Status','select:Pending,In Lab,Ready,Delivered'],['amount','Total (PKR)','number'],['advance','Advance (PKR)','number']],filters:['All','Pending','In Lab','Ready','Delivered']},
 sales:{title:'Sales',sub:'Every sale feeds revenue, charts and reports instantly.',cols:[['customer','Customer'],['item','Item'],['date','Date'],['qty','Qty'],['amount','Amount','money'],['payment','Payment','pill']],fields:[['customer','Customer','text'],['item','Item','text'],['date','Date','date'],['qty','Quantity','number'],['amount','Amount (PKR)','number'],['payment','Payment','select:Cash,Card,Transfer']]},
 expenses:{title:'Expenses',sub:'Admin only — included in profit reports.',cols:[['title','Title'],['category','Category','pill'],['date','Date'],['amount','Amount','money']],fields:[['title','Title','text'],['category','Category','select:Rent,Stock,Utilities,Salaries,Marketing,Other'],['date','Date','date'],['amount','Amount (PKR)','number']]}
};
const sum=(a,k)=>a.reduce((s,x)=>s+Number(x[k]||0),0);
function cell(r,c){const[k,,t]=c;
 if(t==='money')return money(r[k]);
 if(t==='balance'){const b=Number(r.amount||0)-Number(r.advance||0);return '<b style="color:'+(b>0?'var(--red)':'var(--teal)')+'">'+money(b)+'</b>'}
 if(t==='stock')return Number(r.stock)<=3?'<span class="pill bad">'+esc(r.stock)+' low</span>':'<span class="pill ok">'+esc(r.stock)+'</span>';
 if(t==='pill'){const v=String(r[k]||'');const cls=/Ready|Delivered|Cash/.test(v)?'ok':/Pending/.test(v)?'warn':'';return '<span class="pill '+cls+'">'+esc(v)+'</span>'}
 return esc(r[k])}
function tableHTML(key,rows){const c=CFG[key];if(!rows.length)return '<p class="mut">No records found.</p>';
 return '<div class="tblwrap"><table><thead><tr>'+c.cols.map(x=>'<th>'+x[1]+'</th>').join('')+'<th class="right">Actions</th></tr></thead><tbody>'+
 rows.map(r=>'<tr>'+c.cols.map(x=>'<td>'+cell(r,x)+'</td>').join('')+'<td class="right"><button class="btn ghost sm" onclick="editRec(\''+key+'\',\''+r.id+'\')">Edit</button> '+(isAdmin()?'<button class="btn danger sm" onclick="delRec(\''+key+'\',\''+r.id+'\')">Delete</button>':'')+'</td></tr>').join('')+'</tbody></table></div>'}
function render(){
 if((view==='expenses'||view==='reports')&&!isAdmin())view='dashboard';
 const m=$('#main');
 if(view==='dashboard')return renderDash(m);
 if(view==='reports')return renderReports(m);
 const c=CFG[view];let rows=db[view].filter(r=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase()));
 if(c.filters&&filter!=='All')rows=rows.filter(r=>r.type===filter||r.status===filter);
 m.innerHTML='<header class="top"><div><h2>'+c.title+'</h2><p>'+c.sub+'</p></div><div class="tools"><button class="btn ghost" onclick="exportCSV(\''+view+'\')">⬇ CSV</button><button class="btn" onclick="editRec(\''+view+'\')">+ Add new</button></div></header>'+
 '<div class="toolbar"><input id="q" placeholder="Search '+c.title.toLowerCase()+'…" value="'+esc(query)+'">'+(c.filters?'<select id="f">'+c.filters.map(f=>'<option'+(f===filter?' selected':'')+'>'+f+'</option>').join('')+'</select>':'')+'</div>'+
 '<section class="card">'+tableHTML(view,rows)+'</section>';
 $('#q').oninput=e=>{query=e.target.value;const pos=e.target.selectionStart;render();const q=$('#q');q.focus();q.setSelectionRange(pos,pos)};
 const f=$('#f');if(f)f.onchange=e=>{filter=e.target.value;render()};
}
function renderDash(m){
 const rev=sum(db.sales,'amount'),exp=sum(db.expenses,'amount'),due=db.lab.reduce((s,r)=>s+Math.max(0,Number(r.amount||0)-Number(r.advance||0)),0);
 const low=db.items.filter(i=>Number(i.stock)<=3),ready=db.lab.filter(r=>r.status==='Ready').length;
 const last7=[...Array(7)].map((_,i)=>{const d=daysAgo(6-i);return{label:d.slice(5),v:sum(db.sales.filter(s=>s.date===d),'amount')}});
 const max=Math.max(1,...last7.map(x=>x.v));
 const kpi=(ic,v,l)=>'<div class="card kpi"><div class="ic">'+ic+'</div><h3>'+v+'</h3><p>'+l+'</p></div>';
 m.innerHTML='<header class="top"><div><h2>Dashboard</h2><p>Welcome back, '+esc(session.name)+' — everything below is calculated live from your data.</p></div><div class="tools"><button class="btn ghost" onclick="window.print()">🖨 Print</button>'+(isAdmin()?'<button class="btn warn" onclick="resetData()">Reset demo data</button>':'')+'</div></header>'+
 '<div class="grid kpis">'+kpi('💰',money(rev),'Total sales revenue')+kpi('👥',db.customers.length,'Customers')+kpi('👁️',db.tests.length,'Eye tests recorded')+kpi('🔬',db.lab.filter(r=>r.status!=='Delivered').length,'Open lab orders ('+ready+' ready)')+kpi('⏳',money(due),'Outstanding balances')+(isAdmin()?kpi('📈',money(rev-exp),'Profit after expenses'):kpi('👓',sum(db.items,'stock'),'Items in stock'))+'</div>'+
 '<div class="grid cols2 mt"><section class="card"><h3 class="t">Sales — last 7 days</h3>'+last7.map(x=>'<div class="bar-row"><span>'+x.label+'</span><div class="bar"><i style="width:'+Math.round(x.v/max*100)+'%" ></i></div><b>'+money(x.v)+'</b></div>').join('')+'</section>'+
 '<section class="card"><h3 class="t">⚠️ Low stock</h3>'+(low.length?low.map(i=>'<p><b>'+esc(i.name)+'</b> — <span class="pill bad">'+esc(i.stock)+' left</span></p>').join(''):'<p class="mut">All stock levels are healthy.</p>')+'<h3 class="t mt">Recent sales</h3>'+db.sales.slice(-4).reverse().map(s=>'<p>'+esc(s.date)+' · '+esc(s.customer)+' · <b>'+money(s.amount)+'</b></p>').join('')+'</section></div>'+
 '<section class="card mt"><h3 class="t">Lab orders needing attention</h3>'+tableHTML('lab',db.lab.filter(r=>r.status!=='Delivered'))+'</section>';
}
function renderReports(m){
 const rev=sum(db.sales,'amount'),exp=sum(db.expenses,'amount');
 const byPay={};db.sales.forEach(s=>byPay[s.payment]=(byPay[s.payment]||0)+Number(s.amount||0));
 const byCat={};db.expenses.forEach(s=>byCat[s.category]=(byCat[s.category]||0)+Number(s.amount||0));
 const list=o=>Object.entries(o).map(([k,v])=>'<p>'+esc(k)+' — <b>'+money(v)+'</b></p>').join('')||'<p class="mut">No data.</p>';
 m.innerHTML='<header class="top"><div><h2>Reports</h2><p>Admin only · calculated live from sales and expenses.</p></div><button class="btn ghost" onclick="window.print()">🖨 Print report</button></header>'+
 '<div class="grid kpis"><div class="card kpi"><div class="ic">💰</div><h3>'+money(rev)+'</h3><p>Revenue</p></div><div class="card kpi"><div class="ic">💸</div><h3>'+money(exp)+'</h3><p>Expenses</p></div><div class="card kpi"><div class="ic">📈</div><h3>'+money(rev-exp)+'</h3><p>Net profit</p></div><div class="card kpi"><div class="ic">🧾</div><h3>'+money(db.sales.length?rev/db.sales.length:0)+'</h3><p>Average sale</p></div></div>'+
 '<div class="grid cols2 mt"><section class="card"><h3 class="t">Revenue by payment method</h3>'+list(byPay)+'</section><section class="card"><h3 class="t">Expenses by category</h3>'+list(byCat)+'</section></div>';
}
/* ---------- Add / edit / delete ---------- */
window.editRec=(key,id)=>{const c=CFG[key],r=id?db[key].find(x=>x.id===id):{};
 const field=([k,label,t])=>{const v=r[k]??(t==='date'?today():'');
  if(t.startsWith('select:'))return '<div class="field"><label>'+label+'</label><select name="'+k+'">'+t.slice(7).split(',').map(o=>'<option'+(o===v?' selected':'')+'>'+o+'</option>').join('')+'</select></div>';
  return '<div class="field"><label>'+label+'</label><input name="'+k+'" type="'+t+'" value="'+esc(v)+'" required></div>'};
 $('#modalRoot').innerHTML='<div class="modal"><form class="modalbox" id="recForm"><h3>'+(id?'Edit':'Add')+' — '+c.title+'</h3><div class="formgrid">'+c.fields.map(field).join('')+'</div><div class="tools mt"><button class="btn" type="submit">Save</button><button class="btn ghost" type="button" onclick="closeModal()">Cancel</button></div></form></div>';
 $('#recForm').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));
  c.fields.forEach(([k,,t])=>{if(t==='number')data[k]=Number(data[k]||0)});
  if(id)Object.assign(r,data);else db[key].unshift({id:key[0]+Date.now(),...data});
  save();closeModal();render();toast('Saved — dashboard updated')};
};
window.closeModal=()=>{$('#modalRoot').innerHTML=''};
window.delRec=(key,id)=>{if(!isAdmin())return toast('Only admin can delete records');if(!confirm('Delete this record?'))return;db[key]=db[key].filter(x=>x.id!==id);save();render();toast('Deleted')};
window.resetData=()=>{if(!confirm('Reset all data to the demo set?'))return;db=seed();save();render();toast('Demo data restored')};
window.exportCSV=key=>{const c=CFG[key],rows=[c.cols.map(x=>x[1]).join(',')].concat(db[key].map(r=>c.cols.map(x=>'"'+String(r[x[0]]??'').replace(/"/g,'""')+'"').join(',')));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));a.download=key+'.csv';a.click();URL.revokeObjectURL(a.href)};/* ---------- Start: login first, no hero ---------- */
if(session&&USERS[session.username])showApp();else showLogin();

/* Start directly from the dashboard: no hero page and no login gate on first load. Logout still returns to the login screen. */
if(!session||!USERS[session.username]){session={username:'admin',name:'Administrator',role:'admin',label:'Admin'};sessionStorage.setItem('optician-session',JSON.stringify(session));view='dashboard';showApp();}
