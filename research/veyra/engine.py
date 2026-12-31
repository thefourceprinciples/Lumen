"""Veyra 1.1: deterministic, synthetic world; no Lumen dependencies."""

ENGINE_VERSION = "veyra-engine/1.1"
from dataclasses import dataclass
from collections import deque
from itertools import permutations

KINDS = ("anchor", "membrane", "storage", "filament", "filter")
EDGES = ("support", "transport")
PHASES = ("illumination", "warming", "inundation", "drainage")
# water level, light, temperature, nutrient concentration (synthetic units)
CYCLE = ((20, 80, 40, 50), (20, 90, 55, 45), (85, 65, 45, 70), (45, 55, 35, 55))

@dataclass(frozen=True)
class Node:
    id: str
    kind: str
    cell: tuple

@dataclass(frozen=True)
class Organism:
    nodes: tuple
    edges: tuple  # (source id, target id, kind); support and transport are undirected

def distance(a, b):
    return abs(a[0]-b[0]) + abs(a[1]-b[1])

def environment(cell, phase):
    x, y = cell
    if not (0 <= x < 3 and 0 <= y < 3):
        raise ValueError("cell outside world")
    water, light, temp, nutrients = CYCLE[phase % 4]
    elevation = (75, 50, 15)[y]
    depth = max(0, water-elevation)
    return dict(depth=depth, light=light * (1 if depth == 0 else 0.45 if depth < 40 else 0.15),
                temperature=temp, nutrients=nutrients, flow=1.0 if x == 1 else 0.4)

def validate(org):
    errors = []
    nodes = {n.id:n for n in org.nodes}
    if not nodes or len(nodes) != len(org.nodes):
        errors.append("empty or duplicate node IDs")
    for n in org.nodes:
        if n.kind not in KINDS or len(n.cell) != 2 or any(type(v) is not int or not 0 <= v < 3 for v in n.cell):
            errors.append("invalid node: "+n.id)
    if errors:
        return errors
    seen = set()
    support = {k:set() for k in nodes}
    for a,b,kind in org.edges:
        if a not in nodes or b not in nodes or a == b or kind not in EDGES:
            errors.append("invalid edge")
            continue
        key = (min(a,b), max(a,b), kind)
        if key in seen:
            errors.append("duplicate edge")
        seen.add(key)
        na, nb = nodes[a], nodes[b]
        d = distance(na.cell, nb.cell)
        if kind == "support":
            if d > 1:
                errors.append("support must be local")
            support[a].add(b); support[b].add(a)
        else:
            if na.kind not in ("membrane","filter","storage","filament") or nb.kind not in ("membrane","filter","storage","filament"):
                errors.append("incompatible transport endpoint")
            if d > 1 or (d == 1 and "filament" not in (na.kind,nb.kind)):
                errors.append("cross-cell transport requires adjacent filament")
    anchors = {n.id for n in org.nodes if n.kind == "anchor"}
    if not anchors:
        errors.append("no anchor")
    reached = set(anchors); queue = deque(anchors)
    while queue:
        for v in support[queue.popleft()]:
            if v not in reached:
                reached.add(v); queue.append(v)
    if reached != set(nodes):
        errors.append("unsupported component")
    # Each support assembly has a finite anchor load budget.
    pending = set(nodes)
    while pending:
        start = min(pending); component = {start}; todo = [start]
        while todo:
            for v in support[todo.pop()]:
                if v not in component:
                    component.add(v); todo.append(v)
        pending -= component
        anchor_count = len(component & anchors)
        if len(component) - anchor_count > 4 * anchor_count:
            errors.append("anchor load capacity exceeded")
    return errors

def _route(source, stores, graph, remaining, amount):
    """Greedy deterministic shortest augmenting paths; shared edge capacities."""
    delivered = 0.0
    while amount > 1e-9:
        queue = deque([source]); paths = {source:[]}; target = None
        while queue:
            u = queue.popleft()
            if u in stores and stores[u] > 1e-9:
                target = u; break
            for v in sorted(graph[u]):
                edge = tuple(sorted((u,v)))
                if v not in paths and remaining[edge] > 1e-9:
                    paths[v] = paths[u]+[edge]; queue.append(v)
        if target is None:
            break
        path = paths[target]
        moved = min([amount, stores[target]]+[remaining[e] for e in path])
        for e in path:
            remaining[e] -= moved
        stores[target] -= moved; amount -= moved; delivered += moved
    return delivered

def simulate(org, cycles=1):
    """Fresh stores start empty; acquired energy is routed to stores, then maintenance paid."""
    if type(cycles) is not int or cycles < 1:
        raise ValueError("positive integer cycles required")
    errors = validate(org)
    if errors:
        return {"valid":False,"errors":errors,"phases":[]}
    nodes = {n.id:n for n in org.nodes}
    graph = {k:set() for k in nodes}
    for a,b,k in org.edges:
        if k == "transport":
            graph[a].add(b); graph[b].add(a)
    capacity = {n.id:20.0 for n in org.nodes if n.kind == "storage"}
    energy = {k:0.0 for k in capacity}
    nutrients = {k:0.0 for k in capacity}
    history = []
    for t in range(4*cycles):
        phase = t % 4
        free_e = {k:20-energy[k] for k in capacity}
        free_n = {k:20-nutrients[k] for k in capacity}
        edges = {tuple(sorted((a,b))):10.0 for a,b,k in org.edges if k == "transport"}
        acquired_e = acquired_n = 0.0
        for n in sorted(org.nodes,key=lambda n:n.id):
            env = environment(n.cell,phase)
            if n.kind == "membrane":
                acquired_e += _route(n.id,free_e,graph,edges,env["light"]/10)
            if n.kind == "filter" and env["depth"] > 0:
                acquired_n += _route(n.id,free_n,graph,edges,env["nutrients"]*env["flow"]/10)
        for k in capacity:
            energy[k] = 20-free_e[k]; nutrients[k] = 20-free_n[k]
        demand = len(org.nodes)*0.5
        paid = 0.0
        for k in sorted(energy):
            used = min(energy[k], demand-paid)
            energy[k] -= used; paid += used
        history.append(dict(phase=PHASES[phase], energy_acquired=acquired_e,
            nutrients_acquired=acquired_n, maintenance=demand, maintenance_paid=paid,
            energy_stored=sum(energy.values()), nutrients_stored=sum(nutrients.values())))
    return {"valid":True,"errors":[],"phases":history}

def seeds():
    def n(i,k,c): return Node(i,k,c)
    return {
      "Sunweft": Organism((n("a","anchor",(0,0)),n("m","membrane",(0,0)),n("s","storage",(0,0))),
        (("a","m","support"),("a","s","support"),("m","s","transport"))),
      "Siltbell": Organism((n("a","anchor",(1,2)),n("f","filter",(1,2)),n("s","storage",(1,2))),
        (("a","f","support"),("a","s","support"),("f","s","transport"))),
      "Threadroot": Organism((n("a","anchor",(1,1)),n("b","anchor",(1,2)),n("t","filament",(1,2)),n("f","filter",(1,2)),n("s","storage",(1,1))),
        (("a","b","support"),("b","t","support"),("b","f","support"),("a","s","support"),
         ("f","t","transport"),("t","s","transport"))),
    }

def signature(org):
    """Exact typed, cell-preserving graph isomorphism canonical form; small graphs only."""
    if len(org.nodes)>8:
        raise ValueError("exact signature limited to 8 nodes")
    groups = {}
    for n in org.nodes:
        groups.setdefault((n.kind,n.cell),[]).append(n.id)
    from itertools import product
    labels = sorted(groups)
    best = None
    for ordering in product(*(permutations(groups[k]) for k in labels)):
        ids = [i for group in ordering for i in group]
        index = {v:i for i,v in enumerate(ids)}
        edges = tuple(sorted((min(index[a],index[b]),max(index[a],index[b]),k) for a,b,k in org.edges))
        if best is None or edges < best: best = edges
    return (tuple((k,len(groups[k])) for k in labels),best)

def evaluate(org, reference=(), cycles=1):
    """Independent descriptive metrics, not a claim of scientific creativity."""
    result = simulate(org,cycles)
    if not result["valid"]:
        return {"valid":False,"errors":result["errors"]}
    sig = signature(org)
    phases = result["phases"]
    return {"valid":True,"novel":all(sig != signature(r) for r in reference),
        "maintenance_fraction":sum(p["maintenance_paid"] for p in phases)/sum(p["maintenance"] for p in phases),
        "energy_acquired":sum(p["energy_acquired"] for p in phases),
        "nutrients_acquired":sum(p["nutrients_acquired"] for p in phases),
        "signature":sig,"phases":phases}

def diversity(organisms):
    """Fraction of distinct valid, cell-preserving structures in a batch."""
    organisms = tuple(organisms)
    if not organisms: return 0.0
    if any(validate(o) for o in organisms):
        raise ValueError("diversity requires valid organisms")
    return len({signature(o) for o in organisms}) / len(organisms)
