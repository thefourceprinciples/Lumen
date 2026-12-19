import json
from pathlib import Path
from coherence_math.coupled_physics import (
    beer_lambert_precompensation,
    min_caustic_spacing_mm,
    taylor_number,
    sheaf_h1_obstruction_norm,
)


def validate_bridge_rig_manifest(manifest_path: str, telemetry: dict) -> dict:
    """
    Validates Lumen parametric CAD geometry and live/simulated telemetry against
    the fource-md-kernel CUC delta nodes.
    """
    manifest = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
    nodes = manifest["delta_nodes"]
    report = {"status": "PASS", "violations": []}

    # 1. Optical D_crit & Beer-Lambert Pre-Compensation Check
    d_crit_node = nodes["DELTA_OPT_D_CRIT"]
    i_inc = beer_lambert_precompensation(
        i_target=d_crit_node["value"],
        alpha_1=d_crit_node["constraints"]["max_beer_lambert_alpha_mm_inv"],
        path_length_mm=50.0,  # R = 50 mm for 100 mm vat
    )
    if telemetry.get("darkness_D_psi", 0.0) > d_crit_node["constraints"]["darkness_functional_max_D_psi"]:
        report["violations"].append("DELTA_OPT_D_CRIT: Darkness functional D[psi] exceeds null-zone ceiling.")

    # 2. Caustic Thermal Plume Spacing Check
    caustic_node = nodes["DELTA_THM_D_CAUSTIC"]
    req_spacing = min_caustic_spacing_mm(
        alpha_th_mm2_s=caustic_node["constraints"]["resin_thermal_diffusivity_mm2_s"],
        tau_pulse_s=caustic_node["constraints"]["max_pulse_duration_s"],
    )
    if telemetry.get("cad_min_caustic_mm", req_spacing) < caustic_node["value"]:
        report["violations"].append(f"DELTA_THM_D_CAUSTIC: Focal spacing < {caustic_node['value']} mm.")

    # 3. Thermal Delta T_max Check
    t_node = nodes["DELTA_THM_T_MAX"]
    if telemetry.get("delta_T_C", 0.0) > t_node["value"]:
        report["violations"].append(f"DELTA_THM_T_MAX: Thermal excursion exceeds {t_node['value']} degC.")

    # 4. Taylor-Couette & Sheaf H1 Stability Check
    fld_node = nodes["DELTA_FLD_COUETTE_H1"]
    ta_val = taylor_number(
        omega_1_rad_s=telemetry["omega_1_rad_s"],
        r1_mm=fld_node["constraints"]["inner_cylinder_R1_mm"],
        r2_mm=fld_node["constraints"]["outer_chamber_R2_mm"],
        nu_mm2_s=telemetry["resin_nu_mm2_s"],
    )
    h1_norm = sheaf_h1_obstruction_norm(telemetry.get("sector_states", []))
    if ta_val > fld_node["value"] or h1_norm > fld_node["constraints"]["max_sheaf_H1_cocycle_norm"]:
        report["violations"].append(
            f"DELTA_FLD_COUETTE_H1: Taylor vortex risk (Ta={ta_val:.1f}, H1={h1_norm:.4f})."
        )

    if report["violations"]:
        report["status"] = "FAIL"
    report["computed_I_incident_mJ_cm2"] = round(i_inc, 3)
    return report
