"""Uses the small 'histogram' embedder and synthetic images, so no TensorFlow and no real photos are needed."""
import io, json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import numpy as np
from PIL import Image, ImageDraw

from build_index import build
from embedders import HistogramEmbedder
from image_service import ImageError, ImageService, ServiceNotReady, load_image
from app import create_app


def make_image(kind, seed):
    rng = np.random.default_rng(seed)
    img = Image.new('RGB', (160, 160), (235, 235, 235))
    d = ImageDraw.Draw(img)
    j = int(rng.integers(0, 12))
    if kind == 'red_bars':
        for x in range(10 + j, 150, 30): d.rectangle([x, 10, x + 14, 150], fill=(200, 30, 30))
    elif kind == 'blue_circle':
        d.ellipse([30 + j, 30, 130, 130 - j], fill=(30, 40, 200))
    else:
        for y in range(10 + j, 150, 24): d.rectangle([10, y, 150, y + 10], fill=(30, 160, 60))
    return img


def to_bytes(img, fmt='JPEG'):
    b = io.BytesIO(); img.save(b, fmt); return b.getvalue()


class ImageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        refs = os.path.join(cls.tmp.name, 'refs')
        for oem, kind in [('OEM-A', 'red_bars'), ('OEM-B', 'blue_circle'), ('OEM-C', 'green_stripes')]:
            os.makedirs(os.path.join(refs, oem))
            for i in range(4):
                make_image(kind, i).save(os.path.join(refs, oem, f'{i}.jpg'))
        cls.index = os.path.join(cls.tmp.name, 'index.npz')
        build(refs, cls.index, HistogramEmbedder())
        cls.svc = ImageService(index_path=cls.index, embedder_name='histogram')

    @classmethod
    def tearDownClass(cls): cls.tmp.cleanup()

    def test_top1_correct_for_each_class(self):
        for oem, kind in [('OEM-A', 'red_bars'), ('OEM-B', 'blue_circle'), ('OEM-C', 'green_stripes')]:
            r = self.svc.identify(to_bytes(make_image(kind, 99)))
            self.assertEqual(r['best']['oem'], oem)
            self.assertEqual(len(r['matches']), 3)
            self.assertAlmostEqual(sum(m['confidence'] for m in r['matches']), 100, delta=0.5)

    def test_png_and_webp_accepted(self):
        for fmt in ('PNG', 'WEBP'):
            self.assertEqual(self.svc.identify(to_bytes(make_image('red_bars', 5), fmt))['best']['oem'], 'OEM-A')

    def test_bad_files_rejected(self):
        with self.assertRaises(ImageError): load_image(b'this is not an image')
        with self.assertRaises(ImageError): load_image(to_bytes(make_image('red_bars', 1), 'GIF'))

    def test_missing_index(self):
        svc = ImageService(index_path='/nonexistent/index.npz', embedder_name='histogram')
        with self.assertRaises(ServiceNotReady) as cm: svc.identify(to_bytes(make_image('red_bars', 1)))
        self.assertEqual(cm.exception.code, 'NO_INDEX')

    def test_flask_routes(self):
        client = create_app(service=self.svc, preload=False).test_client()
        self.assertEqual(client.get('/ai/health').get_json()['status'], 'ok')
        r = client.post('/ai/identify', data={'file': (io.BytesIO(to_bytes(make_image('blue_circle', 7))), 'x.jpg')})
        self.assertEqual(r.get_json()['best']['oem'], 'OEM-B')
        self.assertEqual(client.post('/ai/identify').status_code, 400)
        r = client.post('/ai/identify', data={'file': (io.BytesIO(b'junk'), 'x.jpg')})
        self.assertEqual(r.get_json()['code'], 'BAD_IMAGE')
        r = client.post('/ai/chat/understand', json={'message': 'track my order', 'language': 'en'})
        self.assertEqual(r.get_json()['intent'], 'track_order')
        self.assertEqual(client.post('/ai/chat/understand', json={'message': ''}).status_code, 400)

    def test_internal_key(self):
        os.environ['AI_INTERNAL_KEY'] = 'secret'
        try:
            client = create_app(service=self.svc, preload=False).test_client()
            self.assertEqual(client.get('/ai/health').status_code, 200)  # health stays open
            self.assertEqual(client.post('/ai/chat/understand', json={'message': 'hi'}).status_code, 401)
            ok = client.post('/ai/chat/understand', json={'message': 'hi'}, headers={'X-Internal-Key': 'secret'})
            self.assertEqual(ok.status_code, 200)
        finally:
            del os.environ['AI_INTERNAL_KEY']


if __name__ == '__main__':
    unittest.main()
