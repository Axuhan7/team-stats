#!/usr/bin/env python3
"""Static server that forces attachment downloads for spreadsheet files."""

from __future__ import annotations

import mimetypes
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


ROOT = os.path.dirname(os.path.abspath(__file__))
ATTACHMENT_SUFFIXES = (".xlsx", ".csv")


class DownloadHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        path = self.translate_path(self.path.split("?", 1)[0].split("#", 1)[0])
        if path.lower().endswith(ATTACHMENT_SUFFIXES) and os.path.isfile(path):
            name = os.path.basename(path)
            self.send_header(
                "Content-Disposition",
                f'attachment; filename="{name}"; filename*=UTF-8\'\'{name}',
            )
            self.send_header("Cache-Control", "no-store")
            ctype, _ = mimetypes.guess_type(path)
            if path.lower().endswith(".xlsx"):
                ctype = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            elif path.lower().endswith(".csv"):
                ctype = "text/csv; charset=utf-8"
            if ctype:
                # Override default type for attachment responses
                self.send_header("Content-Type", ctype)
        super().end_headers()

    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))


def main():
    port = int(os.environ.get("PORT", "8765"))
    httpd = ThreadingHTTPServer(("127.0.0.1", port), partial(DownloadHandler))
    print(f"Serving {ROOT} on http://127.0.0.1:{port}/")
    httpd.serve_forever()


if __name__ == "__main__":
    main()
