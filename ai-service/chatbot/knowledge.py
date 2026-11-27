"""
PartBot knowledge base (rule-based NLU, English + Kinyarwanda).
All text here is already NORMALISED: lowercase, no accents, apostrophes and punctuation become spaces.
  "k'amavuta" -> "k amavuta"      "won't" -> "won t"
Kinyarwanda keywords should be reviewed by a native speaker / mechanic.
"""
import json
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def both(a, b):
    """Two ideas in the same sentence, in any order."""
    return rf'(?:{a}).*(?:{b})|(?:{b}).*(?:{a})'


# ---------------- language detection ----------------
RW_WORDS = set('''feri imodoka moto moteri ntabwo nshaka ndashaka nkeneye mfite muraho mwaramutse mwiriwe murakoze urakoze
amakuru igice ibice gaseke agaseke komande shyira ongeramo ntitangira ntiyaka ntiraka amavuta batiri bujiyi amapadi itara
amortiseri akayunguruzo umwotsi lisansi ibyo natumije yanjye wanjye ryanjye bihuye ihuye zihuye kibahuye mbwira
gukurikirana kurikirana iyi iki iyo ni na mu ya za wa ku cyane ntibasha ubufasha fasha'''.split())

EN_WORDS = set('''the my is are does do can car brake brakes need want part parts fit fits how what where not please for with
to order track add cart oil filter battery it this that on in of and hello hi thanks thank you will want pads pad a an i'''.split())

# ---------------- intents ----------------
INTENTS = {
    'track_order': [
        r'\b(?:track|tracking|status)\b',
        r'\bwhere (?:is|are)\b.*\b(?:order|delivery|parcel|package)\b',
        r'\bmy orders?\b',
        r'komande|natumije|gukurikirana|kurikirana|ibyo natumije',
    ],
    'add_to_cart': [
        r'\badd\b.*\b(?:cart|basket)\b',
        r'\b(?:put|place)\b.*\b(?:cart|basket)\b',
        r'\b(?:buy|purchase)\b',
        r'\bcart\b',
        r'gaseke|shyira|ongeramo|kugura|natumiza',
    ],
    'check_compat': [
        r'\b(?:fit|fits|fitting|compatible|compatibility|suit|suits|work with|works with)\b',
        r'huye|ikwiranye|bikwiranye|ihuza|bihuza|zihuza',
    ],
    'thanks': [r'\b(?:thanks|thank you|thx)\b', r'murakoze|urakoze|merci'],
    'help': [r'\bhelp\b|what can you do', r'ubufasha|fasha|wakora iki'],
    'greeting': [r'^(?:hello|hi|hey|good (?:morning|afternoon|evening)|muraho|mwaramutse|mwiriwe|bonjour|salut|amakuru)\b'],
}

# ---------------- symptoms -> parts ----------------
SYMPTOMS = [
    {'key': 'brake_noise',
     'en': [both(r'brak', r'squeak|squeal|grind|noise|noisy|screech')],
     'rw': [both(r'feri', r'sakuza|ravuga')],
     'terms': ['brake pad', 'brake shoe'], 'categories': ['Brakes'],
     'explain': {'en': 'Squeaking or grinding brakes usually mean the brake pads or shoes are worn.',
                 'rw': 'Feri zisakuza cyangwa zikurura akenshi bisobanura ko amapadi cyangwa amasabo ya feri yashaje.'}},
    {'key': 'brake_weak',
     'en': [both(r'brak', r"weak|soft|spongy|not (?:work|hold|stop|grip)|doesn t (?:work|stop|hold)|don t (?:work|stop|hold)|fail|long to stop")],
     'rw': [both(r'feri', r'ntizifata|ntifata|zidafata|ntizikora|ntikora|zananiwe|zirananiwe')],
     'terms': ['brake pad', 'brake shoe', 'brake disc'], 'categories': ['Brakes'],
     'explain': {'en': 'Weak brakes can come from worn pads, shoes or discs. Please have them checked soon, it is a safety issue.',
                 'rw': 'Feri zidafata neza zishobora guterwa n\'amapadi, amasabo cyangwa disiki byashaje. Zisuzumishe vuba, ni ikibazo cy\'umutekano.'}},
    {'key': 'brake_vibration',
     'en': [both(r'brak', r'vibrat|shak|shudder|pulsat|judder')],
     'rw': [both(r'feri', r'nyeganyega')],
     'terms': ['brake disc', 'brake pad'], 'categories': ['Brakes'],
     'explain': {'en': 'Shaking when you brake often means the brake discs are warped.',
                 'rw': 'Kunyeganyega iyo ufashe feri akenshi bisobanura ko disiki za feri zigoramye.'}},
    {'key': 'wont_start',
     'en': [r"(?:won t|will not|doesn t|does not|can t|cannot|not|wouldn t|refuses? to|fail\w* to) (?:start|turn on|crank|turn over)|no start|dead battery|battery (?:is )?dead|clicking (?:sound|noise)|car (?:is )?dead"],
     'rw': [r'ntitangira|ntiyaka|ntiraka|yanze (?:kwaka|gutangira)|batiri (?:yapfuye|ishize|ntikora|yarangiye)'],
     'terms': ['battery', 'starter motor', 'spark plug', 'ignition coil'], 'categories': ['Electrical', 'Engine'],
     'explain': {'en': 'A car that will not start is often a weak battery, a faulty starter or worn spark plugs.',
                 'rw': 'Iyo imodoka itatangira, akenshi biterwa na batiri ishaje, starter yangiritse cyangwa bujiyi zashaje.'}},
    {'key': 'overheating',
     'en': [r'overheat|over heat|running hot|too hot|temperature (?:is )?(?:high|rising)|steam|coolant (?:leak|low|loss)'],
     'rw': [r'shyuha|shyushye'],
     'terms': ['water pump'], 'categories': ['Engine'],
     'explain': {'en': 'Overheating can come from a failing water pump. Also check the coolant level, and stop driving if the engine is very hot.',
                 'rw': 'Moteri ishyuha cyane ishobora guterwa na pompo y\'amazi yangiritse. Reba kandi amazi akonjesha, kandi ureke gutwara niba moteri ishyushye cyane.'}},
    {'key': 'bumpy_ride',
     'en': [r'\bbump|bounc|rough ride|sagging|nose ?dive|clunk|suspension'],
     'rw': [r'simbuka|inyeganyega mu muhanda|nyeganyega cyane|amortiseri (?:ntizikora|zashaje|zapfuye)'],
     'terms': ['shock absorber', 'stabilizer link', 'control arm'], 'categories': ['Suspension'],
     'explain': {'en': 'A bouncy or noisy ride usually means worn shock absorbers or suspension links.',
                 'rw': 'Imodoka isimbuka cyangwa ivuga mu muhanda akenshi bisobanura ko amortiseri cyangwa ibikoresho bya suspansiyo byashaje.'}},
    {'key': 'oil_change',
     'en': [r'oil change|change (?:the |my )?oil|engine oil|due for (?:a )?service|time for (?:a )?service|dirty oil|low oil|oil (?:light|pressure)'],
     'rw': [r'guhindura amavuta|hindura amavuta|amavuta ya moteri|amavuta (?:yashaje|make)'],
     'terms': ['oil filter'], 'categories': ['Filters'],
     'explain': {'en': 'At every oil change you should also replace the oil filter.',
                 'rw': 'Igihe cyose uhinduje amavuta, ugomba no guhindura akayunguruzo k\'amavuta.'}},
    {'key': 'poor_performance',
     'en': [r"black smoke|too much fuel|high fuel|fuel consumption|(?:uses?|using) (?:a lot of|too much) (?:fuel|petrol)|lose[s]? power|power loss|sluggish|hesitat|misfir|rough idle|jerk"],
     'rw': [r'umwotsi|lisansi nyinshi|nywa lisansi|nta mbaraga|ntifite imbaraga'],
     'terms': ['air filter', 'fuel filter', 'spark plug'], 'categories': ['Filters', 'Engine'],
     'explain': {'en': 'Loss of power or high fuel use is often caused by a blocked air or fuel filter, or worn spark plugs.',
                 'rw': 'Gutakaza imbaraga cyangwa kunywa lisansi nyinshi akenshi biterwa n\'akayunguruzo k\'umwuka cyangwa ka lisansi kuzuye, cyangwa bujiyi zashaje.'}},
    {'key': 'headlight_out',
     'en': [both(r'head ?light|head ?lamp|\blamp', r'not working|\bout\b|dead|\bdim\b|broken|burnt|burned|fail|flicker')],
     'rw': [r'itara.*(?:ntirimurika|ryapfuye|ryacitse|ryaravunitse|ntirikora|ryazimye)|ntirimurika'],
     'terms': ['headlight', 'headlamp'], 'categories': ['Body'],
     'explain': {'en': 'A headlight that does not work may need a new headlight assembly (check the bulb first).',
                 'rw': 'Itara ritamurika rishobora gukenera irindi (banza urebe ampule).'}},
    {'key': 'cabin_smell',
     'en': [both(r'smell|odou?r|musty|stink', r'\bair\b|\bac\b|air con|vent|cabin|inside')],
     'rw': [r'impumuro|umwuka mubi mu modoka'],
     'terms': ['cabin air filter'], 'categories': ['Filters'],
     'explain': {'en': 'A bad smell or weak air from the vents often means the cabin air filter is dirty.',
                 'rw': 'Impumuro mbi cyangwa umwuka muke uva mu byuma bihuha akenshi bisobanura ko akayunguruzo k\'umwuka wo mu modoka karimo umwanda.'}},
    {'key': 'mirror_broken',
     'en': [both(r'mirror', r'broken|cracked|fell off|missing|smashed')],
     'rw': [r'indorerwamo.*(?:yavunitse|yaguye|yacitse|yamenetse)'],
     'terms': ['side mirror'], 'categories': ['Body'],
     'explain': {'en': 'You can replace a broken side mirror without changing the whole door.',
                 'rw': 'Indorerwamo yamenetse ushobora kuyisimbuza utarinze guhindura umuryango wose.'}},
]

# ---------------- part names -> search terms (first match wins, so specific before general) ----------------
PART_TERMS = [
    (r'cabin (?:air )?filters?|akayunguruzo k umwuka wo mu modoka', ['cabin air filter'], 'Filters'),
    (r'oil filters?|akayunguruzo k amavuta', ['oil filter'], 'Filters'),
    (r'air filters?|akayunguruzo k umwuka', ['air filter'], 'Filters'),
    (r'fuel filters?|petrol filters?|akayunguruzo ka lisansi', ['fuel filter'], 'Filters'),
    (r'brake pads?|amapadi', ['brake pad'], 'Brakes'),
    (r'brake shoes?|amasabo', ['brake shoe'], 'Brakes'),
    (r'brake discs?|brake rotors?|rotors?|disiki', ['brake disc'], 'Brakes'),
    (r'spark plugs?|bujiyi|bougies?', ['spark plug'], 'Engine'),
    (r'water pumps?|pompo', ['water pump'], 'Engine'),
    (r'timing belts?|umukandara', ['timing belt'], 'Engine'),
    (r'engine mounts?|motor mounts?|igikoresho gifata moteri', ['engine mount'], 'Engine'),
    (r'pistons?', ['piston'], 'Engine'),
    (r'batter(?:y|ies)|batiri', ['battery'], 'Electrical'),
    (r'alternators?|alternateri', ['alternator'], 'Electrical'),
    (r'starter(?: motor)?s?', ['starter motor'], 'Electrical'),
    (r'ignition coils?|koyili', ['ignition coil'], 'Electrical'),
    (r'\bcdi\b', ['cdi'], 'Electrical'),
    (r'shock absorbers?|shocks?|amortiseri|amortisseur', ['shock absorber'], 'Suspension'),
    (r'stabili[sz]er links?|sitabilizateri', ['stabilizer link'], 'Suspension'),
    (r'control arms?|ukuboko kwa suspansiyo', ['control arm'], 'Suspension'),
    (r'head ?lights?|head ?lamps?|itara', ['headlight', 'headlamp'], 'Body'),
    (r'side mirrors?|mirrors?|indorerwamo', ['side mirror'], 'Body'),
    (r'bumpers?|pare chocs|parichoki', ['bumper'], 'Body'),
    (r'door handles?|ikiganza', ['door handle'], 'Body'),
]

CATEGORY_WORDS = [
    (r'\bbrakes?\b|\bferi\b', 'Brakes'),
    (r'\bfilters?\b|akayunguruzo|utuyunguruzo', 'Filters'),
    (r'electrical|amashanyarazi', 'Electrical'),
    (r'\bsuspension\b', 'Suspension'),
    (r'\bengine\b|\bmoteri\b', 'Engine'),
    (r'body parts?', 'Body'),
]

# ---------------- vehicles ----------------
# To support a new model: add it to backend/src/seed/data.js, regenerate data/vehicles.json, add a line here.
# (pattern, needs the make word before it?)  "note", "fit" and "ace" are normal English words, so they need the make.
MODEL_PATTERNS = {
    'Corolla': (r'corolla', False),
    'Vitz': (r'vitz', False),
    'Swift': (r'swift', False),
    'Boxer': (r'boxer', False),
    'HLX 125': (r'hlx(?: 125)?', False),
    'Fit': (r'fit', True),
    'Note': (r'note', True),
    'ACE': (r'ace(?: 125)?', True),
}


def load_vehicles():
    with open(os.path.join(BASE, 'data', 'vehicles.json'), encoding='utf-8') as f:
        return json.load(f)
