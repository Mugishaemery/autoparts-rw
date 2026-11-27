// Every PartBot sentence in English and Kinyarwanda (FR13, FR15). Kinyarwanda: please review with a native speaker.
const pick = (lang, en, rw) => (lang === 'en' ? en : rw);

const STATUS = {
  pending: { en: 'Pending', rw: 'Itegereje' },
  confirmed: { en: 'Confirmed', rw: 'Yemejwe' },
  shipped: { en: 'Shipped', rw: 'Yoherejwe' },
  delivered: { en: 'Delivered', rw: 'Yatanzwe' },
  cancelled: { en: 'Cancelled', rw: 'Yahagaritswe' },
};
const PAY = {
  paid: { en: 'Paid', rw: 'Byishyuwe' },
  unpaid: { en: 'Not paid', rw: 'Ntibyishyuwe' },
  failed: { en: 'Failed', rw: 'Ntibyakunze' },
};

exports.STATUS = STATUS;

exports.greeting = (l) => pick(l,
  'Hello! I am PartBot. Tell me what is wrong with your vehicle, or which part you need. I can also check if a part fits and track your order.',
  'Muraho! Ndi PartBot. Mbwira ikibazo cy\'imodoka yawe cyangwa igice ukeneye. Nshobora kandi kureba niba igice gihuye n\'imodoka yawe no gukurikirana komande yawe.');
exports.thanks = (l) => pick(l, 'You are welcome! Anything else?', 'Nta kibazo! Hari ikindi nagufasha?');
exports.help = (l) => pick(l,
  'Try: "my brakes squeak", "oil filter for Corolla 2010", "does this fit my Honda Fit 2010?", "add oil filter to cart", "track my order".',
  'Gerageza: "feri zirasakuza", "akayunguruzo k\'amavuta ka Corolla 2010", "bihuye na Honda Fit 2010?", "shyira batiri mu gaseke", "kurikirana komande yanjye".');
exports.fallback = (l) => pick(l,
  'Sorry, I did not understand. Try: "my brakes squeak", "oil filter for Corolla 2010" or "track my order".',
  'Mbabarira, sinabyumvise. Gerageza: "feri zirasakuza", "akayunguruzo k\'amavuta ka Corolla 2010" cyangwa "kurikirana komande yanjye".');
exports.aiDown = (l) => pick(l,
  'PartBot cannot understand messages right now. Please use the Search page.',
  'PartBot ntishobora gusoma ubutumwa ubu. Koresha urupapuro rwo gushakisha.');

exports.noParts = (l) => pick(l,
  'I could not find matching parts. Try another word, or use the Search page.',
  'Nta gice nabonye. Gerageza irindi jambo, cyangwa ukoreshe urupapuro rwo gushakisha.');
exports.symptomIntro = (l, explain, vehicleLabel) => `${explain} ` + (vehicleLabel
  ? pick(l, `Parts that fit your ${vehicleLabel}:`, `Ibice bihuye na ${vehicleLabel}:`)
  : pick(l, 'These parts may help. Tell me your vehicle (for example "Toyota Corolla 2010") and I will show only parts that fit.',
            'Ibi bice bishobora gufasha. Mbwira imodoka yawe (urugero "Toyota Corolla 2010") nkwereke ibihuye gusa.'));
exports.partsIntro = (l, vehicleLabel) => vehicleLabel
  ? pick(l, `Parts that fit your ${vehicleLabel}:`, `Ibice bihuye na ${vehicleLabel}:`)
  : pick(l, 'Here is what I found. Tell me your vehicle (for example "Toyota Corolla 2010") to see only parts that fit.',
            'Dore ibyo nabonye. Mbwira imodoka yawe (urugero "Toyota Corolla 2010") nkwereke ibihuye gusa.');

exports.needVehicle = (l) => pick(l,
  'Which vehicle? Tell me make, model and year (for example "Toyota Corolla 2010"), or choose it on the Parts page.',
  'Ni iyihe modoka? Mbwira uruganda, ubwoko n\'umwaka (urugero "Toyota Corolla 2010"), cyangwa uyihitire ku rupapuro rw\'ibice.');
exports.needYear = (l, model) => pick(l, `Which year is your ${model}?`, `${model} yawe ni iyo mu mwaka uwuhe?`);
exports.vehicleUnknown = (l) => pick(l,
  'I could not find that vehicle and year in my list. Please check the year.',
  'Iyo modoka n\'uwo mwaka sinabibonye ku rutonde rwanjye. Ongera urebe umwaka.');
exports.needPart = (l) => pick(l,
  'Which part? For example: "oil filter" or "brake pads".',
  'Ni ikihe gice? Urugero: "akayunguruzo k\'amavuta" cyangwa "amapadi ya feri".');
exports.fitCheck = (l, vehicleLabel) => pick(l, `Fit check for ${vehicleLabel}:`, `Gusuzuma niba bihuye na ${vehicleLabel}:`);
exports.fitNoAlternatives = (l) => pick(l,
  'That part does not fit. These similar parts do fit your vehicle:',
  'Icyo gice ntikibahuye. Ibi bisa na cyo birahuye n\'imodoka yawe:');
exports.listFits = (l, vehicleLabel) => pick(l, `Some parts that fit your ${vehicleLabel}:`, `Ibice bimwe bihuye na ${vehicleLabel}:`);

exports.needLogin = (l) => pick(l, 'Please log in first, then I can do that for you.', 'Banza winjire, hanyuma nkugirire.');
exports.whichOne = (l) => pick(l, 'Which one do you want? Tap "Add to cart" on the right part.', 'Ni ikihe ushaka? Kanda "Shyira mu gaseke" ku gice gikwiye.');
exports.outOfStock = (l, name) => pick(l, `${name} is out of stock.`, `${name}: nta bihari.`);
exports.added = (l, name, qty, capped) => pick(l,
  `Added to your cart: ${name} × ${qty}.` + (capped ? ' (That is all we have in stock.)' : ''),
  `Byashyizwe mu gaseke: ${name} × ${qty}.` + (capped ? ' (Ni byo bihari byose.)' : ''));
exports.notFound = (l) => pick(l, 'I could not find that part.', 'Icyo gice sinakibonye.');

exports.noOrders = (l) => pick(l, 'You have no orders yet.', 'Nta komande urakora.');
exports.orderNotFound = (l) => pick(l, 'I could not find that order.', 'Iyo komande sinayibonye.');
exports.orderStatus = (l, code, status, total, pay) => pick(l,
  `Order #${code}: ${STATUS[status].en}. Total: ${total.toLocaleString('en-US')} RWF. Payment: ${PAY[pay].en}.`,
  `Komande #${code}: ${STATUS[status].rw}. Yose hamwe: ${total.toLocaleString('en-US')} RWF. Kwishyura: ${PAY[pay].rw}.`);

exports.links = {
  cart: { href: '/cart', label: { en: 'View cart', rw: 'Reba agaseke' } },
  orders: { href: '/orders', label: { en: 'My orders', rw: 'Komande zanjye' } },
};
