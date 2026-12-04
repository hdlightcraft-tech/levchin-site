"""Smoke-test PHP over loopback using an isolated, unconfigured installation."""
import http.client
import json
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
import time

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as tmp:
    staging = Path(tmp)
    www = staging / "www"
    private = staging / "levchin-private"
    private.mkdir()
    shutil.copytree(root / "api", www / "api")
    shutil.copytree(root / "tools/forms", www / "tools/forms")
    shutil.copy(private.parent / "www/tools/forms/config.example.php", private / "forms.php")
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    server = subprocess.Popen([sys.argv[1] if len(sys.argv)>1 else "php", "-S", f"127.0.0.1:{port}", "-t", str(www)],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for attempt in range(50):
            try:
                with socket.create_connection(("127.0.0.1", port), timeout=.2):
                    break
            except OSError:
                time.sleep(.1)
        for method, path, body, origin, mime, status in [
            ("GET","forms",None,"","",405),
            ("POST","forms","{}","https://other.invalid","application/json",403),
            ("POST","forms","example","https://levchin.fr","text/plain",415),
            ("POST","forms","x"*12289,"https://levchin.fr","application/json",413),
            ("POST","forms","not json","https://levchin.fr","application/json",400),
            ("GET","widget",None,"","",200),
        ]:
            client = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
            try:
                client.request(method,"/api/"+path+".php",body,{"Host":"levchin.fr","Origin":origin,"Content-Type":mime})
                response = client.getresponse()
                assert response.status == status
                expected = {"contact":"","newsletter":""} if path == "widget" else {"success":False}
                assert json.load(response) == expected
                print(method, path, response.status)
            finally:
                client.close()
    finally:
        server.terminate()
        server.wait()

