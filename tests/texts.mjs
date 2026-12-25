// Writes out all that cards, keepsakes, vials, twists, nights, meetings and foes say, and what has no words:  node tests/texts.mjs [language]
import { readFileSync } from "node:fs";
const lang=process.argv[2]??"en", en=JSON.parse(readFileSync(new URL("../ui/locales/en.json", import.meta.url))), w=JSON.parse(readFileSync(new URL(`../ui/locales/${lang}.json`, import.meta.url))); const miss=new Set(); const rules=new Intl.PluralRules(lang);
const get=(o,k)=>k.split(".").reduce((a,b)=>a?.[b],o);
const say=(k,v={})=>{ let t=get(w,k); if(t===undefined&&v.count!==undefined){const n=Number(v.count)||2;t=get(w,`${k}_${rules.select(n)}`)??get(w,`${k}_other`);} if(typeof t!=="string"){miss.add(k);return `⟦${k}⟧`;} return t.replace(/\{\{(\w+)\}\}/g,(_,x)=>{if(v[x]===undefined||v[x]===null)miss.add(`${k} {{${x}}}`);return v[x];}); };
globalThis.document={createElement:()=>({style:{},classList:{add(){}},append(){},setAttribute(){}})}; globalThis.innerWidth=400;globalThis.innerHeight=800;globalThis.matchMedia=()=>({matches:false,addEventListener(){}});globalThis.devicePixelRatio=1;
const cards=await import("../ui/cards.js"), ways=await import("../ui/ways.js"), { tower }=await import("../ui/rules/rules.js"), R=await import("../ui/rules/rules.js");
cards.speak(say); ways.speakWays(say); const out=[]; const T=(l,f)=>{try{out.push(`${l}: ${f()}`);}catch(e){out.push(`!! ${l} ${e.message}`);}};
for(const c of Object.keys(R.cards)){T(c,()=>`${cards.cardName(c)} [${tower.cards[c].cost}] ${cards.cardText(c)}`);if(tower.cards[c].up)T(c+"+",()=>cards.cardText(c+"+"));}
for(const k of Object.keys(tower.keeps))T("keep "+k,()=>ways.keepName(k)+" — "+ways.keepText(k));
for(const k of Object.keys(tower.vials))T("vial "+k,()=>ways.vialName(k)+" — "+ways.vialText(k));
for(const k of Object.keys(tower.twists))T("twist "+k,()=>say(`twist.${k}.name`)+" — "+ways.twistText(k));
tower.nights.forEach((_,i)=>T("night "+i,()=>ways.nightName(i)+" — "+ways.nightText(i)));
for(const [k,e] of Object.entries(tower.events)){T("event "+k,()=>say(`event.${k}.name`)+" / "+say(`event.${k}.line`));e.ways.forEach((x,i)=>{const y=Array.isArray(x)?{do:x}:x;T("   "+i,()=>say(`event.${k}.${i}`)+" → "+ways.needText(y.need)+" "+ways.wayText(y.do));});}
for(const [k,f] of Object.entries(tower.foes)){T("foe "+k,()=>say(`foe.${k}`)+" "+ways.foeTraits(f));for(const [m,s] of Object.entries(f.moves??{}))T("   "+m,()=>ways.planText(s.map(([op,n,t])=>({op,n,times:t??1,what:typeof n==="string"?n:""}))));}
console.log(out.join("\n")); console.error("MISSING",[...miss].join("\n"));
