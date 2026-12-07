import re
import subprocess
import unittest
from pathlib import Path


class ProjectTests(unittest.TestCase):
    def test_javascript_syntax(self):
        for file in Path(".").glob("*.js"):
            with self.subTest(file=file.name):
                result = subprocess.run(["node", "--check", str(file)], capture_output=True, text=True)
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_python_syntax(self):
        code = Path("main.py").read_text(encoding="utf-8-sig")
        compile(code, "main.py", "exec")

    def test_index_scripts_exist(self):
        html = Path("index.html").read_text(encoding="utf-8-sig")
        for src in re.findall(r'<script[^>]*\ssrc=["\']([^"\']+)["\']', html):
            if src.startswith(("http:", "https:", "//")):
                continue
            path = src.split("?")[0].lstrip("/")
            with self.subTest(script=path):
                self.assertTrue(Path(path).is_file(), f"Немає файлу {path}")


if __name__ == "__main__":
    unittest.main()
