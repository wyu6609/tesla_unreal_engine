"""Generate local Unreal 5.9 commercial finishes. Epic template assets remain unmodified."""
import os
import unreal as u

assets = u.EditorAssetLibrary
api = u.MaterialEditingLibrary
directory = '/Game/ConceptCar/Car/Assets/'
P = u.MaterialProperty

def build(name, template):
    path = directory + name
    if assets.does_asset_exist(path):
        return assets.load_asset(path)
    return assets.duplicate_asset(directory + template, path)

def node(kind, x, y, **settings):
    n = api.create_material_expression(mat, getattr(u, 'MaterialExpression' + kind), x, y)
    for k,v in settings.items():
        n.set_editor_property(k,v)
    return n

def plug(n, prop, pin=''):
    assert api.connect_material_property(n, pin, prop), str(prop)

def param(name, value, y):
    return node('ScalarParameter',-480,y,parameter_name=name,default_value=value)

def shader(code, inputs, output, y):
    pins = []
    for name in inputs:
        pin = u.CustomInput()
        pin.set_editor_property('input_name',name)
        pins.append(pin)
    expr = node('Custom',-260,y,code=code,inputs=pins,output_type=getattr(u.CustomMaterialOutputType,'CMOT_FLOAT'+str(output)))
    for key,val in inputs.items():
        assert api.connect_material_expressions(val,'',expr,key), key
    return expr

def save():
    mat.set_editor_property("two_sided",True)
    api.recompile_material(mat)
    assert assets.save_loaded_asset(mat,False)
    u.log("FLUX built "+mat.get_name())

# Keep the previously imported cube available on machines without the local
# HDR. Import its replacement only when Tools/Softboxes.py was run again.
hdr = os.path.join(u.Paths.convert_relative_path_to_full(u.Paths.project_saved_dir()), 'Softboxes4K.hdr')
cube = os.path.join(u.Paths.convert_relative_path_to_full(u.Paths.project_content_dir()), 'Flux','Softboxes4K.uasset')
if not os.path.isfile(cube) and not os.path.isfile(hdr):
    import runpy
    generator = os.path.join(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()), 'Tools', 'Softboxes.py')
    runpy.run_path(generator)['build'](hdr)
if os.path.isfile(hdr) and (not os.path.isfile(cube) or os.path.getmtime(hdr)>os.path.getmtime(cube)):
    task = u.AssetImportTask()
    for key,value in dict(filename=hdr,destination_path='/Game/Flux',automated=True,save=True,
                          replace_existing=True).items():
        task.set_editor_property(key,value)
    u.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    assert isinstance(assets.load_asset('/Game/Flux/Softboxes4K'),u.TextureCube)

# A smooth pearl base and a separate clear coat. No inherited smudge or
# flake normal texture. At vehicle scale resolve the pearlescent layer as
# a low-contrast angular tint, not subpixel normal impulses.
mat=build("M_FluxPearl","M_CarPaint")
api.delete_all_material_expressions(mat)
mat.set_editor_property("shading_model",u.MaterialShadingModel.MSM_CLEAR_COAT)
mat.set_editor_property("blend_mode",u.BlendMode.BLEND_OPAQUE)
base=node('VectorParameter',-770,-250,parameter_name='PaintColor',default_value=u.LinearColor(.845,.84,.819,1))
plug(shader("""
float facing=saturate(abs(dot(normalize(eye),normalize(ng))));
return lerp(base.rgb, float3(.798,.845,.873), pow(1.-facing,2.2));
""",{'eye':node('CameraVectorWS',-730,-450),'ng':node('PixelNormalWS',-730,-350),'base':base},3,-420),P.MP_BASE_COLOR)
plug(param('PearlMetal',.085,-190),P.MP_METALLIC)
plug(param('BaseRough',.32,-90),P.MP_ROUGHNESS)
plug(param('CoatWeight',1.0,90),P.MP_CUSTOM_DATA0)
plug(param('CoatPolish',.092,180),P.MP_CUSTOM_DATA1)
plug(node('Constant3Vector',-230,460,constant=u.LinearColor(0,0,1,1)),P.MP_NORMAL)
save()

mat=build('M_StudioWindow','M_Glass')
mat.set_editor_property('shading_model',u.MaterialShadingModel.MSM_DEFAULT_LIT)
api.delete_all_material_expressions(mat)
mat.set_editor_property('blend_mode',u.BlendMode.BLEND_TRANSLUCENT)
mat.set_editor_property('translucency_lighting_mode',u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
mat.set_editor_property('refraction_method',u.RefractionMode.RM_INDEX_OF_REFRACTION)
plug(param('GlassIOR',1.52,410),P.MP_REFRACTION)
plug(param('Tint',.32,120),P.MP_OPACITY)
plug(param('Polish',.045,-60),P.MP_ROUGHNESS)
plug(param('GlassSpecular',.532,-210),P.MP_SPECULAR)
plug(node('Constant3Vector',-480,-400,constant=u.LinearColor(.008,.013,.017,1)),P.MP_BASE_COLOR)
tint=node('VectorParameter',-700,650,parameter_name='Transmission',default_value=u.LinearColor(.49,.58,.61,1))
sheet=node('ThinTranslucentMaterialOutput',-250,650)
assert api.connect_material_expressions(tint,'',sheet,'TransmittanceColor')
# Leave a controlled fraction of the background available through this
# single sheet. Otherwise dense studio reflections hide the entire cabin.
assert api.connect_material_expressions(param('Coverage',.72,910),'',sheet,'SurfaceCoverage')
mat.set_editor_property('shading_model',u.MaterialShadingModel.MSM_THIN_TRANSLUCENT)
save()

grain="""
float2 p = floor(uv * scale);
float3 a = frac(p.xyx * float3(.1031,.1030,.0973));
a += dot(a, a.yzx + 33.33);
float2 g = frac((a.xx+a.yz)*a.zy) - .5;
"""
for rubber in [True,False]:
    mat=build('M_StudioTire' if rubber else 'M_StudioSatin','M_TireRubber')
    api.delete_all_material_expressions(mat)
    uv=node('TextureCoordinate',-840,210)
    params={'uv':uv,'scale':param('GrainDensity',680 if rubber else 1350,530)}
    plug(shader(grain+'return normalize(float3(g*.085,1));',params,3,370),P.MP_NORMAL)
    plug(param('FinishRoughness',.65 if rubber else .40,-160),P.MP_ROUGHNESS)
    if rubber:
        plug(shader(grain+"""
float dust = smoothstep(.28,.5,g.x)*(.4+.6*saturate(sin(uv.x*110)+cos(uv.y*87)));
return float3(.015,.015,.016)+dust*float3(.025,.019,.014);
""",params,3,-425),P.MP_BASE_COLOR)
    else:
        plug(node('VertexColor',-300,-405),P.MP_BASE_COLOR)
    save()

mat=build('M_StudioGrid','M_TireRubber')
api.delete_all_material_expressions(mat)
world=node('WorldPosition',-1150,20)
eye=node('CameraPositionWS',-1150,-170)
focus=param('Inspection',0,1170)
surface={'pos':world,'eyePos':eye,'touch':param('Contact',0,890),
         'axle':param('HalfTrack',81.8,1020),'centre':node('VectorParameter',-920,520,parameter_name='CarShift',default_value=u.LinearColor(0,0,0,1)),
         'baseSize':node('VectorParameter',-920,720,parameter_name='Footprint',default_value=u.LinearColor(120,70,0,1)),
         'inspection':focus}
stone="""
float2 p = pos.xy + float2(.13,.47)*pos.z;
float2 cell = floor(p*3.9);
float3 n = frac(cell.xyx * float3(.1031,.1030,.0973));
n += dot(n, n.yzx + 33.33);
float grain = (frac((n.x+n.y)*n.z)-.5)*(1.-smoothstep(150.,850.,distance(pos,eyePos)));
float patch = sin(.017*p.x+sin(.038*p.y)+cos(.011*p.y)) * sin(.025*p.y-.012*p.x);
"""
plug(shader(stone+'return .59+.027*grain+.016*patch+.23*inspection;',
            {'pos':world,'eyePos':eye,'inspection':focus},1,170),P.MP_ROUGHNESS)
plug(shader('return lerp(.27,.052,inspection);',{'inspection':focus},1,270),P.MP_SPECULAR)
plug(shader(stone+"""
float2 localPos=pos.xy-centre.xy;
float2 wheel=abs(localPos)-float2(144.5,axle);
float2 edge=wheel/float2(12.5,10.5);
float2 penumbra=wheel/float2(29.,24.);
float2 under=localPos/float2(181,78);
float2 footprint=pos.xy/max(baseSize.xy,1.);
float shadow=1.-touch*(.51*exp(-dot(under,under))+.47*exp(-dot(edge,edge))+.32*exp(-dot(penumbra,penumbra)));
shadow*=1.-.52*baseSize.z*exp(-dot(footprint,footprint));
float pool=exp(-dot(pos.xy,pos.xy)*.0000024);
float value=(.038+.012*pool+.002*grain+.0012*patch)*max(.042,shadow);
return value * float3(.75,.84,1.) * lerp(1.,.27,inspection);
""",surface,3,-450),P.MP_BASE_COLOR)
# A single world-anchored floor grid. Units are Unreal centimetres. Filter each
# direction independently and fade at grazing angles before the curved wall.
plug(shader("""
float radius=length(pos.xy);
float back=smoothstep(450.,2800.,radius);
float horizon=exp(-abs(pos.z-170.)*.00095);
float3 slate=lerp(float3(.003,.005,.009),float3(.026,.041,.061),back*horizon);
slate+=inspection*float3(.008,.013,.020);
float2 q=pos.xy;
float2 pixel=max(fwidth(q),.035);
float2 minorDistance=abs(frac(q/50.+.5)-.5)*50.;
float2 majorDistance=abs(frac(q/200.+.5)-.5)*200.;
float2 minorWidth=max(.095,pixel*.46);
float2 majorWidth=max(.16,pixel*.64);
float2 minor=(1.-smoothstep(minorWidth*.15,minorWidth+pixel*.6,minorDistance))*(1.-smoothstep(4.,17.,pixel));
float2 major=(1.-smoothstep(majorWidth*.15,majorWidth+pixel*.6,majorDistance))*(1.-smoothstep(16.,60.,pixel));
float2 lines=max(minor*.048,major*.096);
float2 under=(q-centre.xy)/float2(193.,84.);
float shade=1.-touch*.92*exp(-dot(under,under));
float fade=(1.-smoothstep(630.,2450.,radius))*lerp(1.,.44,inspection);
return slate+showGrid*shade*fade*max(lines.x,lines.y)*float3(.57,.79,.95);
""",{'pos':world,'inspection':focus,'touch':surface['touch'],'centre':surface['centre'],
     'showGrid':param('ShowGrid',1,750)},3,380),P.MP_EMISSIVE_COLOR)
save()

# All rigid internals share one draw material. UV1 carries metal and roughness,
# UV2 carries light intensity and finish/cavity, UV3 holds local coordinates.
mat=build('M_FluxMachined','M_TireRubber')
api.delete_all_material_expressions(mat)
albedo=node('VertexColor',-950,-550)
surface=node('TextureCoordinate',-950,-180,coordinate_index=1)
state=node('TextureCoordinate',-950,100,coordinate_index=2)
coord=node('TextureCoordinate',-950,320,coordinate_index=3)
bind=node('TextureCoordinate',-950,720,coordinate_index=0)
wear=shader("""
float3 n=float3(xy,-2.-state.x);
return state.x<-.9 ? smoothstep(.008,.12,1.-dot(n,n)) : 0.;
""",{'state':state,'xy':bind},1,730)
plug(shader("""
// The cavity range is [0, .263]. A tiny interpolation undershoot at an
// integer must never wrap to almost 100 percent occlusion or a different finish.
float process=round(state.y);
float cavity=max(0.,state.y-process);
float3 base=paint.rgb*(1.-.82*cavity);
if (process==4.) {
    // Enamelled windings retain their authored color and get warm highlights.
    base=lerp(base,float3(.78,.295,.103),.21);
}
if (process==5.) base*=float3(.82,.74,.76);
if (process==7.) base*=1.14;
return lerp(base,base*1.09+.025,polish);
""",{'paint':albedo,'state':state,'polish':wear},3,-600),P.MP_BASE_COLOR)
plug(shader('return saturate(surf.x);',{'surf':surface},1,-395),P.MP_METALLIC)
plug(shader('return 1.-max(0.,state.y-round(state.y));',{'state':state},1,-250),P.MP_AMBIENT_OCCLUSION)
plug(shader("""
float process=round(state.y);
if (process==0.) return surf.y;
float2 grid=mul(float2x2(.8,-.6,.6,.8),p)*38.0;
float2 cell=floor(grid);
float3 n=frac(cell.xyx*float3(.1031,.1013,.0973));
n+=dot(n,n.yzx+33.33);
float2 delta=frac(grid)-.5;
float grit=(frac((n.x+n.y)*n.z)-.5)*saturate(1.-4.*dot(delta,delta));
float pixel=max(length(fwidth(p)),.0001);
float fade=(1.-smoothstep(55.,320.,dist))*(1.-smoothstep(.035,.14,pixel));
float variation=.02*grit;
if (process==1.) variation=.095*grit;
if (process==2.) variation=.055*grit+.045*sin(184.*p.y)*(1.-smoothstep(.006,.024,pixel));
if (process==3.) {
    float r=length(p);
    float turned=.042*sin(24.*r)+.030*sin(52.4*r)+.06*grit;
    return lerp(.45,surf.y+turned*fade,smoothstep(7.7,8.4,r));
}
if (process==4.) variation=.035*sin(p.y*29.)+.02*grit;
if (process==8.) variation=.045*grit;
if (process==5.) variation=.084*grit;
if (process==7.) variation=.059*sin(27.*p.x)*cos(30.*p.y);
return saturate(surf.y+variation*fade-.066*polish);
""",{'state':state,'surf':surface,'p':coord,'polish':wear,'dist':node('PixelDepth',-930,535)},1,-50),P.MP_ROUGHNESS)
plug(shader('return paint.rgb*max(0.,state.x);',{'paint':albedo,'state':state},3,220),P.MP_EMISSIVE_COLOR)
# Filter features by their pixel footprint. This is tangent-space relief,
# independent of the real edge, helical, weld and witness-ring geometry.
plug(shader("""
float process=round(state.y);
float pixel=length(fwidth(p));
float2 slope=0.;
float fine=1.-smoothstep(.006,.026,pixel);
float grain=1.-smoothstep(.018,.069,pixel);
float2 grid=p*27.;
float3 h=frac(floor(grid).xyx*float3(.1031,.11369,.13787));
h+=dot(h,h.yzx+19.19);
float3 seed=frac((h.xxy+h.yzz)*h.zyx);
float2 q=frac(grid)-.5;
float2 rough=(seed.xy-.5)*saturate(1.-4.*dot(q,q));
if (process==1.) {
    // Sand-cast pores with sparse pinholes and broad shallow depressions.
    float2 d=frac(p*1.67)-.5;
    float2 ij=floor(p*1.67);
    float gate=frac(52.982*frac(dot(ij,float2(.06711,.00584))));
    float pit=step(.912,seed.z)*exp2(-42.*dot(q,q));
    slope=(.17*rough-.81*q*pit)*grain;
    slope-=.135*d*step(.951,gate)*exp2(-16.*dot(d,d))*(1.-smoothstep(.09,.35,pixel));
}
if (process==2. || process==8.) {
    slope=(process==2.?.042:.11)*rough*grain;
    if (process==2.) slope.y+=.018*cos(p.y*184.+.17*sin(p.x*11.))*fine;
}
if (process==3.) {
    float r=length(p);
    slope=(p/max(r,.01))*.045*cos(r*173.)*fine*smoothstep(7.7,8.4,r)+.06*rough*grain;
}
if (process==4.) slope.x=.021*sin(p.y*73.)*grain;
return normalize(float3(slope,1.));
""",{'state':state,'p':coord},3,500),P.MP_NORMAL)
save()

mat=build('M_FluxPulse','M_TireRubber')
api.delete_all_material_expressions(mat)
plug(node('VectorParameter',-440,50,parameter_name='Light',default_value=u.LinearColor(.07,3.4,4.8,1)),P.MP_EMISSIVE_COLOR)
save()