"""
Natural Language Understanding for PartBot (FR13). Rule-based, so it is easy to explain in the defense:
  1. normalise the text   2. detect language (EN / RW)   3. find vehicle, part, order number
  4. decide the intent (what the user wants)
The AI service ONLY understands the message. The Node backend does the database work
(compatibility, cart, orders) so this service never needs database passwords.
"""
import re
import unicodedata

from . import knowledge as K

VEHICLES = K.load_vehicles()
MODELS_BY_MAKE = {}
MAKE_OF_MODEL = {}
for _v in VEHICLES:
    MODELS_BY_MAKE.setdefault(_v['make'], [])
    if _v['model'] not in MODELS_BY_MAKE[_v['make']]:
        MODELS_BY_MAKE[_v['make']].append(_v['model'])
    MAKE_OF_MODEL[_v['model']] = _v['make']

MODEL_RULES = []
for _model, (_pat, _needs_make) in K.MODEL_PATTERNS.items():
    if _model in MAKE_OF_MODEL:
        _make = MAKE_OF_MODEL[_model].lower()
        _rx = rf'\b{_make}\s+{_pat}\b' if _needs_make else rf'(?:\b{_make}\s+)?\b{_pat}\b'
        MODEL_RULES.append((_model, MAKE_OF_MODEL[_model], re.compile(_rx)))

YEAR_RX = re.compile(r'\b(19[89]\d|20[0-2]\d)\b')
ORDER_REF_RX = re.compile(r'\b(?=[0-9a-f]*\d)[0-9a-f]{6,24}\b')


def normalize(text):
    text = re.sub(r"[’‘`´']", ' ', text)                       # apostrophes -> space
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()
    text = re.sub(r'[^a-z0-9 \-]', ' ', text.lower())
    return re.sub(r'\s+', ' ', text).strip()


def detect_language(text, ui_lang):
    words = text.split()
    rw = sum(w in K.RW_WORDS for w in words)
    en = sum(w in K.EN_WORDS for w in words)
    if rw > en:
        return 'rw'
    if en > rw:
        return 'en'
    return ui_lang if ui_lang in ('en', 'rw') else 'rw'


def extract_vehicle(text):
    """Returns (vehicle dict or None, text with the vehicle words removed)."""
    make = model = None
    span = None
    for m_name, m_make, rx in MODEL_RULES:
        hit = rx.search(text)
        if hit:
            make, model, span = m_make, m_name, hit.span()
            break
    if not model:
        for m_make, models in MODELS_BY_MAKE.items():
            hit = re.search(rf'\b{m_make.lower()}\b', text)
            if hit:
                make, span = m_make, hit.span()
                model = models[0] if len(models) == 1 else None
                break
    if not make:
        return None, text
    year = YEAR_RX.search(text)
    clean = (text[:span[0]] + ' ' + text[span[1]:]) if span else text
    return {'make': make, 'model': model, 'year': int(year.group(1)) if year else None}, clean


def extract_part(text):
    for pattern, terms, category in K.PART_TERMS:
        if re.search(pattern, text):
            return terms, category
    for pattern, category in K.CATEGORY_WORDS:
        if re.search(pattern, text):
            return [], category
    return [], None


def match_symptom(text):
    best, best_score = None, 0
    for s in K.SYMPTOMS:
        score = sum(bool(re.search(p, text)) for p in s['en'] + s['rw'])
        if score > best_score:
            best, best_score = s, score
    return best


def matches(intent, text):
    return any(re.search(p, text) for p in K.INTENTS[intent])


def classify(text, part_terms, category):
    """Order matters: the most specific intents are checked first."""
    if matches('track_order', text):
        return 'track_order', None, 0.9
    if matches('add_to_cart', text):
        return 'add_to_cart', None, 0.85
    if matches('check_compat', text):
        return 'check_compat', None, 0.85
    symptom = match_symptom(text)
    if symptom:
        return 'find_by_symptom', symptom, 0.8
    if part_terms or category:
        return 'find_part', None, 0.8
    for intent in ('thanks', 'help', 'greeting'):
        if matches(intent, text):
            return intent, None, 0.9
    return 'fallback', None, 0.0


def understand(message, ui_lang='rw'):
    text = normalize(message)
    language = detect_language(text, ui_lang)
    vehicle, text_no_vehicle = extract_vehicle(text)  # "Honda Fit" must not look like the word "fit"
    part_terms, category = extract_part(text_no_vehicle)
    intent, symptom, confidence = classify(text_no_vehicle, part_terms, category)

    order_ref = None
    if intent == 'track_order':
        ref = ORDER_REF_RX.search(text)
        order_ref = ref.group(0) if ref else None

    quantity = 1
    if intent == 'add_to_cart':
        q = re.search(r'\b(\d{1,2})\b', text_no_vehicle)
        if q and 1 <= int(q.group(1)) <= 10:
            quantity = int(q.group(1))

    return {
        'language': language,
        'intent': intent,
        'confidence': confidence,
        'entities': {'vehicle': vehicle, 'partTerms': part_terms, 'category': category,
                     'orderRef': order_ref, 'quantity': quantity},
        'symptom': ({'key': symptom['key'], 'terms': symptom['terms'], 'categories': symptom['categories'],
                     'explain': symptom['explain']} if symptom else None),
    }
