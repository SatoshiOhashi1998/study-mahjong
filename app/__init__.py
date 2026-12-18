import os
from pathlib import Path

from flask import Flask, jsonify

from app.services.mahjong_db import init_database
from app.views.mahjong_api import mahjong_api


def create_app(test_config=None):
    app = Flask(__name__, static_folder=None)
    app.config.update(
        MAHJONG_IMAGE_DIR=os.getenv("MAHJONG_IMAGE_DIR", ""),
        MAHJONG_DB_PATH=os.getenv("MAHJONG_DB_PATH", ""),
        JSON_AS_ASCII=False,
        MAX_CONTENT_LENGTH=2 * 1024 * 1024,
    )
    if test_config:
        app.config.update(test_config)

    app.register_blueprint(mahjong_api, url_prefix="/api/mahjong")

    @app.get("/api/health")
    def health():
        image_dir = Path(app.config["MAHJONG_IMAGE_DIR"]).expanduser() if app.config["MAHJONG_IMAGE_DIR"] else None
        return jsonify({
            "status": "ok",
            "image_directory_configured": image_dir is not None,
            "image_directory_available": bool(image_dir and image_dir.is_dir()),
        })

    if not app.config.get("TESTING"):
        init_database(app.config["MAHJONG_DB_PATH"] or None)

    return app
