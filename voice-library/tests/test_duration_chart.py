"""The recording-lengths chart for the blog: bucket edges and a valid picture. Uses made-up lengths only."""
import importlib.util
from pathlib import Path
from xml.etree import ElementTree

spec = importlib.util.spec_from_file_location("duration_chart", Path(__file__).resolve().parents[1] / "tools" / "duration_chart.py")
dc = importlib.util.module_from_spec(spec); spec.loader.exec_module(dc)


def test_buckets_and_edges():
    mins = [0.5, 1, 3, 5, 10, 15, 30, 45, 46, 120]
    counts = dc.bucketize([m * 60 for m in mins])
    assert counts == [1, 2, 2, 3, 2]   # 1 and 5 and 15 and 45 minutes fall in the bucket that ends there; over 45 is separate
    assert sum(counts) == len(mins)


def test_svg_is_valid_and_states_the_long_ones():
    durations = [m * 60 for m in [0.5] * 100 + [3] * 80 + [10] * 40 + [30] * 20 + [60] * 5]
    svg = dc.render_svg(durations)
    ElementTree.fromstring(svg)   # well-formed
    assert "245 recordings" in svg and ">5 over 45 min<" in svg and "≈ 5 hours" in svg
