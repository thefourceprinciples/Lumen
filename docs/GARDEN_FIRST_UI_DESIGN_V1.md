# Garden-First Lumen Experience — UI Design V1

**Status:** First implementation increment  
**Branch:** `feature/garden-first-lumen-experience-v1`  
**Design decision:** Garden-first landing · persistent collapsible Lumen companion · immersive exploration with restrained specialist workspaces

## 1. Product model

The interface presents one institution through three complementary layers:

- **Garden:** the navigable knowledge environment and Hoshi-owned Garden visualization.
- **Lumen:** the persistent conversational, contextual, and orchestration companion.
- **Institution:** canonical records, evidence, provenance, review, governance, and operational systems.

These are not separate archives or authorities. Lumen guides users through the Garden; neither the guide nor the renderer determines the epistemic status of a record.

## 2. First implementation increment

This increment establishes a Garden-first landing shell in the existing Lumen browser application. It embeds the current Hoshi Garden interface as the primary visual workspace and relocates Lumen's existing conversation/research panel into a persistent companion dock.

The existing Lumen header, destination navigation, avatar stage, telemetry, persona selector, ten workstations, model/provider controls, provenance tools, and engineering panels remain in the DOM under an expandable **Advanced Observatory** section. The existing companion panel is moved rather than recreated, preserving its IDs, handlers, research desk, and runtime integration.

The Hoshi iframe is an interface integration, not a new data API. The shell does not infer backend or archive connectivity from an iframe load event. Hoshi continues to report its own local/cloud and archive status, and a visible direct link opens the full Garden interface in a separate tab.

## 3. Navigation

- **The Garden:** opens the Hoshi Garden interface.
- **Knowledge:** invokes the existing Almanac viewer.
- **Research:** routes through the existing Lumen destination controller and focuses the investigation workflow.
- **Create & Workbench:** opens the existing specialist and advanced workbench controls; creation remains available through Lumen's existing companion and archetypes.
- **Stewardship:** opens the existing provenance interface where available.
- **Lumen model:** opens the Advanced Observatory and reveals the original avatar.
- **Companion:** focuses or expands the existing Lumen conversation/research panel.

## 4. Preservation and safety constraints

1. Do not replace or duplicate the Hoshi archive.
2. Do not invent Garden records or render illustrative objects as actual archive data.
3. Do not interpret a loaded iframe as proof of backend connectivity.
4. Do not let spatial placement, visual maturity, animation, or presentation style alter claim status, evidence, provenance, review state, or governance.
5. Preserve the original Lumen provider orchestration, archetypes, chat IDs, research desk, telemetry, provenance, and advanced controls.
6. The Garden visualization is read-only from Lumen's presentation layer. Mutations remain in the owning Hoshi/LKI workflows and must preserve their audit trail.
7. The mobile layout collapses the companion by default to protect the Garden viewport; the companion remains one action away.

## 5. Follow-on integration work

This first increment deliberately does not claim full LKI_SCENE_V1 rendering or a canonical Hoshi/LKI API bridge. Follow-on work should:

- Integrate the Hoshi append-only Garden archive foundation after its implementation branch is reviewed and merged.
- Add a versioned, read-only Garden scene adapter that maps canonical Hoshi/LKI records into `LKI_SCENE_V1`.
- Replace the nested full-page Hoshi embed with a dedicated Garden scene view when a stable renderer/API contract is available.
- Add Plot, Tree, Branch, Blossom, Roots, Mycelium, and temporal-history navigation backed by actual record identities.
- Make scientific/immersive profiles two views of the same scene data.
- Add responsive and browser-level tests for navigation, companion collapse/expand, fallback behavior, and preservation of legacy controls.

## 6. Acceptance criteria for this increment

- Existing Lumen runtime remains the source of conversation, model routing, specialist capabilities, and governance UI.
- The Garden is the default landing experience.
- The Hoshi Garden interface is embedded with an accessible title and direct in-Hoshi navigation.
- The Lumen companion uses the existing chat/research panel rather than a duplicate implementation.
- Advanced Observatory preserves access to the original avatar and operational controls.
- Desktop and mobile layouts remain usable.
- No new archive authority or fabricated epistemic metadata is introduced.
