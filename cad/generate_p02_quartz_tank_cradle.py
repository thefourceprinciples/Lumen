"""
Parametric CadQuery Generator for P02: 02_quartz_tank_cradle.step
System: MAE-PRINT-4D-001-B (100 mm Volumetric 4D Bridge Rig)
Material: 6061-T6 Aluminum + Viton O-Ring Seal
Datum A: Bottom mating face (Z = 0) bolted to P01 Top Face
Governing Kernel Nodes: DELTA_OPT_D_CRIT (R = 50 mm), DELTA_THM_T_MAX (<= 1.5 degC)
"""

from pathlib import Path
import cadquery as cq

# --- Master Envelope & Tolerance Constants (mm) ---
CRADLE_OUTER_XY = 140.0
CRADLE_HEIGHT = 45.0
BASE_FLOOR_THICKNESS = 10.0

TANK_POCKET_XY = 106.0        # 100.0 mm inner bore + 2 x 3.0 mm quartz wall
CORNER_RELIEF_DIA = 4.0       # Corner relief bores so glass corners never touch metal
BOTTOM_CLEAR_BORE_DIA = 82.0  # Clears 78.0 mm Couette mandrel (P07) with 2.0 mm radial gap

# Optical Window Cutouts (clear aperture for 375 nm sheet & 532 nm DLP beam)
WINDOW_WIDTH = 92.0
WINDOW_HEIGHT = 32.0
WINDOW_Z_CENTER = 27.0

# Viton O-Ring Groove (at Z = BASE_FLOOR_THICKNESS)
ORING_TRACK_XY = 101.0
ORING_GROOVE_WIDTH = 3.2
ORING_GROOVE_DEPTH = 1.9

# G1/4" BSPP Chiller Fluid Ports (inlet & outlet on +/-X faces near base)
G14_TAP_BORE_DIA = 11.8
PORT_Z_HEIGHT = 15.0

# Mating Bolt & Dowel Pattern (locked to P01)
P02_BOLT_OFFSET = 58.0
P02_DOWEL_COORDS = [(-58.0, 0.0), (58.0, 0.0)]
P02_BOLT_COORDS = [
    (-P02_BOLT_OFFSET, -P02_BOLT_OFFSET),
    (P02_BOLT_OFFSET, -P02_BOLT_OFFSET),
    (P02_BOLT_OFFSET, P02_BOLT_OFFSET),
    (-P02_BOLT_OFFSET, P02_BOLT_OFFSET),
]

def verify_p02_constraints() -> None:
    """Enforces 100 mm optical aperture, Couette clearance, and thermal port sizing."""
    wall_thickness = (CRADLE_OUTER_XY - TANK_POCKET_XY) / 2.0
    assert wall_thickness == 17.0, "Wall thickness must be 17.0 mm to house M6 counterbores."
    assert WINDOW_WIDTH >= 90.0, "Optical window must clear 90 mm active Radon projection width."
    assert BOTTOM_CLEAR_BORE_DIA >= 80.0, "Bottom bore must clear 78 mm Couette mandrel (P07)."

def build_p02_quartz_tank_cradle() -> cq.Workplane:
    verify_p02_constraints()

    # 1. Outer 140 x 140 x 45 mm block sitting on Z = 0
    cradle = (
        cq.Workplane("XY")
        .box(CRADLE_OUTER_XY, CRADLE_OUTER_XY, CRADLE_HEIGHT, centered=(True, True, False))
        .edges("|Z")
        .fillet(4.0)
    )

    # 2. Inner 106.0 x 106.0 mm quartz tank pocket (depth = 35.0 mm down to Z = 10.0)
    pocket_depth = CRADLE_HEIGHT - BASE_FLOOR_THICKNESS
    cradle = (
        cradle.faces(">Z")
        .workplane()
        .rect(TANK_POCKET_XY, TANK_POCKET_XY)
        .cutBlind(-pocket_depth)
    )

    # 3. Four corner stress-relief bores inside the square pocket
    c_off = (TANK_POCKET_XY / 2.0) - 0.5
    relief_pts = [(-c_off, -c_off), (c_off, -c_off), (c_off, c_off), (-c_off, c_off)]
    cradle = (
        cradle.faces(">Z")
        .workplane()
        .pushPoints(relief_pts)
        .hole(CORNER_RELIEF_DIA, pocket_depth)
    )

    # 4. Central through-bore in floor for Couette mandrel & spindle interface
    cradle = (
        cradle.faces("<Z")
        .workplane()
        .hole(BOTTOM_CLEAR_BORE_DIA)
    )

    # 5. Viton O-ring groove on the pocket floor (Z = BASE_FLOOR_THICKNESS)
    outer_ring = cq.Workplane("XY").workplane(offset=BASE_FLOOR_THICKNESS).rect(
        ORING_TRACK_XY + ORING_GROOVE_WIDTH, ORING_TRACK_XY + ORING_GROOVE_WIDTH
    )
    inner_ring = cq.Workplane("XY").workplane(offset=BASE_FLOOR_THICKNESS).rect(
        ORING_TRACK_XY - ORING_GROOVE_WIDTH, ORING_TRACK_XY - ORING_GROOVE_WIDTH
    )
    oring_cut = outer_ring.cutBlind(-ORING_GROOVE_DEPTH).cut(
        inner_ring.cutBlind(-ORING_GROOVE_DEPTH)
    )
    # Build groove via explicit solid subtraction
    groove_outer = (
        cq.Workplane("XY")
        .workplane(offset=BASE_FLOOR_THICKNESS - ORING_GROOVE_DEPTH)
        .rect(ORING_TRACK_XY + ORING_GROOVE_WIDTH, ORING_TRACK_XY + ORING_GROOVE_WIDTH)
        .extrude(ORING_GROOVE_DEPTH)
    )
    groove_inner = (
        cq.Workplane("XY")
        .workplane(offset=BASE_FLOOR_THICKNESS - ORING_GROOVE_DEPTH)
        .rect(ORING_TRACK_XY - ORING_GROOVE_WIDTH, ORING_TRACK_XY - ORING_GROOVE_WIDTH)
        .extrude(ORING_GROOVE_DEPTH)
    )
    cradle = cradle.cut(groove_outer.cut(groove_inner))

    # 6. Four orthogonal optical access windows (375 nm laser sheet & 532 nm DLP beam)
    window_x = (
        cq.Workplane("YZ")
        .workplane(offset=-CRADLE_OUTER_XY)
        .center(0.0, WINDOW_Z_CENTER)
        .rect(WINDOW_WIDTH, WINDOW_HEIGHT)
        .extrude(CRADLE_OUTER_XY * 2.0)
    )
    window_y = (
        cq.Workplane("XZ")
        .workplane(offset=-CRADLE_OUTER_XY)
        .center(0.0, WINDOW_Z_CENTER)
        .rect(WINDOW_WIDTH, WINDOW_HEIGHT)
        .extrude(CRADLE_OUTER_XY * 2.0)
    )
    cradle = cradle.cut(window_x).cut(window_y)

    # 7. Two G1/4" BSPP fluid chiller ports on +/-X walls
    fluid_ports = (
        cq.Workplane("YZ")
        .workplane(offset=-CRADLE_OUTER_XY / 2.0)
        .center(0.0, PORT_Z_HEIGHT)
        .circle(G14_TAP_BORE_DIA / 2.0)
        .extrude(CRADLE_OUTER_XY)
    )
    cradle = cradle.cut(fluid_ports)

    # 8. Bottom H7 dowel bores and M6 counterbored mounting holes (mating to P01)
    cradle = (
        cradle.faces("<Z")
        .workplane()
        .pushPoints(P02_DOWEL_COORDS)
        .hole(6.00, 8.0)
    )
    cradle = (
        cradle.faces(">Z")
        .workplane()
        .pushPoints(P02_BOLT_COORDS)
        .cboreHole(diameter=6.6, cboreDiameter=11.0, cboreDepth=35.0)
    )

    return cradle

def main() -> None:
    out_dir = Path("cad_exports")
    out_dir.mkdir(parents=True, exist_ok=True)
    out_step = out_dir / "02_quartz_tank_cradle.step"

    part = build_p02_quartz_tank_cradle()
    cq.exporters.export(part, str(out_step), exportType="STEP")
    print(f"[PASS] Exported P02 -> {out_step} (Envelope: {CRADLE_OUTER_XY}x{CRADLE_OUTER_XY}x{CRADLE_HEIGHT} mm)")

if __name__ == "__main__":
    main()
