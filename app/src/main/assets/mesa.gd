extends Node3D

# Independent visual benchmark. No live campaign state or rules are changed.
var camera: Camera3D
var pawn: Node3D
var clock: Node3D
var hud: Label
var info: Label
var elapsed := 0.0
var fps_sum := 0.0
var samples := 0
var min_fps := 999.0
var sampling := 0.0
var clock_time := 0.0
var arena_name := "Arena de teste"
var top := false
var floor_y := 0.0
var arena_radius := 12.0
var center := Vector3.ZERO
var last_touch := -1
var ghost_nodes: Array[Node3D] = []
var ghost_time := 0.0

func material(col: Color, transparent := false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	if transparent:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return m

func mesh_node(parent: Node3D, mesh: Mesh, pos: Vector3, mat: Material) -> MeshInstance3D:
	var n := MeshInstance3D.new()
	n.mesh = mesh
	n.material_override = mat
	n.position = pos
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(n)
	return n

func box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	return mesh_node(parent, b, pos, mat)

func procedural_arena() -> void:
	var stone := material(Color("#454d56"))
	var ground := material(Color("#263137"))
	box(self, Vector3(0,-0.3,0), Vector3(26,0.6,26), ground)
	for i in range(16):
		var a := TAU * float(i) / 16.0
		var n := box(self, Vector3(cos(a)*12.4,1.0,sin(a)*12.4), Vector3(1.4,2.0,4.5), stone)
		n.rotation.y = -a
	for i in range(5):
		box(self, Vector3(-9.0,0.15+0.15*i,-5.0+float(i)*0.85), Vector3(4,0.3+0.3*i,0.85), stone)

func imported_arena(path: String) -> bool:
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_file(path, state) != OK:
		arena_name = "Falha no GLB; usando arena de teste"
		return false
	var scene := doc.generate_scene(state)
	if scene == null:
		arena_name = "GLB sem cena; usando arena de teste"
		return false
	add_child(scene)
	arena_name = "GLB importado · visual"
	# Original Erykilish arena uses metres, centred at origin.
	arena_radius = 29.0
	return true

func make_token(col: Color) -> Node3D:
	var n := Node3D.new()
	var capsule := CapsuleMesh.new()
	capsule.radius = 0.31
	capsule.height = 1.8
	capsule.radial_segments = 12
	capsule.rings = 4
	mesh_node(n,capsule,Vector3(0,0.9,0),material(col, col.a < 1.0))
	add_child(n)
	return n

func make_clock() -> void:
	clock = Node3D.new()
	add_child(clock)
	var m := material(Color(0.24,0.83,0.73,0.87),true)
	var ring := TorusMesh.new()
	ring.inner_radius = 1.22
	ring.outer_radius = 1.28
	ring.rings = 40
	ring.ring_segments = 6
	mesh_node(clock,ring,Vector3.ZERO,m)
	for i in range(12):
		var a := TAU*float(i)/12.0
		var tick := box(clock,Vector3(cos(a)*1.10,0,sin(a)*1.10),Vector3(0.18,0.025,0.035),m)
		tick.rotation.y = -a
	box(clock,Vector3(0.40,0,0),Vector3(0.8,0.035,0.055),m)
	clock.visible = false

func add_button(row: HBoxContainer, title: String, fn: Callable) -> void:
	var b := Button.new()
	b.text = title
	b.custom_minimum_size.y = 48
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.pressed.connect(fn)
	row.add_child(b)

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	var idx := args.find("--arena")
	if idx < 0 or idx+1 >= args.size() or not imported_arena(args[idx+1]):
		procedural_arena()
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-56,-35,0)
	sun.shadow_enabled = false
	add_child(sun)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color("#d9e2eb")
	env.environment.ambient_light_energy = 0.65
	add_child(env)
	pawn = make_token(Color("#b8d3d3"))
	var other := make_token(Color("#8796b3"))
	other.position = Vector3(3,0,2)
	make_clock()
	for i in range(3):
		var g := make_token(Color(0.22,0.84,0.73,0.25))
		g.visible = false
		ghost_nodes.append(g)
	camera = Camera3D.new()
	add_child(camera)
	camera.current = true
	update_camera()
	var layer := CanvasLayer.new()
	add_child(layer)
	var root := VBoxContainer.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	root.offset_left = 12
	root.offset_right = -12
	root.offset_top = 12
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(root)
	hud = Label.new()
	hud.add_theme_font_size_override("font_size",20)
	root.add_child(hud)
	info = Label.new()
	info.text = arena_name + " · toque no chão para mover"
	root.add_child(info)
	var row := HBoxContainer.new()
	root.add_child(row)
	add_button(row,"Câmera",toggle_camera)
	add_button(row,"Cárcere",cast_clock)
	add_button(row,"Reverso",cast_ghosts)
	add_button(row,"Voltar",func(): get_tree().quit())
	add_button(row,"FPS reset",reset_fps)
	reset_fps()

func toggle_camera() -> void:
	top = not top
	update_camera()

func update_camera() -> void:
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = arena_radius*1.45
	if top:
		camera.position = center + Vector3(0,arena_radius*2.0,0.01)
	else:
		camera.position = center + Vector3(0,arena_radius*1.7,arena_radius*1.6)
	camera.look_at(center,Vector3.UP)

func cast_clock() -> void:
	clock.position = pawn.position + Vector3(0,0.05,0)
	clock_time = 6.0
	clock.visible = true
	reset_fps()

func cast_ghosts() -> void:
	ghost_time = 8.0
	for i in range(ghost_nodes.size()):
		var g := ghost_nodes[i]
		g.position = pawn.position - Vector3(float(i+1)*0.85,0,0)
		g.visible = true
	reset_fps()

func reset_fps() -> void:
	fps_sum = 0.0
	samples = 0
	min_fps = 999.0
	elapsed = 0.0
	sampling = 0.0

func move_to_screen(pos: Vector2) -> void:
	var origin := camera.project_ray_origin(pos)
	var direction := camera.project_ray_normal(pos)
	var hit = Plane(Vector3.UP,floor_y).intersects_ray(origin,direction)
	if hit != null:
		var p: Vector3 = hit
		if Vector2(p.x,p.z).length() < arena_radius:
			pawn.position = p

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch and event.pressed:
		last_touch = event.index
		move_to_screen(event.position)
	elif event is InputEventScreenTouch and not event.pressed:
		if event.index == last_touch:
			last_touch = -1
	elif event is InputEventScreenDrag and event.index == last_touch:
		move_to_screen(event.position)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		move_to_screen(event.position)
	elif event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
		move_to_screen(event.position)

func _process(delta: float) -> void:
	elapsed += delta
	sampling += delta
	if clock_time > 0.0:
		clock_time -= delta
		clock.rotate_y(delta*0.65)
		if clock_time <= 0.0:
			clock.visible = false
	if ghost_time > 0.0:
		ghost_time -= delta
		if ghost_time <= 0.0:
			for g in ghost_nodes:
				g.visible = false
	if sampling >= 0.5:
		sampling = 0.0
		var fps := float(Engine.get_frames_per_second())
		if elapsed > 1.0:
			samples += 1
			fps_sum += fps
			min_fps = minf(min_fps,fps)
		hud.text = "GODOT NATIVO  |  %.0f FPS  |  média %.0f  |  mín %.0f" % [fps,fps_sum/maxi(1,samples),min_fps if samples > 0 else 0.0]
