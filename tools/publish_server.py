import base64
import json
import subprocess
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT_DIR = Path(__file__).resolve().parent.parent

SECTION_TO_JSON = {
    "news-views": ROOT_DIR / "data" / "news-views.json",
    "students": ROOT_DIR / "data" / "students.json",
    "ladies": ROOT_DIR / "data" / "ladies.json",
    "bhakti": ROOT_DIR / "data" / "bhakti.json",
    "trading": ROOT_DIR / "data" / "trading.json",
    "general": ROOT_DIR / "data" / "general.json",
    "stats": ROOT_DIR / "data" / "stats.json",
}


class PublishHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def _send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != "/api/publish":
            self._send_json(404, {"ok": False, "error": "Unknown endpoint"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8")
            data = json.loads(raw)
            section = data.get("section", "")
            item = data.get("item")
            img_rel_path = (data.get("imagePath") or "").strip()
            img_base64 = data.get("imageBase64") or ""
            if section not in SECTION_TO_JSON or not isinstance(item, dict):
                self._send_json(400, {"ok": False, "error": "Invalid section or item payload"})
                return
            saved_image_msg = "No new image file"
            if img_base64 and img_rel_path:
                clean_rel = img_rel_path.lstrip("/")
                if clean_rel.startswith("../"):
                    clean_rel = clean_rel[3:]
                target_img = (ROOT_DIR / clean_rel).resolve()
                if ROOT_DIR not in target_img.parents and target_img != ROOT_DIR:
                    self._send_json(400, {"ok": False, "error": "Invalid image path"})
                    return
                target_img.parent.mkdir(parents=True, exist_ok=True)
                b64_part = img_base64.split(",", 1)[1] if "," in img_base64 else img_base64
                target_img.write_bytes(base64.b64decode(b64_part))
                saved_image_msg = f"Saved {clean_rel}"
            json_path = SECTION_TO_JSON[section]
            json_path.parent.mkdir(parents=True, exist_ok=True)
            if json_path.exists():
                existing = json.loads(json_path.read_text(encoding="utf-8"))
                if not isinstance(existing, list):
                    self._send_json(400, {"ok": False, "error": f"{json_path.name} is not a JSON array"})
                    return
            else:
                existing = []
            existing.insert(0, item)
            json_path.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            commit_msg = f"Add {section} item: {item.get('id', 'entry')}"
            subprocess.run(["git", "add", "data/*", "assets/*"], cwd=ROOT_DIR, check=True)
            subprocess.run(["git", "commit", "-m", commit_msg], cwd=ROOT_DIR, check=True)
            push_res = subprocess.run(["git", "push"], cwd=ROOT_DIR, capture_output=True, text=True, check=True)
            self._send_json(200, {
                "ok": True,
                "message": f"Published to {json_path.relative_to(ROOT_DIR)} ({saved_image_msg}) and pushed to GitHub.",
                "gitOutput": (push_res.stdout or push_res.stderr).strip(),
            })
        except subprocess.CalledProcessError as e:
            err_out = (e.stderr or e.stdout or str(e)).strip()
            self._send_json(500, {"ok": False, "error": f"Git command failed: {err_out}"})
        except Exception as e:
            self._send_json(500, {"ok": False, "error": str(e)})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8080), PublishHandler)
    print("Serving idotbig at http://localhost:8080 (Post & Push enabled)")
    server.serve_forever()
