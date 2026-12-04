"""Application factory. Static serving here is a local development adapter only."""

from pathlib import Path

from flask import Flask, abort, jsonify, send_file
from werkzeug.exceptions import HTTPException
from pymongo.errors import PyMongoError

from backend.config import load_config
from backend.database import storage_ready, validate_app_config
from backend.database import StorageConfigurationError, StorageUnavailable
from backend.routes.auth import install_auth
from backend.routes.experiment import experiment
from backend.services.auth import APIError
from backend.services.serialization import InvalidId
from backend.routes.catalog import CATALOG_PATH, catalog, load_catalog
from backend.services.experiment_content import load_content

PUBLIC = Path(__file__).resolve().parent.parent / "public"
PUBLIC_FILES = {
    "css/styles.css", "js/app.js", "js/router.js", "js/api.js", "js/catalog.js", "js/lab.js",
    "js/simulation/engine.js", "js/simulation/local-transport.js",
    "js/simulation/common.js",
    "js/simulation/microscope.js",
    "js/simulation/photosynthesis.js",
    "js/simulation/germination.js",
    "js/views/microscope-view.js",
    "js/views/photosynthesis-view.js", "vendor/chart.js",
    "vendor/three.js", "vendor/three.js.LEGAL.txt", "vendor/three.LICENSE",
    "js/simulation3d/core/scene-engine.js",
    "js/views/lab-practice-catalog.js", "js/views/practice-controller.js", "js/views/onion-presentation.js",
    "js/simulation3d/views/onion-practice-view.js",
    "js/simulation3d/views/practice-view.js",
    "js/simulation3d/experiments/practice-definition.js",
    "js/simulation3d/experiments/practice-session.js",
    "js/simulation3d/experiments/protist-practice.js",
    "js/simulation3d/experiments/cell-comparison-practice.js",
    "js/simulation3d/experiments/photosynthesis-practice.js",
    "js/simulation3d/experiments/germination-practice.js",
    "js/simulation3d/experiments/water-transport-practice.js",
    "js/simulation3d/experiments/digestion-practice.js",
    "js/simulation3d/experiments/ventilation-practice.js",
    "js/simulation3d/experiments/dna-practice.js",
    "js/simulation3d/experiments/mitosis-practice.js",
    "js/simulation3d/assets/practice-models.js",
    "js/simulation3d/core/interaction-engine.js", "js/simulation3d/core/object-picker.js",
    "js/simulation3d/core/selection-controller.js", "js/simulation3d/core/selection-feedback.js",
    "js/simulation3d/core/drag-controller.js", "js/simulation3d/core/drag-motion.js",
    "js/simulation3d/core/snap-controller.js", "js/simulation3d/core/snap-resolver.js",
    "js/simulation3d/core/effect-controller.js", "js/simulation3d/core/experiment-bridge.js",
    "js/simulation3d/experiments/onion-action-adapter.js", "js/simulation3d/experiments/onion-snap-config.js",
    "js/simulation3d/experiments/onion-effects.js", "js/simulation3d/experiments/onion-practice-session.js",
    "js/simulation3d/assets/lab-tools.js", "js/simulation3d/assets/asset-manifest.js",
    "js/simulation3d/experiments/onion-workbench.js",
    "js/simulation3d/views/lab3d-view.js",
    "js/views/lab-mode-view.js",
    "js/views/scene-diagnostics.js",
    "js/views/lab-preview-catalog.js",
    "js/simulation3d/assets/biology-manifest.js",
    "js/simulation3d/assets/biology-models.js",
    "js/simulation3d/experiments/experiment-registry.js",
    "js/simulation3d/experiments/scene-builder.js",
    "js/simulation3d/experiments/photosynthesis-scene.js",
    "js/simulation3d/experiments/germination-scene.js",
    "js/simulation3d/experiments/protist-scene.js",
    "js/simulation3d/experiments/cell-comparison-scene.js",
    "js/simulation3d/experiments/water-transport-scene.js",
    "js/simulation3d/experiments/digestion-scene.js",
    "js/simulation3d/experiments/ventilation-scene.js",
    "js/simulation3d/experiments/mitosis-scene.js",
    "js/simulation3d/experiments/dna-scene.js",

    "js/views/germination-view.js",
    "js/auth.js", "js/student.js", "js/teacher.js",
    "js/simulation/http-transport.js",
    "js/simulation/specimen.js", "js/views/specimen-view.js", "js/views/workbench.js",
    "js/simulation/water-transport.js", "js/views/water-view.js",
    "js/simulation/digestion.js", "js/simulation/ventilation.js", "js/views/physiology-view.js",
    "js/simulation/mitosis.js", "js/simulation/dna.js", "js/views/genetics-view.js",
}
ASSET_SUFFIXES = {".svg", ".png", ".jpg", ".jpeg", ".webp", ".woff2", ".glb", ".gltf"}


def create_app(config=None):
    app = Flask(__name__, static_folder=None)
    app.config.from_mapping(load_config())
    if config:
        app.config.update(config)
    validate_app_config(app.config)
    app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE='Lax',
                      SESSION_COOKIE_SECURE=app.config['BIOLAB_ENV'] in {'preview', 'production'})
    app.json.ensure_ascii = False
    app.extensions["catalog"] = load_catalog(app.config.get("CATALOG_PATH", CATALOG_PATH))
    app.extensions['catalog_content'] = load_content(app.extensions['catalog'])
    app.register_blueprint(catalog)
    install_auth(app)
    app.register_blueprint(experiment)

    @app.errorhandler(APIError)
    def api_error(error):
        return {'error': {'code': error.code, 'message': error.message}}, error.status

    @app.errorhandler(InvalidId)
    def invalid_id(error):
        return {'error': {'code': 'INVALID_ID', 'message': 'ID không hợp lệ.'}}, 400

    @app.errorhandler(PyMongoError)
    @app.errorhandler(StorageConfigurationError)
    @app.errorhandler(StorageUnavailable)
    def storage_error(error):
        return {'error': {'code': 'STORAGE_UNAVAILABLE', 'message': 'Dịch vụ lưu trữ chưa sẵn sàng. Vui lòng thử lại.'}}, 503

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    @app.get("/api/ready")
    def ready():
        if storage_ready(app.config):
            return {"status": "ready"}
        return {"error": {"code": "STORAGE_UNAVAILABLE",
                          "message": "Dịch vụ lưu trữ chưa sẵn sàng. Vui lòng thử lại."}}, 503

    @app.errorhandler(HTTPException)
    def http_error(error):
        messages = {
            400: ("BAD_REQUEST", "Yêu cầu không hợp lệ."),
            404: ("NOT_FOUND", "Không tìm thấy nội dung yêu cầu."),
            405: ("METHOD_NOT_ALLOWED", "Phương thức không được hỗ trợ."),
            413: ("PAYLOAD_TOO_LARGE", "Dữ liệu gửi lên quá lớn."),
        }
        code, message = messages.get(error.code, ("HTTP_ERROR", "Không thể xử lý yêu cầu."))
        response = error.get_response()
        response.data = app.json.dumps({"error": {"code": code, "message": message}})
        response.content_type = "application/json"
        return response

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify(error={"code": "INTERNAL_ERROR", "message": "Đã xảy ra lỗi. Vui lòng thử lại."}), 500

    @app.after_request
    def response_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers['Referrer-Policy'] = 'no-referrer'
        if response.mimetype == "application/json":
            response.headers["Cache-Control"] = "no-store"
        return response

    if app.config["LOCAL_PUBLIC"]:
        @app.get("/")
        def index():
            return send_file(PUBLIC / "index.html")

        def public_file(directory, filename):
            relative = Path(directory) / filename
            if "\\" in filename or any(part.startswith(".") for part in relative.parts):
                abort(404)
            candidate = (PUBLIC / relative).resolve()
            if not candidate.is_relative_to(PUBLIC) or not candidate.is_file():
                abort(404)
            allowed = relative.as_posix() in PUBLIC_FILES or (
                directory == "assets" and candidate.suffix.lower() in ASSET_SUFFIXES
            )
            if not allowed:
                abort(404)
            return send_file(candidate)

        for directory in ("css", "js", "assets", "vendor"):
            app.add_url_rule(
                f"/{directory}/<path:filename>", f"public_{directory}",
                lambda filename, directory=directory: public_file(directory, filename), methods=["GET"],
            )

    return app
