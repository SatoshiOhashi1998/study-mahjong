import sys
import os
import webbrowser
import threading
from flask import Flask, render_template
import pandas as pd
from dotenv import load_dotenv

def resource_path(relative_path):
    """PyInstaller exe化時のリソースパス解決"""
    try:
        base_path = sys._MEIPASS
    except Exception:
        base_path = os.path.abspath(".")
    return os.path.join(base_path, relative_path)

# .envファイルのパスもresource_pathで解決（exe化対応）
load_dotenv(resource_path('.env'))

def create_app():
    app = Flask(__name__, template_folder=resource_path("templates"))

    @app.route('/mahjong')
    def mahjong():
        # 環境変数からファイルパスを取得
        env_vars = {
            'main_data': os.getenv('MAIN_DATA'),
            'versus_two': os.getenv('VERSUS_TWO'),
            'no_tenpai': os.getenv('NO_TENPAI'),
            'deal_in_rate': os.getenv('DEAL_IN_RATE'),
            'hanchan_earnings': os.getenv('HANCHAN_EARNINGS'),
            'riichi_ev': os.getenv('RIICHI_EV'),
            'open_hand_ev': os.getenv('OPEN_HAND_EV'),
        }

        send_data = {}

        for label, path in env_vars.items():
            if path:
                full_path = resource_path(path)  # pathを絶対パスに変換
                if os.path.exists(full_path):
                    try:
                        df = pd.read_csv(full_path)
                        send_data[label] = df.to_dict(orient='records')
                    except Exception as e:
                        print(f"Error reading {full_path}: {e}")
                        send_data[label] = []
                else:
                    print(f"File not found: {full_path}")
                    send_data[label] = []
            else:
                send_data[label] = []

        return render_template('mahjong.html', data=send_data)

    return app

def main():
    app = create_app()
    threading.Timer(1.0, lambda: webbrowser.open("http://127.0.0.1:5000/mahjong")).start()
    app.run()

if __name__ == '__main__':
    main()
