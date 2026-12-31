"""Rebuild the two source GLBs with Blender 4.5 LTS, from any working directory.

    python tools/blender/export_player.py  # with the official bpy wheel
    blender -b --python-exit-code 1 --python tools/blender/export_player.py
"""

import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from pilot import rider
from vxr import motorcycle


def finish(name, rgb, roughness, metal=0, *, emission=None, alpha=1):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.use_backface_culling = alpha == 1
    shader = material.node_tree.nodes["Principled BSDF"].inputs
    channels = [n / 255 for n in bytes.fromhex(rgb)]
    linear = [n / 12.92 if n <= 0.04045 else ((n + 0.055) / 1.055) ** 2.4 for n in channels]
    shader["Base Color"].default_value = (*linear, 1)
    shader["Metallic"].default_value = metal
    shader["Roughness"].default_value = roughness
    if emission:
        shader["Emission Color"].default_value = (*emission, 1)
        shader["Emission Strength"].default_value = 1
    if alpha < 1:
        material.surface_render_method = "BLENDED"
        shader["Alpha"].default_value = alpha
    material.diffuse_color = (*linear, alpha)


def export(filename, parts):
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.object().select_set(True)
    path = Path(__file__).resolve().parents[2] / "assets" / filename
    path.parent.mkdir(exist_ok=True)
    status = bpy.ops.export_scene.gltf(
        filepath=str(path), use_selection=True, export_format="GLB", export_yup=True,
        export_texcoords=True, export_normals=True, export_animations=False,
        export_skins=False, export_morph=False, export_cameras=False, export_lights=False,
    )
    if "FINISHED" not in status:
        raise RuntimeError(f"Could not export {path}: {status}")
    triangles = sum(len(obj.data.loop_triangles) for obj in bpy.context.selected_objects)
    print(f"{filename}: {triangles:,} triangles, {path.stat().st_size:,} bytes")


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Run in background mode (-b); the exporter starts with an empty scene.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    finish("Paint", "e22616", 0.21, 0.37)
    finish("Suit", "e22616", 0.47)
    finish("Ivory", "fff3d8", 0.36, 0.08)
    finish("Amber", "ffac48", 0.30, 0.36)
    finish("Leather", "232532", 0.67)
    finish("Carbon", "292e3a", 0.34, 0.31)
    finish("Cavity", "090b13", 0.55)
    finish("Alloy", "b9c0c9", 0.31, 0.77)
    finish("Visor", "274c71", 0.10, 0.65)
    finish("Windscreen", "18263f", 0.135, 0.19, alpha=0.66)
    finish("Lens", "681329", 0.18, 0.41)
    finish("Headlight", "c1ebff", 0.19, emission=(0.61, 0.86, 1))
    finish("BrakeLight", "ff1620", 0.16, emission=(1, 0.009, 0.007))
    export("player-bike.glb", motorcycle())
    export("player-rider.glb", rider())
