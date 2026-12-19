"""
Parametric CadQuery Generator for P03: 03_rotary_spindle_housing.step & .stl
System: MAE-PRINT-4D-001-B (100 mm Volumetric 4D Bridge Rig)
Material: 6061-T6 Aluminum (Hard Coat Clear Anodized)
Datum A: Top flange face (Z = 0) mating to underside of P01 at (0, 0)
Governing Kernel Nodes: DELTA_FLD_COUETTE_H1 (Ta <= 1450.0, H1_norm <= 0.02)
"""

from pathlib import Path
import cadquery as cq

# --- Master Envelope & Bearing Tolerance Constants (mm) ---
FLANGE_OUTER_DIA = 104.0
FLANGE_THICKNESS = 12.0
BARREL_OUTER_DIA = 68.0
TOTAL_HEIGHT = 72.0          # Extends from Z = 0 down to Z = -72.0 mm

SPINDLE_THROUGH_BORE = 42.0  # Clears 38.0 mm inner Couette shaft + seal sleeve
UPPER_BEARING_OD = 52.00     # ISO H6 press-fit pocket for 6006/7006 angular-contact bearing
UPPER_BEARING_DEPTH = 14.0
LOWER_BEARING_OD = 52.00
LOWER_BEARING_DEPTH = 14.0

MOUNT_PCD = 86.0             # 6x M6 bolt circle matching P01 underside
DOWEL_PCD = 86.0             # 2x H7 dowel pins at (+/-43.0, 0.0)

def verify_p03_constraints() -> None:
    """Enforces bearing wall thickness and P01 bore clearance."""
    wall_rad = (BARREL_OUTER_DIA - UPPER_BEARING_OD) / 2.0
    assert wall_rad >= 8.0, "Bearing housing wall must be >= 8.0 mm to prevent H6 distortion."
    assert SPINDLE_THROUGH_BORE < 44.0, "Spindle bore must nest inside P01 44.0 mm center bore."

def build_p03_rotary_spindle_housing() -> cq.Workplane:
    verify_p03_constraints()

    # 1. Main cylindrical barrel extending downward (-Z) from Z = 0
    barrel = (
        cq.Workplane("XY")
        .circle(BARREL_OUTER_DIA / 2.0)
        .extrude(-TOTAL_HEIGHT)
    )

    # 2. Top mounting flange (Z = 0 down to Z = -FLANGE_THICKNESS)
    flange = (
        cq.Workplane("XY")
        .circle(FLANGE_OUTER_DIA / 2.0)
        .extrude(-FLANGE_THICKNESS)
    )
    housing = barrel.union(flange)

    # 3. Full-length central shaft through-bore (Ø 42.0 mm)
    housing = housing.faces(">Z").workplane().hole(SPINDLE_THROUGH_BORE)

    # 4. Upper & Lower precision H6 bearing pockets (Ø 52.00 mm)
    housing = (
        housing.faces(">Z")
        .workplane()
        .hole(UPPER_BEARING_OD, UPPER_BEARING_DEPTH)
    )
    housing = (
        housing.faces("<Z")
        .workplane()
        .hole(LOWER_BEARING_OD, LOWER_BEARING_DEPTH)
    )

    # 5. 6x M6 clearance mounting holes on Ø 86.0 mm PCD
    housing = (
        housing.faces(">Z")
        .workplane()
        .polarArray(MOUNT_PCD / 2.0, 30.0, 360.0, 6)
        .hole(6.6, FLANGE_THICKNESS)
    )

    # 6. 2x H7 dowel pin bores at (+/-43.0, 0.0) for zero-runout concentricity
    housing = (
        housing.faces(">Z")
        .workplane()
        .pushPoints([(-DOWEL_PCD / 2.0, 0.0), (DOWEL_PCD / 2.0, 0.0)])
        .hole(6.00, 10.0)
    )

    # 7. Exterior edge chamfers (0.5 mm)
    housing = housing.edges("|Z").chamfer(0.5)
    return housing

def main() -> None:
    out_dir = Path("cad_exports")
    out_dir.mkdir(parents=True, exist_ok=True)
    part = build_p03_rotary_spindle_housing()
    cq.exporters.export(part, str(out_dir / "03_rotary_spindle_housing.step"), exportType="STEP")
    cq.exporters.export(part, str(out_dir / "03_rotary_spindle_housing.stl"), exportType="STL")
    print(f"[PASS] Exported P03 -> cad_exports/03_rotary_spindle_housing.step & .stl")

if __name__ == "__main__":
    main()
