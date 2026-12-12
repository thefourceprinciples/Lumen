# Fource-A Coherence Mathematics: Formal Runtime Specification (MATH 240–540)

This document formalizes the algebraic, dynamical, stochastic, and categorical foundations implemented across the **Lumen** runtime (`core/topos_guard.py`, `topos_guard.js`, `hardware/`, and `api/server.py`).

---

## 1. Constrained Operator Kernels & Skorokhod Regulators (MATH 240 & 340)

### 1.1 Viability Domain & Boundary Projection ($\Pi_K$)
Every state variable operates inside a closed, bounded viability domain $K = [L, H] \subset \mathbb{R}$ ($L  \tau_{\text{crit}}$, severing $e_{\max} = \arg\max_e |h_e^*|$ restores exactness on $\mathcal{X}' = \mathcal{X} \setminus \{e_{\max}\}$.

### 4.2 Byzantine $L^1$ Geometric Median Upgrade
To defend against strategic slow-drift spoofing (where $L^2$ Hodge averaging has a $0\%$ breakdown point), Lumen replaces $L^2$ minimization with **Weiszfeld's $L^1$ Geometric Median**:
$$\mathbf{m}^* = \arg\min_{\mathbf{m} \in \mathbb{R}^d} \sum_{i=1}^N \|\mathbf{x}_i - \mathbf{m}\|_2$$
* **Code Mapping:** `ToposGuard.geometric_median()` and `auditAgentStack()` quarantine agents that hug separatrices ($\mu_K < \text{edge\_buffer}$) across consecutive turns.

---

## 5. Galois Adjunctions & Univalent Rule Transport (MATH 540 Ch. 2 & 5)

### 5.1 Layer Adjunction ($\alpha_K \dashv \gamma_K$)
Abstraction $\alpha_K(x) = R_K(x)$ (continuous $\mathbf{Coh}_K \to$ discrete $\mathbf{Sym}_K$) is left adjoint to Concretization $\gamma_K(a) = a$:
$$\alpha_K(x) = a \iff x \preceq_K \gamma_K(a)$$

### 5.2 Univalent Transport ($\mathsf{ua}(e)$) & Subobject Classifier Lock ($\Omega_{\text{Coh}}$)
Live rule updates $\mathcal{S}_1 \to \mathcal{S}_2$ are permitted **if and only if** an affine basin-preserving equivalence $e : \mathcal{S}_1 \simeq_{\text{Coh}} \mathcal{S}_2$ holds, preserving connected components $\pi_0(Q_{K_1}) \cong \pi_0(Q_{K_2})$ and normalized margins $\tilde{\mu}_2(\phi(x)) = \tilde{\mu}_1(x)$.
* **Gödelian Boundary:** The verifier logic ($\Omega_{\text{Coh}}$) is frozen outside Lumen's mutable context so the runtime cannot redefine truth predicates to bypass safety gates.
* **Code Mapping:** `ToposGuard.verify_rule_update()` (`core/topos_guard.py`) and `BrowserToposGuard.verifyRuleUpdate()` (`topos_guard.js`).

---

## 6. Frontier Boundaries (MATH 640+ Scope)
The theorems above hold strictly for **well-posed, convex, locally linearizable** domains. Lumen logs explicit diagnostic alarms (`OBS-BASIN`, `OBS-CHAIN`, `OBS-RULE`, `HALT_LOCKOUT`) whenever runtime telemetry approaches non-convex boundaries, non-abelian twists, or cyclic feedback loops ($H^1 \ne 0$).
