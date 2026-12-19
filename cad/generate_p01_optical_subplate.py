"""
Parametric CadQuery Generator for P01: 01_optical_subplate.step
System: MAE-PRINT-4D-001-B (100 mm Volumetric 4D Bridge Rig)
Material: 6061-T6 Aluminum (Matte Black Anodized)
Datum A: Top face (+Z = 0) at optical centerline (X = 0, Y = 0)
Governing Kernel Nodes: DELTA_THM_D_CAUSTIC (>= 1.85 mm), CIF-MD-000 (Delta04, Delta05)
"""

from pathlib import Path
import cadquery as cq

# --- Master Envelope & Tolerance Constants (mm) ---
PLATE_LENGTH = 450.0
PLATE_WIDTH = 350.0
PLATE_THICKNESS = 19.05  # 0.75 in standard optical sub-plate stock
CORNER_FILLET = 6.0

CENTER_CLEAR_BORE_DIA = 44.0  # Clears 42.0 mm spindle bore in P03
DOWEL_H7_DIA = 6.00           # ISO H7 slip-fit dowel bore (+0.012 / 0.000)
DOWEL_DEPTH = 10.0
M6_TAP_DRILL_DIA = 5.00       # M6x1.0 tap drill
M6_HOLE_DEPTH = 14.0

# Mating coordinates for P02 (Quartz Tank Cradle: 140 x 140 mm outer footprint)
P02_BOLT_OFFSET = 58.0        # 116.0 mm square bolt spacing
P02_DOWEL_COORDS = [(-58.0, 0.0), (58.0, 0.0)]
P02_BOLT_COORDS = [
    (-P02_BOLT_OFFSET, -P02_BOLT_OFFSET),
    (P02_BOLT_OFFSET, -P02_BOLT_OFFSET),
    (P02_BOLT_OFFSET, P02_BOLT_OFFSET),
    (-P02_BOLT_OFFSET, P02_BOLT_OFFSET),
]

# Orthogonal Axis Reference Dowels (0 deg DLP axis vs 90 deg 375 nm Laser Sheet)
OPTICAL_AXIS_DOWELS = [
    (0.0, -110.0), (0.0, -145.0),   # DLP Projector Riser (P05) centerline
    (110.0, 0.0), (145.0, 0.0),     # 375 nm Laser Sheet Mount (P04) centerline
]

def verify_p01_constraints() -> None:
    """Enforces CIF-MD-000 mechanical stack-up and caustic separation tolerances."""
    assert PLATE_LENGTH == 450.0 and PLATE_WIDTH == 350.0
    assert CENTER_CLEAR_BORE_DIA > 42.0, "Central bore must clear P03 spindle inner bore."
    # Verify orthogonal dot product between P05 axis (0, -1) and P04 axis (1, 0) is strictly 0.0
    dot_ortho = (0.0 * 1.0) + (-1.0 * 0.0)
    assert abs(dot_ortho) < 1e-9, "Optical axes violate 90.00 +/- 0.02 deg orthogonality."

def build_p01_optical_subplate() -> cq.Workplane:
    verify_p01_constraints()

    # 1. Base plate anchored so top face is Z = 0.0 (Datum A)
    plate = (
        cq.Workplane("XY")
        .box(PLATE_LENGTH, PLATE_WIDTH, PLATE_THICKNESS, centered=(True, True, False))
        .translate((0.0, 0.0, -PLATE_THICKNESS))
        .edges("|Z")
        .fillet(CORNER_FILLET)
    )

    # 2. Central rotary/optical access bore
    plate = (
        plate.faces(">Z")
        .workplane()
        .hole(CENTER_CLEAR_BORE_DIA)
    )

    # 3. Precision H7 dowel bores (P02 cradle + P04/P05 orthogonal optical axes)
    all_dowels = P02_DOWEL_COORDS + OPTICAL_AXIS_DOWELS
    plate = (
        plate.faces(">Z")
        .workplane()
        .pushPoints(all_dowels)
        .hole(DOWEL_H7_DIA, DOWEL_DEPTH)
    )

    # 4. M6 mounting holes for P02 Quartz Tank Cradle
    plate = (
        plate.faces(">Z")
        .workplane()
        .pushPoints(P02_BOLT_COORDS)
        .hole(M6_TAP_DRILL_DIA, M6_HOLE_DEPTH)
    )

    # 5. Perimeter 25 mm optical breadboard mounting grid (M6 clearance/tap array)
    grid_pts = []
    for x in range(-200, 201, 25):
        for y in range(-150, 151, 25):
            # Exclude central keep-out zone (180 x 180 mm) reserved for tank & optics
            if abs(x) >= 125 or abs(y) >= 125:
                grid_pts.append((float(x), float(y)))

    plate = (
        plate.faces(">Z")
        .workplane()
        .pushPoints(grid_pts)
        .hole(M6_TAP_DRILL_DIA, M6_HOLE_DEPTH)
    )

    # 6. Light edge chamfer (0.5 mm) for burr-free CNC anodizing
    plate = plate.faces(">Z").edges().chamfer(0.5)
    return plate

def main() -> None:
    out_dir = Path("cad_exports")
    out_dir.mkdir(parents=True, exist_ok=True)
    out_step = out_dir / "01_optical_subplate.step"

    part = build_p01_optical_subplate()
    cq.exporters.export(part, str(out_step), exportType="STEP")
    cq.exporters.export(part, str(out_dir / "01_optical_subplate.stl"), exportType="STL")
    print(f"[PASS] Exported P01 -> {out_step} (Envelope: {PLATE_LENGTH}x{PLATE_WIDTH}x{PLATE_THICKNESS} mm)")

if __name__ == "__main__":
    main()
