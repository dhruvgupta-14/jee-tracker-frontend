import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';

test('student and mentor routes render with saved data', async t => {
  const vite = await createServer({
    configFile: false, plugins: [react()], server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true }, appType: 'custom',
  });
  t.after(() => vite.close());
  const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
  const { AuthProvider } = await vite.ssrLoadModule('/src/lib/auth.jsx');
  const { todayStr, addDays } = await vite.ssrLoadModule('/src/lib/dates.js');
  const date = todayStr();
  const query = new QueryClient({defaultOptions:{queries:{retry:false}}});
  const set = (key,value) => query.setQueryData(key,value);
  const ch = {id:'demo',subject:'physics',name:'Kinematics',classLevel:11,totalLectures:2,
    lecturesDone:1,doneNos:[1],datedNos:[],ongoing:true,score:50,stages:Object.fromEntries(
      ['sheet','shortNotes','classNotes','pyq'].map(k=>[k,{status:'todo', doneCount:0,totalCount:0}])
    ),lectures:[{no:1,done:true},{no:2,done:false}]};
  const counts = {physics:0,chemistry:0,maths:0};
  const today = {date,lecturesBySubject:counts,lecturesPerSubject:1,lectures:0,practiceDone:0,practiceTarget:3};
  set(['chapters'],[ch]);
  set(['chapter',ch.id],ch);
  const yesterday = addDays(date,-1);
  const sample = {chapterId:ch.id, name:ch.name, subject:'physics'};
  set(['schedule'],{today:date,startsOn:yesterday,restDay:null,rows:[
    {...sample,id:'p',date,no:2,done:false},
    ...[2,3].map(no => ({id:'m'+no,chapterId:'trig',name:'Trig',subject:'maths',date:yesterday,no,done:true,doneOn:yesterday})),
    {id:'c',chapterId:'ionic',name:'Ionic',subject:'chemistry',date,original:yesterday,no:6,done:false,
      live:{title:'Hydrolysis',url:'https://unacademy.com',providerLesson:7}},
  ]});
  set(['day',date],{...today,practice:[{slot:1,minutes:0}],lectureMinutes:0,practiceMinutes:0,
    minutes:165,sessions:[
      {id:'a',start:'08:00',end:'09:30',minutes:90,topic:'Trigonometry',subject:'maths',type:'lecture'},
      {id:'b',start:'10:00',end:'11:15',minutes:75,topic:'Centre of mass',subject:'physics',type:'practice'},
    ],lectures:[],targets:{practiceSessions:3,lecturesPerSubject:1}});
  set(['settings'],{practiceSessions:3,lecturesPerSubject:1,restDay:null,targetMinutes:180});
  set(['dashboard'],{today,streak:{current:0,longest:0},subjects:[],overall:{},backlog:[],last7:[],recentComments:[],heatmap:[]});
  set(['tasks'],[{_id:'t',title:'Example task',status:'todo',date}]);
  set(['reviews'],[]);
  set(['changes'],{changes:[]});
  set(['study','demo'],[]);
  query.setQueryDefaults(['days'],{initialData:[]});
  globalThis.window = { matchMedia: () => ({matches:false}) };
  function render(path) {
    return renderToString(h(QueryClientProvider,{client:query},
      h(MemoryRouter,{initialEntries:[path]},h(AuthProvider,null,h(App)))));
  }
  globalThis.localStorage = { getItem: () => null };
  assert.match(render('/'), /Show password/);
  for (const role of ['student','viewer']) {
    globalThis.localStorage = {getItem: key => key === 'jee.token' ? 'demo' : key === 'jee.user' ? JSON.stringify({id:'demo',role,name:'Demo'}) : null};
    for (const [path,label] of Object.entries({
      '/home':'Weekly review','/today':'Study sessions','/schedule':'Ideal schedule','/syllabus':'Earlier work',
      '/chapter/demo':'Exam practice','/analytics':'Focused hours','/review':'Weekly review',
      '/tasks':'All tasks','/baseline':'Earlier work','/history':'History','/settings':'Settings',
    })) {
      const markup = render(path);
      assert.match(markup, /aria-label="Mobile navigation"/);
      assert.match(markup, /aria-label="Workspace"/);
      assert.ok(markup.toLowerCase().includes(label.toLowerCase()),role+' '+path+' expected '+label);
    }
    const day = render('/today');
    assert.match(day, /Today’s schedule/);
    assert.match(day, /Kinematics/);
    assert.match(day, /chapter\/demo\?lecture=2/);
    assert.match(day, /Recording/);
    assert.match(day, /Add session/);
    assert.match(day, /2h 45m/);
    assert.match(day, /Edit Trigonometry at 08:00/);
    assert.match(day, /Centre of mass/);
    assert.equal(day.match(/<section/g)?.length,2);
    assert.doesNotMatch(day, /Example task|Daily progress|Mark lecture|Practice records|Day note|Comments|Start timer|Weekly guidance/);
    assert.match(render('/tasks'), /Example task/);
    assert.match(render('/day/'+date+'?practice=1'), /Practice records/);
    assert.match(render('/chapter/demo?lecture=2'), /Watched on/);
    const past = render('/schedule?date='+yesterday);
    assert.equal(past.match(/>Watched</g)?.length,2);
    assert.match(past,/Missed · .*Physics/);
    assert.match(past,/Live · Lesson .*7/);
    assert.doesNotMatch(past,/Kinematics|Adjust|Preview/);
    const plan = render('/schedule?date='+date);
    assert.match(plan,/Recording.*Lesson .*7/);
    assert.match(plan,/Kinematics/);
    assert.doesNotMatch(plan,/Trig|Adjust|Preview/);
    assert.match(render('/schedule?view=Month&date=2027-02-20'), /February 2027/);
    assert.match(render('/syllabus?s=physics&filter=Complete'), /No matching chapters/);
    assert.match(render('/syllabus?s=physics&filter=Ongoing'), /Kinematics/);
    assert.match(render('/analytics'), /No study time logged/);
  }
  query.clear();
});
