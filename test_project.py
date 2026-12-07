import re
import subprocess
import unittest
from pathlib import Path


def read(name):
    return Path(name).read_text(encoding="utf-8-sig")


class ProjectTests(unittest.TestCase):
    def test_01_javascript_syntax(self):
        for file in Path(".").glob("*.js"):
            with self.subTest(file=file.name):
                result = subprocess.run(["node", "--check", str(file)], capture_output=True, text=True)
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_02_python_syntax(self):
        compile(read("main.py"), "main.py", "exec")

    def test_03_index_scripts_exist(self):
        for src in re.findall(r'<script[^>]*\ssrc=["\']([^"\']+)["\']', read("index.html")):
            if src.startswith(("http:", "https:", "//")):
                continue
            path = src.split("?")[0].lstrip("/")
            with self.subTest(script=path):
                self.assertTrue(Path(path).is_file())

    def test_04_index_has_html_tag(self):
        self.assertIn("<html", read("index.html").lower())

    def test_05_index_has_body(self):
        self.assertIn("<body", read("index.html").lower())

    def test_06_main_js_files_exist(self):
        for name in ["app.js", "kepler.js", "planetcard.js", "results.js", "texts.js"]:
            with self.subTest(file=name):
                self.assertTrue(Path(name).is_file())

    def test_07_js_files_not_empty(self):
        for file in Path(".").glob("*.js"):
            with self.subTest(file=file.name):
                self.assertTrue(read(file).strip())

    def test_08_requirements_not_empty(self):
        self.assertTrue(read("requirements.txt").strip())

    def test_09_readme_not_empty(self):
        self.assertTrue(read("README.md").strip())

    def test_10_no_merge_conflicts(self):
        for pattern in ["*.js", "*.py", "*.html"]:
            for file in Path(".").glob(pattern):
                with self.subTest(file=file.name):
                    text = file.read_text(encoding="utf-8", errors="ignore")
                    self.assertIsNone(re.search(r"^(<{7}|>{7}) ", text, re.MULTILINE))
