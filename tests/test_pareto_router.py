from core.pareto_router import ParetoKleeneRouter


def test_pareto_prune_removes_dominated_routes_and_keeps_tradeoffs():
    router = ParetoKleeneRouter(
        [
            {"name": "fast-coherent", "latency_ms": 100, "base_coherence": 0.90},
            {"name": "slowest-coherent", "latency_ms": 240, "base_coherence": 0.97},
            {"name": "dominated", "latency_ms": 260, "base_coherence": 0.80},
        ]
    )

    frontier = {route["name"] for route in router.pareto_prune()}

    assert frontier == {"fast-coherent", "slowest-coherent"}


def test_high_utilization_and_variance_reroute_to_steadier_provider():
    router = ParetoKleeneRouter(
        [
            {
                "name": "primary",
                "latency_ms": 100,
                "base_coherence": 0.90,
                "congestion_weight": 1.0,
                "utilization": 0.90,
            },
            {
                "name": "secondary",
                "latency_ms": 150,
                "base_coherence": 0.92,
                "congestion_weight": 0.2,
                "utilization": 0.10,
            },
            {
                "name": "variance-primary",
                "latency_ms": 100,
                "base_coherence": 0.95,
                "variance": 90000,
            },
            {
                "name": "variance-secondary",
                "latency_ms": 170,
                "base_coherence": 0.90,
            },
        ]
    )

    congested = router.select_optimal_chain(candidates=["primary", "secondary"])
    variable = router.select_optimal_chain(
        candidates=["variance-primary", "variance-secondary"]
    )

    assert congested[0] == "secondary"
    assert variable[0] == "variance-secondary"


def test_latency_deadline_prunes_slow_multi_hop_routes():
    router = ParetoKleeneRouter(
        [
            {"name": "fast-hop", "latency_ms": 120, "base_coherence": 0.9},
            {"name": "slow-hop", "latency_ms": 380, "base_coherence": 0.95},
            {
                "name": "fast-chain",
                "hops": ["fast-hop"],
                "latency_ms": 120,
                "base_coherence": 0.9,
            },
            {
                "name": "slow-multi-hop",
                "hops": ["fast-hop", "slow-hop"],
                "latency_ms": 500,
                "base_coherence": 0.9,
            },
        ]
    )

    selected = router.select_optimal_chain(
        max_latency_ms=300,
        candidates=["fast-chain", "slow-multi-hop"],
    )

    assert selected == ["fast-chain"]
