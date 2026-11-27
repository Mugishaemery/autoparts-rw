import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from chatbot.nlu import understand

# (message, ui language, expected intent, expected language)
CASES = [
    ('Hello', 'en', 'greeting', 'en'),
    ('Muraho', 'rw', 'greeting', 'rw'),
    ('my brakes squeak when I stop', 'en', 'find_by_symptom', 'en'),
    ('feri zirasakuza', 'rw', 'find_by_symptom', 'rw'),
    ("my car won't start", 'en', 'find_by_symptom', 'en'),
    ('imodoka yanjye ntitangira', 'rw', 'find_by_symptom', 'rw'),
    ('the engine is overheating', 'en', 'find_by_symptom', 'en'),
    ('moteri irashyuha cyane', 'rw', 'find_by_symptom', 'rw'),
    ('my headlight is not working', 'en', 'find_by_symptom', 'en'),
    ('I need an oil filter for Corolla 2010', 'en', 'find_part', 'en'),
    ("ndashaka akayunguruzo k'amavuta ka Corolla 2010", 'rw', 'find_part', 'rw'),
    ('Honda Fit brake pads', 'en', 'find_part', 'en'),
    ('does this brake pad fit my Honda Fit 2010', 'en', 'check_compat', 'en'),
    ('is the battery compatible with Toyota Vitz 2008', 'en', 'check_compat', 'en'),
    ("akayunguruzo k'amavuta karahuye na Corolla 2010?", 'rw', 'check_compat', 'rw'),
    ('add oil filter to cart', 'en', 'add_to_cart', 'en'),
    ('shyira batiri mu gaseke', 'rw', 'add_to_cart', 'rw'),
    ('add 2 spark plugs to my cart', 'en', 'add_to_cart', 'en'),
    ('track my order', 'en', 'track_order', 'en'),
    ('komande yanjye iri he?', 'rw', 'track_order', 'rw'),
    ('thanks', 'en', 'thanks', 'en'),
    ('murakoze', 'rw', 'thanks', 'rw'),
    ('help', 'en', 'help', 'en'),
    ('blah blah xyz', 'en', 'fallback', 'en'),
]


class NluTests(unittest.TestCase):
    def test_intents_and_language(self):
        for msg, ui, intent, lang in CASES:
            with self.subTest(msg=msg):
                r = understand(msg, ui)
                self.assertEqual(r['intent'], intent)
                self.assertEqual(r['language'], lang)

    def test_symptom_keys(self):
        self.assertEqual(understand('my brakes squeak', 'en')['symptom']['key'], 'brake_noise')
        self.assertEqual(understand('moteri irashyuha cyane', 'rw')['symptom']['key'], 'overheating')

    def test_vehicle_entity(self):
        v = understand('does this brake pad fit my Honda Fit 2010', 'en')['entities']
        self.assertEqual(v['vehicle'], {'make': 'Honda', 'model': 'Fit', 'year': 2010})
        self.assertEqual(v['partTerms'], ['brake pad'])
        v = understand('oil filter for Corolla 2010', 'en')['entities']['vehicle']
        self.assertEqual((v['make'], v['model'], v['year']), ('Toyota', 'Corolla', 2010))
        self.assertIsNone(understand('oil filter for toyota', 'en')['entities']['vehicle']['model'])

    def test_word_fit_is_not_a_vehicle(self):
        self.assertIsNone(understand('does it fit', 'en')['entities']['vehicle'])

    def test_quantity_and_order_ref(self):
        self.assertEqual(understand('add 2 spark plugs to my cart', 'en')['entities']['quantity'], 2)
        self.assertEqual(understand('where is my order 65f1a2b3c4', 'en')['entities']['orderRef'], '65f1a2b3c4')


if __name__ == '__main__':
    unittest.main()
