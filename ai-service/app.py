"""
AI microservice (Flask). Only two jobs:  1) image identification   2) chatbot understanding.
Routes:  GET /ai/health   POST /ai/identify (photo)   POST /ai/chat/understand (text)
It is PRIVATE: only the Node backend calls it (Railway internal network).
"""
import hmac
import os
import threading

from flask import Flask, jsonify, request

from chatbot.nlu import understand
from image_service import ImageError, ImageService, ServiceNotReady

MAX_UPLOAD = 6 * 1024 * 1024  # a little above the 5 MB limit the backend already enforces


def fail(status, code, message):
    return jsonify({'success': False, 'code': code, 'message': message}), status


def create_app(service=None, preload=True):
    app = Flask(__name__)
    app.config['MAX_CONTENT_LENGTH'] = MAX_UPLOAD
    svc = service or ImageService()
    internal_key = os.getenv('AI_INTERNAL_KEY')

    if preload:  # load the model in the background so /ai/health answers immediately
        threading.Thread(target=svc.load, daemon=True).start()

    @app.before_request
    def check_internal_key():
        """If AI_INTERNAL_KEY is set, only callers that know it (our backend) may use the AI routes."""
        if not internal_key or request.path == '/ai/health':
            return None
        if not hmac.compare_digest(request.headers.get('X-Internal-Key', ''), internal_key):
            return fail(401, 'UNAUTHORIZED', 'Missing or wrong internal key')
        return None

    @app.get('/ai/health')
    def health():
        return jsonify({'status': 'ok', 'service': 'ai-service', 'image': svc.status()})

    @app.post('/ai/identify')
    def identify():
        file = request.files.get('file')
        if not file:
            return fail(400, 'NO_FILE', 'Send the photo in the form field "file"')
        try:
            return jsonify({'success': True, **svc.identify(file.read())})
        except ImageError as e:
            return fail(400, 'BAD_IMAGE', str(e))
        except ServiceNotReady as e:
            return fail(503, e.code, str(e))

    @app.post('/ai/chat/understand')
    def chat_understand():
        data = request.get_json(silent=True) or {}
        message = data.get('message')
        language = data.get('language', 'rw')
        if not isinstance(message, str) or not (1 <= len(message.strip()) <= 300):
            return fail(400, 'BAD_MESSAGE', 'message must be text of 1 to 300 characters')
        return jsonify({'success': True, **understand(message, language)})

    @app.errorhandler(413)
    def too_big(_):
        return fail(413, 'TOO_BIG', 'File is too large')

    @app.errorhandler(Exception)
    def unexpected(e):
        app.logger.exception(e)
        return fail(500, 'SERVER_ERROR', 'Unexpected error')

    return app


app = create_app()  # gunicorn uses this
