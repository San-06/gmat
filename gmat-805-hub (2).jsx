import { useState, useEffect, useRef, useCallback } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const P = "#1a7a4a", LB = "#f0faf4", BD = "#e0e0e0", TX = "#2d2d2d", MU = "#777";
const MODEL = "claude-sonnet-4-20250514";
const QT = ["CR","RC","QR","DS","TPA","GI","MSR","TA"];

// ─── STORAGE ──────────────────────────────────────────────────────────────────
function useLS(key, def) {
  const [v, sv] = useState(() => { try { const s=localStorage.getItem(key); return s?JSON.parse(s):def; } catch{return def;} });
  const set = useCallback(val => { sv(prev => { const n=typeof val==="function"?val(prev):val; try{localStorage.setItem(key,JSON.stringify(n));}catch{} return n; }); },[key]);
  return [v, set];
}

// ─── AI ───────────────────────────────────────────────────────────────────────
async function aiCall(msgs, sys="", max=1200) {
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({model:MODEL,max_tokens:max,system:sys,messages:msgs})
    });
    const d = await r.json(); return d.content?.[0]?.text||"";
  } catch{return "";}
}
async function aiImg(b64,mime,prompt) {
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({model:MODEL,max_tokens:1500,messages:[{role:"user",content:[
        {type:"image",source:{type:"base64",media_type:mime,data:b64}},{type:"text",text:prompt}
      ]}]})
    });
    const d=await r.json(); return d.content?.[0]?.text||"";
  } catch{return "";}
}
const parseJ = t => { try{return JSON.parse(t.replace(/```json|```/g,"").trim());}catch{return null;} };

// ─── DATA ─────────────────────────────────────────────────────────────────────
const LOGIC_CARDS = [
  {id:"lc1",subType:"CR",tag:"Cause & Effect",title:"Causality Flaw",
   content:"X before Y ≠ X caused Y\n\nAttack with 3-Way:\n1. REVERSAL: Did Y cause X?\n2. THIRD FACTOR Z: Z caused both X & Y\n3. COINCIDENCE: Random fluke",
   example:"Ice cream sales ↑ AND Drowning ↑\n→ NOT ice cream's fault\n→ Third Factor: SUMMER causes both",
   mnemonic:"🏴‍☠️ Pirates declining = global warming rising?\nCorrelation ≠ Causation EVER"},
  {id:"lc2",subType:"CR",tag:"Assumption",title:"Negation Test",
   content:"Step 1: State the assumption\nStep 2: NEGATE it (opposite)\nStep 3: Does argument collapse?\n→ YES = correct assumption ✓\n→ NO = wrong choice ✗",
   example:"Conclusion: Drug X cures disease\nAssumption: No harmful side effects\nNegate: HAS side effects → Argument DIES ✓",
   mnemonic:"Flip it. Break it. If it dies — that's your assumption!"},
  {id:"lc3",subType:"CR",tag:"Scope",title:"Necessary vs Sufficient",
   content:"NECESSARY = Required but not enough:\n'Must have ticket to enter'\n→ Ticket needed ✓ | Ticket = entry ✗\n\nSUFFICIENT = Enough, not the only way:\n'Score 805 = guaranteed admit'\n→ 805 guarantees ✓ | Only way? ✗",
   example:"Need money ≠ money makes happy\nMoney is necessary for some, NOT sufficient for happiness!",
   mnemonic:"Need it ≠ Enough. Enough ≠ Only way."},
  {id:"lc4",subType:"QR",tag:"Squares",title:"Squares 1–20 (Memorise!)",
   content:"1²=1   2²=4   3²=9   4²=16  5²=25\n6²=36  7²=49  8²=64  9²=81  10²=100\n11²=121 12²=144 13²=169 14²=196 15²=225\n16²=256 17²=289 18²=324 19²=361 20²=400",
   example:"√169=13 (instant!) | √225=15 (instant!)\nSaves 40 seconds per question",
   mnemonic:"Drill until INSTANT — no thinking, just knowing"},
  {id:"lc5",subType:"QR",tag:"Fractions",title:"Fraction→Decimal→% (Memorise!)",
   content:"1/2=50%  1/3=33.3%  1/4=25%  1/5=20%\n1/6=16.7% 1/8=12.5% 2/3=66.7% 3/4=75%\n3/8=37.5% 5/8=62.5% 7/8=87.5% 1/9=11.1%",
   example:"37.5% of 480 → 3/8 × 480 = 180 (instant!)\nDon't long-divide — use fraction!",
   mnemonic:"Fractions = built-in calculator. No device needed."},
  {id:"lc6",subType:"QR",tag:"Percent",title:"Percent Change Formula",
   content:"% Change = (New − Old) / Old × 100\n\n⚠️ TRAP: Always divide by OLD!\n\nFind New: New = Old × (1 + %/100)\nFind Old: Old = New / (1 + %/100)",
   example:"80 → 100: (100-80)/80 × 100 = 25%\nTRAP: 20/100 = 20% ← WRONG!\nOLD goes in denominator ALWAYS",
   mnemonic:"OLD goes BELOW. ALWAYS. No exceptions."},
  {id:"lc7",subType:"RC",tag:"Structure",title:"Traffic Light Reading",
   content:"🟢 GREEN = Speed up (continue)\n→ Moreover, Furthermore, Also\n\n🟡 YELLOW = Slow down (evidence)\n→ Because, Since, For example\n\n🔴 RED = STOP! Answer lives here!\n→ However, But, Yet, Although",
   example:"'Profits rose. HOWEVER margins fell.'\n→ RED WORD! Question targets this contrast.",
   mnemonic:"RED = Read twice. Answer near the pivot!"},
  {id:"lc8",subType:"QR",tag:"Algebra",title:"Quadratic Identities",
   content:"(a+b)² = a²+2ab+b²\n(a−b)² = a²−2ab+b²\n(a+b)(a−b) = a²−b²  ← USE MOST!\na³+b³ = (a+b)(a²−ab+b²)\na³−b³ = (a−b)(a²+ab+b²)",
   example:"x²−25 → (x+5)(x−5) instant!\nGMAT loves: n²−constant → difference of squares",
   mnemonic:"a²−b² → ALWAYS try difference of squares first!"},
  {id:"lc9",subType:"CR",tag:"Weaken",title:"How to Weaken an Argument",
   content:"Find ASSUMPTION first, then attack it!\n\nTop 5 Weaken Strategies:\n1. Alternative explanation exists\n2. Plan won't work as described\n3. Confounding variable (Factor Z)\n4. Sample is unrepresentative\n5. Analogy breaks down",
   example:"Arg: 'City X reduced crime via cameras'\nWeaken: 'City X also hired 500 police'\n→ Alternative explanation kills causality!",
   mnemonic:"To weaken: attack the BRIDGE between premise and conclusion"},
  {id:"lc10",subType:"QR",tag:"Work-Rate",title:"Work & Rate Problems",
   content:"Rate = Work/Time\nTime = Work/Rate\nWork = Rate × Time\n\nCombined rate: Add individual rates!\nA in 'a' hrs + B in 'b' hrs together:\nRate = 1/a + 1/b\nTime = ab/(a+b)",
   example:"A:6hrs, B:4hrs together:\n1/6+1/4 = 5/12 per hour\nTime = 12/5 = 2.4 hours",
   mnemonic:"Add RATES not times. Always think in rates/hour."},
];

// ─── VOCAB BANK — 80 curated GMAT words (app fetches more via AI dynamically) ─
const VOCAB_WORDS_BASE = [
  {id:"v1",word:"EQUIVOCATE",sentence:"The politician chose to _____ rather than give a direct answer, speaking at length without committing to any position.",hint:"Use ambiguous language to avoid commitment",hinglish:"Gol mol baat karna — seedha jawab nahi dena",pronunciation:"ih-KWIV-oh-kayt"},
  {id:"v2",word:"PERFIDIOUS",sentence:"His _____ betrayal of his closest allies, after years of professed loyalty, shocked even his most cynical opponents.",hint:"Deceitful and untrustworthy; guilty of betrayal",hinglish:"Bewafa — jo yakeen karo use hi dhoka de",pronunciation:"per-FID-ee-us"},
  {id:"v3",word:"OBFUSCATE",sentence:"The company's report seemed designed to _____ rather than illuminate, burying key data in impenetrable jargon.",hint:"Make unclear or confusing intentionally",hinglish:"Cheez ko itna complicated bana do ki samajh hi na aaye",pronunciation:"OB-fus-kayt"},
  {id:"v4",word:"PERSPICACIOUS",sentence:"A _____ reader would notice the subtle shift in the author's tone midway — exactly the skill GMAT tests.",hint:"Having ready insight; shrewd and astute",hinglish:"Bahut samajhdar — ek baar padha aur sab pakad liya",pronunciation:"per-spih-KAY-shus"},
  {id:"v5",word:"TRUCULENT",sentence:"The _____ debater refused every concession, aggressively attacking each argument without acknowledging any validity.",hint:"Eager to argue; aggressively defiant",hinglish:"Jo bakwas karne ke liye hi taiyar ho — dono taraf ladta rahe",pronunciation:"TRUK-yoo-lent"},
  {id:"v6",word:"LACONIC",sentence:"The general's _____ reply — a single word — ended the three-hour meeting without further discussion.",hint:"Using very few words to express much",hinglish:"Kam words mein zyada baat — seedha aur short",pronunciation:"luh-KON-ik"},
  {id:"v7",word:"SANGUINE",sentence:"Despite mounting evidence of failure, the CEO remained _____ about prospects, projecting calm confidence to investors.",hint:"Optimistic, especially in difficult situations",hinglish:"Mushkil mein bhi positive rehna — sab theek hoga wali feeling",pronunciation:"SANG-gwin"},
  {id:"v8",word:"TENDENTIOUS",sentence:"Critics argued the documentary was _____, presenting only evidence that supported its predetermined conclusion.",hint:"Promoting a particular cause; biased",hinglish:"Apni baat prove karne ke liye hi sab dikhana — ek taraf jhukna",pronunciation:"ten-DEN-shus"},
  {id:"v9",word:"RECONDITE",sentence:"The professor's lectures were so _____ that even graduate students struggled to follow the abstract theoretical arguments.",hint:"Little known; abstruse; obscure",hinglish:"Itna complicated ki samajhna mushkil — hidden knowledge",pronunciation:"REK-on-dyt"},
  {id:"v10",word:"GARRULOUS",sentence:"The _____ witness provided far more detail than the attorneys needed, turning a brief testimony into a two-hour ordeal.",hint:"Excessively talkative, especially about trivial things",hinglish:"Bahut zyada bolne wala — rukhta hi nahi",pronunciation:"GAIR-oo-lus"},
  {id:"v11",word:"INIMICAL",sentence:"The harsh working conditions proved _____ to productivity, leading to high turnover and declining output.",hint:"Tending to obstruct or harm; hostile",hinglish:"Jo nuksan pahuncha de ya rokne ki koshish kare",pronunciation:"ih-NIM-ih-kul"},
  {id:"v12",word:"PELLUCID",sentence:"The judge's _____ ruling left no room for interpretation — every clause was precise, direct, and unambiguous.",hint:"Translucently clear; easily understood",hinglish:"Crystal clear — bilkul saaf, koi confusion nahi",pronunciation:"puh-LOO-sid"},
  {id:"v13",word:"LOQUACIOUS",sentence:"The _____ professor often ran overtime, his lectures expanding far beyond the syllabus into personal anecdotes.",hint:"Tending to talk a great deal; talkative",hinglish:"Bahut zyada baatein karne wala — chup hi nahi hota",pronunciation:"loh-KWAY-shus"},
  {id:"v14",word:"MENDACIOUS",sentence:"The committee found the report to be _____, containing several statements that directly contradicted documented evidence.",hint:"Not telling the truth; lying",hinglish:"Jhootha — jaanboojhkar galat baat kehne wala",pronunciation:"men-DAY-shus"},
  {id:"v15",word:"ENERVATE",sentence:"The weeks of intense negotiation had _____ the diplomatic team, leaving them ill-equipped for the final round of talks.",hint:"Cause to feel drained of energy or vitality; weaken",hinglish:"Itna thaka dena ki energy hi khatam ho jaye",pronunciation:"EN-er-vayt"},
  {id:"v16",word:"RECALCITRANT",sentence:"The _____ board member refused to support the merger despite overwhelming shareholder approval.",hint:"Having an obstinately uncooperative attitude",hinglish:"Jo maane hi na — zidd pe ada rahne wala",pronunciation:"rih-KAL-sih-trant"},
  {id:"v17",word:"PROLIX",sentence:"The author's _____ style frustrated editors who struggled to identify the central argument buried in verbose prose.",hint:"Using too many words; tediously lengthy",hinglish:"Bahut zyada words use karna — baat simple thi par paragraph bana diya",pronunciation:"PROH-liks"},
  {id:"v18",word:"VERACIOUS",sentence:"The historian was known for being rigorously _____, refusing to include any claim she could not substantiate with primary sources.",hint:"Speaking or representing the truth; truthful",hinglish:"Sachcha — sirf sach bolne wala, kuch bhi exaggerate nahi karta",pronunciation:"veh-RAY-shus"},
  {id:"v19",word:"IMPECUNIOUS",sentence:"Despite his prestigious degree, the young scholar remained _____, surviving on modest stipends and occasional freelance work.",hint:"Having little or no money",hinglish:"Broke — paisa nahi hai bilkul",pronunciation:"im-peh-KYOO-nee-us"},
  {id:"v20",word:"DIFFIDENT",sentence:"The _____ candidate barely spoke during the interview, giving monosyllabic answers and avoiding eye contact throughout.",hint:"Modest or shy due to a lack of self-confidence",hinglish:"Bahut shy — apne aap pe confidence nahi, darrr lagta baat karne mein",pronunciation:"DIF-ih-dent"},
  {id:"v21",word:"SYCOPHANT",sentence:"The CEO's _____ subordinates agreed with every proposal, never offering critical feedback that might have prevented the disaster.",hint:"A person who acts obsequiously to gain advantage; flatterer",hinglish:"Chamcha — sirf haan haan karta rahne wala apne fayde ke liye",pronunciation:"SIK-oh-fant"},
  {id:"v22",word:"PUGNACIOUS",sentence:"The _____ attorney challenged every witness aggressively, turning what should have been routine testimony into confrontational exchanges.",hint:"Eager or quick to argue, quarrel, or fight",hinglish:"Ladaaku — chhoti baat pe bhi lad jaata hai",pronunciation:"pug-NAY-shus"},
  {id:"v23",word:"PLATITUDE",sentence:"The graduation speech was full of _____, offering inspirational phrases that, while pleasant, conveyed no original insight.",hint:"A remark or statement that is dull and lacks originality",hinglish:"Boring clichéd baat — jo baar baar suni ho aur kuch naya nahi hai",pronunciation:"PLAT-ih-tood"},
  {id:"v24",word:"INTRANSIGENT",sentence:"The union remained _____ throughout negotiations, refusing to consider any compromise on working hours.",hint:"Unwilling to change one's views or to agree; stubborn",hinglish:"Apni baat pe ade rehna — koi compromise nahi karunga",pronunciation:"in-TRAN-sih-jent"},
  {id:"v25",word:"EPHEMERAL",sentence:"Social media trends are _____ by nature, capturing mass attention for days before fading into irrelevance.",hint:"Lasting for a very short time",hinglish:"Bahut jaldi khatam ho jaane wala — temporary",pronunciation:"ih-FEM-er-ul"},
  {id:"v26",word:"CIRCUMSPECT",sentence:"The _____ investor reviewed every contract clause before committing funds, unwilling to proceed on incomplete information.",hint:"Wary and unwilling to take risks; cautious",hinglish:"Soch samajh ke kadam uthana — bindaas nahi, careful",pronunciation:"SUR-kum-spekt"},
  {id:"v27",word:"PERNICIOUS",sentence:"The study concluded that the _____ effects of prolonged exposure to misinformation could reshape political beliefs over time.",hint:"Having a harmful effect, especially in a gradual way",hinglish:"Dheere dheere nuksan karne wala — obvious nahi dikhta par andar se kharaab",pronunciation:"per-NISH-us"},
  {id:"v28",word:"TERSE",sentence:"Her _____ response — a single sentence where paragraphs were expected — made clear she considered the matter closed.",hint:"Sparing with words; abrupt",hinglish:"Bahut hi short aur seedha jawab — extra kuch nahi bolna",pronunciation:"TURS"},
  {id:"v29",word:"PROLIFIC",sentence:"The _____ novelist published fourteen books over two decades, averaging nearly one every eighteen months.",hint:"Producing many works or results; highly productive",hinglish:"Bahut zyada produce karna — kaam karte hi rehna",pronunciation:"proh-LIF-ik"},
  {id:"v30",word:"INSIDIOUS",sentence:"The _____ nature of the bias made it difficult to detect — it operated beneath conscious awareness, shaping judgments invisibly.",hint:"Proceeding in a subtle way but with harmful effects",hinglish:"Dheere dheere andhar se nuksan karta hai — pata hi nahi chalta",pronunciation:"in-SID-ee-us"},
  {id:"v31",word:"COGENT",sentence:"The lawyer presented a _____ argument that addressed every counterpoint systematically before arriving at an inescapable conclusion.",hint:"Clear, logical, and convincing",hinglish:"Itni clear aur strong baat ki manna padega",pronunciation:"KOH-jent"},
  {id:"v32",word:"PEDANTIC",sentence:"His _____ corrections of trivial grammatical errors during board meetings had begun to undermine his credibility as a strategic thinker.",hint:"Overly concerned with minor details or rules; fussy",hinglish:"Choti choti baaton pe zyada dhyan dena — jab badi picture miss ho rahi ho",pronunciation:"peh-DAN-tik"},
  {id:"v33",word:"ALACRITY",sentence:"The team responded with _____, completing the emergency deployment in under two hours despite the complexity of the system.",hint:"Brisk and cheerful readiness; eagerness",hinglish:"Khushi khushi aur jaldi karna — bina zyada soche turant lag jaana",pronunciation:"ah-LAK-rih-tee"},
  {id:"v34",word:"VACILLATE",sentence:"Unable to choose between the two candidates, the hiring committee _____ for weeks before finally requesting additional interviews.",hint:"Waver between different opinions or actions; be indecisive",hinglish:"Ek baar haan ek baar naa — decide hi nahi kar pata",pronunciation:"VAS-ih-layt"},
  {id:"v35",word:"OPAQUE",sentence:"The contract language was deliberately _____, using technical terms that obscured the true obligations of each party.",hint:"Not able to be understood; not transparent",hinglish:"Itna unclear ki samajh hi naa aaye — confusing on purpose",pronunciation:"oh-PAYK"},
  {id:"v36",word:"INVETERATE",sentence:"An _____ skeptic, she demanded empirical evidence before accepting any claim, regardless of how authoritative the source.",hint:"Having a habit or practice firmly established; confirmed",hinglish:"Pakka aur purana habit — badlega nahi",pronunciation:"in-VET-er-it"},
  {id:"v37",word:"LAUD",sentence:"The committee voted to _____ the researcher's contributions with the organization's highest annual recognition award.",hint:"Praise highly, especially in a public context",hinglish:"Bahut zyada tariff karna — public mein praise karna",pronunciation:"LAWD"},
  {id:"v38",word:"BYZANTINE",sentence:"The procurement process had become so _____ that even senior officials struggled to navigate its multiple approval layers.",hint:"Excessively complicated, especially in administrative matters",hinglish:"Itna complicated process ki samajhna mushkil ho jaye",pronunciation:"BIZ-an-teen"},
  {id:"v39",word:"ACRIMONIOUS",sentence:"What began as a policy disagreement escalated into an _____ dispute that divided the department for years.",hint:"Angry and bitter, especially in speech",hinglish:"Bahut hi kadwa aur gusse wala — baat mein zeher ho",pronunciation:"ak-rih-MOH-nee-us"},
  {id:"v40",word:"SPECIOUS",sentence:"The argument sounded persuasive at first, but closer examination revealed its _____ logic — the premise simply did not support the conclusion.",hint:"Superficially plausible but actually wrong",hinglish:"Sunne mein sahi lagta hai par andar se galat hai",pronunciation:"SPEE-shus"},
  {id:"v41",word:"OSTENTATIOUS",sentence:"The _____ display of wealth at the charity gala struck many guests as inappropriate given the event's humanitarian purpose.",hint:"Characterized by vulgar or pretentious display; showy",hinglish:"Dikhawa karna — hum kitne ameer hain woh sab ko dikhana",pronunciation:"os-ten-TAY-shus"},
  {id:"v42",word:"PARSIMONIOUS",sentence:"The _____ founder refused to upgrade office equipment even as the company's annual revenue surpassed one hundred million.",hint:"Unwilling to spend money; extremely frugal",hinglish:"Bahut kanjoos — paisa hone ke bawajood kharch nahi karta",pronunciation:"par-sih-MOH-nee-us"},
  {id:"v43",word:"AMELIORATE",sentence:"Several policy reforms were introduced to _____ conditions in overcrowded detention facilities following the inspector's report.",hint:"Make something bad better; improve",hinglish:"Kisi buri situation ko thoda better banana",pronunciation:"ah-MEEL-yoh-rayt"},
  {id:"v44",word:"ERUDITE",sentence:"The panel consisted of _____ scholars whose combined expertise spanned economics, philosophy, and international relations.",hint:"Having or showing great knowledge; learned",hinglish:"Bahut padha likha — knowledge ka bhandar",pronunciation:"EHR-yoo-dyt"},
  {id:"v45",word:"IMPUGN",sentence:"The defense attorney sought to _____ the credibility of the key witness by presenting contradictory statements from prior depositions.",hint:"Dispute the truth or validity of; call into question",hinglish:"Kisi ki baat ya character pe sawaal uthana",pronunciation:"im-PYOON"},
  {id:"v46",word:"INTREPID",sentence:"The _____ journalist traveled into the conflict zone despite warnings, determined to document what others were unwilling to report.",hint:"Fearless; adventurous",hinglish:"Darnewala nahi — khatra ho tab bhi aage badhna",pronunciation:"in-TREP-id"},
  {id:"v47",word:"CAPRICIOUS",sentence:"The market's _____ movements made long-term forecasting nearly impossible, with indices swinging dramatically on minimal news.",hint:"Given to sudden and unaccountable changes of mood or behavior",hinglish:"Kabhi kuch kabhi kuch — bilkul unpredictable",pronunciation:"kah-PRISH-us"},
  {id:"v48",word:"MAGNANIMOUS",sentence:"Despite winning decisively, the champion was _____ in victory, publicly praising her opponent's skill and determination.",hint:"Generous or forgiving, especially toward a rival or enemy",hinglish:"Dil ka bada — jeetne ke bawajood doosre ki tariff karna",pronunciation:"mag-NAN-ih-mus"},
  {id:"v49",word:"FORTHRIGHT",sentence:"His _____ assessment of the project's weaknesses, while uncomfortable to hear, gave the team exactly the clarity they needed.",hint:"Direct and outspoken; straightforward",hinglish:"Seedha aur saaf — jo sochta hai woh bol deta hai",pronunciation:"FORTH-ryt"},
  {id:"v50",word:"VERBOSE",sentence:"The _____ report ran to ninety pages, yet its central recommendation could have been stated in two sentences.",hint:"Using more words than are needed; wordy",hinglish:"Bahut zyada words mein bolna — simple baat ko complicated banana",pronunciation:"ver-BOSE"},
  {id:"v51",word:"ABSTRUSE",sentence:"The philosopher's _____ theory of consciousness attracted few readers outside specialized academic circles.",hint:"Difficult to understand; obscure",hinglish:"Itna deep aur complex ki aam aadmi nahi samjhega",pronunciation:"ab-STROOS"},
  {id:"v52",word:"CENSURE",sentence:"The board voted to formally _____ the executive for disclosing confidential merger details before the required announcement period.",hint:"Express severe disapproval of; officially criticize",hinglish:"Official taur pe kisi ko galat bolna — formal criticism",pronunciation:"SEN-shur"},
  {id:"v53",word:"DUPLICITOUS",sentence:"The _____ negotiator told each side privately what they wanted to hear, while secretly advancing his own agenda.",hint:"Deceitful; saying one thing while doing another",hinglish:"Do chehra wala — ek taraf seedha, doosri taraf kuch aur",pronunciation:"doo-PLIS-ih-tus"},
  {id:"v54",word:"ADULTERATE",sentence:"The investigation revealed that suppliers had _____ the product with cheaper substitutes, reducing its potency significantly.",hint:"Render something poorer in quality by adding inferior substances",hinglish:"Kisi cheez mein milawat karna — quality kharab karna",pronunciation:"ah-DUL-ter-ayt"},
  {id:"v55",word:"PHLEGMATIC",sentence:"The surgeon's _____ temperament was an asset in the operating room, where calm decision-making under pressure was essential.",hint:"Having an unemotional and stolidly calm disposition",hinglish:"Bilkul shant aur cool — kuch bhi ho, expression nahi badlega",pronunciation:"fleg-MAT-ik"},
  {id:"v56",word:"ANACHRONISTIC",sentence:"The committee's _____ approach to data security relied on protocols designed for a pre-internet era.",hint:"Belonging to a period other than that being portrayed; outdated",hinglish:"Purane zamane ki cheez jo aaj ke time mein fit nahi",pronunciation:"an-ak-roh-NIS-tik"},
  {id:"v57",word:"QUERULOUS",sentence:"The _____ customer complained about every aspect of the service in a long letter that catalogued seventeen separate grievances.",hint:"Complaining in a petulant or whining manner",hinglish:"Bahut complain karne wala — hamesha kuch na kuch problem",pronunciation:"KWER-yoo-lus"},
  {id:"v58",word:"TEMPERATE",sentence:"The diplomat's _____ response to the provocation defused tensions that many observers feared would escalate into a formal dispute.",hint:"Acting in a moderate, careful way; not extreme",hinglish:"Soch samajh ke moderate rehna — na bahut zyada na kam",pronunciation:"TEM-per-it"},
  {id:"v59",word:"VITIATE",sentence:"The discovery of a procedural error threatened to _____ the entire contract, rendering its terms legally unenforceable.",hint:"Impair the quality or efficiency of; invalidate",hinglish:"Kisi cheez ko kharaab ya invalid kar dena",pronunciation:"VISH-ee-ayt"},
  {id:"v60",word:"PAUCITY",sentence:"The report cited a _____ of long-term studies as a significant limitation in assessing the drug's cumulative effects.",hint:"The presence of something only in small or insufficient quantities",hinglish:"Bahut kam hona — zaroorat se bhi kam",pronunciation:"PAW-sih-tee"},
  {id:"v61",word:"FRACTIOUS",sentence:"The _____ coalition struggled to reach consensus on basic procedural matters, let alone substantive policy questions.",hint:"Irritable and quarrelsome; difficult to control",hinglish:"Jhagdalu — milkr kaam nahi kar sakta, hamesha disagreement",pronunciation:"FRAK-shus"},
  {id:"v62",word:"LIMPID",sentence:"The author's _____ prose made even the most complex economic concepts accessible to a general readership.",hint:"Completely clear and transparent; easy to understand",hinglish:"Itna clear ki ek baar padha aur samajh gaya",pronunciation:"LIM-pid"},
  {id:"v63",word:"IMPETUOUS",sentence:"Her _____ decision to resign without securing another position left her financially vulnerable for months afterward.",hint:"Acting quickly without thought or care; impulsive",hinglish:"Bina soche kuch bhi kar dena — jaldi mein galat decision",pronunciation:"im-PECH-oo-us"},
  {id:"v64",word:"TORPID",sentence:"The organization had grown _____ after decades of guaranteed funding, losing the urgency and innovation that once defined it.",hint:"Mentally or physically inactive; lethargic",hinglish:"Bilkul slow aur sust — koi energy nahi, kuch karne ki ichha nahi",pronunciation:"TOR-pid"},
  {id:"v65",word:"CONTENTIOUS",sentence:"Immigration policy remained the most _____ topic in the debate, drawing sharp disagreements from every participant.",hint:"Causing or likely to cause controversy; disputatious",hinglish:"Jis topic pe hamesha ladai hoti hai — agreement ho hi nahi sakti",pronunciation:"kon-TEN-shus"},
  {id:"v66",word:"CLANDESTINE",sentence:"The _____ meetings between rival executives raised antitrust concerns when they were finally disclosed to regulators.",hint:"Kept secret or done secretively, especially for illicit reasons",hinglish:"Chhupa ke kiya — kisi ko pata na chale",pronunciation:"klan-DES-tin"},
  {id:"v67",word:"INEXORABLE",sentence:"The _____ rise of automation in manufacturing reshaped labor markets faster than policy frameworks could adapt.",hint:"Impossible to stop or prevent; relentless",hinglish:"Jo rokne se nahi rukta — hoga hi hoga",pronunciation:"in-EK-ser-ah-bul"},
  {id:"v68",word:"ADROIT",sentence:"The _____ negotiator guided both parties toward agreement without either side feeling they had conceded significant ground.",hint:"Clever or skillful in using one's hands or mind",hinglish:"Bahut skilled aur smart — mushkil situation mein bhi handle kar leta hai",pronunciation:"ah-DROYT"},
  {id:"v69",word:"PROFLIGATE",sentence:"The administration's _____ spending during the expansion phase left the company with insufficient reserves when revenues declined.",hint:"Recklessly extravagant or wasteful in the use of resources",hinglish:"Paisa udate rehna — faaltu mein kharch — baad mein regret",pronunciation:"PROF-lih-git"},
  {id:"v70",word:"CORROBORATE",sentence:"Independent laboratory analysis was commissioned to _____ the findings before the results were submitted for publication.",hint:"Confirm or give support to a statement or finding",hinglish:"Kisi baat ko confirm karna — prove karna ki yeh sach hai",pronunciation:"koh-ROB-oh-rayt"},
  {id:"v71",word:"INTRACTABLE",sentence:"The conflict proved _____, defying every diplomatic initiative launched over three decades of intermittent negotiations.",hint:"Hard to control or deal with; stubborn",hinglish:"Solve hi nahi ho raha — bahut mushkil problem jo theek nahi ho rahi",pronunciation:"in-TRAK-tah-bul"},
  {id:"v72",word:"GERMANE",sentence:"Only evidence directly _____ to the charges would be admitted; the judge excluded anything tangential to the core allegations.",hint:"Relevant to a subject under consideration",hinglish:"Relevant hona — is topic se seedha connection",pronunciation:"jer-MAYN"},
  {id:"v73",word:"FLORID",sentence:"The _____ architectural style of the era favored elaborate ornamentation over the functional simplicity that would follow.",hint:"Using unusual words or complicated rhetorical patterns; overly elaborate",hinglish:"Bahut zyada decorated ya complicated — simple nahi hai bilkul",pronunciation:"FLOR-id"},
  {id:"v74",word:"PRAGMATIC",sentence:"Rather than pursuing the ideal solution, the _____ administrator chose the approach most likely to produce results given existing constraints.",hint:"Dealing with things sensibly and realistically; practical",hinglish:"Jo practical ho — ideal nahi, jo kaam chale woh karo",pronunciation:"prag-MAT-ik"},
  {id:"v75",word:"NUANCED",sentence:"The professor's _____ reading of the treaty revealed subtleties that simpler interpretations had consistently overlooked.",hint:"Characterized by subtle distinctions or fine details",hinglish:"Chhoti chhoti important differences ko samajhna — simple nahi hai",pronunciation:"NYOO-anst"},
  {id:"v76",word:"ZEALOUS",sentence:"The _____ prosecutor pursued every lead exhaustively, unwilling to leave any aspect of the case incompletely investigated.",hint:"Having or showing great energy or enthusiasm for a cause",hinglish:"Bahut passionate aur dedicated — dil se kaam karna",pronunciation:"ZEL-us"},
  {id:"v77",word:"DILATORY",sentence:"The department's _____ response to the safety complaint allowed the hazard to persist for weeks beyond when it should have been addressed.",hint:"Slow to act; intended to cause delay",hinglish:"Deliberately deri karna — kaam ko taalte rehna",pronunciation:"DIL-ah-tor-ee"},
  {id:"v78",word:"PARAMOUNT",sentence:"In crisis management, speed of communication is _____ — the first credible account shapes public perception regardless of later corrections.",hint:"More important than anything else; supreme",hinglish:"Sabse important — isse zyada koi cheez matter nahi karti",pronunciation:"PAIR-ah-mownt"},
  {id:"v79",word:"ACUMEN",sentence:"Her financial _____ allowed her to identify undervalued assets before broader market recognition drove up prices.",hint:"The ability to make good judgments and quick decisions",hinglish:"Tez dimag — ek baar dekha aur samajh gaya kya karna hai",pronunciation:"AK-yoo-men"},
  {id:"v80",word:"PELLUCID",sentence:"The economist's _____ explanation transformed what had been an impenetrable policy debate into something any reader could follow.",hint:"Easily understood; translucently clear",hinglish:"Itna clear samjhaya ki ek dum simple lag gaya",pronunciation:"peh-LOO-sid"},
];

// AI fetches more vocab dynamically — stored in localStorage
// App merges base + AI-generated words for infinite variety
const getVocabWords = () => {
  try {
    const extra = JSON.parse(localStorage.getItem("gmat_vocab_extra") || "[]");
    return [...VOCAB_WORDS_BASE, ...extra];
  } catch { return VOCAB_WORDS_BASE; }
};
let VOCAB_WORDS = getVocabWords();

const TRAP_TYPES = ["Extreme Word","Out of Scope","Causation-Correlation","Vividness Bias","Reversal Error","Scope Shift","Calculation Error","Misread Premise","Time Pressure","Other"];

// ─── DEMO QUESTIONS (preloaded so app works immediately) ─────────────────────
const DEMO_QUESTIONS = [
  {
    id:"demo_1",
    addedAt:"2025-01-01T00:00:00.000Z",
    dest:"flashcard",
    cardType:"wrong",
    wrongCount:0, attempts:0, correctCount:0,
    type:"CR", difficulty:"Hard", tag:"Causality",
    question:"A study found that cities with more coffee shops per capita have higher average IQ scores among residents. The study's author concludes that drinking coffee increases intelligence. Which of the following, if true, most seriously weakens this conclusion?",
    options:[
      "Coffee contains caffeine, which temporarily improves alertness and concentration",
      "Cities with more coffee shops tend to have higher concentrations of universities and research institutions, which attract educated residents",
      "The study was conducted over a period of five years across 50 cities",
      "Intelligence is influenced by many factors including genetics and early childhood education",
      "Some residents of high-IQ cities prefer tea over coffee"
    ],
    correct:1,
    explanation:"The correct answer attacks the causal claim by providing an alternative explanation — a third factor (universities) that explains both more coffee shops AND higher IQs, without coffee causing intelligence."
  },
  {
    id:"demo_2",
    addedAt:"2025-01-01T00:00:01.000Z",
    dest:"flashcard",
    cardType:"wrong",
    wrongCount:0, attempts:0, correctCount:0,
    type:"QR", difficulty:"Medium", tag:"Percent",
    question:"A store marks up the price of a jacket from its cost price of $80 to a selling price of $100. What is the percentage markup on the cost price?",
    options:[
      "20%",
      "25%",
      "80%",
      "15%",
      "30%"
    ],
    correct:1,
    explanation:"% markup = (New - Old)/Old × 100 = (100-80)/80 × 100 = 20/80 × 100 = 25%. Common trap: 20/100 = 20% uses the NEW price in denominator — WRONG. Always divide by COST (old) price."
  },
  {
    id:"demo_3",
    addedAt:"2025-01-01T00:00:02.000Z",
    dest:"mock",
    cardType:"wrong",
    wrongCount:0, attempts:0, correctCount:0,
    type:"CR", difficulty:"Hard", tag:"Assumption",
    question:"The Redwood School District recently adopted a new math curriculum. After one year, standardized test scores in math increased by 15% district-wide. The superintendent concludes that the new curriculum caused the improvement. The argument depends on which of the following assumptions?",
    options:[
      "Standardized tests are the best measure of mathematical ability",
      "The teachers received adequate training on the new curriculum before implementing it",
      "No other significant changes occurred in the district that could have affected math performance",
      "The 15% improvement is statistically significant and not due to random variation",
      "Students in the district had below-average math scores before the curriculum change"
    ],
    correct:2,
    explanation:"The assumption is that no other factor caused the improvement. Without this assumption, the conclusion that the curriculum caused the gain falls apart — another change (new teachers, extra tutoring) could explain it."
  },
  {
    id:"demo_4",
    addedAt:"2025-01-01T00:00:03.000Z",
    dest:"mock",
    cardType:"wrong",
    wrongCount:0, attempts:0, correctCount:0,
    type:"RC", difficulty:"Medium", tag:"Inference",
    question:"The passage most strongly suggests which of the following about the relationship between sleep and memory consolidation?",
    options:[
      "Sleep has no measurable effect on the ability to form new memories",
      "Memory consolidation occurs exclusively during REM sleep stages",
      "Disrupting sleep after learning an activity is likely to impair retention of that activity",
      "People who sleep fewer than six hours per night cannot form long-term memories",
      "Memory consolidation is primarily a conscious process that occurs during waking hours"
    ],
    correct:2,
    explanation:"The word 'most strongly suggests' signals an inference question. Option C is directly supported — if sleep IS needed for consolidation, then disrupting it WILL impair retention. Options B, D, E use extreme words (exclusively, cannot, primarily) making them too strong to be supported inferences."
  },
];

// Seed demo questions into localStorage if empty
(function seedDemo() {
  try {
    const existing = localStorage.getItem("gmat_questions");
    if (!existing || JSON.parse(existing).length === 0) {
      localStorage.setItem("gmat_questions", JSON.stringify(DEMO_QUESTIONS));
    }
  } catch {}
})();
const SOURCES = [
  {name:"New York Times",url:"https://www.nytimes.com/international/",desc:"Dense arguments, elite journalism",icon:"📰",r:9},
  {name:"The Economist",url:"https://www.economist.com/",desc:"Mirrors GMAT CR structure perfectly",icon:"🌍",r:10},
  {name:"Scientific American",url:"https://www.scientificamerican.com/",desc:"Science passages, technical vocab",icon:"🔬",r:9},
  {name:"Harvard Magazine",url:"https://harvardmagazine.com/",desc:"Academic writing, RC stamina",icon:"🎓",r:8},
  {name:"JSTOR",url:"https://www.jstor.org/",desc:"Closest to real GMAT RC difficulty",icon:"📚",r:10},
  {name:"ScienceDaily",url:"https://www.sciencedaily.com/",desc:"Science news, fast main-idea extraction",icon:"⚗️",r:7},
  {name:"The Atlantic",url:"https://www.theatlantic.com/",desc:"Complex argument structures",icon:"🌊",r:9},
  {name:"National Geographic",url:"https://www.nationalgeographic.com/",desc:"Science + culture vocab building",icon:"🗺️",r:8},
  {name:"Phys.org",url:"https://phys.org/",desc:"Physics & science technical reading",icon:"⚛️",r:7},
];

// ─── SCORE ESTIMATION ─────────────────────────────────────────────────────────
function estimateGMATScore(logbook) {
  if (!logbook || logbook.length < 5) return null;
  const total = logbook.length;
  const correct = logbook.filter(l=>l.correct).length;
  const acc = correct/total;
  const hardCorrect = logbook.filter(l=>l.correct && l.difficulty==="Hard").length;
  const hardTotal = logbook.filter(l=>l.difficulty==="Hard").length || 1;
  const hardAcc = hardCorrect/hardTotal;
  const avgTime = logbook.reduce((a,l)=>a+(l.timeTaken||90),0)/total;
  const speedBonus = avgTime < 80 ? 0.05 : avgTime > 120 ? -0.05 : 0;
  const composite = (acc*0.55 + hardAcc*0.35) + speedBonus;
  const score = Math.round(205 + composite * 600);
  return Math.min(805, Math.max(205, score));
}

// ─── UI COMPONENTS ────────────────────────────────────────────────────────────
function Btn({children,onClick,variant="primary",small,full,style={},disabled}) {
  const base={padding:small?"5px 13px":"10px 20px",borderRadius:20,fontWeight:700,cursor:disabled?"not-allowed":"pointer",fontSize:small?12:14,border:"none",transition:"all 0.18s",fontFamily:"inherit",opacity:disabled?0.5:1,width:full?"100%":"auto",display:"inline-flex",alignItems:"center",gap:4,...style};
  const V={primary:{background:P,color:"#fff"},outline:{background:"transparent",color:P,border:`1.5px solid ${P}`},ghost:{background:LB,color:P,border:`1px solid ${BD}`},danger:{background:"#e74c3c",color:"#fff"},success:{background:"#27ae60",color:"#fff"},dark:{background:"#333",color:"#fff"},amber:{background:"#f39c12",color:"#fff"}};
  return <button style={{...base,...V[variant]}} onClick={disabled?undefined:onClick}>{children}</button>;
}
function Tag({c,color=P,style={}}) {
  return <span style={{background:color+"18",color,fontSize:11,padding:"2px 8px",borderRadius:10,fontWeight:700,whiteSpace:"nowrap",...style}}>{c}</span>;
}
function Card({children,style={},onClick,hover}) {
  const [h,sh]=useState(false);
  return <div onMouseEnter={()=>hover&&sh(true)} onMouseLeave={()=>sh(false)} onClick={onClick}
    style={{background:"#fff",border:`1px solid ${BD}`,borderRadius:16,padding:"1.1rem",boxShadow:h?"0 8px 28px rgba(26,122,74,0.12)":"0 1px 4px rgba(0,0,0,0.04)",transform:h?"translateY(-2px)":"none",transition:"all 0.2s",cursor:onClick?"pointer":"default",...style}}>{children}</div>;
}
function Inp({value,onChange,placeholder,multi,rows=3,style={}}) {
  const base={width:"100%",padding:"8px 11px",borderRadius:10,border:`1.5px solid ${BD}`,fontSize:13,fontFamily:"inherit",boxSizing:"border-box",color:TX,outline:"none",...style};
  if(multi) return <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} style={{...base,resize:"vertical",lineHeight:1.6}}/>;
  return <input value={value} onChange={onChange} placeholder={placeholder} style={base}/>;
}
function Sel({value,onChange,options,style={}}) {
  return <select value={value} onChange={onChange} style={{padding:"7px 11px",borderRadius:10,border:`1.5px solid ${BD}`,fontSize:13,fontFamily:"inherit",color:TX,background:"#fff",...style}}>
    {options.map(o=>typeof o==="string"?<option key={o}>{o}</option>:<option key={o.v} value={o.v}>{o.l}</option>)}
  </select>;
}

function CircTimer({totalSec,onComplete,paused,size=85}) {
  const [rem,sr]=useState(totalSec); const t=useRef();
  useEffect(()=>{sr(totalSec);},[totalSec]);
  useEffect(()=>{
    if(paused) return; if(rem<=0){onComplete?.();return;}
    t.current=setTimeout(()=>sr(r=>r-1),1000); return()=>clearTimeout(t.current);
  },[rem,paused]);
  const pct=rem/totalSec,r2=size*0.39,circ=2*Math.PI*r2;
  const col=rem>totalSec*0.5?P:rem>totalSec*0.25?"#f39c12":"#e74c3c";
  return <div style={{position:"relative",width:size,height:size,flexShrink:0}}>
    <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}>
      <circle cx={size/2} cy={size/2} r={r2} fill="none" stroke="#e8e8e8" strokeWidth="5"/>
      <circle cx={size/2} cy={size/2} r={r2} fill="none" stroke={col} strokeWidth="5"
        strokeDasharray={circ} strokeDashoffset={circ*(1-pct)} strokeLinecap="round"
        style={{transition:"stroke-dashoffset 1s linear,stroke 0.3s"}}/>
    </svg>
    <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",fontSize:size*0.19,fontWeight:800,color:col,fontFamily:"monospace"}}>
      {Math.floor(rem/60)}:{(rem%60).toString().padStart(2,"0")}
    </div>
  </div>;
}

function Confetti({active}) {
  if(!active) return null;
  const cols=["#1a7a4a","#f39c12","#e74c3c","#3498db","#9b59b6","#27ae60","#f1c40f"];
  return <div style={{position:"fixed",top:0,left:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:9999,overflow:"hidden"}}>
    {Array.from({length:55}).map((_,i)=>{const c=cols[i%cols.length];const l=Math.random()*100;const d=Math.random()*0.5;const s=6+Math.random()*9;return <div key={i} style={{position:"absolute",left:`${l}%`,top:"-20px",width:s,height:s,background:c,borderRadius:Math.random()>0.5?"50%":"2px",animation:`cff 2.2s ${d}s ease-in forwards`}}/>;  })}
    <style>{`@keyframes cff{from{transform:translateY(0) rotate(0);opacity:1}to{transform:translateY(110vh) rotate(720deg);opacity:0}}`}</style>
  </div>;
}
// Play emergency alarm sound via Web Audio
function playAlarmSound() {
  try {
    const C = new (window.AudioContext || window.webkitAudioContext)();
    const master = C.createGain();
    master.gain.value = 0.6;
    master.connect(C.destination);

    // Three rapid alarm beeps
    [0, 0.18, 0.36].forEach(offset => {
      const osc = C.createOscillator();
      const env = C.createGain();
      osc.type = "square";
      osc.frequency.value = 880;
      env.gain.setValueAtTime(0, C.currentTime + offset);
      env.gain.linearRampToValueAtTime(0.7, C.currentTime + offset + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, C.currentTime + offset + 0.15);
      osc.connect(env);
      env.connect(master);
      osc.start(C.currentTime + offset);
      osc.stop(C.currentTime + offset + 0.15);
    });

    // Low rumble underneath
    const rumble = C.createOscillator();
    const rumbleG = C.createGain();
    rumble.type = "sawtooth";
    rumble.frequency.value = 60;
    rumbleG.gain.setValueAtTime(0.3, C.currentTime);
    rumbleG.gain.exponentialRampToValueAtTime(0.001, C.currentTime + 0.6);
    rumble.connect(rumbleG);
    rumbleG.connect(master);
    rumble.start(C.currentTime);
    rumble.stop(C.currentTime + 0.6);

    setTimeout(() => { try { C.close(); } catch {} }, 2000);
  } catch (e) { console.warn("Alarm sound failed:", e); }
}

function RedAlarm({active}) {
  const [s,ss]=useState(false);
  useEffect(()=>{
    if(active){
      ss(true);
      playAlarmSound(); // 🔊 Play emergency sound
      const t=setTimeout(()=>ss(false),2800);
      return()=>clearTimeout(t);
    }
  },[active]);
  if(!s) return null;
  return <div style={{position:"fixed",top:0,left:0,width:"100%",height:"100%",zIndex:9998,pointerEvents:"none",animation:"ral 0.35s ease-in-out 4"}}>
    <style>{`@keyframes ral{0%,100%{background:rgba(231,76,60,0.07)}50%{background:rgba(231,76,60,0.38)}}`}</style>
    <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",fontSize:72,animation:"rp 0.4s ease-in-out 4"}}>🚨</div>
    <style>{`@keyframes rp{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.4)}}`}</style>
  </div>;
}

// ─── SYNTHESIZED AMBIENT NOISE (Web Audio API — no external URLs needed) ───
function useNoise() {
  const ctx=useRef(null); const nodes=useRef([]);
  const stop=()=>{
    try{nodes.current.forEach(n=>{try{n.stop?.();n.disconnect?.();}catch{}});nodes.current=[];ctx.current?.close();ctx.current=null;}catch{}
  };
  const start=(level)=>{
    stop(); if(level==="none") return;
    try{
      const C=new(window.AudioContext||window.webkitAudioContext)();
      ctx.current=C;
      const master=C.createGain(); master.gain.value=0.45; master.connect(C.destination);
      if(level==="coffee"){
        // Pink noise layered = realistic cafe ambient
        for(let layer=0;layer<3;layer++){
          const buf=C.createBuffer(1,C.sampleRate*4,C.sampleRate);
          const d=buf.getChannelData(0);
          let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
          for(let j=0;j<d.length;j++){
            const w=Math.random()*2-1;
            b0=0.99886*b0+w*0.0555179;b1=0.99332*b1+w*0.0750759;
            b2=0.96900*b2+w*0.1538520;b3=0.86650*b3+w*0.3104856;
            b4=0.55000*b4+w*0.5329522;b5=-0.7616*b5-w*0.0168980;
            d[j]=(b0+b1+b2+b3+b4+b5+b6+w*0.5362)*0.1;b6=w*0.115926;
          }
          const s=C.createBufferSource();s.buffer=buf;s.loop=true;
          const f=C.createBiquadFilter();f.type="bandpass";f.frequency.value=300+layer*200;f.Q.value=0.7;
          const g=C.createGain();g.gain.value=0.35;
          s.connect(f);f.connect(g);g.connect(master);s.start(C.currentTime+layer*0.4);
          nodes.current.push(s);
        }
        // Cup clink sounds every few seconds
        const clink=()=>{
          if(!ctx.current)return;
          const o=C.createOscillator();const g=C.createGain();
          o.frequency.value=1100+Math.random()*600;o.type="sine";
          g.gain.setValueAtTime(0.12,C.currentTime);g.gain.exponentialRampToValueAtTime(0.001,C.currentTime+0.4);
          o.connect(g);g.connect(master);o.start();o.stop(C.currentTime+0.4);
          setTimeout(clink,4000+Math.random()*6000);
        };
        setTimeout(clink,2000);
      } else if(level==="construction"){
        // Heavy low rumble
        const buf=C.createBuffer(1,C.sampleRate*2,C.sampleRate);
        const d=buf.getChannelData(0);
        for(let j=0;j<d.length;j++)d[j]=(Math.random()*2-1)*0.7;
        const s=C.createBufferSource();s.buffer=buf;s.loop=true;
        const f=C.createBiquadFilter();f.type="lowpass";f.frequency.value=120;
        const g=C.createGain();g.gain.value=0.5;
        s.connect(f);f.connect(g);g.connect(master);s.start();nodes.current.push(s);
        // Drilling bursts
        const drill=()=>{
          if(!ctx.current)return;
          const o=C.createOscillator();const g2=C.createGain();
          o.type="sawtooth";o.frequency.value=70+Math.random()*40;
          g2.gain.setValueAtTime(0.5,C.currentTime);g2.gain.exponentialRampToValueAtTime(0.001,C.currentTime+0.9);
          o.connect(g2);g2.connect(master);o.start();o.stop(C.currentTime+0.9);
          setTimeout(drill,1500+Math.random()*2500);
        };
        setTimeout(drill,800);
      } else if(level==="siren"){
        // Wailing siren sweep
        const osc=C.createOscillator();const g=C.createGain();
        osc.type="sawtooth";osc.frequency.value=400;g.gain.value=0.25;
        osc.connect(g);g.connect(master);osc.start();nodes.current.push(osc);
        let goUp=true;
        const sweep=()=>{if(!ctx.current)return;osc.frequency.linearRampToValueAtTime(goUp?950:380,C.currentTime+1.1);goUp=!goUp;setTimeout(sweep,1100);};
        sweep();
      } else if(level==="baby"){
        // Baby cry — high wobble oscillator
        const osc=C.createOscillator();const lfo=C.createOscillator();const lfoG=C.createGain();const g=C.createGain();
        osc.type="sawtooth";osc.frequency.value=380;
        lfo.type="sine";lfo.frequency.value=4;lfoG.gain.value=90;
        lfo.connect(lfoG);lfoG.connect(osc.frequency);
        g.gain.value=0.18;osc.connect(g);g.connect(master);
        osc.start();lfo.start();nodes.current.push(osc,lfo);
      }
    }catch(e){console.warn("Audio init failed:",e);}
  };
  return {start,stop};
}

// ─── VOICE NOTE — dual mode: Speech Recognition + manual typing fallback ────
function VoiceNote({onSave,label="🎙️ Voice Note"}) {
  const [rec,setRec]=useState(false);
  const [txt,setTxt]=useState("");
  const [saved,setSaved]=useState(false);
  const [mode,setMode]=useState("speech");
  const recRef=useRef(null);

  const startSpeech=()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){setMode("type");return;}
    setTxt("");
    const r=new SR();r.continuous=true;r.interimResults=true;r.lang="en-IN";
    r.onresult=e=>{
      let final="";
      for(let i=e.resultIndex;i<e.results.length;i++) if(e.results[i].isFinal) final+=e.results[i][0].transcript+" ";
      if(final) setTxt(t=>t+final);
    };
    r.onerror=()=>{setMode("type");setRec(false);};
    r.onend=()=>setRec(false);
    try{r.start();recRef.current=r;setRec(true);}catch{setMode("type");}
  };
  const stopSpeech=()=>{recRef.current?.stop();setRec(false);};
  const saveNote=()=>{
    if(!txt.trim())return;
    onSave(txt.trim());setSaved(true);
    setTimeout(()=>{setSaved(false);setTxt("");},2000);
  };

  return <div style={{marginTop:10,padding:"10px 13px",background:LB,borderRadius:10,border:`1px solid ${P}25`}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
      <div style={{fontSize:11,fontWeight:700,color:P}}>{label}</div>
      <div style={{display:"flex",gap:4}}>
        {["speech","type"].map(m=><button key={m} onClick={()=>setMode(m)}
          style={{fontSize:10,padding:"2px 8px",borderRadius:8,border:`1px solid ${mode===m?P:BD}`,background:mode===m?P:"#fff",color:mode===m?"#fff":MU,cursor:"pointer",fontFamily:"inherit",fontWeight:600}}>
          {m==="speech"?"🎙️ Voice":"⌨️ Type"}</button>)}
      </div>
    </div>
    {mode==="speech"&&<>
      <div style={{display:"flex",gap:7,alignItems:"center",marginBottom:6,flexWrap:"wrap"}}>
        {!rec
          ?<Btn onClick={startSpeech} small style={{background:"#e74c3c",color:"#fff"}}>🔴 Start Recording</Btn>
          :<Btn onClick={stopSpeech} small style={{background:"#27ae60",color:"#fff"}}>⏹ Stop</Btn>}
        {txt&&!rec&&<Btn onClick={saveNote} small>{saved?"✅ Saved!":"💾 Save Note"}</Btn>}
      </div>
      {rec&&<div style={{fontSize:11,color:"#e74c3c",fontWeight:600,marginBottom:5,display:"flex",alignItems:"center",gap:5}}>
        <span style={{animation:"vblink 1s infinite",display:"inline-block"}}>●</span>
        <span>Recording... speak English or Hindi</span>
        <style>{`@keyframes vblink{0%,100%{opacity:1}50%{opacity:0.2}}`}</style>
      </div>}
      <div style={{fontSize:10,color:MU}}>💡 Requires Chrome browser for voice. Switch to Type mode in Safari/Firefox.</div>
    </>}
    {mode==="type"&&<>
      <textarea value={txt} onChange={e=>setTxt(e.target.value)} placeholder="Describe your mistake, what confused you, what you'll remember next time..." rows={3}
        style={{width:"100%",padding:"7px 10px",borderRadius:8,border:`1.5px solid ${BD}`,fontSize:12,fontFamily:"inherit",boxSizing:"border-box",resize:"vertical",marginBottom:6}}/>
      {txt&&<Btn onClick={saveNote} small>{saved?"✅ Saved!":"💾 Save Note"}</Btn>}
    </>}
    {txt&&<div style={{fontSize:12,color:TX,padding:"5px 9px",background:"#fff",borderRadius:7,border:`1px solid ${BD}`,marginTop:5,maxHeight:70,overflowY:"auto"}}>{txt}</div>}
  </div>;
}

// Calendar widget
function CalWidget({usageData}) {
  const today=new Date(); const [mo,sm]=useState(today.getMonth()); const [yr,sy]=useState(today.getFullYear());
  const fd=new Date(yr,mo,1).getDay(), dim=new Date(yr,mo+1,0).getDate();
  const mn=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const dn=["Su","Mo","Tu","We","Th","Fr","Sa"];
  const dk=d=>`${yr}-${String(mo+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  const isWk=d=>{const x=new Date(yr,mo,d).getDay();return x===0||x===6;};
  const isT=d=>today.getDate()===d&&today.getMonth()===mo&&today.getFullYear()===yr;
  const isP=d=>new Date(yr,mo,d)<new Date(today.getFullYear(),today.getMonth(),today.getDate());
  return <div style={{background:"#fff",borderRadius:12,border:`1px solid ${BD}`,padding:13}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
      <button onClick={()=>{if(mo===0){sm(11);sy(y=>y-1);}else sm(m=>m-1);}} style={{background:"none",border:"none",cursor:"pointer",color:P,fontSize:17,fontWeight:700}}>‹</button>
      <span style={{fontWeight:700,color:TX,fontSize:13}}>{mn[mo]} {yr}</span>
      <button onClick={()=>{if(mo===11){sm(0);sy(y=>y+1);}else sm(m=>m+1);}} style={{background:"none",border:"none",cursor:"pointer",color:P,fontSize:17,fontWeight:700}}>›</button>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,marginBottom:3}}>
      {dn.map(d=><div key={d} style={{textAlign:"center",fontSize:9,color:MU,fontWeight:700}}>{d}</div>)}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2}}>
      {Array.from({length:fd}).map((_,i)=><div key={`e${i}`}/>)}
      {Array.from({length:dim}).map((_,i)=>{
        const d=i+1,k=dk(d),used=usageData?.[k],past=isP(d),td=isT(d),wk=isWk(d);
        let bg="#f8f9fa",col=MU;
        if(td){bg=P;col="#fff";}
        else if(used){bg=wk?"#e74c3c18":"#27ae6018";col=wk?"#e74c3c":"#27ae60";}
        else if(past){bg="#fdecea10";col="#e74c3c50";}
        return <div key={d} style={{textAlign:"center",padding:"4px 1px",borderRadius:5,background:bg,color:col,fontSize:10,fontWeight:td?800:400,position:"relative"}}>
          {d}{wk&&!td&&<span style={{position:"absolute",bottom:1,left:"50%",transform:"translateX(-50%)",width:3,height:3,borderRadius:"50%",background:"#e74c3c",display:"block"}}/>}
        </div>;
      })}
    </div>
    <div style={{marginTop:7,display:"flex",gap:10,fontSize:10,color:MU}}>
      <span>🟢 Studied</span><span>🔴 Missed</span><span>● Weekend</span>
    </div>
  </div>;
}

// Score gauge
function ScoreGauge({score}) {
  if(!score) return null;
  const pct=(score-205)/600;
  const color=score>=700?P:score>=550?"#f39c12":"#e74c3c";
  const label=score>=700?"Elite 🏆":score>=600?"Strong 💪":score>=500?"Building 📈":"Early Stage 🌱";
  return <div style={{background:"#fff",border:`1px solid ${BD}`,borderRadius:16,padding:"1.1rem",textAlign:"center"}}>
    <div style={{fontSize:10,color:MU,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:6}}>Estimated GMAT Score</div>
    <div style={{fontSize:40,fontWeight:900,color}}>{score}</div>
    <div style={{fontSize:12,color,fontWeight:700,marginBottom:8}}>{label}</div>
    <div style={{background:"#e0e0e0",borderRadius:6,height:8,overflow:"hidden",marginBottom:4}}>
      <div style={{width:`${pct*100}%`,height:"100%",background:color,borderRadius:6,transition:"width 1s"}}/>
    </div>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:MU}}>
      <span>205</span><span>505</span><span>705</span><span>805</span>
    </div>
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE: HOME
// ════════════════════════════════════════════════════════════════════════════
function HomePage({setPage,usageData,logbook,questions}) {
  const isWk=[0,6].includes(new Date().getDay());
  const [memo,sm]=useState(""); const [reflections,sr]=useLS("gmat_reflections",[]);
  const [showRef,ssr]=useState(false);
  const xp=parseInt(localStorage.getItem("gmat_xp")||"0");
  const score=estimateGMATScore(logbook);

  const saveRef=()=>{
    if(!memo.trim()) return;
    sr(r=>[{text:memo,date:new Date().toISOString()},...r.slice(0,99)]);
    sm("");
  };

  const tiles=[
    {id:"flashcards",icon:"📇",label:"Flashcard Sprint",desc:"Practice wrong questions + concepts"},
    {id:"mocktest",icon:"📝",label:"Mock Test",desc:"Full GMAT simulation"},
    {id:"stress",icon:"🔥",label:"Stress Training",desc:"Arena mode — noise + 1:15 timer"},
    {id:"reading",icon:"📰",label:"Reading Hub",desc:"AI-curated daily articles"},
    {id:"analytics",icon:"📊",label:"Analytics & DNA",desc:"Pattern heatmap & insights"},
    {id:"mistakes",icon:"🎯",label:"Mistake Journal",desc:"Voice-logged error analysis"},
    {id:"vocab",icon:"🔤",label:"Vocab Betting",desc:"Guess the word game"},
    {id:"add",icon:"➕",label:"Add Question",desc:"OCR photo or manual entry"},
    {id:"stopwatch",icon:"⏲",label:"Stopwatch",desc:"Track time per section"},
  ];

  return <div>
    {isWk&&<div style={{background:"#fdecea",border:"1px solid #e74c3c",borderRadius:12,padding:"12px 18px",marginBottom:18,display:"flex",alignItems:"center",gap:12}}>
      <span style={{fontSize:26}}>🔥</span>
      <div style={{flex:1}}><div style={{fontWeight:800,color:"#b71c1c",fontSize:14}}>WEEKEND STRESS TRAINING</div>
        <div style={{color:"#b71c1c",fontSize:12,marginTop:1}}>1:15 min/Q · Background noise · Full pressure mode</div></div>
      <Btn onClick={()=>setPage("mocktest")} style={{background:"#e74c3c",color:"#fff"}} small>Enter Arena →</Btn>
    </div>}

    {/* One-minute paper */}
    <Card style={{background:"#fff8e1",border:"1px solid #f39c1260",marginBottom:16}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
        <div style={{fontWeight:700,color:"#8d6708",fontSize:13}}>🌅 Daily Reflection — What logic did you learn?</div>
        <Btn onClick={()=>ssr(s=>!s)} small variant="ghost">{showRef?`Hide (${reflections.length})`:`History (${reflections.length})`}</Btn>
      </div>
      <Inp value={memo} onChange={e=>sm(e.target.value)} placeholder="Write one flaw, pattern, or insight from today..." multi rows={2}/>
      <div style={{marginTop:7}}><Btn onClick={saveRef} small>Save Reflection</Btn></div>
      {showRef&&<div style={{marginTop:10,maxHeight:200,overflowY:"auto"}}>
        {reflections.length===0?<div style={{color:MU,fontSize:12}}>No reflections yet.</div>
        :reflections.map((r,i)=><div key={i} style={{padding:"6px 0",borderBottom:`1px solid ${BD}`,fontSize:12}}>
          <span style={{color:MU,fontSize:10,marginRight:8}}>{new Date(r.date).toLocaleDateString()}</span>
          <span style={{color:TX}}>{r.text}</span>
        </div>)}
      </div>}
    </Card>

    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
      {tiles.map((c,i)=><Card key={i} hover onClick={()=>setPage(c.id)} style={{cursor:"pointer",textAlign:"center",padding:"1rem 0.8rem"}}>
        <div style={{fontSize:28,marginBottom:6}}>{c.icon}</div>
        <div style={{fontWeight:700,color:TX,fontSize:12,marginBottom:2}}>{c.label}</div>
        <div style={{color:MU,fontSize:10}}>{c.desc}</div>
      </Card>)}
    </div>

    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14}}>
      <CalWidget usageData={usageData}/>
      <ScoreGauge score={score}/>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        <Card style={{background:LB,border:`1px solid ${P}25`,textAlign:"center"}}>
          <div style={{fontSize:9,color:MU,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:3}}>Brain XP</div>
          <div style={{fontSize:28,fontWeight:900,color:P}}>⚡{xp}</div>
          <div style={{color:MU,fontSize:10}}>+15 correct, +20 hard</div>
        </Card>
        <Card style={{background:LB,border:`1px solid ${P}25`,textAlign:"center"}}>
          <div style={{fontSize:9,color:MU,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:3}}>Questions</div>
          <div style={{fontSize:28,fontWeight:900,color:P}}>{questions.length}</div>
          <div style={{color:MU,fontSize:10}}>{logbook.length} attempts total</div>
        </Card>
      </div>
    </div>
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE: ADD QUESTION
// ════════════════════════════════════════════════════════════════════════════
function AddPage({questions,setQuestions}) {
  const [tab,st]=useState("photo"); const [dest,sd]=useState("flashcard");
  const [proc,sp]=useState(false); const [ext,se]=useState(null);
  const [form,sf]=useState({question:"",type:"CR",options:["","","","",""],correct:0,difficulty:"Medium",tag:""});
  const [saved,ss]=useState(false); const fr=useRef();

  const handleImg=async e=>{
    const file=e.target.files[0]; if(!file) return;
    sp(true); se(null);
    const reader=new FileReader();
    reader.onload=async ev=>{
      const b64=ev.target.result.split(",")[1];
      const resp=await aiImg(b64,file.type,
        `Extract the complete GMAT question from this image.
Return ONLY valid JSON (no markdown):
{"question":"full question text","type":"CR|RC|QR|DS|TPA|GI|MSR|TA","options":["A text","B text","C text","D text","E text"],"correct":0,"difficulty":"Easy|Medium|Hard","tag":"Causality|Assumption|Scope|Inference|Paradox|Algebra|Geometry|Percent|Rate|etc","explanation":"step-by-step why correct answer is right"}
correct=0-indexed (0=A). If unknown use -1.`);
      const p=parseJ(resp);
      se(p||{error:"Could not extract. Try manual entry."});
      sp(false);
    };
    reader.readAsDataURL(file); e.target.value="";
  };

  const saveQ=q=>{
    const nq={...q,id:`q_${Date.now()}_${Math.random().toString(36).slice(2)}`,addedAt:new Date().toISOString(),dest,cardType:"wrong",wrongCount:0,attempts:0,correctCount:0};
    setQuestions(prev=>[nq,...prev]);
    ss(true); se(null); setTimeout(()=>ss(false),2000);
  };
  const saveManual=()=>{if(!form.question.trim()) return; saveQ({...form,correct:parseInt(form.correct)});sf({question:"",type:"CR",options:["","","","",""],correct:0,difficulty:"Medium",tag:""});};

  return <div>
    <div style={{display:"flex",gap:9,marginBottom:18,alignItems:"center",flexWrap:"wrap"}}>
      <div style={{display:"flex",gap:6}}>
        <Btn onClick={()=>st("photo")} variant={tab==="photo"?"primary":"ghost"} small>📷 Photo/OCR</Btn>
        <Btn onClick={()=>st("manual")} variant={tab==="manual"?"primary":"ghost"} small>✏️ Manual</Btn>
      </div>
      <div style={{display:"flex",gap:6,marginLeft:"auto",alignItems:"center"}}>
        <span style={{fontSize:11,color:MU,fontWeight:600}}>Save to:</span>
        <Btn onClick={()=>sd("flashcard")} variant={dest==="flashcard"?"primary":"ghost"} small>📇 Flashcard Errors</Btn>
        <Btn onClick={()=>sd("mock")} variant={dest==="mock"?"dark":"ghost"} small>📝 Mock Pool</Btn>
      </div>
    </div>

    {tab==="photo"&&<>
      <Card style={{background:LB,textAlign:"center",padding:"2rem",marginBottom:14,border:`2px dashed ${P}40`}}>
        <div style={{fontSize:40,marginBottom:10}}>📷</div>
        <div style={{color:MU,fontSize:13,marginBottom:14}}>Upload photo of any GMAT question from OG, book, or screen.<br/>AI extracts, classifies, and tags it automatically.</div>
        <input ref={fr} type="file" accept="image/*" onChange={handleImg} style={{display:"none"}}/>
        <Btn onClick={()=>fr.current.click()} disabled={proc}>{proc?"🔍 AI Extracting...":"Upload Question Photo"}</Btn>
        {saved&&<div style={{marginTop:10,color:P,fontWeight:700}}>✅ Saved to {dest==="flashcard"?"Flashcard Errors":"Mock Pool"}!</div>}
      </Card>
      {ext?.error&&<Card style={{background:"#fdecea",border:"1px solid #e74c3c",marginBottom:14}}><div style={{color:"#b71c1c",fontSize:13}}>{ext.error}</div></Card>}
      {ext&&!ext.error&&<Card style={{marginBottom:14}}>
        <div style={{fontWeight:700,color:P,fontSize:14,marginBottom:10}}>✅ Extracted — Review & Save</div>
        <div style={{display:"flex",gap:7,marginBottom:10,flexWrap:"wrap"}}>
          <Tag c={ext.type}/><Tag c={ext.difficulty} color={ext.difficulty==="Hard"?"#e74c3c":ext.difficulty==="Medium"?"#f39c12":"#27ae60"}/>{ext.tag&&<Tag c={ext.tag} color="#8e44ad"/>}
        </div>
        <div style={{fontSize:14,color:TX,lineHeight:1.8,marginBottom:10,padding:"9px 12px",background:LB,borderRadius:8}}>{ext.question}</div>
        {(ext.options||[]).map((o,i)=><div key={i} style={{padding:"6px 11px",marginBottom:5,borderRadius:8,border:`1.5px solid ${i===ext.correct?"#27ae60":BD}`,background:i===ext.correct?"#e8f5e9":"#fff",fontSize:13}}>
          <span style={{fontWeight:700,marginRight:6}}>{String.fromCharCode(65+i)}.</span>{o}{i===ext.correct&&<span style={{color:"#27ae60",fontWeight:700,marginLeft:6}}>✓</span>}
        </div>)}
        {ext.explanation&&<div style={{marginTop:9,padding:"8px 12px",background:"#e8f5e9",borderRadius:8,fontSize:12,color:"#1a5e36",whiteSpace:"pre-wrap"}}>💡 {ext.explanation}</div>}
        <div style={{marginTop:12,display:"flex",gap:9}}>
          <Btn onClick={()=>saveQ(ext)}>💾 Save Question</Btn>
          <Btn onClick={()=>se(null)} variant="ghost" small>Discard</Btn>
        </div>
      </Card>}
    </>}

    {tab==="manual"&&<Card style={{marginBottom:14}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:9,marginBottom:12}}>
        <div><label style={{fontSize:10,color:MU,fontWeight:700,display:"block",marginBottom:3}}>TYPE</label>
          <Sel value={form.type} onChange={e=>sf(f=>({...f,type:e.target.value}))} options={QT} style={{width:"100%"}}/></div>
        <div><label style={{fontSize:10,color:MU,fontWeight:700,display:"block",marginBottom:3}}>DIFFICULTY</label>
          <Sel value={form.difficulty} onChange={e=>sf(f=>({...f,difficulty:e.target.value}))} options={["Easy","Medium","Hard"]} style={{width:"100%"}}/></div>
        <div><label style={{fontSize:10,color:MU,fontWeight:700,display:"block",marginBottom:3}}>LOGIC TAG</label>
          <Inp value={form.tag} onChange={e=>sf(f=>({...f,tag:e.target.value}))} placeholder="e.g. Causality"/></div>
      </div>
      <div style={{marginBottom:12}}><label style={{fontSize:10,color:MU,fontWeight:700,display:"block",marginBottom:3}}>QUESTION</label>
        <Inp value={form.question} onChange={e=>sf(f=>({...f,question:e.target.value}))} placeholder="Full question text..." multi rows={4}/></div>
      <div style={{marginBottom:12}}><label style={{fontSize:10,color:MU,fontWeight:700,display:"block",marginBottom:7}}>OPTIONS — ⚪ select correct answer</label>
        {form.options.map((o,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:7,marginBottom:7}}>
          <input type="radio" name="correct" checked={parseInt(form.correct)===i} onChange={()=>sf(f=>({...f,correct:i}))} style={{accentColor:P,width:15,height:15}}/>
          <span style={{fontWeight:700,color:P,width:18}}>{String.fromCharCode(65+i)}.</span>
          <Inp value={o} onChange={e=>{const a=[...form.options];a[i]=e.target.value;sf(f=>({...f,options:a}));}} placeholder={`Option ${String.fromCharCode(65+i)}`} style={{flex:1}}/>
        </div>)}</div>
      <Btn onClick={saveManual} full>{saved?"✅ Saved!":"💾 Save Question"}</Btn>
    </Card>}

    <Card>
      <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:10}}>📦 Question Bank ({questions.length} total)</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:12}}>
        {QT.map(t=>{const c=questions.filter(q=>q.type===t).length;return <div key={t} style={{textAlign:"center",padding:"8px 4px",borderRadius:10,background:c>0?LB:"#f8f9fa",border:`1px solid ${c>0?P+"30":BD}`}}>
          <div style={{fontWeight:800,color:P,fontSize:18}}>{c}</div><div style={{color:MU,fontSize:10,fontWeight:700}}>{t}</div>
        </div>;})}
      </div>
      {questions.slice(0,6).map((q,i)=><div key={q.id} style={{padding:"6px 0",borderBottom:`1px solid ${BD}`,display:"flex",alignItems:"center",gap:7,fontSize:12}}>
        <Tag c={q.type}/><Tag c={q.dest==="mock"?"Mock":"Flashcard"} color={q.dest==="mock"?"#8e44ad":P}/>
        <span style={{flex:1,color:TX,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{q.question?.slice(0,65)}...</span>
        <span style={{fontSize:10,color:MU}}>{new Date(q.addedAt).toLocaleDateString()}</span>
      </div>)}
    </Card>
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE: FLASHCARDS (both types, separate tabs)
// ════════════════════════════════════════════════════════════════════════════
function FlashcardsPage({questions,setQuestions,logbook,setLogbook}) {
  const [tab,st]=useState("errors"); // errors | concepts
  const [filterType,sft]=useState("All");
  const [deck,sd]=useState([]);
  const [idx,si]=useState(0);
  const [shuffled,ssh]=useState([]);
  const [selected,ssel]=useState(null);
  const [revealed,sr]=useState(false);
  const [faded,sf]=useState(false);
  const [gone,sg]=useState(false);
  const [tKey,stk]=useState(0);
  const [elapsed,se]=useState(0);
  const [bestTimes,sbt]=useLS("gmat_best_times",{});
  const [confetti,sc]=useState(false);
  const [alarm,sa]=useState(false);
  const [aiExpl,sae]=useState("");
  const [aiLoad,sal]=useState(false);
  const [logOpen,slo]=useState(false);
  const elRef=useRef(0); const tmr=useRef(null);

  // Build weighted deck
  useEffect(()=>{
    if(tab==="errors"){
      const pool=questions.filter(q=>!q.dest||q.dest==="flashcard");
      const fil=filterType==="All"?pool:pool.filter(q=>q.type===filterType);
      const w=[];
      fil.forEach(q=>{const wt=Math.max(1,(q.wrongCount||0)+1);for(let i=0;i<wt;i++) w.push(q);});
      for(let i=w.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[w[i],w[j]]=[w[j],w[i]];}
      sd(w.length?w:fil);
    } else {
      const fil=filterType==="All"?LOGIC_CARDS:LOGIC_CARDS.filter(c=>c.subType===filterType);
      sd([...fil]);
    }
    si(0);
  },[tab,filterType,questions.length]);

  const card=deck.length>0?deck[idx%deck.length]:null;

  // Setup on card change
  useEffect(()=>{
    if(!card||tab==="concepts") return;
    const opts=(card.options||[]).map((o,i)=>({text:o,origIdx:i}));
    for(let i=opts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]];}
    ssh(opts); ssel(null); sr(false); sf(false); sg(false); sae("");
    elRef.current=0; se(0);
    clearInterval(tmr.current);
    tmr.current=setInterval(()=>{elRef.current++;se(elRef.current);},1000);
    stk(k=>k+1);
    return()=>clearInterval(tmr.current);
  },[idx,deck.length,tab]);

  // Fade at 60s, vanish at 68s
  useEffect(()=>{
    if(revealed) return;
    const f=setTimeout(()=>sf(true),60000);
    const v=setTimeout(()=>sg(true),68000);
    return()=>{clearTimeout(f);clearTimeout(v);};
  },[idx,revealed]);

  const handleAnswer=opt=>{
    if(revealed) return;
    clearInterval(tmr.current);
    ssel(opt); sr(true);
    const isRight=opt.origIdx===card.correct;
    if(isRight){
      sc(true); setTimeout(()=>sc(false),2500);
      const gain=card.difficulty==="Hard"?20:card.difficulty==="Medium"?15:10;
      localStorage.setItem("gmat_xp",(parseInt(localStorage.getItem("gmat_xp")||"0")+gain).toString());
      if(!bestTimes[card.id]||elRef.current<bestTimes[card.id]) sbt(b=>({...b,[card.id]:elRef.current}));
    } else {
      sa(true); setTimeout(()=>sa(false),2800);
    }
    // Update question stats
    setQuestions(prev=>prev.map(q=>q.id===card.id?{...q,attempts:(q.attempts||0)+1,correctCount:isRight?(q.correctCount||0)+1:q.correctCount||0,wrongCount:isRight?q.wrongCount||0:(q.wrongCount||0)+1}:q));
    // Log entry
    const entry={id:Date.now(),qId:card.id,snippet:(card.question||card.title||"").slice(0,80),type:card.type||card.subType||"?",difficulty:card.difficulty||"Medium",correct:isRight,timeTaken:elRef.current,date:new Date().toISOString(),voiceNote:"",trap:"",tab};
    setLogbook(lb=>[entry,...lb.slice(0,999)]);
  };

  const getAI=async()=>{
    if(!card||!selected||aiLoad) return;
    sal(true);
    const isW=selected.origIdx!==card.correct;
    const resp=await aiCall([{role:"user",content:`GMAT ${card.type} Question: "${card.question}"
Options:
${(card.options||[]).map((o,i)=>`${String.fromCharCode(65+i)}. ${o}`).join("\n")}
Student chose: ${String.fromCharCode(65+selected.origIdx)} (${isW?"WRONG":"CORRECT"})
Correct: ${String.fromCharCode(65+card.correct)}: "${card.options?.[card.correct]}"

Give STEP-BY-STEP explanation (like math steps, NOT paragraphs):

Step 1: [Read the Premise]
→ [simple explanation]

Step 2: [Identify the Conclusion]
→ [what's being claimed]

Step 3: [Find the Gap / Assumption]
→ [what's assumed without proof]

Step 4: [Why ${String.fromCharCode(65+selected.origIdx)} is ${isW?"WRONG":"right"}]
→ [specific reason]

Step 5: [Why ${String.fromCharCode(65+card.correct)} is CORRECT]
→ [specific reason]

🎯 Memory Hook: [funny/relatable analogy to remember this pattern]
🇮🇳 Hinglish Tip: [one-line tip in Hindi+English mix]`}],
      "GMAT tutor. Use ONLY step-by-step format. Never write paragraphs. Each step on new line.",800);
    sae(resp); sal(false);
  };

  const saveVoice=text=>{setLogbook(lb=>lb.map((e,i)=>i===0?{...e,voiceNote:text}:e));};
  const next=()=>si(i=>(i+1)%Math.max(1,deck.length));
  const prev=()=>si(i=>Math.max(0,i-1));

  // Stats for current deck
  const errStats=tab==="errors"?questions.filter(q=>!q.dest||q.dest==="flashcard"):[];
  const totalAtt=errStats.reduce((a,q)=>a+(q.attempts||0),0);
  const totalCorrect=errStats.reduce((a,q)=>a+(q.correctCount||0),0);
  const totalWrong=errStats.reduce((a,q)=>a+(q.wrongCount||0),0);

  return <div>
    <Confetti active={confetti}/><RedAlarm active={alarm}/>

    {/* Type tabs */}
    <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
      <div style={{display:"flex",gap:6}}>
        <Btn onClick={()=>st("errors")} variant={tab==="errors"?"danger":"ghost"} small>
          🚨 Flashcard Errors ({questions.filter(q=>!q.dest||q.dest==="flashcard").length})
        </Btn>
        <Btn onClick={()=>st("concepts")} variant={tab==="concepts"?"primary":"ghost"} small>
          🧠 Flashcard Concepts ({LOGIC_CARDS.length})
        </Btn>
      </div>
      <Btn onClick={()=>slo(o=>!o)} variant="ghost" small style={{marginLeft:"auto"}}>
        📓 Log ({logbook.length})
      </Btn>
    </div>

    {/* Stats bar for errors tab */}
    {tab==="errors"&&<div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:14}}>
      {[{l:"Total Cards",v:errStats.length,c:P},{l:"Attempts",v:totalAtt,c:"#8e44ad"},{l:"Correct",v:totalCorrect,c:"#27ae60"},{l:"Wrong",v:totalWrong,c:"#e74c3c"}].map((s,i)=>
        <div key={i} style={{background:"#fff",border:`1px solid ${BD}`,borderRadius:10,padding:"8px 10px",textAlign:"center"}}>
          <div style={{fontSize:20,fontWeight:800,color:s.c}}>{s.v}</div>
          <div style={{fontSize:10,color:MU,fontWeight:600}}>{s.l}</div>
        </div>)}
    </div>}

    {/* Filter */}
    <div style={{display:"flex",gap:5,marginBottom:14,flexWrap:"wrap"}}>
      {["All",...QT].map(t=><button key={t} onClick={()=>sft(t)}
        style={{padding:"3px 10px",borderRadius:12,border:`1.5px solid ${filterType===t?P:BD}`,background:filterType===t?P:"#fff",color:filterType===t?"#fff":MU,fontSize:11,cursor:"pointer",fontFamily:"inherit",fontWeight:700}}>{t}</button>)}
    </div>

    {/* Logbook */}
    {logOpen&&<Card style={{marginBottom:14,maxHeight:280,overflowY:"auto"}}>
      <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:8}}>📓 Flashcard Logbook (all attempts)</div>
      {logbook.length===0?<div style={{color:MU,fontSize:12}}>No attempts yet.</div>
      :logbook.slice(0,100).map((l,i)=><div key={i} style={{display:"flex",gap:7,alignItems:"center",padding:"5px 0",borderBottom:`1px solid ${BD}`,fontSize:11}}>
        <span>{l.correct?"✅":"❌"}</span><Tag c={l.type}/><Tag c={l.tab==="errors"?"Error":"Concept"} color={l.tab==="errors"?"#e74c3c":"#8e44ad"}/>
        <span style={{flex:1,color:MU,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{l.snippet}</span>
        <span style={{color:l.timeTaken>105?"#e74c3c":P,fontWeight:700}}>{l.timeTaken}s</span>
        <span style={{color:MU,fontSize:9}}>{new Date(l.date).toLocaleDateString()}</span>
        {l.voiceNote&&<span title={l.voiceNote} style={{color:P}}>🎙️</span>}
      </div>)}
    </Card>}

    {/* ── CONCEPT CARD ── */}
    {tab==="concepts"&&card&&<div>
      <Card style={{marginBottom:12,borderTop:`4px solid ${P}`}}>
        <div style={{display:"flex",gap:7,marginBottom:9,flexWrap:"wrap",alignItems:"center"}}>
          <Tag c={card.subType}/><Tag c={card.tag} color="#8e44ad"/>
          <span style={{marginLeft:"auto",color:MU,fontSize:11}}>{idx%LOGIC_CARDS.length+1}/{LOGIC_CARDS.length}</span>
        </div>
        <div style={{fontWeight:800,color:P,fontSize:19,marginBottom:11}}>{card.title}</div>
        <pre style={{fontFamily:"'Courier New',monospace",fontSize:13,color:TX,whiteSpace:"pre-wrap",lineHeight:1.9,background:LB,padding:"11px 13px",borderRadius:10,marginBottom:10}}>{card.content}</pre>
        {card.example&&<div style={{background:"#fff8e1",borderRadius:10,padding:"9px 13px",marginBottom:9,borderLeft:"3px solid #f39c12"}}>
          <div style={{fontSize:9,fontWeight:700,color:"#8d6708",marginBottom:3,textTransform:"uppercase",letterSpacing:1}}>EXAMPLE</div>
          <pre style={{fontSize:13,color:TX,whiteSpace:"pre-wrap",fontFamily:"'Courier New',monospace"}}>{card.example}</pre>
        </div>}
        {card.mnemonic&&<div style={{background:"#f3e5f5",borderRadius:10,padding:"9px 13px",borderLeft:"3px solid #8e44ad"}}>
          <div style={{fontSize:9,fontWeight:700,color:"#8e44ad",marginBottom:3,textTransform:"uppercase",letterSpacing:1}}>🧠 MEMORY HOOK</div>
          <div style={{fontSize:13,color:"#4a148c",fontWeight:600}}>{card.mnemonic}</div>
        </div>}
      </Card>
      <div style={{display:"flex",gap:9,alignItems:"center"}}>
        <Btn onClick={prev} variant="ghost" small>← Prev</Btn>
        <Btn onClick={next} variant="outline">Next →</Btn>
        <span style={{color:MU,fontSize:11,marginLeft:"auto"}}>{idx%LOGIC_CARDS.length+1}/{LOGIC_CARDS.length}</span>
      </div>
    </div>}

    {/* ── ERROR QUESTION CARD ── */}
    {tab==="errors"&&(card?<div>
      <div style={{marginBottom:10,display:"flex",alignItems:"center",gap:9}}>
        <div style={{flex:1,background:"#e0e0e0",borderRadius:4,height:5}}>
          <div style={{width:`${((idx%deck.length)+1)/deck.length*100}%`,height:"100%",background:P,borderRadius:4,transition:"width 0.3s"}}/>
        </div>
        <span style={{fontSize:11,color:MU}}>Card {idx%deck.length+1}/{deck.length}</span>
      </div>
      {/* Ghost bar */}
      {bestTimes[card.id]&&<div style={{marginBottom:8}}>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:MU,marginBottom:2}}>
          <span>👻 Best: {bestTimes[card.id]}s</span><span>Now: {elapsed}s</span>
        </div>
        <div style={{background:"#e0e0e0",borderRadius:4,height:4,overflow:"hidden"}}>
          <div style={{width:`${Math.min((elapsed/(bestTimes[card.id]||90))*100,100)}%`,height:"100%",background:elapsed>(bestTimes[card.id]||90)?"#e74c3c":P,transition:"width 0.5s",borderRadius:4}}/>
        </div>
      </div>}
      <Card style={{marginBottom:12,position:"relative",minHeight:140}}>
        <div style={{position:"absolute",top:12,right:12}}><CircTimer key={tKey} totalSec={105} onComplete={()=>sr(true)} paused={revealed}/></div>
        <div style={{display:"flex",gap:7,marginBottom:9,flexWrap:"wrap"}}>
          <Tag c={card.type}/><Tag c={card.difficulty||"Medium"} color={card.difficulty==="Hard"?"#e74c3c":card.difficulty==="Medium"?"#f39c12":"#27ae60"}/>{card.tag&&<Tag c={card.tag} color="#8e44ad"/>}
          {(card.wrongCount||0)>0&&<Tag c={`❌ Wrong ${card.wrongCount}x`} color="#e74c3c"/>}
          {(card.correctCount||0)>0&&<Tag c={`✅ Right ${card.correctCount}x`} color="#27ae60"/>}
        </div>
        <p style={{fontSize:14,color:TX,lineHeight:1.85,paddingRight:100,opacity:faded&&!revealed?0.2:1,transition:"opacity 1.5s",display:gone&&!revealed?"none":"block"}}>{card.question}</p>
        {gone&&!revealed&&<div style={{color:"#e74c3c",fontWeight:700,fontSize:13}}>⏰ Time! Choose now.</div>}
      </Card>
      <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:12}}>
        {shuffled.map((opt,i)=>{
          let bg="#fff",border=BD,col=TX;
          if(revealed){if(opt.origIdx===card.correct){bg="#e8f5e9";border="#27ae60";col="#1a5e36";}else if(opt===selected){bg="#fdecea";border="#e74c3c";col="#b71c1c";}}
          return <button key={i} onClick={()=>handleAnswer(opt)} style={{textAlign:"left",padding:"10px 14px",borderRadius:10,border:`1.5px solid ${border}`,background:bg,color:col,cursor:revealed?"default":"pointer",fontSize:13,fontFamily:"inherit",transition:"all 0.15s"}}>
            <span style={{fontWeight:800,marginRight:7}}>{String.fromCharCode(65+i)}.</span>{opt.text}
            {revealed&&opt.origIdx===card.correct&&<span style={{fontWeight:800,marginLeft:7}}>✓</span>}
            {revealed&&opt===selected&&opt.origIdx!==card.correct&&<span style={{fontWeight:800,marginLeft:7}}>✗</span>}
          </button>;
        })}
      </div>
      {revealed&&<Card style={{background:LB,marginBottom:10}}>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <Btn onClick={getAI} variant="outline" small disabled={aiLoad}>{aiLoad?"🤖 Analyzing...":"🤖 Step-by-Step Explain"}</Btn>
          <Btn onClick={next} small>Next →</Btn>
        </div>
        {aiExpl&&<pre style={{marginTop:11,background:"#fff",borderRadius:10,padding:"11px 13px",fontSize:12,color:TX,lineHeight:2,border:`1px solid ${P}25`,whiteSpace:"pre-wrap",fontFamily:"'Courier New',monospace",overflowX:"auto"}}>{aiExpl}</pre>}
        <VoiceNote onSave={saveVoice} label="🎙️ Record your mistake explanation"/>
      </Card>}
      {!revealed&&<div style={{textAlign:"right"}}><Btn onClick={next} variant="ghost" small>Skip →</Btn></div>}
    </div>:<div style={{textAlign:"center",padding:50,color:MU}}>
      <div style={{fontSize:36,marginBottom:10}}>📭</div>No questions yet!<br/>Add questions via the Add Question page.
    </div>)}
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE: MOCK TEST
// ════════════════════════════════════════════════════════════════════════════
function MockTestPage({questions,setQuestions,logbook,setLogbook}) {
  const isWk=[0,6].includes(new Date().getDay());
  const [phase,sp]=useState("setup");
  const [noise,sn]=useState(isWk?"coffee":"none");
  const [mockQs,smq]=useState([]);
  const [idx,si]=useState(0);
  const [answers,sa]=useState({});
  const [shuffled,ssh]=useState([]);
  const [selected,ssel]=useState(null);
  const [revealed,sr]=useState(false);
  const [tKey,stk]=useState(0);
  const [confetti,sc]=useState(false);
  const [alarm,saa]=useState(false);
  const [keeda,sk]=useState(false);
  const [proc,sprc]=useState(false);
  const fr=useRef(); const {start:startN,stop:stopN}=useNoise();

  useEffect(()=>{if(phase==="running") startN(noise); else stopN(); return stopN;},[phase,noise]);

  // Keeda on weekends
  useEffect(()=>{
    if(!isWk||phase!=="running") return;
    const t=setInterval(()=>{sk(true);setTimeout(()=>sk(false),3500);},14000+Math.random()*12000);
    return()=>clearInterval(t);
  },[isWk,phase]);

  useEffect(()=>{
    if(phase!=="running"||!mockQs[idx]) return;
    const q=mockQs[idx];
    const opts=(q.options||[]).map((o,i)=>({text:o,origIdx:i}));
    for(let i=opts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]];}
    ssh(opts); ssel(null); sr(false); stk(k=>k+1);
  },[idx,phase]);

  const start=()=>{
    if(questions.length<3){alert("Add at least 3 questions first!");return;}
    const pool=[...questions].sort(()=>Math.random()-0.5).slice(0,Math.min(21,questions.length));
    smq(pool); si(0); sa({}); sp("running");
  };

  const handleAnswer=opt=>{
    if(revealed) return;
    ssel(opt); sr(true);
    const q=mockQs[idx];
    const isRight=opt.origIdx===q.correct;
    sa(a=>({...a,[idx]:{isRight,chosenIdx:opt.origIdx}}));
    if(isRight){sc(true);setTimeout(()=>sc(false),2000);}
    else{
      saa(true);setTimeout(()=>saa(false),2500);
      setQuestions(prev=>prev.map(qq=>qq.id===q.id?{...qq,wrongCount:(qq.wrongCount||0)+1,dest:"flashcard"}:qq));
    }
    const entry={id:Date.now(),qId:q.id,snippet:(q.question||"").slice(0,80),type:q.type,difficulty:q.difficulty||"Medium",correct:isRight,timeTaken:0,date:new Date().toISOString(),voiceNote:"",trap:"",tab:"mock"};
    setLogbook(lb=>[entry,...lb.slice(0,999)]);
  };

  const uploadBook=async e=>{
    const file=e.target.files[0]; if(!file) return;
    sprc(true);
    const reader=new FileReader();
    reader.onload=async ev=>{
      const b64=ev.target.result.split(",")[1];
      const resp=await aiImg(b64,file.type,
        `Extract ALL GMAT practice questions from this book/PDF image.
Return ONLY valid JSON array (no markdown):
[{"question":"full text","type":"CR|RC|QR|DS|TPA|GI|MSR|TA","options":["A","B","C","D","E"],"correct":0,"difficulty":"Easy|Medium|Hard","tag":"pattern"}]
correct=0-indexed. Extract as many as possible.`);
      const parsed=parseJ(resp);
      if(Array.isArray(parsed)&&parsed.length>0){
        const newQs=parsed.map(q=>({...q,id:`pdf_${Date.now()}_${Math.random().toString(36).slice(2)}`,addedAt:new Date().toISOString(),dest:"mock",cardType:"wrong",wrongCount:0,attempts:0,correctCount:0}));
        setQuestions(prev=>[...prev,...newQs]);
        alert(`✅ Extracted ${newQs.length} questions!`);
      } else alert("Could not extract. Try a clearer image.");
      sprc(false);
    };
    reader.readAsDataURL(file); e.target.value="";
  };

  const lim=isWk?75:105;
  const score=Object.values(answers).filter(a=>a.isRight).length;
  const total=mockQs.length;

  if(phase==="done") return <div style={{textAlign:"center",padding:"3rem 2rem"}}>
    <Confetti active/><div style={{fontSize:56,marginBottom:14}}>🎯</div>
    <div style={{fontWeight:900,color:P,fontSize:26,marginBottom:6}}>Mock Complete!</div>
    <div style={{fontSize:20,color:TX,marginBottom:6}}>Score: <span style={{color:P,fontWeight:800}}>{score}/{total}</span></div>
    <div style={{fontSize:15,color:MU,marginBottom:22}}>({Math.round(score/total*100)}% accuracy)</div>
    <div style={{fontSize:13,color:MU,marginBottom:24}}>❌ Wrong answers auto-moved to Flashcard Errors bank.</div>
    <div style={{display:"flex",gap:10,justifyContent:"center"}}>
      <Btn onClick={()=>sp("setup")}>Back to Setup</Btn><Btn onClick={start} variant="outline">New Mock</Btn>
    </div>
  </div>;

  if(phase==="running") return <div>
    <Confetti active={confetti}/><RedAlarm active={alarm}/>
    {keeda&&<div style={{position:"fixed",bottom:"18%",left:"3%",fontSize:42,zIndex:9990,pointerEvents:"none",animation:"kd 3.5s linear forwards"}}>
      🐛<style>{`@keyframes kd{0%{transform:translateX(0)}100%{transform:translateX(92vw) rotate(360deg)}}`}</style>
    </div>}
    {isWk&&<div style={{background:"#fdecea",borderRadius:10,padding:"7px 13px",marginBottom:11,fontSize:12,color:"#b71c1c",fontWeight:700,display:"flex",alignItems:"center",gap:8}}>
      <span>🔥 WEEKEND ARENA — {lim}s/question</span>
      {noise!=="none"&&<span style={{background:"#b71c1c",color:"#fff",padding:"2px 8px",borderRadius:8}}>
        {noise==="coffee"?"☕ Cafe noise":noise==="construction"?"🔨 Drilling":noise==="siren"?"🚨 Siren":noise==="baby"?"👶 Baby crying":""}
      </span>}
      <span style={{marginLeft:"auto"}}>Stay focused 💪</span>
    </div>}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
      <div><div style={{fontSize:10,color:MU,fontWeight:700}}>Q {idx+1}/{mockQs.length}</div>
        <div style={{background:"#e0e0e0",borderRadius:4,height:4,width:160,marginTop:4}}>
          <div style={{width:`${(idx/mockQs.length)*100}%`,height:"100%",background:P,borderRadius:4,transition:"width 0.3s"}}/>
        </div></div>
      <CircTimer key={tKey} totalSec={lim} onComplete={()=>sr(true)} paused={revealed}/>
    </div>
    {mockQs[idx]&&<>
      <Card style={{marginBottom:11,minHeight:110}}>
        <div style={{display:"flex",gap:7,marginBottom:9,flexWrap:"wrap"}}>
          <Tag c={mockQs[idx].type}/><Tag c={mockQs[idx].difficulty||"Medium"} color={mockQs[idx].difficulty==="Hard"?"#e74c3c":"#f39c12"}/>{mockQs[idx].tag&&<Tag c={mockQs[idx].tag} color="#8e44ad"/>}
        </div>
        <p style={{fontSize:14,color:TX,lineHeight:1.85}}>{mockQs[idx].question}</p>
      </Card>
      <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:12}}>
        {shuffled.map((opt,i)=>{
          let bg="#fff",border=BD,col=TX;
          if(revealed){if(opt.origIdx===mockQs[idx].correct){bg="#e8f5e9";border="#27ae60";col="#1a5e36";}else if(opt===selected){bg="#fdecea";border="#e74c3c";col="#b71c1c";}}
          return <button key={i} onClick={()=>handleAnswer(opt)} style={{textAlign:"left",padding:"10px 14px",borderRadius:10,border:`1.5px solid ${border}`,background:bg,color:col,cursor:revealed?"default":"pointer",fontSize:13,fontFamily:"inherit",transition:"all 0.15s"}}>
            <span style={{fontWeight:800,marginRight:7}}>{String.fromCharCode(65+i)}.</span>{opt.text}
          </button>;
        })}
      </div>
      {revealed&&<div style={{display:"flex",gap:9,alignItems:"center"}}>
        <Btn onClick={()=>{if(idx<mockQs.length-1) si(i=>i+1); else sp("done");}}>
          {idx<mockQs.length-1?"Next →":"Finish Test"}
        </Btn>
        {selected?.origIdx!==mockQs[idx].correct&&<span style={{fontSize:12,color:MU}}>Moved to Flashcard Errors ✓</span>}
      </div>}
    </>}
  </div>;

  return <div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:18}}>
      <Card style={{background:isWk?"#fdecea":LB,border:`1px solid ${isWk?"#e74c3c":P}25`}}>
        <div style={{fontWeight:800,fontSize:16,color:isWk?"#b71c1c":P,marginBottom:7}}>{isWk?"🔥 Weekend Arena":"📝 Practice Mock"}</div>
        <div style={{color:MU,fontSize:12,marginBottom:11}}>{questions.length} questions · {lim}s/question</div>
        {isWk&&<div style={{marginBottom:13}}>
          <div style={{fontSize:10,fontWeight:700,color:MU,marginBottom:5,textTransform:"uppercase"}}>Background Noise Level</div>
          <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
            {[
            {v:"none",l:"Silent"},
            {v:"coffee",l:"☕ Cafe"},
            {v:"construction",l:"🔨 Drill"},
            {v:"siren",l:"🚨 Siren"},
            {v:"baby",l:"👶 Baby Cry"},
          ].map(n=><button key={n.v} onClick={()=>sn(n.v)} style={{padding:"3px 9px",borderRadius:9,border:`1.5px solid ${noise===n.v?"#e74c3c":BD}`,background:noise===n.v?"#e74c3c":"#fff",color:noise===n.v?"#fff":MU,fontSize:11,cursor:"pointer",fontFamily:"inherit",fontWeight:700}}>{n.l}</button>)}
          </div>
        </div>}
        <Btn onClick={start} full style={isWk?{background:"#e74c3c"}:{}}>{isWk?"Enter Arena 🔥":"Start Mock"}</Btn>
      </Card>
      <Card>
        <div style={{fontWeight:700,fontSize:14,color:TX,marginBottom:7}}>📚 Upload Full Book (PDF/Image)</div>
        <div style={{color:MU,fontSize:12,marginBottom:11}}>Upload OG or any GMAT book. AI scans and extracts all questions into mock pool.</div>
        <input ref={fr} type="file" accept="application/pdf,image/*" onChange={uploadBook} style={{display:"none"}}/>
        <Btn onClick={()=>fr.current.click()} variant="outline" disabled={proc}>{proc?"📖 Scanning book...":"📎 Upload Book PDF/Image"}</Btn>
        <div style={{marginTop:7,fontSize:10,color:MU}}>Wrong answers auto-go to Flashcard Errors bank</div>
      </Card>
    </div>
    <Card>
      <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:11}}>📊 Mock Pool by Type</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9}}>
        {QT.map(t=>{const c=questions.filter(q=>q.type===t).length;return <div key={t} style={{textAlign:"center",padding:"9px 4px",borderRadius:10,background:c>0?LB:"#f8f9fa",border:`1px solid ${c>0?P+"25":BD}`}}>
          <div style={{fontWeight:800,color:P,fontSize:20}}>{c}</div><div style={{color:MU,fontSize:10,fontWeight:700}}>{t}</div>
        </div>;})}
      </div>
    </Card>
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// NOVEL DATA
// ════════════════════════════════════════════════════════════════════════════
const NOVELS = [
  {id:"n1",title:"To Kill a Mockingbird",author:"Harper Lee",difficulty:"Easy",skill:"CR Argument Structure, Author Tone",why:"Atticus Finch is the world's greatest GMAT CR tutor — every courtroom scene is a strengthen/weaken argument.",icon:"⚖️",tag:"Logic"},
  {id:"n2",title:"1984",author:"George Orwell",difficulty:"Medium",skill:"RC Dense Passage, Inference",why:"Orwell's structured prose mirrors hard GMAT RC passages. Doublethink trains you to hold two competing ideas.",icon:"🏛️",tag:"RC Stamina"},
  {id:"n3",title:"The Name of the Rose",author:"Umberto Eco",difficulty:"Hard",skill:"Deductive Reasoning, Assumption Spotting",why:"Brother William reasons from incomplete evidence to conclusions — exactly what GMAT CR demands.",icon:"🔍",tag:"Logic"},
  {id:"n4",title:"Crime and Punishment",author:"Fyodor Dostoevsky",difficulty:"Hard",skill:"Deep Inference, CR Evaluate & Flaw",why:"Raskolnikov's internal monologue is a masterclass in spotting flawed reasoning — pure CR Flaw training.",icon:"🧠",tag:"CR"},
  {id:"n5",title:"Gone Girl",author:"Gillian Flynn",difficulty:"Easy-Med",skill:"Evaluating Unreliable Evidence, Boldface CR",why:"Two narrators, both potentially lying — figure out what's actually true. Exactly the GMAT evaluate mindset.",icon:"🎭",tag:"CR"},
  {id:"n6",title:"The Girl with the Dragon Tattoo",author:"Stieg Larsson",difficulty:"Medium",skill:"Information Filtering, Multi-Source Reasoning",why:"Dense with details — trains you to skim noise and find signal, like DI multi-source reasoning.",icon:"🐉",tag:"DI"},
  {id:"n7",title:"And Then There Were None",author:"Agatha Christie",difficulty:"Easy",skill:"Deductive Elimination, Assumption Testing",why:"Christie's craft is watertight logical arguments — solving her mysteries requires the same elimination strategy as GMAT.",icon:"🏝️",tag:"Logic"},
  {id:"n8",title:"Meditations",author:"Marcus Aurelius",difficulty:"Medium",skill:"Dense Argument Reading, Logical Brevity",why:"Every entry is 3-10 lines of dense purposeful logic. Trains you to extract maximum meaning from minimum words.",icon:"🏺",tag:"RC"},
  {id:"n9",title:"The White Tiger",author:"Aravind Adiga",difficulty:"Easy-Med",skill:"Argument Structure, Unreliable Narrator",why:"Balram is making an argument the entire book. Follow his reasoning, spot logical gaps, evaluate claims.",icon:"🐯",tag:"CR"},
  {id:"n10",title:"Midnight's Children",author:"Salman Rushdie",difficulty:"Very Hard",skill:"Complex Sentences, RC Stamina",why:"If you can follow Rushdie, you can follow any GMAT RC passage. Vocabulary and density at elite level.",icon:"🌙",tag:"RC Stamina"},
  {id:"n11",title:"The Gene: An Intimate History",author:"Siddhartha Mukherjee",difficulty:"Medium",skill:"Science RC Passages, Technical Vocabulary",why:"Mukherjee writes dense science for general audience — exactly the register of GMAT science passages.",icon:"🧬",tag:"Science RC"},
  {id:"n12",title:"The Big Short",author:"Michael Lewis",difficulty:"Medium",skill:"Multi-Source Reasoning, Financial Logic",why:"Following mortgage bond logic requires multi-step reasoning exactly like GMAT CR tests.",icon:"📉",tag:"DI Business"},
  {id:"n13",title:"The Lean Startup",author:"Eric Ries",difficulty:"Easy",skill:"DI Business Context, Data-Driven Argument",why:"Ries argues like a CR stimulus — hypothesis, evidence, conclusion, counterargument throughout.",icon:"🚀",tag:"DI"},
  {id:"n14",title:"The Remains of the Day",author:"Kazuo Ishiguro",difficulty:"Medium",skill:"Subtle Inference, Tone Detection",why:"Stevens says one thing, means another. Trains the inference vs detail distinction that trips up RC test-takers.",icon:"🍵",tag:"RC Tone"},
  {id:"n15",title:"Letters from a Stoic",author:"Seneca",difficulty:"Easy-Med",skill:"Argument Following, Author Tone, Assumptions",why:"Each 2-page letter is built like a CR argument: claim → evidence → counterargument → conclusion.",icon:"📜",tag:"CR"},
];

// ════════════════════════════════════════════════════════════════════════════
// PAGE: READING HUB (Articles + Novel Reading)
// ════════════════════════════════════════════════════════════════════════════
function ReadingPage() {
  const [picks,sp]=useLS("gmat_daily_picks",null);
  const [pickDate,spd]=useLS("gmat_picks_date","");
  const [load,sl]=useState(false);
  const today=new Date().toDateString();
  useEffect(()=>{if(pickDate!==today&&!picks) fetch2();},[]);
  const fetch2=async()=>{
    sl(true);
    const r=await aiCall([{role:"user",content:`Today: ${today}. Recommend 2 reading sources with HIGHEST GMAT-relevant vocabulary and argument complexity.
Return ONLY valid JSON array:
[{"title":"realistic article title","source":"source name","url":"https://actual-source-url.com","topic":"brief topic","vocabRating":9,"argComplexity":8,"gmaTskills":["RC Inference","CR Assumption"],"topVocabWords":["perspicacious","obfuscate","tendentious"],"whyRecommended":"2 sentences explaining GMAT value","synopsis":"3-4 sentence summary of what this article type covers"}]`}],
      "GMAT reading coach. Return only valid JSON array.",600);
    const parsed=parseJ(r);
    if(Array.isArray(parsed)){sp(parsed);spd(today);}
    sl(false);
  };
  const [novelTab,snt]=useState("articles"); // articles | novels
  const [selNovel,ssn]=useState(null);
  const [novelPassage,snp]=useState("");
  const [passageLoad,spl]=useState(false);
  const [novelQs,snq]=useState([]);

  const getPassage=async(novel)=>{
    ssn(novel); spl(true); snp(""); snq([]);
    const resp=await aiCall([{role:"user",content:`From the book "${novel.title}" by ${novel.author}, write ONE challenging GMAT-level RC paragraph (150-200 words) that demonstrates the book's complexity and vocabulary. Then generate 3 GMAT-style questions about it.
Return ONLY valid JSON:
{"passage":"150-200 word dense paragraph in the style of the book","questions":[{"question":"GMAT-style question","options":["A text","B text","C text","D text"],"correct":0,"type":"Main Idea|Inference|Tone|Detail"}]}`}],
      "GMAT RC trainer. Write in the style of the actual book. Return only JSON.",900);
    const parsed=parseJ(resp);
    if(parsed){snp(parsed.passage||"");snq(parsed.questions||[]);}
    else snp("Could not generate passage. Try again.");
    spl(false);
  };

  return <div>
    <div style={{display:"flex",gap:8,marginBottom:18}}>
      <Btn onClick={()=>snt("articles")} variant={novelTab==="articles"?"primary":"ghost"} small>📰 Daily Articles</Btn>
      <Btn onClick={()=>snt("novels")} variant={novelTab==="novels"?"primary":"ghost"} small>📖 Novel Reading Hub</Btn>
    </div>

    {novelTab==="articles"&&<>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div style={{fontWeight:800,color:P,fontSize:17}}>⭐ AI-Curated Daily Picks</div>
        <Btn onClick={fetch2} small variant="outline" disabled={load}>{load?"Finding...":"🔄 Refresh"}</Btn>
      </div>
      {picks?<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:13,marginBottom:24}}>
        {picks.map((p,i)=><Card key={i} style={{background:"#fff8e1",border:"1px solid #f39c1250"}}>
          <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:3}}>{p.title}</div>
          <div style={{color:"#8d6708",fontSize:11,marginBottom:7}}>— {p.source}</div>
          <div style={{fontSize:12,color:TX,lineHeight:1.65,marginBottom:9}}>{p.synopsis}</div>
          <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:7}}>{(p.gmaTskills||[]).map(s=><Tag key={s} c={s} color="#8d6708"/>)}</div>
          <div style={{fontSize:11,color:MU,marginBottom:9}}>📖 Vocab: <span style={{fontWeight:700,color:"#8d6708"}}>{(p.topVocabWords||[]).slice(0,3).join(", ")}</span></div>
          <div style={{display:"flex",gap:6,alignItems:"center"}}>
            <span style={{fontSize:10,background:"#f39c1215",color:"#8d6708",padding:"2px 7px",borderRadius:8,fontWeight:700}}>Vocab {p.vocabRating}/10</span>
            <a href={p.url} target="_blank" rel="noopener noreferrer" style={{marginLeft:"auto",padding:"5px 13px",background:P,color:"#fff",borderRadius:14,fontSize:11,fontWeight:700,textDecoration:"none"}}>Open →</a>
          </div>
        </Card>)}
      </div>:<Card style={{textAlign:"center",padding:"2rem",marginBottom:24,background:LB}}>
        <div style={{fontSize:30,marginBottom:9}}>📰</div>
        <Btn onClick={fetch2} disabled={load}>{load?"🤖 Finding best articles...":"Get Today's AI Picks"}</Btn>
      </Card>}
      <div style={{fontWeight:700,color:TX,fontSize:14,marginBottom:12}}>📚 All Sources</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:11}}>
        {SOURCES.map((s,i)=><Card key={i} hover style={{padding:"1rem"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:7}}>
            <div style={{fontSize:22}}>{s.icon}</div>
            <span style={{fontSize:10,background:LB,color:P,padding:"2px 6px",borderRadius:8,fontWeight:700}}>{s.r}/10</span>
          </div>
          <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:3}}>{s.name}</div>
          <div style={{color:MU,fontSize:11,marginBottom:9,lineHeight:1.5}}>{s.desc}</div>
          <a href={s.url} target="_blank" rel="noopener noreferrer" style={{display:"inline-block",padding:"5px 13px",background:P,color:"#fff",borderRadius:13,fontSize:11,fontWeight:700,textDecoration:"none"}}>Open →</a>
        </Card>)}
      </div>
    </>}

    {novelTab==="novels"&&<>
      <div style={{marginBottom:16}}>
        <div style={{fontWeight:800,color:P,fontSize:17,marginBottom:4}}>📖 GMAT Power Reading List</div>
        <div style={{color:MU,fontSize:12}}>15 books that build elite GMAT skills without feeling like study. Click any book → AI generates a GMAT-level passage + questions from it.</div>
      </div>

      {!selNovel&&<div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
        {NOVELS.map(n=><Card key={n.id} hover onClick={()=>getPassage(n)} style={{cursor:"pointer",padding:"1rem"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:7}}>
            <span style={{fontSize:24}}>{n.icon}</span>
            <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
              <Tag c={n.tag}/><Tag c={n.difficulty} color={n.difficulty.includes("Hard")?"#e74c3c":n.difficulty==="Medium"?"#f39c12":"#27ae60"}/>
            </div>
          </div>
          <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:2}}>{n.title}</div>
          <div style={{color:MU,fontSize:11,marginBottom:6}}>— {n.author}</div>
          <div style={{fontSize:11,color:P,fontWeight:600,marginBottom:5}}>Trains: {n.skill}</div>
          <div style={{fontSize:11,color:MU,lineHeight:1.5}}>{n.why}</div>
          <div style={{marginTop:9,fontSize:11,color:P,fontWeight:700}}>📖 Generate RC Passage →</div>
        </Card>)}
      </div>}

      {selNovel&&<div>
        <div style={{display:"flex",gap:9,alignItems:"center",marginBottom:14}}>
          <Btn onClick={()=>{ssn(null);snp("");snq([]);}} variant="ghost" small>← Back to Books</Btn>
          <div style={{fontWeight:700,color:TX,fontSize:15}}>{selNovel.icon} {selNovel.title}</div>
        </div>

        {passageLoad&&<Card style={{textAlign:"center",padding:"2rem",background:LB}}>
          <div style={{fontSize:24,marginBottom:8}}>📖</div>
          <div style={{color:MU,fontSize:13}}>AI is generating a GMAT-level passage from {selNovel.title}...</div>
        </Card>}

        {novelPassage&&!passageLoad&&<>
          <Card style={{marginBottom:14,borderLeft:`4px solid ${P}`}}>
            <div style={{fontSize:10,fontWeight:700,color:P,textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>RC PASSAGE — {selNovel.title} style</div>
            <p style={{fontSize:14,color:TX,lineHeight:1.95,fontFamily:"Georgia,serif"}}>{novelPassage}</p>
          </Card>
          {novelQs.length>0&&<div>
            <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:10}}>📝 GMAT-Style Questions</div>
            {novelQs.map((q,i)=>{
              const [sel,ssel]=useState(null);
              return <Card key={i} style={{marginBottom:11}}>
                <div style={{display:"flex",gap:6,marginBottom:8}}><Tag c={q.type||"RC"}/></div>
                <div style={{fontSize:13,color:TX,fontWeight:600,lineHeight:1.7,marginBottom:10}}>{q.question}</div>
                <div style={{display:"flex",flexDirection:"column",gap:7}}>
                  {(q.options||[]).map((opt,j)=>{
                    let bg="#fff",border=BD,col=TX;
                    if(sel!==null){if(j===q.correct){bg="#e8f5e9";border="#27ae60";col="#1a5e36";}else if(j===sel){bg="#fdecea";border="#e74c3c";col="#b71c1c";}}
                    return <button key={j} onClick={()=>ssel(j)} style={{textAlign:"left",padding:"8px 12px",borderRadius:9,border:`1.5px solid ${border}`,background:bg,color:col,cursor:sel!==null?"default":"pointer",fontSize:12,fontFamily:"inherit"}}>
                      <span style={{fontWeight:700,marginRight:6}}>{String.fromCharCode(65+j)}.</span>{opt}
                    </button>;
                  })}
                </div>
              </Card>;
            })}
            <Btn onClick={()=>getPassage(selNovel)} variant="outline" small>🔄 New Passage from Same Book</Btn>
          </div>}
        </>}
      </div>}
    </>}
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE: VOCAB BETTING (with full log)
// ════════════════════════════════════════════════════════════════════════════
function VocabPage() {
  const [idx,si]=useState(0);
  const [guess,sg]=useState("");
  const [result,sr]=useState(null);
  const [showW,sw]=useState(false);
  const [load,sl]=useState(false);
  const [wInfo,swi]=useState(null);
  const [xp,sxp]=useLS("gmat_vocab_xp",0);
  const [vLog,svl]=useLS("gmat_vocab_log",[]);
  const [logOpen,slo]=useState(false);
  const [extraWords,sew]=useLS("gmat_vocab_extra",[]);
  const [fetchingMore,sfm]=useState(false);
  const [allWords,saw]=useState(()=>getVocabWords());

  // Refresh word list when extra words change
  useEffect(()=>{ saw(getVocabWords()); },[extraWords.length]);

  // Auto-fetch more words from AI when running low
  useEffect(()=>{
    const total=allWords.length;
    const attempted=vLog.map(v=>v.word);
    const unattempted=allWords.filter(w=>!attempted.includes(w.word));
    if(unattempted.length<20&&!fetchingMore) fetchMoreWords();
  },[allWords.length,vLog.length]);

  const fetchMoreWords=async()=>{
    if(fetchingMore) return;
    sfm(true);
    const existing=allWords.map(w=>w.word).join(",");
    const resp=await aiCall([{role:"user",content:`Generate 30 NEW high-level GMAT vocabulary words NOT in this list: ${existing.slice(0,500)}
Return ONLY valid JSON array:
[{"id":"vx1","word":"WORD","sentence":"Use _____ in a GMAT-style complex sentence with blank.","hint":"clear definition hint","hinglish":"Hindi+English mix explanation","pronunciation":"PRON-un-see-AY-shun"}]
Words must be: advanced English vocabulary commonly tested on GMAT/GRE. Sentence must have exactly one _____ blank.`}],
      "Vocabulary expert. Return only valid JSON array of 30 words.",1200);
    const parsed=parseJ(resp);
    if(Array.isArray(parsed)&&parsed.length>0){
      const tagged=parsed.map((w,i)=>({...w,id:`vai_${Date.now()}_${i}`}));
      sew(prev=>[...prev,...tagged]);
      saw(prev=>[...prev,...tagged]);
    }
    sfm(false);
  };

  const word=allWords.length>0?allWords[idx%allWords.length]:VOCAB_WORDS_BASE[0];

  const speak=text=>{const u=new SpeechSynthesisUtterance(text);u.rate=0.65;u.lang="en-US";window.speechSynthesis?.speak(u);};

  const check=async()=>{
    if(!guess.trim()) return; sl(true);
    const r=await aiCall([{role:"user",content:`Target word: "${word.word}" | Guess: "${guess}" | Hint: "${word.hint}"
Is guess correct or meaningfully close? Return ONLY JSON:
{"correct":true,"score":80,"feedback":"2-sentence explanation","hinglishFeedback":"one-liner Hinglish"}`}],
      "Vocabulary judge. Accept synonyms and close meanings. Return only JSON.",300);
    const p=parseJ(r)||{correct:false,score:0,feedback:"Try again!",hinglishFeedback:"Dobara karo!"};
    sr(p);
    if(p.correct) sxp(x=>x+15);
    // Log the attempt
    svl(l=>[{wordId:word.id,word:word.word,guess,correct:p.correct,score:p.score,date:new Date().toISOString()},...l.slice(0,299)]);
    sl(false);
  };

  const reveal=async()=>{
    sw(true); speak(word.word); sl(true);
    const r=await aiCall([{role:"user",content:`Word: "${word.word}". Return ONLY JSON: {"pronunciation":"syllable-BY-syllable","syllables":["syl","la","ble"],"definition":"clear simple definition","mnemonic":"funny memory trick"}`}],
      "Vocabulary expert. Return only JSON.",250);
    const p=parseJ(r); if(p) swi(p); sl(false);
  };

  const next=()=>{si(i=>(i+1)%allWords.length);sg("");sr(null);sw(false);swi(null);};
  const sent=(word.sentence||"_____").split("_____");

  // Stats
  const totalV=vLog.length;
  const correctV=vLog.filter(v=>v.correct).length;
  const uniqueWords=[...new Set(vLog.map(v=>v.word))];
  const pctDone=allWords.length>0?Math.round((uniqueWords.length/allWords.length)*100):0;

  return <div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
      <div><div style={{fontWeight:800,fontSize:17,color:TX}}>🔤 Vocab Betting</div><div style={{color:MU,fontSize:12}}>Guess the missing word from context</div></div>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <Btn onClick={()=>slo(o=>!o)} variant="ghost" small>📓 Log ({totalV})</Btn>
        <div style={{background:P,color:"#fff",padding:"7px 16px",borderRadius:18,fontWeight:800,fontSize:13}}>⚡{xp} XP</div>
      </div>
    </div>

    {/* Stats */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9,marginBottom:14}}>
      {[{l:"Total Bank",v:allWords.length},{l:"Attempted",v:totalV},{l:"Correct",v:correctV,c:"#27ae60"},{l:"Coverage",v:`${pctDone}%`,c:pctDone>50?P:"#f39c12"}].map((s,i)=>
        <div key={i} style={{background:"#fff",border:`1px solid ${BD}`,borderRadius:10,padding:"8px",textAlign:"center"}}>
          <div style={{fontWeight:800,color:s.c||P,fontSize:18}}>{s.v}</div>
          <div style={{fontSize:10,color:MU,fontWeight:600}}>{s.l}</div>
        </div>)}
    </div>

    {/* Vocab word navigator */}
    <div style={{marginBottom:14}}>
      <div style={{fontSize:10,color:MU,fontWeight:700,marginBottom:6,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span>WORD BANK ({allWords.length} words)</span>
        <Btn onClick={fetchMoreWords} small variant="ghost" disabled={fetchingMore}>{fetchingMore?"🤖 Fetching 30 more...":"➕ Fetch 30 More Words"}</Btn>
      </div>
      <div style={{display:"flex",gap:4,flexWrap:"wrap",maxHeight:90,overflowY:"auto"}}>
        {allWords.map((w,i)=>{
          const attempts=vLog.filter(v=>v.word===w.word);
          const correct=attempts.some(a=>a.correct);
          const tried=attempts.length>0;
          const isCur=i===idx%allWords.length;
          return <button key={w.id||i} onClick={()=>{si(i);sg("");sr(null);sw(false);swi(null);}}
            style={{padding:"2px 8px",borderRadius:9,border:`1.5px solid ${isCur?P:BD}`,background:isCur?P:correct?"#e8f5e9":tried?"#fdecea":"#fff",color:isCur?"#fff":correct?"#1a5e36":tried?"#b71c1c":MU,fontSize:9,cursor:"pointer",fontFamily:"inherit",fontWeight:700,marginBottom:2}}>
            {w.word.slice(0,7)}{correct?"✅":tried?"❌":""}
          </button>;
        })}
      </div>
    </div>

    {/* Vocab log */}
    {logOpen&&<Card style={{marginBottom:14,maxHeight:250,overflowY:"auto"}}>
      <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:8}}>📓 Vocab Attempt Log</div>
      {vLog.length===0?<div style={{color:MU,fontSize:12}}>No attempts yet.</div>
      :vLog.map((l,i)=><div key={i} style={{display:"flex",gap:7,alignItems:"center",padding:"4px 0",borderBottom:`1px solid ${BD}`,fontSize:11}}>
        <span>{l.correct?"✅":"❌"}</span>
        <span style={{fontWeight:700,color:TX,minWidth:90}}>{l.word}</span>
        <span style={{color:MU}}>Guessed: "{l.guess}"</span>
        <span style={{color:MU,marginLeft:"auto",fontSize:9}}>{new Date(l.date).toLocaleDateString()}</span>
      </div>)}
    </Card>}

    <Card style={{marginBottom:14}}>
      <div style={{fontSize:10,fontWeight:700,color:MU,textTransform:"uppercase",letterSpacing:1,marginBottom:9}}>Fill in the blank ({idx%allWords.length+1}/{allWords.length})</div>
      <p style={{fontSize:15,color:TX,lineHeight:2.1,borderLeft:`3px solid ${P}`,paddingLeft:13,fontStyle:"italic"}}>
        {sent[0]}<span style={{background:"#ffe082",padding:"2px 10px",borderRadius:4,fontStyle:"normal",fontWeight:700,color:"#5d4037"}}>_____</span>{sent[1]}
      </p>
      <div style={{marginTop:9,fontSize:12,color:MU}}>💡 Hint: {word.hint}</div>
      <div style={{marginTop:4,fontSize:11,color:MU,fontStyle:"italic"}}>🇮🇳 {word.hinglish}</div>
      <div style={{marginTop:6,fontSize:11,color:MU}}>🔊 Pronunciation: <span style={{fontWeight:700,color:P}}>{word.pronunciation}</span>
        <button onClick={()=>speak(word.word)} style={{marginLeft:7,background:"none",border:`1px solid ${P}`,borderRadius:6,padding:"1px 7px",cursor:"pointer",color:P,fontSize:10,fontWeight:700}}>▶ Hear</button>
      </div>
    </Card>

    <div style={{display:"flex",gap:9,marginBottom:13}}>
      <Inp value={guess} onChange={e=>sg(e.target.value)} placeholder="Type the missing word..." style={{flex:1}}/>
      <Btn onClick={check} disabled={load}>{load?"Checking...":"Check ↗"}</Btn>
    </div>

    {result&&<Card style={{background:result.correct?"#e8f5e9":"#fdecea",border:`1px solid ${result.correct?"#27ae60":"#e74c3c"}`,marginBottom:13}}>
      <div style={{fontWeight:800,fontSize:15,color:result.correct?"#1a5e36":"#b71c1c",marginBottom:7}}>{result.correct?"🎉 Correct! +15 XP":"❌ Not quite"}</div>
      <div style={{fontSize:13,color:TX,lineHeight:1.7}}>{result.feedback}</div>
      <div style={{fontSize:12,color:MU,marginTop:4,fontStyle:"italic"}}>{result.hinglishFeedback}</div>
      <div style={{marginTop:11,display:"flex",gap:7,flexWrap:"wrap"}}>
        <Btn onClick={reveal} small variant="outline">Reveal + Pronounce 🔊</Btn>
        <Btn onClick={next} small>Next Word →</Btn>
      </div>
    </Card>}

    {showW&&<Card style={{marginBottom:13,borderTop:`4px solid ${P}`}}>
      <div style={{display:"flex",alignItems:"center",gap:11,marginBottom:9}}>
        <div style={{fontWeight:900,color:P,fontSize:28}}>{word.word}</div>
        <button onClick={()=>speak(word.word)} style={{background:LB,border:`1px solid ${P}`,borderRadius:8,padding:"5px 11px",cursor:"pointer",color:P,fontSize:12,fontWeight:700}}>🔊 Hear Again</button>
      </div>
      {wInfo&&<>
        <div style={{fontSize:13,color:MU,marginBottom:5}}>/{wInfo.pronunciation}/</div>
        <div style={{display:"flex",gap:4,marginBottom:9,flexWrap:"wrap"}}>
          {(wInfo.syllables||[]).map((s,i)=><span key={i} style={{background:LB,color:P,padding:"2px 8px",borderRadius:8,fontSize:12,fontWeight:700}}>{s}</span>)}
        </div>
        <div style={{fontSize:13,color:TX,marginBottom:7,lineHeight:1.65}}>{wInfo.definition}</div>
        <div style={{background:"#f3e5f5",borderRadius:8,padding:"7px 11px",fontSize:12,color:"#4a148c"}}>🧠 {wInfo.mnemonic}</div>
      </>}
    </Card>}

    {!result&&<div style={{display:"flex",gap:7}}>
      <Btn onClick={reveal} variant="ghost" small>Reveal Answer</Btn>
      <Btn onClick={next} variant="ghost" small>Skip →</Btn>
    </div>}
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE: ANALYTICS
// ════════════════════════════════════════════════════════════════════════════
function AnalyticsPage({questions,logbook}) {
  const [dna,sd]=useLS("gmat_dna",null);
  const [load,sl]=useState(false);
  const score=estimateGMATScore(logbook);
  const acc=logbook.length>0?Math.round(logbook.filter(l=>l.correct).length/logbook.length*100):0;
  const avgT=logbook.length>0?Math.round(logbook.reduce((a,l)=>a+(l.timeTaken||0),0)/logbook.length):0;
  const typeCounts=QT.map(t=>({t,cnt:questions.filter(q=>q.type===t).length,wrong:logbook.filter(l=>!l.correct&&l.type===t).length}));
  const maxCnt=Math.max(...typeCounts.map(x=>x.cnt),1);

  const fetchDNA=async()=>{
    sl(true);
    const r=await aiCall([{role:"user",content:`GMAT student data:
Questions: ${questions.length} total
${QT.map(t=>`${t}: ${questions.filter(q=>q.type===t).length} questions, ${logbook.filter(l=>!l.correct&&l.type===t).length} wrong`).join(", ")}
Accuracy: ${acc}%, Avg time: ${avgT}s, Total attempts: ${logbook.length}

Return ONLY valid JSON:
{"dominantPatterns":[{"pattern":"Causality","frequency":5,"description":"..."}],"weaknessZones":["zone1","zone2","zone3"],"studyPriority":["priority1","priority2"],"estimatedLevel":"Beginner|Intermediate|Advanced","insights":"2-3 sentences","trapHeatmap":[{"trap":"Extreme Word","count":3}]}`}],
      "GMAT analytics expert. Return only valid JSON.",700);
    const p=parseJ(r); if(p) sd(p); sl(false);
  };

  // Per-card stats from logbook
  const cardStats=questions.map(q=>{
    const attempts=logbook.filter(l=>l.qId===q.id);
    return {...q,totalAtt:attempts.length,correctAtt:attempts.filter(l=>l.correct).length,wrongAtt:attempts.filter(l=>!l.correct).length};
  }).filter(q=>q.totalAtt>0).sort((a,b)=>b.wrongAtt-a.wrongAtt);

  return <div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:11,marginBottom:18}}>
      {[{l:"Score Est.",v:score||"—",c:P},{l:"Accuracy",v:`${acc}%`,c:acc>70?"#27ae60":acc>50?"#f39c12":"#e74c3c"},{l:"Avg Time",v:`${avgT}s`,c:avgT<90?P:"#f39c12"},{l:"Attempts",v:logbook.length,c:P}].map((m,i)=><Card key={i} style={{background:LB,textAlign:"center"}}>
        <div style={{fontSize:22,fontWeight:900,color:m.c}}>{m.v}</div>
        <div style={{color:MU,fontSize:11,fontWeight:600}}>{m.l}</div>
      </Card>)}
    </div>

    {score&&<ScoreGauge score={score}/>}

    <Card style={{margin:"14px 0"}}>
      <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:12}}>📊 Questions & Wrong Answers by Type</div>
      {typeCounts.map(({t,cnt,wrong})=><div key={t} style={{marginBottom:9}}>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3}}>
          <span style={{fontWeight:700,color:TX}}>{t}</span>
          <span style={{color:MU}}>{cnt} questions · <span style={{color:"#e74c3c"}}>{wrong} wrong</span></span>
        </div>
        <div style={{background:"#e0e0e0",borderRadius:4,height:6,position:"relative"}}>
          <div style={{width:`${(cnt/maxCnt)*100}%`,height:"100%",background:P,borderRadius:4,transition:"width 0.5s"}}/>
          {wrong>0&&<div style={{position:"absolute",top:0,right:0,width:`${(wrong/Math.max(cnt,1))*100}%`,height:"100%",background:"#e74c3c50",borderRadius:4}}/>}
        </div>
      </div>)}
    </Card>

    <Card style={{marginBottom:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <div style={{fontWeight:700,color:TX,fontSize:13}}>🧬 Pattern DNA Report</div>
        <Btn onClick={fetchDNA} small variant="outline" disabled={load}>{load?"Analyzing...":"Generate"}</Btn>
      </div>
      {dna?<div>
        <div style={{color:MU,fontSize:12,lineHeight:1.7,marginBottom:11,fontStyle:"italic"}}>{dna.insights}</div>
        {(dna.dominantPatterns||[]).map((p,i)=><div key={i} style={{display:"flex",gap:10,alignItems:"center",marginBottom:7,padding:"7px 11px",borderRadius:10,background:LB}}>
          <div style={{fontWeight:900,color:P,fontSize:20,minWidth:32}}>{p.frequency}x</div>
          <div><div style={{fontWeight:700,color:TX,fontSize:12}}>{p.pattern}</div><div style={{color:MU,fontSize:11}}>{p.description}</div></div>
        </div>)}
        {(dna.weaknessZones||[]).length>0&&<div style={{marginTop:11}}>
          <div style={{fontWeight:700,color:"#e74c3c",fontSize:11,marginBottom:5}}>🚨 Weakness Zones</div>
          {dna.weaknessZones.map((w,i)=><div key={i} style={{fontSize:12,color:TX,padding:"4px 0",borderBottom:`1px solid ${BD}`}}>• {w}</div>)}
        </div>}
      </div>:<div style={{color:MU,fontSize:12}}>Add questions and practice to generate your Pattern DNA report.</div>}
    </Card>

    {cardStats.length>0&&<Card style={{marginBottom:14}}>
      <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:10}}>📋 Per-Question Performance</div>
      {cardStats.slice(0,20).map((q,i)=><div key={q.id} style={{display:"flex",gap:7,alignItems:"center",padding:"6px 0",borderBottom:`1px solid ${BD}`,fontSize:11}}>
        <Tag c={q.type}/><span style={{flex:1,color:TX,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{q.question?.slice(0,60)}...</span>
        <span style={{color:"#27ae60",fontWeight:700}}>{q.correctAtt}✓</span>
        <span style={{color:"#e74c3c",fontWeight:700}}>{q.wrongAtt}✗</span>
        <span style={{color:MU,fontSize:9}}>{q.totalAtt} att</span>
      </div>)}
    </Card>}

    {logbook.length>0&&<Card>
      <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:9}}>📓 Full Practice Log ({logbook.length} entries)</div>
      <div style={{maxHeight:300,overflowY:"auto"}}>
        {logbook.slice(0,200).map((l,i)=><div key={i} style={{display:"flex",gap:7,alignItems:"center",padding:"4px 0",borderBottom:`1px solid ${BD}`,fontSize:11}}>
          <span>{l.correct?"✅":"❌"}</span><Tag c={l.type}/><Tag c={l.tab==="mock"?"Mock":l.tab==="errors"?"Error":"Concept"} color={l.tab==="mock"?"#8e44ad":l.tab==="errors"?"#e74c3c":P}/>
          <span style={{flex:1,color:MU,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{l.snippet}</span>
          <span style={{color:l.timeTaken>105?"#e74c3c":P,fontWeight:700}}>{l.timeTaken}s</span>
          <span style={{color:MU,fontSize:9}}>{new Date(l.date).toLocaleDateString()}</span>
          {l.voiceNote&&<span title={l.voiceNote}>🎙️</span>}
        </div>)}
      </div>
    </Card>}
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE: MISTAKES
// ════════════════════════════════════════════════════════════════════════════
function MistakePage() {
  const [entries,se]=useLS("gmat_mistakes",[]);
  const [form,sf]=useState({type:"CR",trap:"",text:""});
  const [load,sl]=useState(false);
  const [last,sla]=useState("");

  const save=async()=>{
    if(!form.text.trim()) return; sl(true);
    const r=await aiCall([{role:"user",content:`Student mistake: "${form.text}" | Type: ${form.type} | Trap: ${form.trap}
Write 2-sentence brutally direct + memorable takeaway in Hinglish (Hindi+English). Direct and unforgettable.`}],
      "GMAT coach. 2 sentences. Hinglish. Brutal and memorable.",200);
    const entry={id:Date.now(),date:new Date().toISOString(),...form,aiNote:r};
    se(prev=>[entry,...prev]); sla(r); sf({type:"CR",trap:"",text:""}); sl(false);
  };

  return <div>
    <Card style={{marginBottom:18}}>
      <div style={{fontWeight:700,color:TX,fontSize:14,marginBottom:12}}>🎯 Log a Mistake</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:9}}>
        <Sel value={form.type} onChange={e=>sf(f=>({...f,type:e.target.value}))} options={QT} style={{width:"100%"}}/>
        <Sel value={form.trap} onChange={e=>sf(f=>({...f,trap:e.target.value}))} options={["Select trap...",...TRAP_TYPES]} style={{width:"100%"}}/>
      </div>
      <Inp value={form.text} onChange={e=>sf(f=>({...f,text:e.target.value}))} placeholder="What went wrong? (e.g. I confused correlation with causation because 'since' tricked me...)" multi rows={3} style={{marginBottom:9}}/>
      <Btn onClick={save} disabled={load}>{load?"Analyzing...":"📝 Save + AI Insight"}</Btn>
      {last&&<div style={{marginTop:11,background:LB,borderRadius:8,padding:"9px 13px",fontSize:13,color:P,borderLeft:`3px solid ${P}`}}>🤖 {last}</div>}
    </Card>
    {entries.length===0?<div style={{textAlign:"center",padding:40,color:MU}}>No mistakes yet — great! 🎯</div>
    :entries.map(e=><Card key={e.id} style={{marginBottom:9}}>
      <div style={{display:"flex",gap:7,marginBottom:7,flexWrap:"wrap"}}>
        <Tag c={e.type}/>{e.trap&&<Tag c={e.trap} color="#8e44ad"/>}
        <span style={{marginLeft:"auto",color:MU,fontSize:10}}>{new Date(e.date).toLocaleDateString()}</span>
      </div>
      <div style={{fontSize:13,color:TX,lineHeight:1.6,marginBottom:7}}>{e.text}</div>
      {e.aiNote&&<div style={{background:LB,borderRadius:7,padding:"6px 10px",fontSize:12,color:P}}>🤖 {e.aiNote}</div>}
    </Card>)}
  </div>;
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE: STOPWATCH
// ════════════════════════════════════════════════════════════════════════════
function StopwatchPage() {
  const [sec,ss]=useState("CR"); const [run,sr]=useState(false);
  const [el,se]=useState(0); const [hist,sh]=useLS("gmat_sw",[]);
  const ref=useRef(null);
  useEffect(()=>{if(run) ref.current=setInterval(()=>se(e=>e+1),1000); else clearInterval(ref.current); return()=>clearInterval(ref.current);},[run]);
  const stop=()=>{sr(false);if(el>0){sh(h=>[{section:sec,elapsed:el,date:new Date().toISOString()},...h.slice(0,99)]);se(0);}};
  const avg=s=>{const e=hist.filter(h=>h.section===s);return e.length?Math.round(e.reduce((a,b)=>a+b.elapsed,0)/e.length):null;};
  const fmt=s=>`${Math.floor(s/60)}:${(s%60).toString().padStart(2,"0")}`;
  return <div>
    <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:18}}>
      {QT.map(s=><button key={s} onClick={()=>ss(s)} style={{padding:"5px 13px",borderRadius:12,border:`1.5px solid ${sec===s?P:BD}`,background:sec===s?P:"#fff",color:sec===s?"#fff":MU,fontSize:11,cursor:"pointer",fontFamily:"inherit",fontWeight:700}}>{s}</button>)}
    </div>
    <Card style={{textAlign:"center",padding:"2.5rem",marginBottom:18}}>
      <div style={{fontSize:9,fontWeight:700,color:MU,textTransform:"uppercase",letterSpacing:1,marginBottom:7}}>Timing: {sec}</div>
      <div style={{fontSize:64,fontWeight:900,color:run?P:TX,fontFamily:"monospace",marginBottom:20,letterSpacing:2}}>{fmt(el)}</div>
      <div style={{display:"flex",gap:11,justifyContent:"center"}}>
        {!run?<Btn onClick={()=>sr(true)} style={{fontSize:15,padding:"11px 30px"}}>▶ Start</Btn>
             :<Btn onClick={stop} style={{background:"#e74c3c",color:"#fff",fontSize:15,padding:"11px 30px"}}>⏹ Stop & Log</Btn>}
        {!run&&el>0&&<Btn onClick={()=>se(0)} variant="ghost">Reset</Btn>}
      </div>
      {avg(sec)&&<div style={{marginTop:13,color:MU,fontSize:13}}>Your avg for {sec}: <strong style={{color:avg(sec)>105?"#e74c3c":P}}>{fmt(avg(sec))}</strong></div>}
    </Card>
    <Card>
      <div style={{fontWeight:700,color:TX,fontSize:13,marginBottom:11}}>Section Averages</div>
      {QT.map(s=>{const a=avg(s);return <div key={s} style={{display:"flex",alignItems:"center",gap:9,marginBottom:7}}>
        <Tag c={s}/>
        <div style={{flex:1,background:"#e0e0e0",borderRadius:4,height:5}}>
          {a&&<div style={{width:`${Math.min((a/180)*100,100)}%`,height:"100%",background:a>105?"#e74c3c":P,borderRadius:4}}/>}
        </div>
        <span style={{color:a?(a>105?"#e74c3c":P):MU,fontWeight:700,fontSize:12,minWidth:40}}>{a?fmt(a):"—"}</span>
      </div>;})}
      {hist.length>0&&<div style={{marginTop:13,borderTop:`1px solid ${BD}`,paddingTop:11}}>
        <div style={{fontWeight:700,fontSize:11,color:MU,marginBottom:7,textTransform:"uppercase",letterSpacing:1}}>Recent</div>
        {hist.slice(0,8).map((h,i)=><div key={i} style={{display:"flex",gap:7,alignItems:"center",padding:"3px 0",fontSize:11}}>
          <Tag c={h.section}/><span style={{fontWeight:700,color:h.elapsed>105?"#e74c3c":P}}>{fmt(h.elapsed)}</span>
          <span style={{color:MU,marginLeft:"auto",fontSize:9}}>{new Date(h.date).toLocaleDateString()}</span>
        </div>)}
      </div>}
    </Card>
  </div>;
}


// ════════════════════════════════════════════════════════════════════════════
// PAGE: STRESS TRAINING DEMO
// ════════════════════════════════════════════════════════════════════════════
const STRESS_DEMO_QS = [
  {
    id:"sd1", type:"CR", difficulty:"Hard", tag:"Causality",
    question:"A tech company observed that employees who use standing desks report 30% higher job satisfaction scores. The company's HR director concluded that standing desks cause greater job satisfaction. Which of the following, if true, most seriously weakens this conclusion?",
    options:[
      "Standing desks cost significantly more than traditional seated desks",
      "Employees who chose standing desks tend to be those already more engaged and motivated in their work",
      "Job satisfaction surveys have a margin of error of approximately 5%",
      "Some employees reported back pain after prolonged use of standing desks",
      "The company introduced standing desks across all departments simultaneously"
    ],
    correct:1
  },
  {
    id:"sd2", type:"QR", difficulty:"Hard", tag:"Percent",
    question:"A store's revenue increased by 25% in Q1, then decreased by 20% in Q2. What is the net percentage change in revenue from the start of Q1 to the end of Q2?",
    options:["0%", "+5%", "−5%", "+4%", "−4%"],
    correct:2
  },
  {
    id:"sd3", type:"CR", difficulty:"Hard", tag:"Assumption",
    question:"Country X has seen a dramatic rise in the number of electric vehicles (EVs) on its roads. Environmental groups claim this will significantly reduce carbon emissions. The argument assumes which of the following?",
    options:[
      "Electric vehicles are more expensive than gasoline-powered vehicles",
      "The electricity used to charge EVs is generated from renewable or low-carbon sources",
      "Most drivers in Country X currently own gasoline-powered vehicles",
      "The government provides subsidies for electric vehicle purchases",
      "Electric vehicles require less maintenance than traditional vehicles"
    ],
    correct:1
  },
];

function StressDemoPage() {
  const [phase, setPhase] = useState("intro"); // intro | running | done
  const [qIdx, setQIdx] = useState(0);
  const [noise, setNoise] = useState("coffee");
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [shuffled, setShuffled] = useState([]);
  const [timerKey, setTimerKey] = useState(0);
  const [score, setScore] = useState(0);
  const [confetti, setConfetti] = useState(false);
  const [alarm, setAlarm] = useState(false);
  const [keeda, setKeeda] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [results, setResults] = useState([]);
  const { start: startNoise, stop: stopNoise } = useNoise();
  const keedaRef = useRef(null);
  const glitchRef = useRef(null);

  useEffect(() => {
    if (phase === "running") {
      startNoise(noise);
      // Random keeda every 8-15s
      keedaRef.current = setInterval(() => {
        setKeeda(true);
        setTimeout(() => setKeeda(false), 3000);
      }, 8000 + Math.random() * 7000);
      // Random glitch every 12-20s
      glitchRef.current = setInterval(() => {
        setGlitch(true);
        setTimeout(() => setGlitch(false), 800);
      }, 12000 + Math.random() * 8000);
    } else {
      stopNoise();
      clearInterval(keedaRef.current);
      clearInterval(glitchRef.current);
    }
    return () => { stopNoise(); clearInterval(keedaRef.current); clearInterval(glitchRef.current); };
  }, [phase, noise]);

  // Shuffle options on question change
  useEffect(() => {
    if (phase !== "running") return;
    const q = STRESS_DEMO_QS[qIdx];
    const opts = q.options.map((o, i) => ({ text: o, origIdx: i }));
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    setShuffled(opts);
    setSelected(null); setRevealed(false);
    setTimerKey(k => k + 1);
  }, [qIdx, phase]);

  const handleAnswer = (opt) => {
    if (revealed) return;
    setSelected(opt); setRevealed(true);
    const q = STRESS_DEMO_QS[qIdx];
    const isRight = opt.origIdx === q.correct;
    setResults(r => [...r, { qIdx, isRight }]);
    if (isRight) { setScore(s => s + 1); setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
    else { setAlarm(true); setTimeout(() => setAlarm(false), 2500); }
  };

  const nextQ = () => {
    if (qIdx < STRESS_DEMO_QS.length - 1) setQIdx(i => i + 1);
    else setPhase("done");
  };

  const q = STRESS_DEMO_QS[qIdx];

  if (phase === "intro") return (
    <div>
      <Card style={{ background: "#fdecea", border: "1px solid #e74c3c", marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span style={{ fontSize: 36 }}>🔥</span>
          <div>
            <div style={{ fontWeight: 900, color: "#b71c1c", fontSize: 20, marginBottom: 6 }}>Weekend Stress Training — Arena Mode</div>
            <div style={{ color: "#b71c1c", fontSize: 13, lineHeight: 1.8 }}>
              This is psychological stress inoculation training. The REAL exam will feel easy after this.<br/>
              <strong>1:15 per question · Background noise · Random distractors · Emergency alarm on wrong answers</strong>
            </div>
          </div>
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <Card>
          <div style={{ fontWeight: 700, color: TX, fontSize: 14, marginBottom: 12 }}>🧠 The Psychology Behind This</div>
          {[
            { icon: "⏱️", title: "1:15 Hard Limit", desc: "Faster than real exam (1:45). Makes the actual exam feel slow and easy." },
            { icon: "🔊", title: "Ambient Noise", desc: "Stress Inoculation Training. Practice in worse conditions → perform better under normal ones." },
            { icon: "🐛", title: "Random Distractors", desc: "Keeps attention on solving, not drifting. Builds laser focus under pressure." },
            { icon: "🚨", title: "Emergency Alarm", desc: "Trains rapid error recognition. You feel the wrong answer — not just see it." },
          ].map((p, i) => <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, padding: "8px 10px", background: LB, borderRadius: 8 }}>
            <span style={{ fontSize: 20 }}>{p.icon}</span>
            <div><div style={{ fontWeight: 700, color: TX, fontSize: 12 }}>{p.title}</div><div style={{ color: MU, fontSize: 11 }}>{p.desc}</div></div>
          </div>)}
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Card>
            <div style={{ fontWeight: 700, color: TX, fontSize: 13, marginBottom: 10 }}>🔊 Choose Noise Level</div>
            {[
              { v: "coffee", l: "☕ Coffee Shop", desc: "Chatter + cup clinks" },
              { v: "construction", l: "🔨 Construction", desc: "Drilling + low rumble" },
              { v: "siren", l: "🚨 Siren", desc: "Wailing alarm sweep" },
              { v: "baby", l: "👶 Baby Crying", desc: "Maximum distraction" },
            ].map(n => <div key={n.v} onClick={() => setNoise(n.v)}
              style={{ padding: "8px 11px", marginBottom: 6, borderRadius: 9, border: `2px solid ${noise === n.v ? "#e74c3c" : BD}`, background: noise === n.v ? "#fdecea" : "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: noise === n.v ? "#b71c1c" : TX, fontSize: 12 }}>{n.l}</div>
                <div style={{ color: MU, fontSize: 10 }}>{n.desc}</div>
              </div>
              {noise === n.v && <span style={{ color: "#e74c3c", fontWeight: 800 }}>✓</span>}
            </div>)}
          </Card>

          <Card style={{ background: "#fdecea", border: "1px solid #e74c3c", textAlign: "center" }}>
            <div style={{ fontSize: 13, color: "#b71c1c", marginBottom: 12 }}>
              <strong>{STRESS_DEMO_QS.length} questions</strong> · 1:15 each · {noise} noise<br/>
              <span style={{ fontSize: 11 }}>Wrong answer = 🚨 alarm + full red screen</span>
            </div>
            <Btn onClick={() => setPhase("running")} style={{ background: "#e74c3c", color: "#fff", fontSize: 15, padding: "12px 32px" }}>
              🔥 Enter the Arena
            </Btn>
          </Card>
        </div>
      </div>
    </div>
  );

  if (phase === "done") return (
    <div style={{ textAlign: "center", padding: "3rem 2rem" }}>
      <Confetti active />
      <div style={{ fontSize: 60, marginBottom: 16 }}>🏆</div>
      <div style={{ fontWeight: 900, color: P, fontSize: 26, marginBottom: 8 }}>Stress Training Complete!</div>
      <div style={{ fontSize: 20, color: TX, marginBottom: 6 }}>
        Score: <span style={{ color: P, fontWeight: 800 }}>{score}/{STRESS_DEMO_QS.length}</span>
      </div>
      <div style={{ fontSize: 14, color: MU, marginBottom: 24 }}>
        {score === STRESS_DEMO_QS.length ? "Perfect under pressure! 🔥 The real exam will feel easy." :
         score >= 2 ? "Strong performance under stress. Keep training!" :
         "The stress got to you — that's why we train. Come back tomorrow!"}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, maxWidth: 400, margin: "0 auto 24px" }}>
        {results.map((r, i) => <div key={i} style={{ padding: "10px", borderRadius: 10, background: r.isRight ? "#e8f5e9" : "#fdecea", border: `1px solid ${r.isRight ? "#27ae60" : "#e74c3c"}` }}>
          <div style={{ fontSize: 22 }}>{r.isRight ? "✅" : "❌"}</div>
          <div style={{ fontSize: 11, color: MU }}>Q{i + 1}</div>
        </div>)}
      </div>
      <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
        <Btn onClick={() => { setPhase("intro"); setQIdx(0); setScore(0); setResults([]); }}>Try Again</Btn>
      </div>
    </div>
  );

  return (
    <div style={{ position: "relative" }}>
      <Confetti active={confetti} /><RedAlarm active={alarm} />

      {/* Keeda distractor */}
      {keeda && <div style={{ position: "fixed", bottom: "15%", left: "3%", fontSize: 44, zIndex: 9990, pointerEvents: "none", animation: "kd 3s linear forwards" }}>
        🐛<style>{`@keyframes kd{0%{transform:translateX(0)}100%{transform:translateX(92vw) rotate(360deg)}}`}</style>
      </div>}

      {/* Screen glitch effect */}
      {glitch && <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", zIndex: 9997, pointerEvents: "none", background: "rgba(26,122,74,0.05)", animation: "glitch 0.1s ease-in-out 4" }}>
        <style>{`@keyframes glitch{0%,100%{transform:skewX(0)}25%{transform:skewX(2deg)}75%{transform:skewX(-2deg)}}`}</style>
      </div>}

      {/* Arena header */}
      <div style={{ background: "#b71c1c", color: "#fff", borderRadius: 10, padding: "8px 14px", marginBottom: 14, display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontWeight: 900, fontSize: 13 }}>🔥 ARENA MODE</span>
        <span style={{ fontSize: 12 }}>Q {qIdx + 1}/{STRESS_DEMO_QS.length}</span>
        <div style={{ flex: 1, background: "rgba(255,255,255,0.3)", borderRadius: 4, height: 4, overflow: "hidden" }}>
          <div style={{ width: `${(qIdx / STRESS_DEMO_QS.length) * 100}%`, height: "100%", background: "#fff", borderRadius: 4, transition: "width 0.3s" }} />
        </div>
        <span style={{ fontSize: 11, opacity: 0.85 }}>1:15 limit · {noise} noise active</span>
      </div>

      {/* Timer + question */}
      <Card style={{ marginBottom: 12, position: "relative", minHeight: 140, border: "2px solid #e74c3c" }}>
        <div style={{ position: "absolute", top: 12, right: 12 }}>
          <CircTimer key={timerKey} totalSec={75} onComplete={() => setRevealed(true)} paused={revealed} size={80} />
        </div>
        <div style={{ display: "flex", gap: 7, marginBottom: 10, flexWrap: "wrap" }}>
          <Tag c={q.type} /><Tag c={q.difficulty} color="#e74c3c" /><Tag c={q.tag} color="#8e44ad" />
        </div>
        <p style={{ fontSize: 14, color: TX, lineHeight: 1.85, paddingRight: 100 }}>{q.question}</p>
      </Card>

      {/* Options */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
        {shuffled.map((opt, i) => {
          let bg = "#fff", border = BD, col = TX;
          if (revealed) {
            if (opt.origIdx === q.correct) { bg = "#e8f5e9"; border = "#27ae60"; col = "#1a5e36"; }
            else if (opt === selected) { bg = "#fdecea"; border = "#e74c3c"; col = "#b71c1c"; }
          }
          return <button key={i} onClick={() => handleAnswer(opt)}
            style={{ textAlign: "left", padding: "11px 14px", borderRadius: 10, border: `1.5px solid ${border}`, background: bg, color: col, cursor: revealed ? "default" : "pointer", fontSize: 13, fontFamily: "inherit", transition: "all 0.15s" }}>
            <span style={{ fontWeight: 800, marginRight: 8 }}>{String.fromCharCode(65 + i)}.</span>{opt.text}
            {revealed && opt.origIdx === q.correct && <span style={{ marginLeft: 8, fontWeight: 800 }}>✓</span>}
            {revealed && opt === selected && opt.origIdx !== q.correct && <span style={{ marginLeft: 8, fontWeight: 800 }}>✗</span>}
          </button>;
        })}
      </div>

      {revealed && <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <Btn onClick={nextQ} style={{ background: "#e74c3c", color: "#fff" }}>
          {qIdx < STRESS_DEMO_QS.length - 1 ? "Next →" : "Finish"}
        </Btn>
        {selected?.origIdx !== q.correct && <span style={{ fontSize: 12, color: MU }}>Wrong → review in Flashcards</span>}
      </div>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [page,sp]=useState("home");
  const [sidebar,ss]=useState(true);
  const [questions,sq]=useLS("gmat_questions",[]);
  const [logbook,slb]=useLS("gmat_logbook",[]);
  const [usage,su]=useLS("gmat_usage",{});
  const isWk=[0,6].includes(new Date().getDay());
  const todayK=new Date().toISOString().slice(0,10);
  useEffect(()=>{ su(u=>({...u,[todayK]:true})); },[]);

  const isWkForNav=[0,6].includes(new Date().getDay());
  const NAV=[
    {id:"home",icon:"🏠",label:"Home"},
    {id:"flashcards",icon:"📇",label:"Flashcards"},
    {id:"mocktest",icon:"📝",label:"Mock Test"},
    {id:"stress",icon:"🔥",label:"Stress Training",highlight:isWkForNav},
    {id:"reading",icon:"📖",label:"Reading Hub"},
    {id:"analytics",icon:"📊",label:"Analytics"},
    {id:"vocab",icon:"🔤",label:"Vocab Betting"},
    {id:"add",icon:"➕",label:"Add Question"},
    {id:"mistakes",icon:"🎯",label:"Mistakes"},
    {id:"stopwatch",icon:"⏲",label:"Stopwatch"},
  ];

  const pages={
    home:<HomePage setPage={sp} usageData={usage} logbook={logbook} questions={questions}/>,
    flashcards:<FlashcardsPage questions={questions} setQuestions={sq} logbook={logbook} setLogbook={slb}/>,
    mocktest:<MockTestPage questions={questions} setQuestions={sq} logbook={logbook} setLogbook={slb}/>,
    stress:<StressDemoPage/>,
    reading:<ReadingPage/>,
    analytics:<AnalyticsPage questions={questions} logbook={logbook}/>,
    vocab:<VocabPage/>,
    add:<AddPage questions={questions} setQuestions={sq}/>,
    mistakes:<MistakePage/>,
    stopwatch:<StopwatchPage/>,
  };

  const cur=NAV.find(n=>n.id===page)||NAV[0];

  return <div style={{fontFamily:"'Poppins','Segoe UI',sans-serif",background:"#f4f6f8",minHeight:"100vh",display:"flex",flexDirection:"column"}}>
    {/* HEADER */}
    <div style={{background:"#fff",borderBottom:`1px solid ${BD}`,padding:"0 18px",height:54,display:"flex",alignItems:"center",gap:13,position:"sticky",top:0,zIndex:200,boxShadow:"0 1px 6px rgba(0,0,0,0.06)"}}>
      <button onClick={()=>ss(s=>!s)} style={{background:"none",border:"none",cursor:"pointer",fontSize:20,color:MU,padding:3}}>☰</button>
      <div style={{fontWeight:900,fontSize:19,color:P,letterSpacing:"-0.5px"}}>GMAT 805 Hub</div>
      <div style={{flex:1,textAlign:"center",fontWeight:700,color:TX,fontSize:14}}>{cur.label}</div>
      {isWk&&<div style={{background:"#e74c3c",color:"#fff",padding:"3px 11px",borderRadius:14,fontSize:11,fontWeight:800}}>🔥 STRESS WEEKEND</div>}
      <button onClick={()=>sp("add")} style={{background:P,color:"#fff",border:"none",borderRadius:18,padding:"7px 15px",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>+ Quick Add</button>
    </div>

    <div style={{display:"flex",flex:1}}>
      {/* SIDEBAR */}
      {sidebar&&<div style={{width:185,background:"#fff",borderRight:`1px solid ${BD}`,padding:"9px 0",flexShrink:0,position:"sticky",top:54,height:"calc(100vh - 54px)",overflowY:"auto"}}>
        {NAV.map(item=><button key={item.id} onClick={()=>sp(item.id)}
          style={{width:"100%",textAlign:"left",padding:"8px 15px",border:"none",background:page===item.id?LB:item.highlight?"#fdecea20":"transparent",color:page===item.id?P:item.highlight?"#e74c3c":MU,fontWeight:page===item.id||item.highlight?700:400,fontSize:13,cursor:"pointer",fontFamily:"inherit",borderLeft:page===item.id?`3px solid ${P}`:item.highlight?"3px solid #e74c3c":"3px solid transparent",transition:"all 0.15s",display:"flex",alignItems:"center",gap:9}}>
          <span>{item.icon}</span>{item.label}{item.highlight&&<span style={{fontSize:9,background:"#e74c3c",color:"#fff",padding:"1px 5px",borderRadius:6,marginLeft:"auto",fontWeight:800}}>TODAY</span>}
        </button>)}
        <div style={{padding:"11px 15px 4px",fontSize:9,color:MU,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Resources</div>
        {[{l:"GMAC Official",u:"https://www.mba.com"},{l:"GMAT Ninja YT",u:"https://youtube.com/@GMATNinja"},{l:"Gregmat YT",u:"https://youtube.com/@gregmat"},{l:"Intelligence² Debates",u:"https://intelligencesquaredus.org"}].map(r=><a key={r.l} href={r.u} target="_blank" rel="noopener noreferrer"
          style={{display:"block",padding:"5px 15px",color:MU,fontSize:11,textDecoration:"none"}}>🔗 {r.l}</a>)}
      </div>}

      {/* CONTENT */}
      <div style={{flex:1,padding:"20px 24px",maxWidth:960,overflowY:"auto"}}>
        {isWk&&page==="home"&&<div style={{background:"#fdecea",border:"1px solid #e74c3c",borderRadius:10,padding:"9px 14px",marginBottom:14,display:"flex",alignItems:"center",gap:11,fontSize:12}}>
          <span>🔥</span><div style={{color:"#b71c1c",fontWeight:700}}>Weekend stress training! 1:15 timer, background noise, full arena mode.</div>
          <Btn onClick={()=>sp("mocktest")} small style={{background:"#e74c3c",color:"#fff",marginLeft:"auto"}}>Go →</Btn>
        </div>}
        {pages[page]||pages.home}
      </div>
    </div>
  </div>;
}
