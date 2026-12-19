"""
Parametric CadQuery Generator for P05: 05_dlp_projector_riser.step & .stl
System: MAE-PRINT-4D-001-B (100 mm Volumetric 4D Bridge Rig)
Material: 6061-T6 Aluminum (Matte Black Anodized)
Datum A: Bottom face (Z = 0) indexed to P01 dowels at (0, -110) & (0, -145)
Governing Kernel Nodes: DELTA_OPT_D_CRIT (532 nm orthogonal path), DELTA_THM_D_CAUSTIC
"""

from pathlib import Path
import cadquery as cq

# --- Master Envelope & Projector Alignment Constants (mm) ---
RISER_WIDTH_X = 110.0
RISER_DEPTH_Y = 82.0         # Spans Y = -168.5 to -86.5 mm on P01
PROJECTOR_LENS_OFFSET_Z = 18.0  # Distance from projector baseplate to its lens center
OPTICAL_AXIS_Z = 27.0        # Target intersection height inside P02 quartz tank
RISER_HEIGHT_Z = OPTICAL_AXIS_Z - PROJECTOR_LENS_OFFSET_Z + 18.0  # 27.0 mm deck w/ shim allowance

Y_CENTER = -127.5            # Midpoint between (0, -110) and (0, -145) dowels
DOWEL_COORDS = [(0.0, -110.0), (0.0, -145.0)]
SUBPLATE_BOLT_COORDS = [
    (-45.0, -96.0), (45.0, -96.0),
    (45.0, -159.0), (-45.0, -159.0),
]
PROJECTOR_TOP_M4_COORDS = [
    (-38.0, -105.0), (38.0, -105.0),
    (38.0, -150.0), (-38.0, -150.0),
]

def verify_p05_constraints() -> None:
    """Enforces non-interference with P02 cradle (Y = -70 mm wall) and rigid deck thickness."""
    front_edge_y = Y_CENTER + (RISER_DEPTH_Y / 2.0)
    assert front_edge_y <= -80.0, "Riser front edge must leave >= 10 mm clearance from P02 wall (-70 mm)."
    assert RISER_HEIGHT_Z >= 20.0, "Riser deck must be >= 20 mm thick for vibration damping."

def build_p05_dlp_projector_riser() -> cq.Workplane:
    verify_p05_constraints()

    # 1. Rigid CNC billet riser block sitting on P01 (Z = 0 to Z = 27.0 mm)
    riser = (
        cq.Workplane("XY")
        .center(0.0, Y_CENTER)
        .box(RISER_WIDTH_X, RISER_DEPTH_Y, RISER_HEIGHT_Z, centered=(True, True, False))
        .edges("|Z")
        .fillet(4.0)
    )

    # 2. Central weight-reduction & cable/heatsink ventilation pocket from underside
    riser = (
        riser.faces("<Z")
        .workplane()
        .center(0.0, Y_CENTER)
        .rect(64.0, 44.0)
        .cutBlind(-17.0)
    )

    # 3. Precision H7 dowel bores (Ø 6.00 mm) on underside matching P01
    riser = (
        riser.faces("<Z")
        .workplane()
        .pushPoints(DOWEL_COORDS)
        .hole(6.00, 8.0)
    )

    # 4. 4x M6 counterbored mounting holes to bolt riser to P01
    riser = (
        riser.faces(">Z")
        .workplane()
        .pushPoints(SUBPLATE_BOLT_COORDS)
        .cboreHole(diameter=6.6, cboreDiameter=11.0, cboreDepth=16.0)
    )

    # 5. 4x M4 tapped holes on top deck for DLP LightCrafter / projector chassis
    riser = (
        riser.faces(">Z")
        .workplane()
        .pushPoints(PROJECTOR_TOP_M4_COORDS)
        .hole(3.30, 12.0)  # M4x0.7 tap drill
    )

    # 6. Top edge chamfer (0.5 mm)
    riser = riser.faces(">Z").edges().chamfer(0.5)
    return riser

def main() -> None:
    out_dir = Path("cad_exports")
    out_dir.mkdir(parents=True, exist_ok=True)
    part = build_p05_dlp_projector_riser()
    cq.exporters.export(part, str(out_dir / "05_dlp_projector_riser.step"), exportType="STEP")
    cq.exporters.export(part, str(out_dir / "05_dlp_projector_riser.stl"), exportType="STL")
    print(f"[PASS] Exported P05 -> cad_exports/05_dlp_projector_riser.step & .stl")

if __name__ == "__main__":
    main()
