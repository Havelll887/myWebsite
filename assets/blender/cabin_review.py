"""Render-only horizon for comparing roof coverage from a fixed point in Blender.

Run against an older saved cabin with --baseline to render a matched view.
Nothing here is written to the editable model or the website.
"""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

if not bpy.app.background:
    raise RuntimeError("Use a separate Blender background process")


def horizon(scene):
    # Only camera rays see the colour bands. Indirect light and reflections
    # still use the same studio environment as the original facade review.
    world = scene.world.copy()
    world.name = "檐口比较 · 水平线"
    nodes,links = world.node_tree.nodes,world.node_tree.links
    view = nodes.new("ShaderNodeTexCoord").outputs["Generated"]
    axes = nodes.new("ShaderNodeSeparateXYZ")
    links.new(view,axes.inputs[0])
    def math_node(op,a,b):
        node = nodes.new("ShaderNodeMath")
        node.operation = op
        for i,v in enumerate((a,b)):
            if isinstance(v,(int,float)):
                node.inputs[i].default_value = v
            else:
                links.new(v,node.inputs[i])
        return node.outputs[0]

    h = math_node("ADD",math_node("MULTIPLY",axes.outputs[2],.5),.5)
    bands = nodes.new("ShaderNodeValToRGB")
    links.new(h,bands.inputs[0])
    ramp = bands.color_ramp
    ramp.elements.remove(ramp.elements[1])
    for pos,col in [(0,(.02,.066,.18)),(.34,(.022,.36,.49)),(.477,(.027,.224,.423)),
                    (.4998,(.117,.32,.56)),(.5,(1.67,.924,.479)),(.574,(1,.516,.29)),
                    (.678,(.45,.526,.899)),(.86,(.123,.3,.73)),(1,(.049,.115,.42))]:
        e = ramp.elements.new(pos) if pos else ramp.elements[0]
        e.color = (*col,1)
    # A small low sun is a common reference between the two viewpoints.
    dot = nodes.new("ShaderNodeVectorMath")
    dot.operation = 'DOT_PRODUCT'
    links.new(view,dot.inputs[0])
    dot.inputs[1].default_value = Vector((-.98,-.189,.102)).normalized()
    mix = nodes.new("ShaderNodeMixRGB")
    mix.blend_type = 'ADD'
    strength = math_node("MULTIPLY",math_node("SUBTRACT",dot.outputs["Value"],.9994),2100)
    links.new(strength,mix.inputs[0])
    links.new(bands.outputs[0],mix.inputs[1])
    mix.inputs[2].default_value = (5,3,1.1,1)
    bg = nodes.new("ShaderNodeBackground")
    links.new(mix.outputs[0],bg.inputs[0])
    blend = nodes.new("ShaderNodeMixShader")
    links.new(nodes.new("ShaderNodeLightPath").outputs["Is Camera Ray"],blend.inputs[0])
    links.new(nodes["Background"].outputs[0],blend.inputs[1])
    links.new(bg.outputs[0],blend.inputs[2])
    out = next(n for n in nodes if n.type=="OUTPUT_WORLD")
    links.new(blend.outputs[0],out.inputs[0])
    return world


def sea_camera(key):
    h = .33+(1.21 if key=="seated" else 1.60)
    return (-5.92,6.95,h),(-10,6.95,h+.51),14


def baseline():
    if not bpy.data.filepath:
        raise RuntimeError("Load the pre-revision Blender file for the matched view")
    scene = bpy.context.scene
    scene.world = horizon(scene)
    bpy.data.objects["渲染用延伸坡地"].hide_render = True
    reviews = Path(__file__).resolve().parents[2] / "docs/dawn-bay/reviews/cabin-t1/facade"
    reviews.mkdir(parents=True,exist_ok=True)
    scene.cycles.samples = 16
    for key in ("seated","standing"):
        p,target,lens = sea_camera(key)
        camera=scene.camera
        camera.location = p
        camera.rotation_euler = (Vector(target)-Vector(p)).to_track_quat('-Z','Y').to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(reviews/(key+"-before.png"))
        bpy.ops.render.render(write_still=True)


if __name__=="__main__" and "--baseline" in sys.argv:
    baseline()
