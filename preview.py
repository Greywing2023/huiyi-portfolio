from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os, webbrowser
os.chdir(Path(__file__).resolve().parent)
print("Preview: http://127.0.0.1:8000 (Ctrl+C to stop)")
webbrowser.open("http://127.0.0.1:8000")
ThreadingHTTPServer(("127.0.0.1", 8000), SimpleHTTPRequestHandler).serve_forever()
