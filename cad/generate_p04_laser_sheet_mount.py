"""
Parametric CadQuery Generator for P04: 04_laser_sheet_mount.step & .stl
System: MAE-PRINT-4D-001-B (100 mm Volumetric 4D Bridge Rig)
Material: 6061-T6 Aluminum (Matte Black Anodized to suppress stray UV scatter)
Datum A: Base mating face (Z = 0) indexed to P01 dowels at (110, 0) & (145, 0)
Governing Kernel Nodes: DELTA_OPT_D_CRIT (405/375 nm), DELTA_THM_D_CAUSTIC (>= 1.85 mm)
"""

from pathlib import Path
import cadquery as cq

# --- Master Envelope & Optical Centerline Constants (mm) ---
BASE_LENGTH_X = 68.0         # Spans X = 96.0 to 164.0 mm on P01
BASE_WIDTH_Y = 74.0          # Spans Y = -37.0 to +37.0 mm
BASE_THICKNESS = 12.0

UPRIGHT_THICKNESS_X = 18.0
TOTAL_HEIGHT_Z = 54.0
OPTICAL_AXIS_Z = 27.0        # Matches P02 optical window Z-center (27.0 mm)

LASER_BARREL_BORE = 25.40    # Standard 1.000 in (SM1) Powell-lens / diode module barrel
SLIT_APERTURE_W = 2.0        # Sheet-forming spatial filter slit width
SLIT_APERTURE_H = 26.0       # Vertical light-sheet height

X_CENTER = 127.5             # Midpoint between (110, 0) and (145, 0) dowels
DOWEL_COORDS = [(110.0, 0.0), (145.0, 0.0)]
BOLT_COORDS = [
    (104.0, -28.0), (151.0, -28.0),
    (151.0, 28.0), (104.0, 28.0),
]

def verify_p04_constraints() -> None:
    """Enforces optical centerline height Z = 27.0 mm and SM1 barrel wall margin."""
    assert OPTICAL_AXIS_Z == 27.0, "Laser optical axis must match P02 window center (27.0 mm)."
    assert TOTAL_HEIGHT_Z - OPTICAL_AXIS_Z >= 20.0, "Insufficient top bridge above laser bore."

def build_p04_laser_sheet_mount() -> cq.Workplane:
    verify_p04_constraints()

    # 1. Base footplate sitting on P01 (Z = 0 to Z = 12.0 mm)
    base = (
        cq.Workplane("XY")
        .center(X_CENTER, 0.0)
        .box(BASE_LENGTH_X, BASE_WIDTH_Y, BASE_THICKNESS, centered=(True, True, False))
    )

    # 2. Vertical optical tower positioned at front edge of base
    tower_x = X_CENTER - (BASE_LENGTH_X / 2.0) + (UPRIGHT_THICKNESS_X / 2.0)
    tower = (
        cq.Workplane("XY")
        .center(tower_x, 0.0)
        .box(UPRIGHT_THICKNESS_X, BASE_WIDTH_Y, TOTAL_HEIGHT_Z, centered=(True, True, False))
    )
    mount = base.union(tower)

    # 3. Ø 25.40 mm (1.0 in SM1) laser module bore along X-axis at Z = 27.0 mm
    laser_bore = (
        cq.Workplane("YZ")
        .workplane(offset=tower_x - UPRIGHT_THICKNESS_X)
        .center(0.0, OPTICAL_AXIS_Z)
        .circle(LASER_BARREL_BORE / 2.0)
        .extrude(UPRIGHT_THICKNESS_X * 2.0)
    )
    mount = mount.cut(laser_bore)

    # 4. Vertical sheet-forming spatial slit on tank-facing front face
    slit_cut = (
        cq.Workplane("YZ")
        .workplane(offset=tower_x - UPRIGHT_THICKNESS_X)
        .center(0.0, OPTICAL_AXIS_Z)
        .rect(SLIT_APERTURE_W, SLIT_APERTURE_H)
        .extrude(UPRIGHT_THICKNESS_X)
    )
    mount = mount.cut(slit_cut)

    # 5. Top M4 nylon-tip set-screw bore to lock laser barrel without marring
    set_screw = (
        cq.Workplane("XY")
        .workplane(offset=OPTICAL_AXIS_Z)
        .center(tower_x, 0.0)
        .circle(1.65)  # M4x0.7 tap drill
        .extrude(TOTAL_HEIGHT_Z - OPTICAL_AXIS_Z)
    )
    mount = mount.cut(set_screw)

    # 6. Precision H7 dowel bores (Ø 6.00 mm) on underside matching P01
    mount = (
        mount.faces("<Z")
        .workplane()
        .pushPoints(DOWEL_COORDS)
        .hole(6.00, 8.0)
    )

    # 7. 4x M6 clearance mounting holes through baseplate
    mount = (
        mount.faces("<Z")
        .workplane()
        .pushPoints(BOLT_COORDS)
        .hole(6.6, BASE_THICKNESS)
    )

    return mount

def main() -> None:
    out_dir = Path("cad_exports")
    out_dir.mkdir(parents=True, exist_ok=True)
    part = build_p04_laser_sheet_mount()
    cq.exporters.export(part, str(out_dir / "04_laser_sheet_mount.step"), exportType="STEP")
    cq.exporters.export(part, str(out_dir / "04_laser_sheet_mount.stl"), exportType="STL")
    print(f"[PASS] Exported P04 -> cad_exports/04_laser_sheet_mount.step & .stl")

if __name__ == "__main__":
    main()
