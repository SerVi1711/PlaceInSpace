import unittest
from pathlib import Path


def read(path):
    return Path(path).read_text(encoding="utf-8-sig", errors="ignore")


def all_text():
    parts = []
    for pattern in ["*.html", "*.js", "*.css"]:
        for file in Path(".").glob(pattern):
            parts.append(read(file))
    return "\n".join(parts).lower()


def has_any(words):
    text = all_text()
    return any(word in text for word in words)


class Scrum57Tests(unittest.TestCase):
    def test_01_index_exists(self):
        self.assertTrue(Path("index.html").is_file())

    def test_02_viewport_meta_for_mobile(self):
        self.assertTrue(has_any(['name="viewport"', "name='viewport'"]))

    def test_03_responsive_css(self):
        self.assertTrue(has_any(["@media", "innerwidth", "matchmedia"]))

    def test_04_kepler_file_exists(self):
        self.assertTrue(Path("kepler.js").is_file())

    def test_05_kepler_laws_mentioned(self):
        self.assertTrue(has_any(["kepler", "кеплер"]))

    def test_06_excursion_mentioned(self):
        self.assertTrue(has_any(["екскурс", "excursion", "tour"]))

    def test_07_configurations_mentioned(self):
        self.assertTrue(has_any(["конфігурац", "configuration", "config"]))

    def test_08_pause_mentioned(self):
        self.assertTrue(has_any(["пауза", "pause"]))

    def test_09_angle_180_present(self):
        self.assertTrue(has_any(["180"]))

    def test_10_server_files_not_empty(self):
        self.assertTrue(read("main.py").strip())
        self.assertTrue(read("requirements.txt").strip())

    def test_11_html_has_title(self):
        self.assertTrue(has_any(["<title>"]))

    def test_12_kepler_script_is_used(self):
        self.assertTrue(has_any(["kepler.js"]))

    def test_13_angle_90_present(self):
        self.assertTrue(has_any(["90"]))

    def test_14_arrows_mentioned(self):
        self.assertTrue(has_any(["стріл", "arrow"]))

    def test_15_server_framework_used(self):
        text = read("main.py").lower()
        self.assertTrue(any(w in text for w in
                            ["fastapi", "flask", "uvicorn", "http.server", "django"]))


if __name__ == "__main__":
    unittest.main()
