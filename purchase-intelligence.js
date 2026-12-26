/* TallyTote Purchase Intelligence
 * A compact supervised slot model + deterministic commerce parser.
 * Runs entirely in the browser. The only network asset is the same-origin static
 * purchase-model.json file; no inference API, hosted LLM, key, or account is used.
 */
(() => {
  'use strict';

  const MODEL_URL = './purchase-model.json';
  const NUMBER_WORDS = Object.freeze({
    zero:'0', oh:'0', one:'1', two:'2', three:'3', four:'4', five:'5', six:'6', seven:'7', eight:'8', nine:'9', ten:'10',
    eleven:'11', twelve:'12', thirteen:'13', fourteen:'14', fifteen:'15', sixteen:'16', seventeen:'17', eighteen:'18', nineteen:'19',
    twenty:'20', thirty:'30', forty:'40', fifty:'50', sixty:'60', seventy:'70', eighty:'80', ninety:'90',
  });
  const FILLERS = new Set(['i','we','you','me','bought','buy','buying','buyed','purchase','purchased','got','get','picked','grabbed','added','add','need','please','just','then','also','the','a','an','of','both','all','together','qty','quantity','units','unit']);
  const PRICE_WORDS = new Set(['for','at','cost','costs','costing','paid','total','each','per','rupee','rupees','rs','rs.','inr','bucks','price','amount','bill','rate']);
  const UNIT_MAP = Object.freeze({
    kg:'kg',kgs:'kg',kilo:'kg',kilos:'kg',kilogram:'kg',kilograms:'kg',
    g:'g',gm:'g',gms:'g',gram:'g',grams:'g',
    l:'litres',ltr:'litres',ltrs:'litres',litre:'litres',litres:'litres',liter:'litres',liters:'litres',
    ml:'ml',mls:'ml',millilitre:'ml',millilitres:'ml',milliliter:'ml',milliliters:'ml',
    packet:'packets',packets:'packets',pkt:'packets',pkts:'packets',pckt:'packets',pckts:'packets',packt:'packets',packts:'packets',pcket:'packets',pckets:'packets',pack:'packs',packs:'packs',
    bottle:'bottles',bottles:'bottles',box:'boxes',boxes:'boxes',carton:'cartons',cartons:'cartons',
    bag:'bags',bags:'bags',jar:'jars',jars:'jars',tin:'tins',tins:'tins',can:'tins',cans:'tins',
    sachet:'sachets',sachets:'sachets',pouch:'pouches',pouches:'pouches',tray:'trays',trays:'trays',
    cup:'cups',cups:'cups',roll:'rolls',rolls:'rolls',bundle:'bundles',bundles:'bundles',set:'sets',sets:'sets',
    lb:'lb',lbs:'lb',pound:'lb',pounds:'lb',oz:'oz',ounce:'oz',ounces:'oz',gallon:'gallons',gallons:'gallons',quart:'quarts',quarts:'quarts',
    piece:'items',pieces:'items',peice:'items',peices:'items',pice:'items',pices:'items',pc:'items',pcs:'items',item:'items',items:'items',dozen:'dozen',dozens:'dozen',
    egg:'eggs',eggs:'eggs',loaf:'loaves',loaves:'loaves',bar:'bars',bars:'bars',tube:'tubes',tubes:'tubes',pair:'pairs',pairs:'pairs',bunch:'bunches',bunches:'bunches',stick:'sticks',sticks:'sticks',head:'heads',heads:'heads'
  });
  const PACK_UNITS = new Set(['packets','packs','bottles','boxes','cartons','bags','jars','tins','sachets','pouches','trays','cups','rolls','bundles','sets','loaves','bars','tubes','pairs','bunches','sticks','heads']);
  const COUNT_UNITS = new Set(Object.values(UNIT_MAP));
  const UNIT_FEATURES = new Set(Object.keys(UNIT_MAP));
  const TYPO_MAP = Object.freeze({
    choclate:'chocolate',choclatee:'chocolate',biskit:'biscuit',biscut:'biscuit',biscuits:'biscuits',shampo:'shampoo',
    peenuts:'peanuts',penuts:'peanuts',tomoto:'tomato',tomatoo:'tomato',tomatos:'tomatoes',potatos:'potatoes',
    onoin:'onion',onionn:'onion',layss:'lays',kurkuree:'kurkure',maggiie:'maggi',magie:'maggi',
    toothpast:'toothpaste',toothpste:'toothpaste',detergant:'detergent',detergentt:'detergent',suger:'sugar',
    bred:'bread',braed:'bread',bannana:'banana',bananna:'banana',aple:'apple',appel:'apple',appple:'apple',
    choclate:'chocolate',choclatee:'chocolate',biskit:'biscuit',biscut:'biscuit',bisquit:'biscuit',
    milkk:'milk',milc:'milk',cofee:'coffee',coffe:'coffee',shampo:'shampoo',shampu:'shampoo',
    tommato:'tomato',poteto:'potato',potatto:'potato',onoin:'onion',onoinn:'onion',cabbagee:'cabbage',
    brocoli:'broccoli',brocolli:'broccoli',cauliflour:'cauliflower',spinich:'spinach',corriander:'coriander',
    suger:'sugar',sugerfree:'sugar free',cofee:'coffee',cofee:'coffee',bannana:'banana',orenge:'orange',
    appple:'apple',mangoes:'mango',tomatto:'tomato',potatos:'potatoes',carrit:'carrot',
    biscut:'biscuit',bisquits:'biscuits',biscits:'biscuits',choclate:'chocolate',choclatee:'chocolate',
    detergant:'detergent',detegent:'detergent',toothpste:'toothpaste',toothpast:'toothpaste',
    shampo:'shampoo',shampu:'shampoo',conditionr:'conditioner',yoghurt:'yogurt',curdd:'curd',
    coffe:'coffee',cofee:'coffee',ketchp:'ketchup',mayonese:'mayonnaise',mayonaise:'mayonnaise',
    almods:'almonds',almnds:'almonds',cashewes:'cashews',peenuts:'peanuts',penuts:'peanuts',
    potatos:'potatoes',tomatos:'tomatoes',bananna:'banana',appels:'apples',ornges:'oranges',
    minral:'mineral',biskit:'biscuit',bred:'bread',braed:'bread',buter:'butter',cheeze:'cheese',
    paneer:'paneer',atta:'atta',poha:'poha',dal:'dal',rajma:'rajma',channa:'chana',chickpea:'chickpea',
    yogut:'yoghurt',yogurt:'yoghurt',cucmber:'cucumber',cucumer:'cucumber',carot:'carrot',carrott:'carrot',
    almnds:'almonds',almods:'almonds',cashwes:'cashews',cashewes:'cashews',buter:'butter',cheeze:'cheese',
    tomatokechup:'tomato ketchup',minralwater:'mineral water',
  });
  const PRODUCT_WORDS = new Set((
    'milk toned whole skimmed fresh curd yoghurt yogurt cheese butter ghee paneer bread brown white bun buns pav egg eggs banana apple apples potato potatoes onion tomato tomatoes cucumber carrot spinach coriander lettuce capsicum cauliflower cabbage rice basmati poha flour atta maida semolina oats cornflakes pasta noodles sugar salt jaggery tea coffee cocoa turmeric chilli cumin mustard pepper cinnamon cardamom oil sunflower olive coconut peanut vinegar ketchup sauce mayonnaise peanuts almonds cashews walnuts raisins pistachios dates chips nachos popcorn biscuits cookies chocolate lays kurkure pringles namkeen mixture sev bhujia maggi bisleri coke pepsi sprite fanta juice water soap handwash shampoo conditioner toothpaste toothbrush moisturiser sunscreen deodorant tissues detergent washing fabric dishwash cleaner toilet garbage foil clingwrap notebook pen pencil eraser marker highlighter batteries bulb charger cable earphones petrol diesel broom mop bucket dog cat food soil pot potting charger amul britannia parle goodday oreo tata fortune aashirvaad saffola mother dairy real tropicana kitkat dairy'.split(' ')
  ));
  const EXTENDED_PRODUCT_WORDS = new Set((
    'avocado guava papaya mango orange lemon lime grapes watermelon muskmelon pineapple pomegranate strawberry blueberry blackberry kiwi pear peach plum coconut jackfruit lychee litchi chikoo sapota dates fig dragonfruit sweetcorn corn peas beans rajma chana chickpea lentil moong masoor toor urad dal besan gramflour barley quinoa millet ragi jowar bajra buckwheat vermicelli vermicelli sevai sabudana tapioca makhana foxnut makki cornmeal dalia bulgur couscous flourish?'
    +'turmeric ginger garlic curry leaves mint basil parsley dill fenugreek methi kasuri coriander cilantro curry powder garam masala paprika oregano thyme rosemary bayleaf clove cloves nutmeg saffron asafoetida hing ajwain carom fennel saunf sesame til flax chia sunflower seeds pumpkin seeds melon seeds'
    +'paneer tofu tempeh cream sourcream buttermilk lassi kefir mozzarella cheddar parmesan feta ricotta condensed evaporated skimmed whey milkpowder creamcheese margarine mayonnaise mustard relish chutney pickle jam marmalade honey syrup maple syrup spread peanutbutter tahini'
    +'spaghetti macaroni penne fusilli lasagna ramen vermicelli macaroni spaghetti noodle noodles ravioli cereal muesli granola cornmeal flour breading breadcrumbs yeast bakingpowder bakingsoda cocoa chocolatechips custard gelatine gelatin jelly pudding icecream popsicle sorbet'
    +'soda tonic lemonade squash cordial coffee beans tea leaves teabag teabags espresso cappuccino latte kombucha vinegar balsamic soy tamari fishsauce hot sauce ketchup mustard sauce dressing mayonnaise'
    +'chicken mutton lamb beef pork fish prawn shrimp crab salmon tuna rohu katla pomfret hilsa sardine sausage salami ham bacon mince keema turkey duck meatball nuggets fillet'
    +'detergent soap bleach disinfectant sanitizer sanitiser wipes scrubber sponge scourer mop broom duster bucket squeegee polish conditioner deodorant perfume lotion cream serum toner cleanser moisturizer moisturiser razor shavingfoam toothpaste toothbrush floss mouthwash cottonswab tissue toiletpaper'
    +'notepad notebook diary journal stapler staple glue tape scissors ruler calculator marker highlighter pencil eraser crayon battery batteries adapter charger cable earbuds headphone speaker mouse keyboard monitor printer ink cartridge'
    +'amul mother britannia parleg lays kurkure maggi tata fortune saffola aashirvaad patanjali nestle nescafe cadbury hersheys ferrero kinder toblerone snickers mars bounty twix milkybar frooti maaza slice thumbs up thumsup limca appy bisleri kinley aquafina aquadew redbull sting monster paperboat'
  ).split(/\s+/).filter(Boolean));
  const PRODUCT_PHRASE_ALIASES = Object.freeze({
    'dairy milk':'dairy milk','milk chocolate':'milk chocolate','whole milk':'whole milk','toned milk':'toned milk',
    'full cream milk':'full cream milk','skimmed milk':'skimmed milk','mother dairy milk':'mother dairy milk',
    'amul milk':'amul milk','mineral water':'mineral water','tomato ketchup':'tomato ketchup','washing powder':'washing powder',
    'dish wash liquid':'dishwash liquid','dish washing liquid':'dishwash liquid','dishwashing liquid':'dishwash liquid','good day biscuits':'good day biscuits',
    'mother dairy':'mother dairy milk','amul toned milk':'amul milk','full cream':'full cream milk','mineralwater':'mineral water',
    'cooking oil':'cooking oil','refined oil':'cooking oil','groundnut oil':'peanut oil','mustard oil':'mustard oil',
    'aashirvad atta':'aashirvaad atta','ashirvaad atta':'aashirvaad atta','parle g':'parle g','7up':'7 up',
    'thums up':'thumbs up','thumsup':'thumbs up','coca cola':'coca cola','coke':'coke',
    'parle g':'parle g','parle g biscuits':'parle g biscuits','kit kat':'kit kat','5 star':'5 star','7 up':'7 up'
  });
  const MODEL_TOKEN_RE = /₹|rs\.?|inr|@|×|(?<!\w)x(?=\s*\d)|\d+(?:\.\d+)?|[\p{L}]+(?:['’][\p{L}]+)?|[.,;:+-]/giu;
  const modelState = { model:null, ready:false, failed:false, promise:null, metadata:null, productAliases:Object.create(null) };
  function canonical(token) {
    const t = String(token ?? '').toLowerCase().replace(/’/g, "'");
    return NUMBER_WORDS[t] || t;
  }
  function isNumericToken(token) { return /^\d+(?:\.\d+)?$/.test(canonical(token)); }
  function tokenize(text) {
    const tokens=[]; let match;
    MODEL_TOKEN_RE.lastIndex=0;
    while ((match=MODEL_TOKEN_RE.exec(String(text)))) {
      tokens.push({ value:match[0].toLowerCase().replace(/’/g,"'"), start:match.index, end:match.index+match[0].length });
    }
    return tokens;
  }
  function featureVector(tokens, index) {
    const cur=canonical(tokens[index].value);
    const prev=Array.from({length:4},(_,k)=>index-k-1>=0?canonical(tokens[index-k-1].value):'<BOS>');
    const next=Array.from({length:4},(_,k)=>index+k+1<tokens.length?canonical(tokens[index+k+1].value):'<EOS>');
    const [p1,p2,p3,p4]=prev, [n1,n2,n3,n4]=next;
    const prevRate=new Set(['each','per','apiece','unit','rate','priced','pricing']);
    const totalBefore=new Set(['total','amount','bill','checkout','paid','spent','altogether','grand','charged','receipt']);
    const totalAfter=new Set(['total','amount','bill','rupee','rupees','bucks','altogether','overall','in','all']);
    const currency=new Set(['₹','rs','rs.','inr','rupees','rupee','bucks']);
    const f={
      bias:1, ['cur='+cur]:1, ['prev1='+p1]:1, ['next1='+n1]:1, ['prev2='+p2]:1, ['next2='+n2]:1,
      ['prev3='+p3]:1, ['next3='+n3]:1, ['prev4='+p4]:1, ['next4='+n4]:1,
      ['prev2_1='+p2+'|'+p1]:1, ['next1_2='+n1+'|'+n2]:1,
      ['prev1_cur='+p1+'|'+cur]:1, ['cur_next1='+cur+'|'+n1]:1,
      ['is_first='+String(index===0)]:1, ['is_last='+String(index===tokens.length-1)]:1,
      ['has_x_before='+String(p1==='x'||p1==='×')]:1,
      ['has_currency_before='+String(prev.slice(0,3).some(x=>currency.has(x)))]:1,
      ['next_each='+String(['each','apiece','piece'].includes(n1)||n2==='each')]:1,
      ['next_per='+String(n1==='per'||n2==='per')]:1,
      ['prev_rate_context='+String(prev.slice(0,4).some(x=>prevRate.has(x)))]:1,
      ['prev_unit_price_cue='+String(prev.some((x,i)=>i<3&&((x==='price'&&prev[i+1]==='unit')||(x==='unit'&&prev[i+1]==='price'))))]:1,
      ['prev_each_priced_cue='+String(prev.includes('each')&&(prev.includes('priced')||prev.includes('pricing')))]:1,
      ['prev_per_unit_cue='+String(prev.includes('per')&&(prev.includes('unit')||prev.some(x=>UNIT_FEATURES.has(x))))]:1,
      ['next_each_cue='+String(next.includes('each')||next.includes('apiece'))]:1,
      ['pack_size_marker_before='+String(prev.slice(0,3).some(x=>['size','net','weight','packsize'].includes(x)))]:1,
      ['next_rate_context='+String(next.some(x=>prevRate.has(x)))]:1,
      ['prev_total_context='+String(prev.some(x=>totalBefore.has(x)))]:1,
      ['next_total_context='+String(next.some(x=>totalAfter.has(x)))]:1,
      ['prev_qty_word='+String(prev.slice(0,3).some(x=>UNIT_FEATURES.has(x)))]:1,
      ['next_qty_word='+String(next.some(x=>UNIT_FEATURES.has(x)))]:1,
      ['price_marker_before='+String(prev.slice(0,3).some(x=>PRICE_WORDS.has(x)&&!['price','cost','costs','costing'].includes(x)))]:1,
      ['per_slash_unit_after='+String((next.slice(0,3).includes('per')&&next.some(x=>UNIT_FEATURES.has(x))) || (tokens.slice(index+1,index+4).some(t=>t.value==='/')&&next.some(x=>UNIT_FEATURES.has(x))))]:1,
      ['is_after_number='+String(index>0&&isNumericToken(tokens[index-1].value))]:1,
      ['before_number='+String(index+1<tokens.length&&isNumericToken(tokens[index+1].value))]:1,
      ['near_currency='+String([...prev,...next].some(x=>currency.has(x)))]:1,
      ['before_product_start='+String(index<=2)]:1
    };
    for(const size of [2,3]) if(cur.length>=size){f['pre'+size+'='+cur.slice(0,size)]=1;f['suf'+size+'='+cur.slice(-size)]=1;}
    if(/^\d+(?:\.\d+)?$/.test(cur)){
      const v=Number(cur);f.numeric=1;f['num_bucket='+(v<=5?'small':v<=20?'medium':v<=100?'large':'xlarge')]=1;f['decimal='+String(cur.includes('.'))]=1;
    }
    return f;
  }
  function softmax(scores) {
    const max=Math.max(...scores); const exps=scores.map(x=>Math.exp(x-max)); const sum=exps.reduce((a,b)=>a+b,0)||1;
    return exps.map(x=>x/sum);
  }
  function predictRole(tokens,index) {
    const fallback={ role:'OTHER', confidence:0.34, probabilities:{OTHER:0.34,QTY:0.22,RATE:0.22,TOTAL:0.22} };
    const model=modelState.model;
    if (!model) return fallback;
    const fv=featureVector(tokens,index), vocab=model.vocabulary, scale=model.scale||100;
    const scores=model.classes.map((_,ci)=>{
      let score=model.bias[ci]/scale;
      for (const key of Object.keys(fv)) {
        const vi=vocab[key]; if (vi!==undefined) score += model.weights[ci][vi]/scale;
      }
      return score;
    });
    const probs=softmax(scores); let best=0;
    for(let i=1;i<probs.length;i++) if(probs[i]>probs[best]) best=i;
    const probabilities={}; model.classes.forEach((c,i)=>probabilities[c]=probs[i]);
    return {role:model.classes[best],confidence:probs[best],probabilities};
  }
  function loadModel() {
    if (modelState.promise) return modelState.promise;
    modelState.promise=fetch(MODEL_URL,{cache:'force-cache'})
      .then(response=>{ if(!response.ok) throw new Error('Purchase model could not be loaded'); return response.json(); })
      .then(model=>{
        if(!model || !Array.isArray(model.classes) || !model.vocabulary || !Array.isArray(model.weights)) throw new Error('Purchase model file is invalid');
        if(model.weights.length!==model.classes.length || model.weights.some(row=>!Array.isArray(row))) throw new Error('Purchase model weights are invalid');
        modelState.model=model;
        if(Array.isArray(model.product_lexicon)){for(const term of model.product_lexicon){for(const word of String(term).toLowerCase().split(/\s+/)){if(word.length>=3)PRODUCT_WORDS.add(word);}}}
        if(model.product_aliases&&typeof model.product_aliases==='object')Object.assign(modelState.productAliases,model.product_aliases);
        modelState.ready=true; modelState.metadata=model.metadata||null; return true;
      })
      .catch(error=>{ modelState.failed=true; console.warn('TallyTote is using its built-in parser fallback:',error); return false; });
    return modelState.promise;
  }
  const SMALL_NUMBERS = Object.freeze({zero:0,oh:0,half:0.5,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19});
  const TENS_NUMBERS = Object.freeze({twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90});
  const NUMBER_WORD_PATTERN = /\b(?:zero|oh|half|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|point|dot)\b(?:[\s-]+\b(?:zero|oh|half|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|and|point|dot)\b)*/gi;
  function wordsToNumber(words) {
    let total=0,current=0,decimal=false,decimalDigits='';
    for(const word of words){
      if(word==='and') continue;
      if(word==='point'||word==='dot'){decimal=true;continue;}
      if(decimal){const digit=SMALL_NUMBERS[word];if(digit===undefined||digit>9)return null;decimalDigits+=String(digit);continue;}
      if(SMALL_NUMBERS[word]!==undefined) current+=SMALL_NUMBERS[word];
      else if(TENS_NUMBERS[word]!==undefined) current+=TENS_NUMBERS[word];
      else if(word==='hundred') current=Math.max(1,current)*100;
      else if(word==='thousand'){total+=Math.max(1,current)*1000;current=0;}
      else return null;
    }
    const value=total+current;
    return decimal?Number(`${value}.${decimalDigits||'0'}`):value;
  }
  function normalizeEnglishNumbers(text) {
    return String(text).replace(NUMBER_WORD_PATTERN, phrase=>{
      const words=phrase.toLowerCase().trim().split(/[\s-]+/).filter(Boolean);
      const value=wordsToNumber(words);
      return value===null||!Number.isFinite(value)?phrase:String(value);
    });
  }
  function normalizeInput(text) {
    let s=normalizeEnglishNumbers(String(text||''));
    const measuredUnit='(?:kgs?|kilos?|kilograms?|grams?|gms?|g|litres?|liters?|ltrs?|ltr|mls?|millilitres?|milliliters?|ml|lbs?|pounds?|oz|ounces?|packets?|packs?|bottles?|pieces?|items?|dozen)';
    // Convert common fractional measures before slash-rate normalization.
    s=s.replace(new RegExp('\\b(\\d+)\\s+(?:and\\s+)?(?:a\\s+)?(\\d+)\\s*\\/\\s*(\\d+)\\s*(?='+measuredUnit+'\\b)','gi'),(m,w,n,d)=>Number(d) ? String(Number(w)+Number(n)/Number(d)) : m);
    s=s.replace(new RegExp('\\b(\\d+)\\s+(?:and\\s+)?(?:a\\s+)?0\\.5\\s*(?='+measuredUnit+'\\b)','gi'),(_,whole)=>String(Number(whole)+0.5));
    s=s.replace(new RegExp('\\b(\\d+(?:\\.\\d+)?)\\s*\\/\\s*(\\d+(?:\\.\\d+)?)\\s*(?='+measuredUnit+'\\b)','gi'),(m,n,d)=>Number(d) ? String(Number(n)/Number(d)) : m);
    s=s.replace(/(\d)\s*[x×]\s*(?=\d)/gi,'$1 x ');
    s=s.replace(/(\d+(?:\.\d+)?)\s*\/\s*(kgs?|kilograms?|grams?|gms?|g|litres?|liters?|ltrs?|ltr|mls?|ml|lbs?|pounds?|oz|ounces?|packets?|packs?|bottles?|pieces?|items?|dozen)\b/gi,'$1 per $2');
    s=s.replace(/\b(?:a|an)\s+(?=(?:kg|kgs|kilograms?|grams?|gms?|g|litres?|liters?|ltrs?|ltr|ml|millilitres?|milliliters?|packets?|pkts?|packs?|bottles?|boxes?|cartons?|pieces?|pcs?|items?|dozen)\b)/gi,'1 ');
    s=s.replace(/(\d)(kgs?|kilograms?|gms?|grams?|kg|g|litres?|liters?|ltrs?|ltr|mls?|millilitres?|milliliters?|packets?|pkts?|packs?|bottles?|boxes?|cartons?|pieces?|pcs?|items?|dozen|lbs?|pounds?|oz|ounces?)\b/gi,'$1 $2');
    s=s.replace(/(\d)(each|rupees?|rs\.?|inr|bucks)\b/gi,'$1 $2');
    s=s.replace(/\b(?:rupees?|rs\.?|inr)\s*(?=\d)/gi,'₹');
    s=s.replace(/\b(?:per\s+item|per\s+piece|a\s+piece|per\s+pack)\b/gi,m=>m.toLowerCase());
    s=s.replace(/\s+/g,' ').trim();
    return s;
  }
  function splitIntoClauses(input) {
    const rough=String(input).replace(/[\r\n]+/g,',').split(/[;,]+/).map(x=>x.trim()).filter(Boolean);
    const merged=[];
    for(const segment of rough){
      const priceContinuation=/^(?:(?:for|at|cost|costs|costing|paid|total)\s+)?(?:₹|rs\.?\s*|inr\s*)?\d+(?:\.\d{1,2})?\s*(?:rupees?|each|per\b|per item|per piece|per pack|apiece)\b/i.test(segment) || /^(?:(?:for|at|cost|costs|costing|paid|total)\s+)?(?:₹|rs\.?\s*|inr\s*)\d+(?:\.\d{1,2})?\s*$/i.test(segment);
      const quantityFragment=/^(?:x\s*)?\d+(?:\.\d+)?\s*(?:packets?|pkts?|packs?|bottles?|boxes?|cartons?|bags?|pieces?|pcs?|items?|kg|kgs?|g|grams?|litres?|liters?|ml|dozen)\b/i.test(segment);
      if(priceContinuation&&merged.length){merged[merged.length-1]+=' '+segment;}
      else if(quantityFragment&&merged.length&&!/(?:₹|rs\.?\s*|inr\s*)?\d+(?:\.\d+)?/.test(merged[merged.length-1])){merged[merged.length-1]+=' '+segment;}
      else merged.push(segment);
    }
    const out=[];
    for(const segment of merged){
      const words=segment.split(/\s+/); let start=0;
      for(let i=0;i<words.length;i++){
        if(words[i].toLowerCase()!=='and') continue;
        const left=words.slice(start,i).join(' '), right=words.slice(i+1).join(' ');
        if(!right) continue;
        const rightStartsQty=/^(?:x\s*)?\d+(?:\.\d+)?\b/i.test(right) || /^(?:one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(right);
        const leftNums=(left.match(/(?:₹\s*)?\d+(?:\.\d+)?/g)||[]).length;
        const rightNums=(right.match(/(?:₹\s*)?\d+(?:\.\d+)?/g)||[]).length;
        const leftHasProduct=/[\p{L}]/u.test(left.replace(/\b(?:for|at|cost|paid|total|each|per)\b/gi,''));
        const rightHasProduct=/[\p{L}]/u.test(right.replace(/\b(?:for|at|cost|paid|total|each|per)\b/gi,''));
        const looksLikeNextItem=rightStartsQty || (leftNums>=2 && rightNums>=1) || (leftNums>=1 && rightNums>=2) || (leftNums>=1 && rightNums>=1 && leftHasProduct && rightHasProduct);
        if(looksLikeNextItem){
          const piece=words.slice(start,i).join(' ').trim(); if(piece) out.push(piece);
          start=i+1;
        }
      }
      const rest=words.slice(start).join(' ').trim(); if(rest) out.push(rest);
    }
    return out;
  }
  function isKnownProductToken(value) {
    const word=canonical(value);
    if(!word || word.length<2) return false;
    if(PRODUCT_WORDS.has(word)||EXTENDED_PRODUCT_WORDS.has(word)||TYPO_MAP[word]||modelState.productAliases[word]) return true;
    if(word.endsWith('ies')) { const singular=word.slice(0,-3)+'y'; if(PRODUCT_WORDS.has(singular)||EXTENDED_PRODUCT_WORDS.has(singular)) return true; }
    if(word.endsWith('es') && (PRODUCT_WORDS.has(word.slice(0,-2))||EXTENDED_PRODUCT_WORDS.has(word.slice(0,-2)))) return true;
    if(word.endsWith('s') && (PRODUCT_WORDS.has(word.slice(0,-1))||EXTENDED_PRODUCT_WORDS.has(word.slice(0,-1)))) return true;
    return Object.keys(PRODUCT_PHRASE_ALIASES).some(alias=>alias.split(' ')[0]===word);
  }
  function isLikelyProductToken(value) {
    const word=canonical(value);
    if(isKnownProductToken(word)) return true;
    if(!/[\p{L}]/u.test(word) || word.length<3 || isUnit(word)) return false;
    if(FILLERS.has(word)||PRICE_WORDS.has(word)||['and','or','on','in','to','from','with','without','more','less','each','both','all','total','altogether','than'].includes(word)) return false;
    return true;
  }
  // Split adjacent item phrases even when the shopper omits punctuation or "and":
  // "4 apples 2 bananas 50 each" -> "4 apples" + "2 bananas 50 each".
  // Numeric pack-size and rate fragments are intentionally excluded.
  function splitAdjacentProductClauses(input) {
    return splitIntoClauses(input).flatMap(segment=>{
      const tokens=tokenize(segment);
      const cuts=[];
      for(let i=1;i<tokens.length;i++){
        if(!isNumericToken(tokens[i].value)) continue;
        const previous=canonical(tokens[i-1].value);
        if(['x','×','of','per','each','@','₹','rs','rs.','inr','for','/'].includes(previous)) continue;
        let productIndex=i+1;
        if(isUnit(tokens[productIndex]?.value)) productIndex++;
        if(productIndex>=tokens.length || !isLikelyProductToken(tokens[productIndex].value)) continue;
        const hasProductBefore=tokens.slice(0,i).some(t=>isLikelyProductToken(t.value));
        if(!hasProductBefore) continue;
        // A currency marker before this number means it is a price, not a new item.
        if(['₹','rs','rs.','inr'].includes(previous)) continue;
        cuts.push(tokens[i].start);
      }
      if(!cuts.length) return [segment];
      const pieces=[]; let start=0;
      for(const cut of cuts){
        const part=segment.slice(start,cut).trim(); if(part) pieces.push(part);
        start=cut;
      }
      const tail=segment.slice(start).trim(); if(tail) pieces.push(tail);
      return pieces;
    });
  }
  function normalizeUnit(token) { return UNIT_MAP[String(token||'').toLowerCase()] || 'items'; }
  function isUnit(token) { return Object.prototype.hasOwnProperty.call(UNIT_MAP,String(token||'').toLowerCase()); }
  function parseCandidateRoles(tokens) {
    const candidates=[];
    tokens.forEach((token,index)=>{
      if(!isNumericToken(token.value)) return;
      const pred=predictRole(tokens,index);
      let role=pred.role, confidence=pred.confidence;
      const p1=index?tokens[index-1].value:'', p2=index>1?tokens[index-2].value:'', n1=index+1<tokens.length?tokens[index+1].value:'', n2=index+2<tokens.length?tokens[index+2].value:'';
      const prev=canonical(p1), next=canonical(n1), next2=canonical(n2);
      const prevWords=tokens.slice(Math.max(0,index-5),index).map(t=>canonical(t.value));
      const nextWords=tokens.slice(index+1,index+5).map(t=>canonical(t.value));
      const rateCue=prevWords.slice(0,3).some(w=>['each','per','apiece','rate','priced','pricing'].includes(w))||nextWords.slice(0,2).some(w=>['each','per','apiece'].includes(w))||(prevWords.includes('unit')&&prevWords.includes('price'))||(prevWords.includes('each')&&prevWords.includes('priced'));
      const totalCue=prevWords.some(w=>['total','amount','bill','checkout','paid','spent','altogether','grand','receipt'].includes(w));
      if(rateCue&&!totalCue){role='RATE';confidence=Math.max(confidence,.965);}
      else if(totalCue&&!rateCue){role='TOTAL';confidence=Math.max(confidence,.965);}
      if(p1==='x'||p1==='×'){role='QTY';confidence=.995;}
      else if(p1==='@'){role='RATE';confidence=.97;}
      else if(['each','per','apiece'].includes(next)||next2==='each'||(tokens.slice(index+1,index+4).some(t=>t.value==='/')&&isUnit(tokens[index+3]?.value))) {role='RATE';confidence=Math.max(confidence,.985);}
      else if(['rupee','rupees','bucks'].includes(next)){role=(next2==='each'||next2==='per')?'RATE':'TOTAL';confidence=Math.max(confidence,.97);}
      else if(isUnit(next)&&!['₹','rs','rs.','inr','for','at','cost','costs','costing','paid','total','@'].includes(prev)){role='QTY';confidence=Math.max(confidence,.98);}
      else if(['₹','rs','rs.','inr'].includes(p1)||['₹','rs','rs.','inr'].includes(p2)) {
        role=(next==='each'||next==='per'||next2==='each'||next2==='per')?'RATE':'TOTAL'; confidence=Math.max(confidence,.97);
      } else if(['for','at','cost','costs','costing','paid','total'].includes(prev)) {
        role=(next==='each'||next==='per'||next2==='each'||next2==='per')?'RATE':'TOTAL'; confidence=Math.max(confidence,.96);
      } else if(isUnit(n1) && (index===0 || p1==='of' || p1==='x' || p1==='×')) {role='QTY';confidence=Math.max(confidence,.94);}
      candidates.push({index,value:Number(canonical(token.value)),role,confidence,probabilities:pred.probabilities});
    });
    // Compact multiplication notation: "3 x 10 lays" means 3 units at 10 each.
    const numericIndexes=candidates.map(c=>c.index);
    for(let i=1;i<tokens.length-1;i++) if((tokens[i].value==='x'||tokens[i].value==='×')&&isNumericToken(tokens[i-1].value)&&isNumericToken(tokens[i+1].value)) {
      const q=candidates.find(c=>c.index===i-1), r=candidates.find(c=>c.index===i+1);
      if(q){q.role='QTY';q.confidence=.98;} if(r){r.role='RATE';r.confidence=.98;}
    }
    // Numeric product names such as 5 Star and 7 Up are not quantities.
    for(const c of candidates){
      const next=canonical(tokens[c.index+1]?.value||''), next2=canonical(tokens[c.index+2]?.value||'');
      if((c.value===5&&next==='star')||(c.value===7&&next==='up')||(c.value===1&&next==='plus')){c.role='OTHER';c.confidence=.995;}
    }
    // Deterministic structure rules override a confident but contextually wrong model guess.
    const active=candidates.filter(c=>c.role!=='OTHER').sort((a,b)=>a.index-b.index);
    if(active.length>=2){
      const first=active[0], last=active[active.length-1];
      const firstPrefix=tokens.slice(0,first.index).map(t=>t.value.toLowerCase());
      const firstHasPriceMarker=firstPrefix.some(x=>['₹','rs','rs.','inr','for','at','cost','costs','costing','paid','total','amount','bill','@'].includes(x));
      const unitAhead=[1,2,3].find(offset=>isUnit(tokens[first.index+offset]?.value));
      const productBefore=firstPrefix.some(x=>/[\p{L}]/u.test(x)&&!['i','we','got','bought','buyed','for','at','cost','paid','total','add','please'].includes(x));
      const productBetween=tokens.slice(first.index+1,last.index).some((t,j)=>/[\p{L}]/u.test(t.value)&&!isUnit(t.value)&&!PRICE_WORDS.has(t.value.toLowerCase())&&!['of','the','and','then'].includes(t.value.toLowerCase()));
      if(!firstHasPriceMarker&&(unitAhead||(first.index<=2&&(productBefore||productBetween)))){first.role='QTY';first.confidence=Math.max(first.confidence,.94);}
      const lastNext1=canonical(tokens[last.index+1]?.value||''), lastNext2=canonical(tokens[last.index+2]?.value||'');
      const lastHasUnit=[1,2].some(offset=>isUnit(tokens[last.index+offset]?.value));
      const lastHasExplicitRate=lastNext1==='each'||lastNext1==='per'||lastNext1==='apiece'||lastNext2==='each'||lastNext2==='per'||tokens.slice(Math.max(0,last.index-2),last.index).some(t=>['@','per','each'].includes(t.value.toLowerCase()));
      const lastHasExplicitTotal= tokens.slice(Math.max(0,last.index-4),last.index).some(t=>['₹','rs','rs.','inr','total','amount','bill','checkout','paid','spent','altogether','grand','receipt'].includes(t.value.toLowerCase())) || ['rupee','rupees','bucks'].includes(lastNext1);
      if(!lastHasUnit&&!lastHasExplicitRate){last.role='TOTAL';last.confidence=Math.max(last.confidence,lastHasExplicitTotal?.97:.88);}
      else if(lastHasExplicitRate){last.role='RATE';last.confidence=Math.max(last.confidence,.97);}
    }
    // Strong positional fallback for everyday shorthand: "Milk 3 28".
    // Deterministic no-model fallback still understands positional shorthand.
    if(!modelState.model){
      const usable=candidates.filter(c=>c.role!=='OTHER');
      const eligible=candidates.filter(c=>!((c.value===5&&canonical(tokens[c.index+1]?.value||'')==='star')||(c.value===7&&canonical(tokens[c.index+1]?.value||'')==='up')));
      if(eligible.length>=2){
        const first=eligible[0],last=eligible[eligible.length-1];
        if(first.role==='OTHER'){first.role='QTY';first.confidence=.68;}
        if(last!==first&&last.role==='OTHER'){last.role='TOTAL';last.confidence=.68;}
      } else if(eligible.length===1){
        const c=eligible[0], hasWordBefore=tokens.slice(0,c.index).some(t=>/[\p{L}]/u.test(t.value)), hasWordAfter=tokens.slice(c.index+1).some(t=>/[\p{L}]/u.test(t.value));
        const markedPrice=tokens.slice(0,c.index).some(t=>['₹','rs','rs.','inr','for','at','cost','paid','total','@'].includes(t.value));
        if(!markedPrice&&((c.index<=1&&hasWordAfter)||(hasWordBefore&&c.index===tokens.length-1&&c.value<=5))){c.role='QTY';c.confidence=.68;}
        else if(hasWordBefore&&!markedPrice){c.role='TOTAL';c.confidence=.68;}
      }
    }
    return candidates;
  }
  function getPriceMode(tokens, priceCandidate) {
    if(!priceCandidate) return {mode:null,unit:null};
    const i=priceCandidate.index;
    const around=tokens.slice(Math.max(0,i-2),Math.min(tokens.length,i+4)).map(t=>t.value.toLowerCase());
    const perAt=around.indexOf('per');
    const slashAt=around.indexOf('/');
    if(around.includes('each')||around.includes('apiece')) return {mode:'rate',unit:'each'};
    if(perAt>=0){
      const u=around[perAt+1]; return {mode:'rate',unit:isUnit(u)?normalizeUnit(u):'each'};
    }
    if(slashAt>=0){const u=around[slashAt+1];if(isUnit(u))return {mode:'rate',unit:normalizeUnit(u)};}
    if(around.includes('₹')||around.includes('rs')||around.includes('rs.')||around.includes('inr')||around.some(x=>['for','at','cost','costs','costing','paid','total','price','amount','bill','rate','bucks'].includes(x))) {
      return {mode:priceCandidate.role==='RATE'?'rate':'total',unit:priceCandidate.role==='RATE'?'each':null};
    }
    return {mode:priceCandidate.role==='RATE'?'rate':'total',unit:priceCandidate.role==='RATE'?'each':null};
  }
  function calculateRate(quantity, quantityUnit, packSize, rate, rateUnit) {
    if(rateUnit==='each'||!rateUnit) return quantity*rate;
    let amount=quantity, unit=quantityUnit;
    if(packSize){amount*=packSize.quantity;unit=packSize.unit;}
    const conversions={kg:{kg:1,g:1000,lb:2.20462262},g:{g:1,kg:.001,oz:.03527396},lb:{lb:1,kg:.45359237,g:453.59237},oz:{oz:1,g:28.3495231},litres:{litres:1,ml:1000},ml:{ml:1,litres:.001}};
    const factor=conversions[unit]&&conversions[unit][rateUnit];
    if(factor!==undefined) return amount*factor*rate;
    if(unit===rateUnit) return amount*rate;
    if(unit==='dozen'&&['items','eggs'].includes(rateUnit)) return amount*12*rate;
    if(unit==='items'&&rateUnit==='eggs') return amount*rate;
    return null;
  }
  function editDistanceAtMostOne(a,b) {
    if(a===b)return 0;
    if(Math.abs(a.length-b.length)>1)return 2;
    let i=0,j=0,edits=0;
    while(i<a.length&&j<b.length){
      if(a[i]===b[j]){i++;j++;continue;}
      if(++edits>1)return 2;
      if(a.length===b.length){
        if(i+1<a.length&&j+1<b.length&&a[i]===b[j+1]&&a[i+1]===b[j]){i+=2;j+=2;}
        else{i++;j++;}
      } else if(a.length>b.length)i++; else j++;
    }
    if(i<a.length||j<b.length)edits++;
    return edits;
  }
  function correctProductName(value) {
    let name=String(value||'').toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ').trim();
    if(!name)return name;
    if(PRODUCT_PHRASE_ALIASES[name])return PRODUCT_PHRASE_ALIASES[name];
    const words=name.split(' ');
    return words.map(word=>{
      if(!word||/^\d+(?:\.\d+)?$/.test(word)||word.length<4)return word;
      if(modelState.productAliases[word])return modelState.productAliases[word];
      if(TYPO_MAP[word])return TYPO_MAP[word];
      if(PRODUCT_WORDS.has(word)||EXTENDED_PRODUCT_WORDS.has(word))return word;
      // Do not collapse valid plurals (e.g. soaps) into singular dictionary entries.
      if(word.endsWith('s') && word.length>4){
        const singular=word.endsWith('ies')?word.slice(0,-3)+'y':word.slice(0,-1);
        if(PRODUCT_WORDS.has(singular)||EXTENDED_PRODUCT_WORDS.has(singular))return word;
      }
      let best=null,bestDistance=2,tied=false;
      for(const candidate of new Set([...PRODUCT_WORDS,...EXTENDED_PRODUCT_WORDS])){
        const d=editDistanceAtMostOne(word,candidate);
        if(d<bestDistance){best=candidate;bestDistance=d;tied=false;}
        else if(d===bestDistance&&d<=1)tied=true;
      }
      return best&&bestDistance===1&&!tied?best:word;
    }).join(' ');
  }
  function cleanProductName(tokens, remove) {
    const kept=[];
    for(let i=0;i<tokens.length;i++){
      if(remove.has(i)) continue;
      let word=tokens[i].value;
      if(/^[.,;:+-]+$/.test(word)) continue;
      const low=word.toLowerCase();
      if(FILLERS.has(low)||PRICE_WORDS.has(low)||['₹','rs','rs.','inr','@','x','×'].includes(low)) continue;
      if(low==='up'&&tokens[i-1]?.value.toLowerCase()==='picked') continue;
      if(['of','the','please','also','then'].includes(low)) continue;
      const corrected=TYPO_MAP[low]||low;
      kept.push(corrected);
    }
    return correctProductName(kept.join(' ').replace(/\s+/g,' ').replace(/^[,;:.\- ]+|[,;:.\- ]+$/g,'').trim());
  }
  function isLiquidMilk(name){const value=String(name||'').toLowerCase();return /\bmilk\b/.test(value)&&!/(?:chocolate|powder|shake|ice cream|condensed|evaporated|dry milk)/.test(value);}
  function rounded(value,places=3){const factor=10**places;return Math.round((value+Number.EPSILON)*factor)/factor;}
  function convertKnownProductMass(name,quantity,unit,packSize){
    if(!isLiquidMilk(name))return {quantity,unit,packSize,unitConversion:null};
    const density=1.03; // Typical cow's milk density; composition and temperature vary.
    const convert=(amount,measure)=>{
      if(measure==='kg')return {quantity:rounded(amount/density),unit:'litres',fromQuantity:amount,fromUnit:'kg'};
      if(measure==='g')return {quantity:rounded(amount/(density*1000)),unit:'litres',fromQuantity:amount,fromUnit:'g'};
      return null;
    };
    if(packSize){
      const result=convert(Number(packSize.quantity),packSize.unit);
      if(!result)return {quantity,unit,packSize,unitConversion:null};
      return {quantity,unit,packSize:{quantity:result.quantity,unit:result.unit},unitConversion:{scope:'packSize',fromQuantity:result.fromQuantity,fromUnit:result.fromUnit,toQuantity:result.quantity,toUnit:result.unit,densityKgPerL:density,estimated:true}};
    }
    const result=convert(Number(quantity),unit);
    if(!result)return {quantity,unit,packSize,unitConversion:null};
    return {quantity:result.quantity,unit:result.unit,packSize,unitConversion:{scope:'quantity',fromQuantity:result.fromQuantity,fromUnit:result.fromUnit,toQuantity:result.quantity,toUnit:result.unit,densityKgPerL:density,estimated:true}};
  }
  function parseClause(raw) {
    const normalized=normalizeInput(raw);
    // Natural price-first wording: "₹35 for 2 kg rice". Reorder it internally
    // so the same tested quantity/rate resolver handles it without guessing.
    const priceFirst=normalized.match(/^(?:₹|rs\.?\s*|inr\s*)(\d+(?:\.\d{1,2})?)\s+for\s+(.+)$/i);
    if(priceFirst) return parseClause(`${priceFirst[2]} for ₹${priceFirst[1]}`);
    const tokens=tokenize(normalized);
    if(!tokens.length) return null;
    const candidates=parseCandidateRoles(tokens).filter(c=>{
      const next=canonical(tokens[c.index+1]?.value||'');
      return !((c.value===5&&next==='star')||(c.value===7&&next==='up')||(c.value===1&&next==='plus'));
    });
    if(!candidates.length){
      const name=cleanProductName(tokens,new Set());
      if(!name||name.length<2) return null;
      return makeItem(name,1,'items',null,null,.55);
    }
    const used=new Set();
    let qtyCandidate=candidates.filter(c=>c.role==='QTY').sort((a,b)=>b.confidence-a.confidence)[0]||null;
    let priceCandidate=candidates.filter(c=>c!==qtyCandidate&&(c.role==='RATE'||c.role==='TOTAL')).sort((a,b)=>b.confidence-a.confidence)[0]||null;
    // Compact and nested pack-size forms keep the outer count separate from the inner measure.
    let compactPackSize=null, nestedPackSize=null, packSizeNumberIndex=-1;
    for(let i=1;i<tokens.length-2;i++) if((tokens[i].value==='x'||tokens[i].value==='×')&&isNumericToken(tokens[i-1].value)&&isNumericToken(tokens[i+1].value)&&isUnit(tokens[i+2].value)) {
      qtyCandidate=candidates.find(c=>c.index===i-1)||qtyCandidate;
      compactPackSize={quantity:Number(canonical(tokens[i+1].value)),unit:normalizeUnit(tokens[i+2].value)};
      packSizeNumberIndex=i+1;
      break;
    }
    if(!compactPackSize){
      for(let i=0;i<tokens.length-3;i++){
        if(!isNumericToken(tokens[i].value)||!isUnit(tokens[i+1].value)||!PACK_UNITS.has(normalizeUnit(tokens[i+1].value))) continue;
        const hasOf=tokens[i+2]?.value.toLowerCase()==='of';
        const innerIndex=hasOf?i+3:i+2, innerUnitIndex=innerIndex+1;
        if(!isNumericToken(tokens[innerIndex]?.value)||!isUnit(tokens[innerUnitIndex]?.value)) continue;
        const outer=candidates.find(c=>c.index===i), inner=candidates.find(c=>c.index===innerIndex);
        if(outer){qtyCandidate=outer;outer.role='QTY';outer.confidence=Math.max(outer.confidence,.99);}
        if(inner)inner.role='OTHER';
        nestedPackSize={quantity:Number(canonical(tokens[innerIndex].value)),unit:normalizeUnit(tokens[innerUnitIndex].value)};
        packSizeNumberIndex=innerIndex;
        break;
      }
    }
    if(packSizeNumberIndex>=0){
      const inner=candidates.find(c=>c.index===packSizeNumberIndex); if(inner)inner.role='OTHER';
      if(priceCandidate===inner)priceCandidate=null;
      if(!priceCandidate)priceCandidate=candidates.filter(c=>c!==qtyCandidate&&c!==inner&&(c.role==='RATE'||c.role==='TOTAL')).sort((a,b)=>b.confidence-a.confidence)[0]||null;
    }
    // A lone leading number generally describes quantity; a lone trailing/currency number is a total.
    if(candidates.length===1){
      const c=candidates[0], before=tokens.slice(0,c.index).some(t=>/[\p{L}]/u.test(t.value)), after=tokens.slice(c.index+1).some(t=>/[\p{L}]/u.test(t.value));
      const prefix=tokens.slice(0,c.index).map(t=>canonical(t.value));
      const hasPriceMarker=prefix.some(v=>['₹','rs','rs.','inr','for','at','cost','paid','total','price','amount','bill','rate','@'].includes(v));
      const onlyIntroBefore=prefix.every(v=>FILLERS.has(v)||['and',','].includes(v));
      const knownProductAfter=tokens.slice(c.index+1).some(t=>isLikelyProductToken(t.value));
      if(!hasPriceMarker && after && knownProductAfter && onlyIntroBefore) {qtyCandidate=c;priceCandidate=null;}
      else if(c.index<=1 && after && !hasPriceMarker) {qtyCandidate=c;priceCandidate=null;}
      else if(!hasPriceMarker && before && c.index===tokens.length-1 && c.value<=12) {qtyCandidate=c;priceCandidate=null;}
      else {priceCandidate=c;qtyCandidate=null;}
    }
    // Ensure that a quantity isn't also reused as a price.
    if(qtyCandidate) used.add(qtyCandidate.index);
    if(priceCandidate) used.add(priceCandidate.index);
    let quantity=qtyCandidate?qtyCandidate.value:1;
    if(!Number.isFinite(quantity)||quantity<=0) quantity=1;
    let unit='items', packSize=compactPackSize||nestedPackSize;
    if(compactPackSize||nestedPackSize) unit='packs';
    if(qtyCandidate){
      const qi=qtyCandidate.index;
      let unitIndex=-1;
      if(isUnit(tokens[qi+1]?.value)) unitIndex=qi+1;
      else if(isUnit(tokens[qi-1]?.value)) unitIndex=qi-1;
      else {
        for(let j=Math.max(0,qi-2);j<=Math.min(tokens.length-1,qi+3);j++){
          if(j!==qi && isUnit(tokens[j].value)){unitIndex=j;break;}
        }
      }
      if(unitIndex>=0&&!compactPackSize){unit=normalizeUnit(tokens[unitIndex].value);used.add(unitIndex);}
      // Nested pack-size recognition: "2 packs of 500 g almonds".
      if(PACK_UNITS.has(unit)&&!compactPackSize&&!nestedPackSize){
        const start=Math.max(0,qi+1);
        for(let j=start;j<Math.min(tokens.length-1,qi+6);j++){
          if(isNumericToken(tokens[j].value)&&isUnit(tokens[j+1]?.value)){
            const nestedValue=Number(canonical(tokens[j].value));
            const nestedUnit=normalizeUnit(tokens[j+1].value);
            if(nestedValue>0){packSize={quantity:nestedValue,unit:nestedUnit};used.add(j);used.add(j+1);if(tokens[j-1]?.value==='of')used.add(j-1);}
            break;
          }
        }
      }
    }
    let price=null;
    if(priceCandidate){
      const mode=getPriceMode(tokens,priceCandidate);
      if(mode.mode==='rate') price=calculateRate(quantity,unit,packSize,priceCandidate.value,mode.unit);
      else price=priceCandidate.value;
      if(price!==null) price=Math.round((price+Number.EPSILON)*100)/100;
      const pi=priceCandidate.index;
      // Strip the currency / price connector around the selected amount, not words in the product name.
      for(let j=Math.max(0,pi-2);j<=Math.min(tokens.length-1,pi+3);j++){
        const v=tokens[j].value.toLowerCase();
        if(['₹','rs','rs.','inr','for','at','cost','costs','costing','paid','total','each','per','rupee','rupees','bucks'].includes(v)) used.add(j);
        if(j>pi && isUnit(v) && (tokens[pi+1]?.value==='per'||tokens[pi+1]?.value==='each'||tokens[pi+2]?.value==='per')) used.add(j);
      }
      const perAfter=tokens.findIndex((t,j)=>j>pi&&t.value.toLowerCase()==='per');
      if(perAfter>=0 && tokens[perAfter+1] && /[\p{L}]/u.test(tokens[perAfter+1].value)) used.add(perAfter+1);
    }
    // Remove explicit quantity markers and common count words around the selected quantity.
    if(qtyCandidate){
      const qi=qtyCandidate.index;
      for(let j=Math.max(0,qi-1);j<=Math.min(tokens.length-1,qi+2);j++){
        const v=tokens[j].value.toLowerCase();
        if(['x','×','of'].includes(v)) used.add(j);
      }
      if(compactPackSize){used.add(qi+1);used.add(qi+2);used.add(qi+3);}
      if(nestedPackSize&&packSizeNumberIndex>=0){used.add(packSizeNumberIndex);used.add(packSizeNumberIndex+1);if(tokens[packSizeNumberIndex-1]?.value.toLowerCase()==='of')used.add(packSizeNumberIndex-1);}
    }
    // Mark purchase-introduction words anywhere they appear; retain descriptive product words.
    tokens.forEach((t,i)=>{if(FILLERS.has(t.value.toLowerCase())) used.add(i);});
    let name=cleanProductName(tokens,used);
    name=name.replace(/\bmilks\b/gi,'milk').replace(/\bwaters\b/gi,'water').replace(/\boils\b/gi,'oil').replace(/\bsugars\b/gi,'sugar');
    name=correctProductName(name);
    if(!name||name.length<2||name==='of'){
      const fallback=tokens.filter((t,i)=>!used.has(i)&&!isNumericToken(t.value)).map(t=>t.value).join(' ').trim();
      name=correctProductName(fallback)||'Unknown item';
    }
    if((!name||name==='Unknown item'||name==='of') && nestedPackSize?.unit==='eggs') name='eggs';
    const confidence=Math.min(qtyCandidate?.confidence??.78,priceCandidate?.confidence??.78);
    const adjusted=convertKnownProductMass(name,quantity,unit,packSize);
    return makeItem(name,adjusted.quantity,adjusted.unit,price,adjusted.packSize,confidence,adjusted.unitConversion);
  }
  function makeItem(name,quantity,unit,price,packSize,confidence,unitConversion=null) {
    return {id:makeId(),name:name.slice(0,70),quantity,unit,packSize,price,unitConversion,date:localDate(),createdAt:Date.now()+Math.random(),_confidence:confidence,_needsReview:confidence<.62};
  }
  function makeId(){return (globalThis.crypto&&crypto.randomUUID)?crypto.randomUUID():`tt${Date.now()}${Math.random().toString(16).slice(2)}`;}
  function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
  function parse(input) {
    let text=normalizeInput(input).replace(/\ball\s+together\b/gi,'altogether');
    if(!text) return [];
    const spendFirst=text.match(/^(?:(?:i|we)\s+)?(?:spent|spend|paid|pay)\s+(?:₹|rs\.?\s*|inr\s*)?(\d+(?:\.\d{1,2})?)\s+(?:on|for)\s+(.+)$/i);
    if(spendFirst){
      const rest=spendFirst[2].trim();
      return /\band\b/i.test(rest) ? parse(`${rest} total ₹${spendFirst[1]}`) : parse(`${rest} for ₹${spendFirst[1]}`);
    }
    // A bill-level total belongs to the whole entry, not the final product.
    // Parse without that tail first; only use this interpretation for 2+ items.
    const billTotalMatch=text.match(/\b(?:grand\s+total|bill\s+total|combined\s+total|total|altogether)\s*(?:is|was|of|comes\s+to|=)?\s*(?:₹|rs\.?\s*|inr\s*)?(\d+(?:\.\d{1,2})?)/i);
    let clauses=splitAdjacentProductClauses(text);
    let parsed=clauses.map(parseClause).filter(Boolean);
    if(billTotalMatch && parsed.length>1){
      const total=Number(billTotalMatch[1]);
      clauses=splitAdjacentProductClauses(text.replace(billTotalMatch[0],' ').replace(/\s+/g,' ').trim());
      const withoutBillTotal=clauses.map(parseClause).filter(Boolean);
      if(withoutBillTotal.length>1){
        parsed=withoutBillTotal;
        const allPriced=parsed.every(item=>item.price!==null);
        const calculated=parsed.reduce((sum,item)=>sum+(item.price||0),0);
        parsed.billTotal=total;
        parsed.billTotalMatches=allPriced && Math.abs(calculated-total)<0.011;
      }
    }
    // A standalone "both/all ... each" tail applies its shared rate to preceding items.
    if(parsed.length>1){
      const tail=clauses[clauses.length-1]||'';
      const explicitShared=tail.match(/\b(?:both|all)\b.*?(?:₹\s*)?(\d+(?:\.\d{1,2})?)\s*(?:each|per item|per piece)\b/i);
      const trailingRate=tail.match(/(?:₹\s*)?(\d+(?:\.\d{1,2})?)\s*(?:each|per item|per piece)\b/i);
      const shared=explicitShared||trailingRate;
      if(shared){
        const rate=Number(shared[1]);
        for(let i=0;i<parsed.length-1;i++) if(parsed[i].price===null) parsed[i].price=Math.round(parsed[i].quantity*rate*100)/100;
        if(parsed[parsed.length-1].name.toLowerCase()==='both'||parsed[parsed.length-1].name.toLowerCase()==='all') parsed.pop();
      }
    }
    if(Number.isFinite(Number(parsed.billTotal))){
      const allPriced=parsed.every(item=>item.price!==null);
      const calculated=parsed.reduce((sum,item)=>sum+(item.price||0),0);
      parsed.billTotalMatches=allPriced && Math.abs(calculated-Number(parsed.billTotal))<0.011;
    }
    return parsed;
  }
  function getStatus(){return {ready:modelState.ready,failed:modelState.failed,metadata:modelState.metadata};}

  window.TallyToteIntelligence=Object.freeze({parse,loadModel,ready:loadModel(),getStatus,normalizeInput,correctProductName});
})();
