extends Node3D

const WORLD_EXTENT := 260.0
const ROAD_WIDTH := 14.0
const PLAYER_SPEED := 8.0
const MOUSE_SENSITIVITY := 0.0045

var player: CharacterBody3D
var camera_pivot: Node3D
var camera: Camera3D
var hud: CanvasLayer
var info_label: Label
var yaw := 0.0
var pitch := -0.18
var touch_actions: Dictionary = {}
var mobile_buttons: Array[Button] = []
var world_ready := false
var world_progress := 0

func _ready() -> void:
	_setup_input()
	_build_environment()
	_build_player()
	_build_hud()
	info_label.text = "ARTY WORLD CRIME ONLINE\nกำลังเตรียมเมืองเคหะบางพลี..."
	await _build_city()
	get_viewport().size_changed.connect(_layout_hud)
	_layout_hud()
	set_process(true)

func _setup_input() -> void:
	var actions := {
		"move_forward": [KEY_W, KEY_UP],
		"move_back": [KEY_S, KEY_DOWN],
		"move_left": [KEY_A, KEY_LEFT],
		"move_right": [KEY_D, KEY_RIGHT],
		"run": [KEY_SHIFT]
	}
	for action_name in actions:
		if not InputMap.has_action(action_name):
			InputMap.add_action(action_name)
		for code in actions[action_name]:
			var key_event := InputEventKey.new()
			key_event.physical_keycode = code
			InputMap.action_add_event(action_name, key_event)

func _build_environment() -> void:
	var world_env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_material := ProceduralSkyMaterial.new()
	sky_material.sky_top_color = Color(0.16, 0.36, 0.56)
	sky_material.sky_horizon_color = Color(0.72, 0.82, 0.86)
	sky_material.ground_bottom_color = Color(0.18, 0.22, 0.19)
	sky_material.ground_horizon_color = Color(0.66, 0.72, 0.67)
	sky.sky_material = sky_material
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 0.72
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_exposure = 1.05
	world_env.environment = environment
	add_child(world_env)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -28, 0)
	sun.light_color = Color(1.0, 0.88, 0.72)
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 85.0
	add_child(sun)

func _material(color: Color, roughness := 0.86, metallic := 0.0) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
	material.metallic = metallic
	return material

func _box(parent: Node3D, position: Vector3, size: Vector3, material: Material, collision := false) -> MeshInstance3D:
	var mesh_instance := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mesh_instance.mesh = box
	mesh_instance.material_override = material
	mesh_instance.position = position
	parent.add_child(mesh_instance)
	if collision:
		var body := StaticBody3D.new()
		body.position = position
		var shape := CollisionShape3D.new()
		var box_shape := BoxShape3D.new()
		box_shape.size = size
		shape.shape = box_shape
		body.add_child(shape)
		parent.add_child(body)
	return mesh_instance

func _build_city() -> void:
	var grass := _material(Color(0.24, 0.36, 0.22))
	var asphalt := _material(Color(0.105, 0.12, 0.13), 0.98)
	var concrete := _material(Color(0.48, 0.49, 0.46))
	var white := _material(Color(0.88, 0.86, 0.77))
	var yellow := _material(Color(0.92, 0.69, 0.22))
	var glass := _material(Color(0.18, 0.34, 0.39), 0.24, 0.28)
	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(WORLD_EXTENT * 2.0, WORLD_EXTENT * 2.0)
	ground.mesh = plane
	ground.material_override = grass
	ground.position.y = -0.16
	add_child(ground)
	# Continuous collision floor; PlaneMesh itself is visual only.
	var ground_body := StaticBody3D.new()
	ground_body.name = "WorldGroundCollision"
	ground_body.position.y = -0.5
	var ground_shape := CollisionShape3D.new()
	var ground_box := BoxShape3D.new()
	ground_box.size = Vector3(WORLD_EXTENT * 2.0, 1.0, WORLD_EXTENT * 2.0)
	ground_shape.shape = ground_box
	ground_body.add_child(ground_shape)
	add_child(ground_body)

	for axis in [-216.0, -144.0, -72.0, 0.0, 72.0, 144.0, 216.0]:
		_box(self, Vector3(axis, -0.04, 0), Vector3(ROAD_WIDTH, 0.12, WORLD_EXTENT * 2.0), asphalt)
		_box(self, Vector3(0, -0.035, axis), Vector3(WORLD_EXTENT * 2.0, 0.12, ROAD_WIDTH), asphalt)
		_box(self, Vector3(axis - ROAD_WIDTH * 0.58, 0.015, 0), Vector3(0.7, 0.035, WORLD_EXTENT * 2.0), white)
		_box(self, Vector3(axis + ROAD_WIDTH * 0.58, 0.015, 0), Vector3(0.7, 0.035, WORLD_EXTENT * 2.0), white)
		_box(self, Vector3(0, 0.015, axis - ROAD_WIDTH * 0.58), Vector3(WORLD_EXTENT * 2.0, 0.035, 0.7), white)
		_box(self, Vector3(0, 0.015, axis + ROAD_WIDTH * 0.58), Vector3(WORLD_EXTENT * 2.0, 0.035, 0.7), white)

	# Buildings are grouped into blocks, leaving broad connected streets.
	var palette: Array[Color] = [
		Color(0.72, 0.67, 0.57), Color(0.63, 0.69, 0.68),
		Color(0.79, 0.75, 0.65), Color(0.55, 0.61, 0.65),
		Color(0.76, 0.62, 0.49), Color(0.68, 0.72, 0.69)
	]
	var rng := RandomNumberGenerator.new()
	rng.seed = 20261206
	for row_index in range(6):
		var x := -180 + row_index * 72
		for z in range(-180, 181, 72):
			# Reserve landmark plots so signature buildings never overlap procedural blocks.
			if (abs(x) <= 36 and abs(z) <= 36) or (x == -108 and z == 36) or (x == 108 and z == 36) or (x == -180 and z == -36) or (x == 180 and z == -36) or (abs(x) == 36 and z == 108):
				continue
			var width := rng.randf_range(17.0, 25.0)
			var depth := rng.randf_range(17.0, 25.0)
			var floors := rng.randi_range(1, 4)
			var height := float(floors) * rng.randf_range(3.1, 3.8)
			var building := StaticBody3D.new()
			building.position = Vector3(float(x), 0, float(z))
			add_child(building)
			var wall := _material(palette[rng.randi_range(0, palette.size() - 1)])
			var shell := MeshInstance3D.new()
			var box := BoxMesh.new()
			box.size = Vector3(width, height, depth)
			shell.mesh = box
			shell.material_override = wall
			shell.position.y = height * 0.5
			building.add_child(shell)
			var collision := CollisionShape3D.new()
			var collision_box := BoxShape3D.new()
			collision_box.size = Vector3(width, height, depth)
			collision.shape = collision_box
			collision.position.y = height * 0.5
			building.add_child(collision)
			# Recessed-looking window bands on street-facing facades.
			for floor_index in range(floors):
				var y := 1.0 + float(floor_index) * 3.25
				for side in [1.0]:
					var window := MeshInstance3D.new()
					var window_mesh := BoxMesh.new()
					window_mesh.size = Vector3(width * 0.72, 1.05, 0.12)
					window.mesh = window_mesh
					window.material_override = glass
					window.position = Vector3(0, y, side * (depth * 0.5 + 0.07))
					building.add_child(window)
			# Flat rooftop parapet gives simple silhouettes readable at distance.
			var roof := MeshInstance3D.new()
			var roof_mesh := BoxMesh.new()
			roof_mesh.size = Vector3(width + 0.7, 0.38, depth + 0.7)
			roof.mesh = roof_mesh
			roof.material_override = concrete
			roof.position.y = height + 0.19
			building.add_child(roof)
		world_progress = row_index + 1
		info_label.text = "ARTY WORLD CRIME ONLINE\nกำลังสร้างเมืองเคหะบางพลี... %d%%" % int(float(world_progress) / 6.0 * 100.0)
		await get_tree().process_frame

	# Restored Thai neighborhood landmarks: market, convenience store, police, hospital and community.
	_build_landmark("ตลาดสดเคหะบางพลี", Vector3(-36, 0, -36), Vector3(25, 7, 22), Color(0.78, 0.57, 0.32), Color(0.72, 0.16, 0.12))
	_build_landmark("ร้านสะดวกซื้อ", Vector3(36, 0, -36), Vector3(22, 6.5, 18), Color(0.83, 0.82, 0.72), Color(0.12, 0.48, 0.32))
	_build_landmark("สถานีตำรวจ", Vector3(-108, 0, 36), Vector3(25, 9, 20), Color(0.78, 0.81, 0.82), Color(0.12, 0.27, 0.55))
	_build_landmark("โรงพยาบาลชุมชน", Vector3(108, 0, 36), Vector3(26, 12, 22), Color(0.88, 0.89, 0.85), Color(0.72, 0.12, 0.16))
	_build_landmark("อาคารพาณิชย์", Vector3(-180, 0, -36), Vector3(22, 10, 18), Color(0.83, 0.72, 0.58), Color(0.12, 0.34, 0.58))
	_build_landmark("ศูนย์ชุมชน", Vector3(180, 0, -36), Vector3(24, 8, 20), Color(0.78, 0.78, 0.68), Color(0.62, 0.38, 0.16))
	_build_landmark("อพาร์ตเมนต์", Vector3(36, 0, 108), Vector3(22, 16, 20), Color(0.72, 0.74, 0.77), Color(0.22, 0.32, 0.49))
	_build_landmark("วัดชุมชน", Vector3(-36, 0, 108), Vector3(24, 8, 20), Color(0.84, 0.75, 0.55), Color(0.72, 0.52, 0.16))
	_build_street_details()

func _build_street_details() -> void:
	var sidewalk := _material(Color(0.57, 0.57, 0.52), 0.96)
	var curb := _material(Color(0.79, 0.77, 0.69), 0.9)
	var drain := _material(Color(0.16, 0.18, 0.18), 0.94)
	var pole_mat := _material(Color(0.29, 0.31, 0.3), 0.82, 0.12)
	var lamp_mat := _material(Color(0.96, 0.82, 0.52), 0.35, 0.05)
	var sign_blue := _material(Color(0.04, 0.2, 0.48), 0.62)
	var sign_green := _material(Color(0.04, 0.34, 0.19), 0.62)
	var wire_mat := _material(Color(0.075, 0.085, 0.09), 0.55, 0.2)
	# Raised sidewalks, curbs and drainage channels along every main road.
	for axis in [-216.0, -144.0, -72.0, 0.0, 72.0, 144.0, 216.0]:
		for side in [-1.0, 1.0]:
			var offset: float = float(side) * (ROAD_WIDTH * 0.5 + 1.8)
			_box(self, Vector3(axis + offset, 0.12, 0), Vector3(2.8, 0.24, WORLD_EXTENT * 2.0), sidewalk)
			_box(self, Vector3(axis + side * (ROAD_WIDTH * 0.5 + 0.35), 0.18, 0), Vector3(0.28, 0.36, WORLD_EXTENT * 2.0), curb)
			_box(self, Vector3(0, 0.08, axis + offset), Vector3(WORLD_EXTENT * 2.0, 0.16, 2.8), sidewalk)
			_box(self, Vector3(0, 0.16, axis + side * (ROAD_WIDTH * 0.5 + 0.35)), Vector3(WORLD_EXTENT * 2.0, 0.32, 0.28), curb)
			# Small storm-drain grates at regular intervals.
			for mark in range(-3, 4):
				var along := float(mark) * 64.0
				_box(self, Vector3(axis + offset, 0.255, along), Vector3(1.35, 0.035, 0.62), drain)
				_box(self, Vector3(along, 0.255, axis + offset), Vector3(0.62, 0.035, 1.35), drain)
	# Street lamps and concrete utility poles placed clear of intersections.
	for road_axis in [-216.0, -144.0, -72.0, 0.0, 72.0, 144.0, 216.0]:
		for along_index in range(-3, 4):
			var along := float(along_index) * 58.0 + 29.0
			for side in [-1.0, 1.0]:
				var pole_x: float = road_axis + float(side) * 11.2
				var lamp_pole := Node3D.new()
				lamp_pole.position = Vector3(pole_x, 0, along)
				add_child(lamp_pole)
				_box(lamp_pole, Vector3(0, 4.2, 0), Vector3(0.22, 8.4, 0.22), pole_mat)
				_box(lamp_pole, Vector3(-side * 0.85, 8.25, 0), Vector3(1.9, 0.13, 0.16), pole_mat)
				_box(lamp_pole, Vector3(-side * 1.65, 8.12, 0), Vector3(0.72, 0.16, 0.42), lamp_mat)
				var utility := Node3D.new()
				utility.position = Vector3(pole_x + side * 1.7, 0, along + 13.0)
				add_child(utility)
				_box(utility, Vector3(0, 4.8, 0), Vector3(0.28, 9.6, 0.28), pole_mat)
				_box(utility, Vector3(0, 9.25, 0), Vector3(1.9, 0.16, 0.18), pole_mat)
				for wire_index in range(3):
					_box(utility, Vector3((float(wire_index) - 1.0) * 0.58, 9.48, 0), Vector3(0.09, 0.32, 0.09), pole_mat)
	# Visible overhead cable spans between utility poles on the main avenues.
	for axis in [-216.0, -144.0, -72.0, 0.0, 72.0, 144.0, 216.0]:
		for side in [-1.0, 1.0]:
			for segment in range(6):
				var z_start := -260.0 + float(segment) * 86.0
				var z_end := z_start + 86.0
				var cable := MeshInstance3D.new()
				var cable_mesh := CylinderMesh.new()
				cable_mesh.top_radius = 0.035
				cable_mesh.bottom_radius = 0.035
				cable_mesh.height = 86.0
				cable.mesh = cable_mesh
				cable.material_override = wire_mat
				var direction := Vector3(0, -0.04, 1).normalized()
				cable.position = Vector3(axis + side * 12.9, 9.55, (z_start + z_end) * 0.5)
				cable.quaternion = Quaternion(Vector3.UP, direction)
				add_child(cable)
	# Thai-style street-name plates and directional signs at selected junctions.
	var street_names: Array[String] = ["ถนนเคหะบางพลี", "ซอยชุมชน 1", "ซอยตลาดสด", "ถนนสายหลัก"]
	for sign_index in range(4):
		var sign_post := Node3D.new()
		sign_post.position = Vector3(-8.5, 0, -144.0 + float(sign_index) * 96.0)
		add_child(sign_post)
		_box(sign_post, Vector3(0, 2.0, 0), Vector3(0.14, 4.0, 0.14), pole_mat)
		_box(sign_post, Vector3(0.82, 3.55, 0), Vector3(2.1, 0.72, 0.12), sign_blue)
		var street_label := Label3D.new()
		street_label.text = street_names[sign_index]
		street_label.font_size = 26
		street_label.pixel_size = 0.009
		street_label.position = Vector3(0.82, 3.48, -0.09)
		street_label.modulate = Color(1, 1, 1)
		sign_post.add_child(street_label)
	# Painted pedestrian crossings at the central market and police-station junctions.
	for crossing_z in [-36.0, 36.0]:
		for stripe in range(7):
			_box(self, Vector3(-8.8 + float(stripe) * 1.35, 0.045, crossing_z), Vector3(0.78, 0.055, 5.0), curb)

	# Park and market landmarks near the central residential district.
	_box(self, Vector3(-42, 0.04, 42), Vector3(44, 0.12, 38), _material(Color(0.28, 0.43, 0.25)))
	for i in range(7):
		var tree := Node3D.new()
		tree.position = Vector3(-58.0 + float(i) * 5.2, 0, 54.0 + sin(float(i)) * 5.0)
		add_child(tree)
		_box(tree, Vector3(0, 2.2, 0), Vector3(0.55, 4.4, 0.55), _material(Color(0.31, 0.22, 0.14)))
		var crown := MeshInstance3D.new()
		var sphere := SphereMesh.new()
		sphere.radius = 2.4
		sphere.height = 4.8
		crown.mesh = sphere
		crown.material_override = _material(Color(0.18, 0.38, 0.19))
		crown.position.y = 5.0
		tree.add_child(crown)

	var sign := Label3D.new()
	sign.text = "KHEHA BANG PHLI  •  THAILAND"
	sign.font_size = 48
	sign.pixel_size = 0.012
	sign.position = Vector3(0, 8, -28)
	sign.modulate = Color(1.0, 0.86, 0.54)
	add_child(sign)
	world_ready = true
	info_label.text = "ARTY WORLD CRIME ONLINE  •  KHEHA BANG PHLI\nเมืองพร้อมแล้ว กำลังเข้าสู่เกม..."

func _build_landmark(title: String, pos: Vector3, dimensions: Vector3, wall_color: Color, accent_color: Color) -> void:
	var structure := StaticBody3D.new()
	structure.name = title
	structure.position = pos
	add_child(structure)
	var wall := _material(wall_color)
	var accent := _material(accent_color, 0.55)
	var glass := _material(Color(0.12, 0.27, 0.34), 0.18, 0.3)
	var frame := _material(Color(0.88, 0.86, 0.78), 0.72)
	var dark_metal := _material(Color(0.12, 0.15, 0.17), 0.55, 0.35)
	var roof_mat := _material(Color(0.28, 0.31, 0.32), 0.82)
	# Main shell, raised roof cap and a continuous front fascia.
	_box(structure, Vector3(0, dimensions.y * 0.5, 0), dimensions, wall, true)
	_box(structure, Vector3(0, dimensions.y + 0.25, 0), Vector3(dimensions.x + 1.2, 0.5, dimensions.z + 1.2), accent)
	_box(structure, Vector3(0, dimensions.y + 0.56, 0), Vector3(dimensions.x + 0.45, 0.12, dimensions.z + 0.45), roof_mat)
	var front_z := dimensions.z * 0.5 + 0.105
	var facade_width := dimensions.x * 0.78
	var window_y := maxf(2.6, dimensions.y * 0.63)
	# Individual glazed shopfront panels with visible mullions.
	var pane_count := 4
	var pane_width := facade_width / float(pane_count)
	for pane_index in range(pane_count):
		var pane_x := -facade_width * 0.5 + pane_width * (float(pane_index) + 0.5)
		_box(structure, Vector3(pane_x, window_y, front_z), Vector3(pane_width - 0.22, dimensions.y * 0.34, 0.12), glass)
		_box(structure, Vector3(pane_x - pane_width * 0.5 + 0.05, window_y, front_z + 0.08), Vector3(0.09, dimensions.y * 0.37, 0.12), frame)
		_box(structure, Vector3(pane_x + pane_width * 0.5 - 0.05, window_y, front_z + 0.08), Vector3(0.09, dimensions.y * 0.37, 0.12), frame)
	# Entrance, door frame, handle and entrance step.
	_box(structure, Vector3(0, 1.45, front_z + 0.12), Vector3(1.65, 2.9, 0.18), dark_metal)
	_box(structure, Vector3(-0.39, 1.45, front_z + 0.23), Vector3(0.7, 2.65, 0.08), glass)
	_box(structure, Vector3(0.39, 1.45, front_z + 0.23), Vector3(0.7, 2.65, 0.08), glass)
	_box(structure, Vector3(0.03, 1.45, front_z + 0.3), Vector3(0.045, 0.42, 0.06), frame)
	_box(structure, Vector3(0, 0.12, front_z + 0.55), Vector3(2.3, 0.24, 0.85), frame)
	# Signboard and projecting canopy/awning.
	_box(structure, Vector3(0, dimensions.y + 0.9, front_z + 0.18), Vector3(facade_width, 0.82, 0.28), accent)
	var sign_text := Label3D.new()
	sign_text.text = title
	sign_text.font_size = 42
	sign_text.pixel_size = 0.012
	sign_text.position = Vector3(0, dimensions.y + 0.88, front_z + 0.36)
	sign_text.modulate = Color(1.0, 0.96, 0.83)
	structure.add_child(sign_text)
	_box(structure, Vector3(0, dimensions.y * 0.42, front_z + 0.9), Vector3(dimensions.x * 0.9, 0.18, 1.7), accent)
	# Repeated side windows, exterior AC units and roof service details.
	for floor_index in range(maxi(1, int(dimensions.y / 3.5))):
		var side_y := 2.3 + float(floor_index) * 3.1
		if side_y < dimensions.y - 0.8:
			for side in [-1.0, 1.0]:
				_box(structure, Vector3(side * (dimensions.x * 0.5 + 0.08), side_y, 0), Vector3(0.14, 1.15, dimensions.z * 0.52), glass)
				_box(structure, Vector3(side * (dimensions.x * 0.5 + 0.18), side_y - 0.82, 0), Vector3(0.42, 0.12, 1.35), frame)
	for side in [-1.0, 1.0]:
		_box(structure, Vector3(side * (dimensions.x * 0.5 + 0.35), dimensions.y * 0.72, -dimensions.z * 0.18), Vector3(0.65, 0.52, 0.95), frame)
		_box(structure, Vector3(side * (dimensions.x * 0.5 + 0.36), dimensions.y * 0.72, -dimensions.z * 0.18), Vector3(0.68, 0.08, 0.98), dark_metal)
	# Market-specific stalls and striped awnings bring the neighborhood landmark to life.
	if title.contains("ตลาดสด"):
		var stall_colors: Array[Color] = [Color(0.72, 0.12, 0.09), Color(0.12, 0.42, 0.25), Color(0.9, 0.66, 0.18)]
		for stall_index in range(3):
			var stall_x := -dimensions.x * 0.3 + float(stall_index) * dimensions.x * 0.3
			var stall_material := _material(stall_colors[stall_index])
			_box(structure, Vector3(stall_x, 1.05, front_z + 2.2), Vector3(4.2, 1.4, 1.5), frame)
			_box(structure, Vector3(stall_x, 2.05, front_z + 2.2), Vector3(4.7, 0.18, 1.9), stall_material)
			for post_side in [-1.0, 1.0]:
				_box(structure, Vector3(stall_x + post_side * 2.0, 1.45, front_z + 2.2), Vector3(0.12, 2.6, 0.12), dark_metal)
	# Low front boundary and corner pillars define the entrance without blocking it.
	for side in [-1.0, 1.0]:
		_box(structure, Vector3(side * (dimensions.x * 0.48), 0.72, front_z + 1.35), Vector3(0.42, 1.44, 0.42), accent)
		_box(structure, Vector3(side * (dimensions.x * 0.3), 0.28, front_z + 1.35), Vector3(dimensions.x * 0.32, 0.18, 0.3), frame)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.name = "Player"
	player.position = Vector3(0, 1.1, 18)
	add_child(player)
	var collider := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.48
	capsule.height = 1.9
	collider.shape = capsule
	collider.position.y = 0.95
	player.add_child(collider)

	# Layered third-person character silhouette: face, hair, jacket, limbs, shoes and backpack.
	var skin := _material(Color(0.72, 0.48, 0.34), 0.92)
	var jacket := _material(Color(0.08, 0.25, 0.43), 0.78)
	var shirt := _material(Color(0.78, 0.82, 0.84), 0.82)
	var pants := _material(Color(0.10, 0.13, 0.18), 0.9)
	var shoes := _material(Color(0.035, 0.04, 0.05), 0.72)
	var torso := MeshInstance3D.new()
	var torso_mesh := CapsuleMesh.new()
	torso_mesh.radius = 0.39
	torso_mesh.height = 1.12
	torso.mesh = torso_mesh
	torso.material_override = jacket
	torso.position.y = 1.27
	player.add_child(torso)
	var chest := MeshInstance3D.new()
	var chest_mesh := BoxMesh.new()
	chest_mesh.size = Vector3(0.43, 0.52, 0.08)
	chest.mesh = chest_mesh
	chest.material_override = shirt
	chest.position = Vector3(0, 1.35, -0.355)
	player.add_child(chest)
	var head := MeshInstance3D.new()
	var head_mesh := SphereMesh.new()
	head_mesh.radius = 0.27
	head_mesh.height = 0.55
	head.mesh = head_mesh
	head.material_override = skin
	head.position.y = 2.12
	player.add_child(head)
	var hair_cap := MeshInstance3D.new()
	var hair_mesh := SphereMesh.new()
	hair_mesh.radius = 0.28
	hair_mesh.height = 0.3
	hair_cap.mesh = hair_mesh
	hair_cap.material_override = _material(Color(0.075, 0.055, 0.04))
	hair_cap.position = Vector3(0, 2.31, 0.025)
	player.add_child(hair_cap)
	for side in [-1.0, 1.0]:
		var arm := MeshInstance3D.new()
		var arm_mesh := CapsuleMesh.new()
		arm_mesh.radius = 0.13
		arm_mesh.height = 0.82
		arm.mesh = arm_mesh
		arm.material_override = jacket
		arm.position = Vector3(side * 0.48, 1.28, 0)
		arm.rotation.z = side * -0.12
		player.add_child(arm)
		var hand := MeshInstance3D.new()
		var hand_mesh := SphereMesh.new()
		hand_mesh.radius = 0.13
		hand.mesh = hand_mesh
		hand.material_override = skin
		hand.position = Vector3(side * 0.49, 0.82, -0.02)
		player.add_child(hand)
		var leg := MeshInstance3D.new()
		var leg_mesh := CapsuleMesh.new()
		leg_mesh.radius = 0.17
		leg_mesh.height = 0.82
		leg.mesh = leg_mesh
		leg.material_override = pants
		leg.position = Vector3(side * 0.2, 0.43, 0)
		player.add_child(leg)
		var foot := MeshInstance3D.new()
		var foot_mesh := BoxMesh.new()
		foot_mesh.size = Vector3(0.32, 0.16, 0.48)
		foot.mesh = foot_mesh
		foot.material_override = shoes
		foot.position = Vector3(side * 0.2, 0.1, -0.09)
		player.add_child(foot)
	var backpack := MeshInstance3D.new()
	var pack_mesh := BoxMesh.new()
	pack_mesh.size = Vector3(0.48, 0.62, 0.2)
	backpack.mesh = pack_mesh
	backpack.material_override = _material(Color(0.16, 0.2, 0.23))
	backpack.position = Vector3(0, 1.32, 0.36)
	player.add_child(backpack)

	camera_pivot = Node3D.new()
	camera_pivot.position.y = 1.55
	player.add_child(camera_pivot)
	camera = Camera3D.new()
	camera.position = Vector3(0, 1.15, 5.8)
	camera.rotation_degrees.x = -8
	camera.current = true
	camera_pivot.add_child(camera)

func _build_hud() -> void:
	hud = CanvasLayer.new()
	add_child(hud)
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hud.add_child(root)
	info_label = Label.new()
	info_label.text = "ARTY WORLD CRIME ONLINE  •  KHEHA BANG PHLI\nWASD / ปุ่มบนจอเพื่อเดิน  •  ลากด้านขวาเพื่อหมุนกล้อง"
	info_label.add_theme_font_size_override("font_size", 17)
	info_label.add_theme_color_override("font_color", Color(1, 1, 1))
	info_label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.85))
	info_label.add_theme_constant_override("shadow_offset_x", 2)
	info_label.add_theme_constant_override("shadow_offset_y", 2)
	info_label.position = Vector2(18, 18)
	root.add_child(info_label)

	_add_action_button(root, "▲", "move_forward")
	_add_action_button(root, "▼", "move_back")
	_add_action_button(root, "◀", "move_left")
	_add_action_button(root, "▶", "move_right")
	_add_action_button(root, "วิ่ง", "run")

func _add_action_button(root: Control, caption: String, action_name: String) -> void:
	var button := Button.new()
	button.text = caption
	button.custom_minimum_size = Vector2(64, 58)
	button.add_theme_font_size_override("font_size", 20)
	button.modulate = Color(1, 1, 1, 0.88)
	button.button_down.connect(func(): Input.action_press(action_name))
	button.button_up.connect(func(): Input.action_release(action_name))
	root.add_child(button)
	mobile_buttons.append(button)

func _layout_hud() -> void:
	if mobile_buttons.size() < 5:
		return
	var view_size := get_viewport().get_visible_rect().size
	var base_x := 22.0
	var base_y := view_size.y - 205.0
	mobile_buttons[0].position = Vector2(base_x + 64, base_y)
	mobile_buttons[1].position = Vector2(base_x + 64, base_y + 126)
	mobile_buttons[2].position = Vector2(base_x, base_y + 63)
	mobile_buttons[3].position = Vector2(base_x + 128, base_y + 63)
	mobile_buttons[4].position = Vector2(view_size.x - 100, view_size.y - 92)

func _input(event: InputEvent) -> void:
	if event is InputEventScreenDrag:
		var viewport_width := get_viewport().get_visible_rect().size.x
		if event.position.x > viewport_width * 0.38:
			yaw -= event.relative.x * MOUSE_SENSITIVITY
			pitch = clamp(pitch - event.relative.y * MOUSE_SENSITIVITY, -0.72, 0.18)
			camera_pivot.rotation = Vector3(pitch, yaw, 0)
	elif event is InputEventMouseButton and event.pressed:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		yaw -= event.relative.x * MOUSE_SENSITIVITY
		pitch = clamp(pitch - event.relative.y * MOUSE_SENSITIVITY, -0.72, 0.18)
		camera_pivot.rotation = Vector3(pitch, yaw, 0)
	elif event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _process(_delta: float) -> void:
	if world_ready and is_instance_valid(info_label) and is_instance_valid(player):
		info_label.text = "ARTY WORLD CRIME ONLINE  •  KHEHA BANG PHLI\nตำแหน่ง: %.0f, %.0f  •  WASD / ปุ่มสัมผัส" % [player.global_position.x, player.global_position.z]

func _physics_process(delta: float) -> void:
	if not is_instance_valid(player):
		return
	var input_vector := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var move_direction := Vector3(input_vector.x, 0, input_vector.y)
	move_direction = move_direction.rotated(Vector3.UP, yaw).normalized()
	var speed := PLAYER_SPEED * (1.55 if Input.is_action_pressed("run") else 1.0)
	player.velocity.x = move_direction.x * speed
	player.velocity.z = move_direction.z * speed
	if not player.is_on_floor():
		player.velocity.y -= 24.0 * delta
	else:
		player.velocity.y = -0.5
	player.move_and_slide()
