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
  const { todayStr, addDays, elapsedTime } = await vite.ssrLoadModule('/src/lib/dates.js');
  assert.equal(elapsedTime('08:55','10:01:05'),'01:06:05');
  assert.equal(elapsedTime('11:44','11:44:34',34),'00:00:00');
  assert.equal(elapsedTime('11:44','11:45:02',34),'00:00:28');
  assert.equal(elapsedTime('10:00','09:59:59'),'00:00:00');
  const { summarize, summarizeSleep } = await vite.ssrLoadModule('/src/pages/Analytics.jsx');
  const date = todayStr();
  const query = new QueryClient({defaultOptions:{queries:{retry:false}}});
  const set = (key,value) => query.setQueryData(key,value);
  const ch = {id:'demo',subject:'physics',name:'Kinematics',classLevel:11,totalLectures:2,
    lecturesDone:1,doneNos:[1],datedNos:[],ongoing:true,score:50,stages:Object.fromEntries(
      ['sheet','shortNotes','pyqMain','pyqAdvanced'].map(k=>[k,{status:'todo', doneCount:0,totalCount:0}])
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
  set(['day',date],{...today,practice:[{slot:1,recorded:true,minutes:0}],lectureMinutes:0,practiceMinutes:0,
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
  const statsKey = ['sessionStats',addDays(date,-6),date];
  const sleepKey = ['days',statsKey[1],date];
  const sleepLogs = [
    {date:addDays(date,-2),sleep:{night:600,nap:0}},
    {date:yesterday,sleep:null},
    {date,sleep:{night:510,nap:120}},
  ];
  const sleep = summarizeSleep(sleepLogs,statsKey[1],date);
  assert.equal(sleep.average,615);
  assert.equal(sleep.night,555);
  assert.equal(sleep.nap,60);
  assert.equal(sleep.over,1);
  assert.deepEqual(sleep.points.map(p=>p.i),[4,6]);
  assert.equal(summarizeSleep([],date,date).average,null);
  const sessions = [
    {date,subject:'maths',type:'lecture',minutes:90},
    {date,subject:'physics',type:'practice',minutes:75},
    {date:addDays(date,-6),subject:'maths',type:'test',minutes:45},
  ];
  const summary = summarize(sessions,statsKey[1],date);
  assert.equal(summary.total,210);
  assert.equal(summary.days,7);
  assert.equal(summary.perDay,30);
  assert.equal(summary.perSession,70);
  assert.deepEqual(summary.subjects.get('maths'),{minutes:135,count:2});
  assert.deepEqual(summary.byType.get('test'),{minutes:45,count:1});
  assert.deepEqual(summary.daily.get(6),{minutes:165,count:2});
  assert.deepEqual(summary.points.map(p=>p.minutes),[45,0,0,0,0,0,165]);
  assert.equal(summarize([],date,date).perSession,0);
  assert.equal(summarize(sessions.slice(0,2),date,date).perDay,165);
  globalThis.window = { matchMedia: () => ({matches:false}) };
  function render(path) {
    return renderToString(h(QueryClientProvider,{client:query},
      h(MemoryRouter,{initialEntries:[path]},h(AuthProvider,null,h(App)))));
  }
  globalThis.localStorage = { getItem: () => null };
  assert.match(render('/'), /Show password/);
  for (const role of ['student','viewer']) {
    set(statsKey,sessions);
    globalThis.localStorage = {getItem: key => key === 'jee.token' ? 'demo' : key === 'jee.user' ? JSON.stringify({id:'demo',role,name:'Demo'}) : null};
    for (const [path,label] of Object.entries({
      '/today':'Study sessions','/schedule':'Next week','/syllabus':'Earlier work',
      '/chapter/demo':'JEE Main PYQs','/analytics':'Study hours',
      '/tasks':'To-do','/baseline':'Earlier work','/analytics/history':'History','/settings':'Settings',
    })) {
      const markup = render(path);
      assert.match(markup, /aria-label="Mobile navigation"/);
      assert.match(markup, /aria-label="Workspace"/);
      assert.ok(markup.toLowerCase().includes(label.toLowerCase()),role+' '+path+' expected '+label);
    }
    const day = render('/today');
    const nav = day.match(/<nav aria-label="Mobile navigation"[\s\S]*?<\/nav>/)[0];
    assert.equal(nav.match(/<a /g).length,5);
    assert.match(nav,/Today.*Schedule.*Syllabus.*To-do.*Analytics/);
    assert.doesNotMatch(nav,/History|Weekly review|Home/);
    assert.match(day, /Today’s schedule/);
    assert.match(day, /Kinematics/);
    assert.match(day, /chapter\/demo\?lecture=2/);
    assert.match(day, /Recording/);
    assert.match(day, /Add session/);
    assert.match(day, /Start time/);
    assert.match(day, /Start session/);
    const savedDay = query.getQueryData(['day',date]);
    set(['day',date],{...savedDay,activeSession:{id:'run',start:'11:15'}});
    const running = render('/today');
    assert.match(running,/Started at .*11:15/);
    assert.match(running,/role="timer"/);
    assert.match(running,/Finish/);
    assert.match(running,/2h 45m/);
    assert.doesNotMatch(running,/Start session/);
    set(['day',date],{...savedDay,unfinishedDate:yesterday});
    assert.match(render('/today'),/Finish session from/);
    set(['day',yesterday],{...savedDay,date:yesterday,activeSession:{id:'prev',start:'20:00'}});
    const previous = render('/day/'+yesterday);
    assert.match(previous,/Finish/);
    assert.doesNotMatch(previous,/Start session|role="timer"/);
    set(['day',date],savedDay);
    assert.match(day, /2h 45m/);
    assert.match(day, /Edit Trigonometry at 08:00/);
    assert.match(day, /Centre of mass/);
    assert.equal(day.match(/<section/g)?.length,3);
    assert.match(day,/Add sleep/);
    set(['day',date],{...savedDay,sleep:[
      {id:'n',type:'night',start:'23:00',end:'07:30',minutes:510},
      {id:'p',type:'nap',start:'14:00',end:'16:00',minutes:120},
    ]});
    const slept = render('/today');
    assert.match(slept,/10h 30m.*total/);
    assert.match(slept,/Edit Night at 23:00/);
    assert.match(slept,/Edit Nap at 14:00/);
    assert.match(slept,/2h 45m/);
    set(['day',date],savedDay);
    assert.doesNotMatch(day, /Example task|Daily progress|Mark lecture|Practice records|Day note|Comments|Start timer|Weekly guidance/);
    const todo = render('/tasks');
    assert.match(todo, /type="checkbox" aria-label="Example task"/);
    assert.equal(todo.includes('Leave a message'),role === 'viewer');
    assert.doesNotMatch(render('/settings'),/Lectures per subject|Practice sessions|Core completion|Install app/);
    assert.match(render('/settings'),/Daily study target/);
    assert.doesNotMatch(todo,/Priority|Linked session|Task type|practice slot/);
    assert.match(render('/day/'+date), /Earlier records/);
    assert.match(day,/Goal .*3h/);
    assert.match(render('/chapter/demo?lecture=2'), /Watched on/);
    const chapter = render('/chapter/demo');
    assert.match(chapter,/Edit total/);
    assert.match(chapter,/JEE Advanced PYQs/);
    assert.doesNotMatch(chapter,/Class notes|Exam practice|Mistake|Retry/);
    assert.match(render('/syllabus'),/Lectures left/);
    const scheduleDay = date => render('/schedule?date='+date).split('data-date="'+date+'"')[1].split('</section>')[0];
    assert.equal(render('/schedule').match(/data-date=/g).length,7);
    const past = scheduleDay(yesterday);
    assert.equal(past.match(/aria-label="Watched"/g)?.length,2);
    assert.match(past,/Missed · .*Physics/);
    assert.match(past,/Live · Lesson .*7/);
    assert.doesNotMatch(past,/Kinematics|Adjust|Preview/);
    const plan = scheduleDay(date);
    assert.match(plan,/Recording.*Lesson .*7/);
    assert.match(plan,/Kinematics/);
    assert.doesNotMatch(plan,/Trig|Adjust|Preview/);
    assert.match(render('/schedule?view=Month&date=2027-02-20'), /data-date="2027-02-20"/);
    assert.match(render('/syllabus?s=physics&filter=Core+done'), /No matching chapters/);
    assert.match(render('/syllabus?s=physics&filter=Ongoing'), /Kinematics/);
    const report = render('/analytics');
    for (const label of ['Study sessions by day','Study hours by day','Custom','3h 30m','1h 10m / session','30m / day','By subject','By type','Test']) {
      assert.ok(report.includes(label),label);
    }
    assert.doesNotMatch(report,/accuracy|correct|forecast|pace uses|target|streak|daily breakdown/i);
    set(statsKey,[]);
    set(sleepKey,sleepLogs);
    const sleepOnly = render('/analytics');
    assert.match(sleepOnly, /No sessions logged/);
    assert.match(sleepOnly,/Sleep hours by day/);
    assert.match(sleepOnly,/Days over 10h/);
    assert.match(sleepOnly,/10h 15m/);
    assert.match(sleepOnly,/stroke-dasharray="2 3"/);
    assert.match(sleepOnly,/<path d="M[^"]+ M[^"]+" fill="none"/);
    set(sleepKey,[]);
    assert.match(render('/analytics'),/No sleep logged/);
  }
  query.clear();
});
