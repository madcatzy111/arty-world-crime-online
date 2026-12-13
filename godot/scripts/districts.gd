extends Node3D

# Layout viewer for the web expansion. Keep the playable prototype independent.
var focus := Vector3(945, 0, 220)
var radius := 370.0
var heading := 0.52
var camera := Camera3D.new()
var sun := DirectionalLight3D.new()
var sky := Environment.new()
var bulbs := StandardMaterial3D.new()
var night := false
var batches := [[], [], []]

func part(x: float, y: float, z: float, w: float, h: float, d: float, color: Color, layer := 0):
	var basis := Basis.IDENTITY.scaled(Vector3(w,h,d))
	batches[layer].append([Transform3D(basis,Vector3(x,y,z)),color])

func _ready():
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://city-plan.json"))
	if not data is Dictionary or data.get("version") != 1:
		push_error("Missing city-plan.json v1")
		return
	part(0,-1,0,4100,2,3600,Color("68845d"))
	for r in data.roads:
		part(r.x,0.04,r.z,r.w,0.08,r.d,Color("404951"))
	for lot in data.lots:
		var h: float = {"tower":40,"apartment":22,"mall":19,"house":7,"market":5,"warehouse":10}.get(lot.kind,13)
		var w: float = lot.maxSpan * 0.85
		var d := w * 0.74
		var front := cos(float(lot.rotation))
		var paint: Color = [Color("dfd5be"),Color("c2ccc9"),Color("bd9381")][int(lot.index)%3]
		part(lot.x,h/2,lot.z,w,h,d,paint)
		part(lot.x,h+0.32,lot.z,w+1,0.65,d+1,Color("687376"))
		part(lot.x,3,lot.z+front*(d/2+1),w*0.8,0.34,2.5,Color("227775"))
		for floor_index in range(1,int(h/3.2)+1):
			for side in [-1,1]:
				part(lot.x,floor_index*3.1-1.4,lot.z+side*d/2,w*0.88,1.55,0.16,Color("244053"))
				if (floor_index+int(lot.index))%3 != 0:
					part(lot.x+w*0.21*side,floor_index*3.1-1.4,lot.z+side*(d/2+0.12),w*0.25,1.45,0.12,Color("ffda94"),1)
	for tree in data.trees:
		part(tree[0],2,tree[1],0.5,4,0.5,Color("674f39"))
		part(tree[0],5,tree[1],5,6,5,Color("42743a"),2)
	for stop in data.stations:
		part(stop.x,4,stop.z,14,0.55,7,Color("aa5034"))
		for dx in [-6,6]:
			part(stop.x+dx,2,stop.z,0.4,4,0.4,Color("303941"))
		part(stop.x,3.5,stop.z+3,13,0.3,0.3,Color("ffd494"),1)
	for layer in range(3):
		var mesh := MultiMesh.new()
		mesh.transform_format = MultiMesh.TRANSFORM_3D
		mesh.use_colors = true
		mesh.mesh = SphereMesh.new() if layer == 2 else BoxMesh.new()
		var mat := bulbs if layer == 1 else StandardMaterial3D.new()
		mat.vertex_color_use_as_albedo = true
		mesh.mesh.material = mat
		mesh.instance_count = batches[layer].size()
		for i in range(mesh.instance_count):
			mesh.set_instance_transform(i,batches[layer][i][0])
			mesh.set_instance_color(i,batches[layer][i][1])
		var draw := MultiMeshInstance3D.new()
		draw.multimesh = mesh
		add_child(draw)
	batches.clear()
	add_child(camera)
	camera.far = 9000
	camera.current = true
	add_child(sun)
	sun.rotation_degrees = Vector3(-44,-32,0)
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 700
	camera.environment = sky
	sky.background_mode = Environment.BG_COLOR
	sky.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	lighting()
	var hud := Label.new()
	hud.text = "BANG PHLI   /   DISTRICTS     •     Drag to pan    Q/E orbit    Wheel zoom    N night    1–4 districts"
	hud.position = Vector2(16,16)
	hud.add_theme_constant_override("outline_size",5)
	add_child(hud)

func lighting():
	sky.background_color = Color("101c32") if night else Color("9acdec")
	sky.ambient_light_color = Color("7590be") if night else Color("e2eeff")
	sky.ambient_light_energy = 0.32 if night else 0.55
	sun.light_energy = 0.08 if night else 1.05
	bulbs.emission_enabled = night
	bulbs.emission = Color("ffc573")

func _unhandled_input(event):
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_N:
			night = not night
			lighting()
		if event.keycode >= KEY_1 and event.keycode <= KEY_4:
			focus = [Vector3(945,0,220),Vector3(-945,0,-420),Vector3(0,0,-850),Vector3(0,0,1399)][event.keycode-KEY_1]
			radius = 370
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			radius = maxf(42,radius*0.85)
		if event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			radius = minf(3500,radius/0.85)
	if event is InputEventScreenDrag or (event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT):
		focus -= Vector3(event.relative.x,0,event.relative.y).rotated(Vector3.UP,heading)*radius/600

func _process(delta):
	heading += (float(Input.is_key_pressed(KEY_E))-float(Input.is_key_pressed(KEY_Q)))*delta
	camera.position = focus + Vector3(sin(heading),0.9,cos(heading))*radius
	camera.look_at(focus)
