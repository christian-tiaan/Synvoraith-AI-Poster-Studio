"""Smoke tests for the free Pillow poster generator."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
GENERATOR = ROOT / "scripts" / "generate_poster.py"
EXPECTED = {
    "portrait": (768, 960),
    "square": (900, 900),
    "landscape": (1200, 628),
    "story": (640, 1136),
}


class PosterGeneratorTests(unittest.TestCase):
    def test_all_supported_formats_export_valid_png_and_metadata(self):
        with tempfile.TemporaryDirectory() as tmp:
            for fmt, dimensions in EXPECTED.items():
                with self.subTest(format=fmt):
                    output = Path(tmp) / f"{fmt}.png"
                    subprocess.run(
                        [
                            sys.executable, str(GENERATOR),
                            "--prompt", "Organic agriculture and intelligent technology",
                            "--format", fmt,
                            "--headline", "GROW SMART\nBUILD BETTER",
                            "--support", "A practical visual message for modern businesses.",
                            "--output", str(output),
                        ],
                        check=True,
                        cwd=ROOT,
                        capture_output=True,
                        text=True,
                    )
                    self.assertTrue(output.is_file())
                    with Image.open(output) as image:
                        self.assertEqual(image.format, "PNG")
                        self.assertEqual(image.size, dimensions)
                    metadata_path = output.with_suffix(".json")
                    self.assertTrue(metadata_path.is_file())
                    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
                    self.assertEqual(metadata["format"], fmt)
                    self.assertEqual(metadata["prompt"], "Organic agriculture and intelligent technology")
                    self.assertIn("not a trained text-to-image model", metadata["generator"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
