import {useEffect,useRef,useState} from 'react'
import {House,Dumbbell,ListChecks,ChartNoAxesColumn,BookOpen,Settings,ArrowUp,ArrowDown,Trash2} from 'lucide-react'
import {BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer} from 'recharts'

type Log={date:string;name:string;min:number;mvpa:number;push:number;pull:number;km:number;run:number;bike:number}
type Journal={energy:number;mood:number;soreness:number;difficulty:number;note:string;weekly?:string}
const HABITS=['Wake up','Brush teeth','Drink water','Put on workout clothes','Warm up','Exercise','Record progress','Shower and eat breakfast']
const PLAN=[['Endurance ride or jog','cardio'],['Full-body strength + running','run'],['Cycling + mobility','bike'],['Strength + run intervals','run'],['Cycling + flexibility','bike'],['Full-body strength + running','run'],['Walking + active recovery','easy']]
const fresh={habits:HABITS.map((t,i)=>({id:String(i),t})),done:{} as Record<string,string[]>,logs:[] as Log[],journal:{} as Record<string,Journal>,plan:PLAN,week:1,sets:2,reps:10,rest:60,goal:60,dark:false}
type Data=typeof fresh
const KEY='atomic-fitness'
const load=():Data=>{try{return{...fresh,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return fresh}}
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const ago=(n:number)=>{const d=new Date();d.setDate(d.getDate()-n);return d}
type Step={n:string;how:string;sec?:number;reps?:number}
const HOW:Record<string,string>={
'Push-ups':'Hands under shoulders, body in one line. Lower with control. Stop a few reps before failure.',
'Pull-ups':'Start from a controlled hang, pull chin over bar, lower slowly. No swinging.',
'Squats':'Feet shoulder width, sit hips back, knees follow toes, heels down.',
'Reverse lunges':'Step back, lower gently, push through the front foot. Count reps per leg.',
'Glute bridges':'On your back, knees bent. Lift hips, squeeze, lower.',
'Plank':'Forearms down, brace, keep breathing. Stop if your lower back sags.'}

function build(kind:string,d:Data,short:boolean):Step[]{
 if(short)return[{n:'Two-minute start',how:'March, arm circles, a few easy squats. Stopping after this still counts.',sec:120}]
 const total=[28,38,48,Math.min(d.goal,60)][Math.min(d.week,4)-1]
 const warm={n:'Warm-up',how:'Easy jog or spin, leg swings, arm circles.',sec:300},cool={n:'Cool-down and stretch',how:'Slow breathing. Stretch hips, hamstrings, chest and shoulders, without forcing.',sec:300}
 const s:Step[]=[]
 if(kind==='run')for(let i=1;i<=d.sets;i++)for(const n in HOW){
  s.push(n==='Plank'?{n,how:HOW[n],sec:30}:{n,how:HOW[n],reps:n==='Pull-ups'?Math.min(3,d.reps):d.reps})
  s.push({n:'Rest',how:`Set ${i} of ${d.sets}. Breathe and sip water.`,sec:d.rest})}
 const strength=kind==='run'?Math.round(d.sets*(5*(45+d.rest)+30+d.rest)/60):0
 const main=Math.max(8,total-10-strength)
 const name={run:'Run',bike:'Stationary bike',easy:'Easy walk',cardio:'Ride or jog'}[kind]||'Cardio'
 const how=kind==='run'?'Conversational pace. On interval day, alternate 1 min faster and 2 min easy. Walking is fine.':kind==='easy'?'Relaxed pace.':'Steady, comfortable effort. You can still talk.'
 return[warm,...s,{n:name,how,sec:main*60},cool]
}

export default function App(){
 const[d,setD]=useState(load),[tab,setTab]=useState('Home'),[play,setPlay]=useState<{name:string;kind:string;steps:Step[]}|null>(null)
 const[err,setErr]=useState('')
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch{setErr('Could not save. Export a backup.')}document.documentElement.classList.toggle('dark',d.dark)},[d])
 const up=(p:Partial<Data>)=>setD(x=>({...x,...p}))
 const today=day(),done=d.done[today]||[]
 const [name,kind]=d.plan[new Date().getDay()]
 const mins=(k:string)=>d.logs.filter(l=>l.date===k).reduce((a,l)=>a+l.min,0)
 const active=(k:string)=>mins(k)>0||(d.done[k]?.length||0)>0
 let streak=0;for(let i=active(today)?0:1;active(day(ago(i)));i++)streak++
 const best=(k:'push'|'pull'|'km')=>Math.max(k==='push'?40:k==='pull'?4:0,...d.logs.map(l=>l[k]))
 const toggle=(id:string)=>up({done:{...d.done,[today]:done.includes(id)?done.filter(x=>x!==id):[...done,id]}})
 const start=(short=false,n=name,k=kind)=>setPlay({name:short?'Two-minute start':n,kind:short?'easy':k,steps:build(k,d,short)})
 if(play)return<Player {...play} close={l=>{if(l)up({logs:[...d.logs,l]});setPlay(null)}}/>
 const week=[...Array(7)].map((_,i)=>ago(6-i))
 const chart=week.map(x=>({d:x.toLocaleDateString(undefined,{weekday:'narrow'})+' '+x.getDate(),Total:mins(day(x)),'Moderate+':d.logs.filter(l=>l.date===day(x)).reduce((a,l)=>a+l.mvpa,0)}))
 const sum=(k:'run'|'bike'|'km')=>+d.logs.reduce((a,l)=>a+l[k],0).toFixed(1)
 const move=(i:number,j:number)=>{const h=[...d.habits];if(j<0||j>=h.length)return;[h[i],h[j]]=[h[j],h[i]];up({habits:h})}
 const j=d.journal[today]||{energy:3,mood:3,soreness:2,difficulty:3,note:''}
 const setJ=(p:Partial<Journal>)=>up({journal:{...d.journal,[today]:{...j,...p}}})
 const ring=Math.min(1,mins(today)/d.goal)
 const checklist=<div className="card"><h2 className="font-bold">Morning routine</h2>{d.habits.map(h=><label key={h.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={done.includes(h.id)} onChange={()=>toggle(h.id)}/>{h.t}</label>)}</div>
 return<main className="mx-auto max-w-md space-y-3 px-4 pb-28 pt-[calc(env(safe-area-inset-top)+1rem)]">
  <header className="flex items-center justify-between"><h1 className="text-2xl font-black">{tab==='Home'?'Today':tab}</h1><button aria-label="Settings" className="alt" onClick={()=>setTab('Settings')}><Settings/></button></header>
  {err&&<p role="alert">{err}</p>}
  {tab==='Home'&&<>
   <div className="card flex items-center gap-4"><div className="grid size-28 shrink-0 place-items-center rounded-full" style={{background:`conic-gradient(#84cc16 ${ring*360}deg,#8883 0)`}}><div className="grid size-22 place-items-center rounded-full bg-white text-center dark:bg-emerald-900"><b>{mins(today)}/{d.goal}<br/>min</b></div></div>
    <div className="space-y-2"><b>{name}</b><button className="btn w-full" onClick={()=>start()}>Start workout</button><button className="alt w-full" onClick={()=>start(true)}>2-minute start</button></div></div>
   <div className="card"><div className="flex justify-between">{week.map(x=><div key={day(x)} className="text-center text-xs">{x.toLocaleDateString(undefined,{weekday:'narrow'})}<div className={`mt-1 size-8 rounded-full ${mins(day(x))?'bg-lime-400':'bg-emerald-700/15'}`}/></div>)}</div><p className="mt-3 text-sm">{streak} day consistency streak. Rest is part of training.</p></div>
   <div className="card">Records: {best('push')} push-ups, {best('pull')} pull-ups, longest run {best('km')} km</div>{checklist}</>}
  {tab==='Workouts'&&<>
   <div className="card grid grid-cols-2 gap-3 text-sm">{([['week','Program week',1,4],['sets','Sets',1,4],['reps','Reps',5,20],['rest','Rest (sec)',30,180],['goal','Daily goal (min)',10,60]] as const).map(([k,l,a,b])=><label key={k}>{l}<input type="number" min={a} max={b} value={d[k]} onChange={e=>up({[k]:+e.target.value})} onBlur={()=>up({[k]:Math.min(b,Math.max(a,d[k]))})}/></label>)}<p className="col-span-2">Weeks 1–3 aim for about 28, 38 and 48 minutes. Week 4 onward follows your goal, up to 60. Move up only if you feel recovered.</p></div>
   {[1,2,3,4,5,6,0].map(i=><div key={i} className="card space-y-2"><b>{['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][i]}</b><select aria-label="Workout" value={d.plan[i][0]} onChange={e=>up({plan:d.plan.map((p,n)=>n===i?PLAN.find(q=>q[0]===e.target.value)!:p)})}>{[...new Map(PLAN.map(p=>[p[0],p])).values()].map(p=><option className="text-black" key={p[0]}>{p[0]}</option>)}</select><button className="alt" onClick={()=>start(false,...(d.plan[i] as [string,string]))}>Start</button></div>)}</>}
  {tab==='Habits'&&<>
   <div className="card text-sm">Obvious: lay out clothes and water tonight. Attractive: pick music you like. Easy: use the 2-minute start. Satisfying: check it off.</div>{checklist}
   <div className="card space-y-2"><h2 className="font-bold">Edit routine</h2>{d.habits.map((h,i)=><div key={h.id} className="flex gap-1"><input aria-label="Habit name" value={h.t} onChange={e=>up({habits:d.habits.map(x=>x.id===h.id?{...x,t:e.target.value}:x)})}/><button aria-label="Move up" className="alt" onClick={()=>move(i,i-1)}><ArrowUp size={16}/></button><button aria-label="Move down" className="alt" onClick={()=>move(i,i+1)}><ArrowDown size={16}/></button><button aria-label="Delete" className="alt" onClick={()=>up({habits:d.habits.filter(x=>x.id!==h.id)})}><Trash2 size={16}/></button></div>)}<button className="btn" onClick={()=>up({habits:[...d.habits,{id:String(Date.now()),t:'New habit'}]})}>Add habit</button></div></>}
  {tab==='Progress'&&<>
   <div className="card"><h2 className="font-bold">Minutes, last 7 days: {chart.reduce((a,c)=>a+c.Total,0)}</h2><ResponsiveContainer height={200}><BarChart data={chart}><XAxis dataKey="d" fontSize={11}/><YAxis width={28} fontSize={11}/><Tooltip/><Bar dataKey="Total" fill="#15803d"/><Bar dataKey="Moderate+" fill="#84cc16"/></BarChart></ResponsiveContainer></div>
   <div className="card">Running: {sum('km')} km, {sum('run')} min<br/>Cycling: {sum('bike')} min<br/>Best: {best('push')} push-ups, {best('pull')} pull-ups<br/>Habits, last 7 days: {Math.round(100*week.reduce((a,x)=>a+d.habits.filter(h=>d.done[day(x)]?.includes(h.id)).length,0)/(7*d.habits.length||1))}%</div>
   <div className="card"><h2 className="font-bold">Last 35 days</h2><div className="grid grid-cols-7 gap-1">{[...Array(35)].map((_,i)=>{const k=day(ago(34-i)),m=mins(k);return<div key={k} title={`${k}: ${m} min`} className={`aspect-square rounded ${m>=40?'bg-green-700':m>=20?'bg-green-500':m?'bg-lime-300':'bg-emerald-700/10'}`}/>})}</div></div>
   <div className="card">{[['First workout',d.logs.length>0],['10 workouts',d.logs.length>=10],['7-day streak',streak>=7],['First logged run',sum('km')>0]].map(([t,ok])=><p key={String(t)}>{ok?'🏅':'○'} {t}</p>)}</div></>}
  {tab==='Journal'&&<>
   <div className="card space-y-2">{(['energy','mood','soreness','difficulty'] as const).map(k=><label key={k} className="block capitalize">{k}: {j[k]}/5<input type="range" min={1} max={5} value={j[k]} onChange={e=>setJ({[k]:+e.target.value})}/></label>)}<textarea aria-label="Reflection" placeholder="How did today go?" value={j.note} onChange={e=>setJ({note:e.target.value})}/><textarea aria-label="Weekly reflection" placeholder="Weekly: What went well? What made starting easy? What will you adjust?" rows={3} value={j.weekly||''} onChange={e=>setJ({weekly:e.target.value})}/><p className="text-sm">Saves as you type.</p></div>
   {Object.entries(d.journal).sort().reverse().map(([k,v])=><div key={k} className="card text-sm"><b>{k}</b><p>Energy {v.energy}, mood {v.mood}, soreness {v.soreness}, difficulty {v.difficulty}</p><p>{v.note}</p><p>{v.weekly}</p></div>)}</>}
  {tab==='Settings'&&<div className="card space-y-3">
   <button className="alt w-full" onClick={()=>up({dark:!d.dark})}>{d.dark?'Light':'Dark'} mode</button>
   <button className="btn w-full" onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download=`atomic-fitness-${today}.json`;a.click()}}>Export data</button>
   <label className="block">Import backup<input type="file" accept=".json" onChange={async e=>{try{const x=JSON.parse(await e.target.files![0].text());if(!Array.isArray(x.logs)||!Array.isArray(x.habits))throw 0;if(confirm('Replace current data?'))setD({...fresh,...x})}catch{alert('That file is not an Atomic Fitness backup.')}}}/></label>
   <button className="alt w-full text-red-600" onClick={()=>confirm('Delete all data?')&&setD(fresh)}>Delete all data</button>
   <p>iPhone install: open the site in Safari, tap Share, then Add to Home Screen. Open it once while online before using it offline.</p></div>}
  <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-emerald-700/20 bg-white pb-[env(safe-area-inset-bottom)] dark:bg-emerald-900">{([['Home',House],['Workouts',Dumbbell],['Habits',ListChecks],['Progress',ChartNoAxesColumn],['Journal',BookOpen]] as const).map(([t,I])=><button key={t} onClick={()=>setTab(t)} className={`flex min-h-14 flex-1 flex-col items-center justify-center text-xs ${tab===t?'font-bold text-lime-600 dark:text-lime-300':''}`}><I size={20}/>{t}</button>)}</nav>
 </main>
}

function Player({name,kind,steps,close}:{name:string;kind:string;steps:Step[];close:(l?:Log)=>void}){
 const[i,setI]=useState(0),[left,setLeft]=useState(steps[0].sec||0),[paused,setPaused]=useState(true),[end,setEnd]=useState<Log|null>(null),[count,setCount]=useState(steps[0].reps||0)
 const spent=useRef(0),byName=useRef<Record<string,number>>({}),reps=useRef({push:0,pull:0}),last=useRef(Date.now())
 const s=steps[i]
 useEffect(()=>{last.current=Date.now();if(paused||end)return
  const tick=()=>{const t=Date.now(),x=(t-last.current)/1000;last.current=t;spent.current+=x;byName.current[s.n]=(byName.current[s.n]||0)+x;setLeft(v=>Math.max(0,v-x))}
  const id=setInterval(tick,250);return()=>clearInterval(id)},[paused,i,end])
 const finish=()=>{const m=(n:string)=>Math.round((byName.current[n]||0)/60),min=Math.round(spent.current/60)
  setEnd({date:day(),name,min,mvpa:kind==='easy'?0:Math.max(0,min-Math.round(((byName.current['Rest']||0)+(byName.current['Warm-up']||0)+(byName.current['Cool-down and stretch']||0))/60)),push:reps.current.push,pull:reps.current.pull,km:0,run:m('Run'),bike:m('Stationary bike')})}
 const next=(completed:boolean)=>{if(completed&&s.reps){if(s.n==='Push-ups')reps.current.push=Math.max(reps.current.push,count);if(s.n==='Pull-ups')reps.current.pull=Math.max(reps.current.pull,count)}
  const n=steps[i+1];if(!n)return finish();setI(i+1);setLeft(n.sec||0);setCount(n.reps||0)}
 useEffect(()=>{if(s.sec&&left===0&&!paused){navigator.vibrate?.(200);next(true)}},[left])
 const wrap="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5 pt-[calc(env(safe-area-inset-top)+1rem)]"
 if(end)return<div className={wrap}><h1 className="text-3xl font-black">Nice work</h1><p>Check the numbers, then save.</p>{([['min','Total minutes'],['mvpa','Moderate-to-vigorous minutes'],['push','Best push-up set'],['pull','Best pull-up set'],['km','Running distance (km)'],['run','Running minutes'],['bike','Cycling minutes']] as const).map(([k,l])=><label key={k}>{l}<input type="number" min={0} inputMode="decimal" value={end[k]} onChange={e=>setEnd({...end,[k]:Math.max(0,+e.target.value)})}/></label>)}<button className="btn" onClick={()=>close(end)}>Save workout</button><button className="alt" onClick={()=>close()}>Discard</button></div>
 return<div className={wrap}><progress className="w-full accent-lime-500" value={i} max={steps.length}/><p>Step {i+1} of {steps.length}</p><h1 className="text-4xl font-black">{s.n}</h1><p className="text-lg">{s.how}</p>
  <div className="my-auto text-center">{s.sec?<b className="text-7xl tabular-nums">{Math.floor(Math.ceil(left)/60)}:{String(Math.ceil(left)%60).padStart(2,'0')}</b>:<div className="flex items-center justify-center gap-6"><button className="alt text-3xl" onClick={()=>setCount(Math.max(0,count-1))}>−</button><b className="text-7xl">{count}</b><button className="alt text-3xl" onClick={()=>setCount(count+1)}>+</button></div>}</div>
  <p className="text-sm">Stop if you feel pain, dizziness or chest discomfort, and tell an adult or doctor.</p>
  <button className="btn" onClick={()=>setPaused(!paused)}>{paused?'Start timer':'Pause'}</button>
  {!s.sec&&<button className="btn" onClick={()=>next(true)}>Set done</button>}
  <div className="grid grid-cols-2 gap-3"><button className="alt" onClick={()=>next(false)}>Skip</button><button className="alt" onClick={finish}>Finish</button></div></div>
}
