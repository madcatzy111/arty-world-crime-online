# -*- coding: utf-8 -*-
"""Blender 2.79b: open this file in Text Editor and press Alt-P once per session."""
import bpy, os, runpy
from bpy.props import BoolProperty,EnumProperty,IntProperty,StringProperty
base=os.path.dirname(bpy.path.abspath(globals().get('__file__','') or '//panel.py'))
if getattr(bpy.context.space_data,'text',None) and bpy.context.space_data.text.filepath:
    base=os.path.dirname(bpy.path.abspath(bpy.context.space_data.text.filepath))
S=bpy.types.Scene
def items(keys):return [(k,k,'') for k in keys]
S.bp_scope=EnumProperty(name='Meshes',items=items(['SELECTED','HERO','TRAIN','ALL']),default='HERO')
S.bp_mode=EnumProperty(name='Bake pass',items=items(['COMBINED','DIFFUSE']))
S.bp_night=BoolProperty(name='Night lights')
S.bp_size=EnumProperty(name='Pixels',items=items(['2048','4096','512']))
S.bp_samples=IntProperty(name='Samples',min=1,max=4096,default=32)
S.bp_start=IntProperty(name='Start',min=0,default=0)
S.bp_limit=IntProperty(name='Count (0 = all)',min=0,default=0)
S.bp_out=StringProperty(name='Output',subtype='DIR_PATH',default=os.path.join(base,'Baked'))
class BP_OT_Run(bpy.types.Operator):
    bl_idname='bp.atlas'
    bl_label='Bang Phli Atlas'
    action=StringProperty()
    def execute(self,context):
        s=context.scene
        try:
            run=runpy.run_path(os.path.join(base,'Bake279.py'),run_name='bpkit')['batch']
            run.__globals__.update(ACTION=self.action,SCOPE=s.bp_scope,MODE=s.bp_mode,NIGHT=s.bp_night,
                SIZE=int(s.bp_size),SAMPLES=s.bp_samples,START=s.bp_start,LIMIT=s.bp_limit,
                MARGIN=8 if int(s.bp_size)>=2048 else 2,OUTPUT=bpy.path.abspath(s.bp_out))
            run(s)
        except Exception as e:
            import traceback
            traceback.print_exc()
            self.report({'ERROR'},str(e))
            return {'CANCELLED'}
        self.report({'INFO'},'Finished. Existing GLBs are skipped.')
        return {'FINISHED'}
class BP_PT_Atlas(bpy.types.Panel):
    bl_space_type='VIEW_3D'
    bl_region_type='TOOLS'
    bl_category='Arty'
    bl_label='Bang Phli | Cycles'
    def draw(self,context):
        ui=self.layout
        for p in ('bp_night','bp_scope','bp_mode','bp_size','bp_samples','bp_start','bp_limit','bp_out'):
            ui.prop(context.scene,p)
        for key,title in [('LIGHT','Apply lighting'),('UV','Unwrap copies'),('BAKE','Bake PNG + GLB')]:
            ui.operator('bp.atlas',text=title).action=key
if __name__=='__main__':
    for cls in (BP_OT_Run,BP_PT_Atlas):
        old=getattr(bpy.types,cls.__name__,None)
        if old:bpy.utils.unregister_class(old)
        bpy.utils.register_class(cls)
