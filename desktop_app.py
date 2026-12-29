"""Standalone desktop launcher for Koshly (used by PyInstaller .exe builds).

Starts the local Flask server strictly on 127.0.0.1 using an ephemeral port
and opens Koshly in a dedicated app window (Edge/Chrome --app mode or pywebview).
User vault data and secret key are stored under %LOCALAPPDATA%\\Koshly on Windows.
"""
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

from werkzeug.serving import make_server

from app import app
import server_vault as vault


def _pick_free_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def _wait_for_server(port, timeout=10.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with socket.create_connection(('127.0.0.1', port), timeout=0.4):
                return True
        except OSError:
            time.sleep(0.1)
    return False


def _find_chromium_browser():
    candidates = [
        shutil.which('msedge'),
        shutil.which('chrome'),
        shutil.which('google-chrome'),
        shutil.which('chromium'),
    ]
    if sys.platform == 'win32':
        for base in (os.environ.get('PROGRAMFILES(X86)'), os.environ.get('PROGRAMFILES'), os.environ.get('LOCALAPPDATA')):
            if not base:
                continue
            candidates.extend([
                os.path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
                os.path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'),
            ])
    for path in candidates:
        if path and os.path.exists(path):
            return path
    return None


def main():
    port = _pick_free_port()
    url = f'http://127.0.0.1:{port}/'

    server = make_server('127.0.0.1', port, app, threaded=True)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    _wait_for_server(port)

    # Prefer pywebview if bundled for a pure native window
    try:
        import webview  # type: ignore
        webview.create_window('Koshly V12 — Personal Money OS', url, width=1280, height=840, min_size=(380, 600))
        webview.start()
        server.shutdown()
        return
    except ImportError:
        pass

    browser = _find_chromium_browser()
    if browser:
        profile_dir = vault.get_data_dir() / 'browser_profile'
        profile_dir.mkdir(parents=True, exist_ok=True)
        proc = subprocess.Popen([
            browser,
            f'--app={url}',
            f'--user-data-dir={profile_dir}',
            '--window-size=1280,840',
            '--no-first-run',
            '--no-default-browser-check',
        ])
        try:
            proc.wait()
        except KeyboardInterrupt:
            proc.terminate()
    else:
        webbrowser.open(url)
        try:
            while thread.is_alive():
                time.sleep(0.5)
        except KeyboardInterrupt:
            pass

    server.shutdown()


if __name__ == '__main__':
    main()
