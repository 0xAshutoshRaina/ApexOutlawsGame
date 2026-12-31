"""Rebuild the complete GLB library with Blender 4.5 LTS or its bpy package."""

from pathlib import Path
from runpy import run_path


if __name__ == "__main__":
    # Each exporter starts from an empty background scene and can also run independently.
    for kit in ("player", "bikes", "traffic", "scenery", "structures", "stage"):
        run_path(str(Path(__file__).with_name(f"export_{kit}.py")), run_name="__main__")
