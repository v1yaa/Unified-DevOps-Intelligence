# Release State Machine (FSM) Formal Specification

## 1. Formal Definition

The Release Lifecycle Finite State Machine is formally defined as a 6-tuple:
$$M = (Q, \Sigma, \delta, q_0, F, E)$$

Where:
- **$Q$ (Set of States)**:
  $$\{ \text{DEVELOPMENT}, \text{QA}, \text{STAGING}, \text{PRODUCTION}, \text{FAILED}, \text{ROLLBACK}, \text{REJECTED} \}$$
- **$\Sigma$ (Set of Input Transition Events)**:
  $$\{ \text{PROMOTE\_QA}, \text{PROMOTE\_STAGING}, \text{PROMOTE\_PROD}, \text{FAIL}, \text{ROLLBACK}, \text{REJECT}, \text{REOPEN} \}$$
- **$q_0 \in Q$ (Initial State)**: $\text{DEVELOPMENT}$
- **$F \subseteq Q$ (Terminal States)**: $\{ \text{REJECTED} \}$
- **$\delta: Q \times \Sigma \to Q$ (Transition Function)**: Governed by the transition matrix below.
- **$E$ (Audit Function)**: Every transition appends an immutable entry to `stateHistory`:
  $$\text{entry} = \{ \text{state}: q, \text{timestamp}: t, \text{triggeredBy}: u, \text{notes}: n \}$$

---

## 2. State Transition Matrix

| Source State | Valid Target States | Validation Invariant / Gate Requirements |
| :--- | :--- | :--- |
| **DEVELOPMENT** | `QA`, `FAILED`, `REJECTED` | Source checkout passed, unit tests written, code builds cleanly |
| **QA** | `STAGING`, `DEVELOPMENT`, `FAILED`, `REJECTED` | Automated integration test pass rate >= 95%, lint zero-error |
| **STAGING** | `PRODUCTION`, `QA`, `FAILED`, `ROLLBACK`, `REJECTED` | SHA-256 artifact verification pass, performance benchmark pass |
| **PRODUCTION** | `ROLLBACK`, `FAILED` | Post-deployment synthetic health check 200 OK |
| **FAILED** | `DEVELOPMENT`, `ROLLBACK`, `REJECTED` | Root-cause analysis note required |
| **ROLLBACK** | `DEVELOPMENT`, `STAGING`, `REJECTED` | Target prior release identifier specified and verified |
| **REJECTED** | `DEVELOPMENT` | Formal change request re-opening |

---

## 3. Transition State Diagram (Mermaid)

```mermaid
stateDiagram-v2
    [*] --> DEVELOPMENT : Release Created
    
    DEVELOPMENT --> QA : Automated Build & Unit Tests Pass
    DEVELOPMENT --> FAILED : Build or Lint Failure
    DEVELOPMENT --> REJECTED : Governance / Policy Veto
    
    QA --> STAGING : Integration Tests Pass
    QA --> DEVELOPMENT : Defect Found / Remediation
    QA --> FAILED : Test Suite Breakdown
    QA --> REJECTED : Deprecated
    
    STAGING --> PRODUCTION : SHA-256 Verified & Approved
    STAGING --> QA : Regression Detected
    STAGING --> ROLLBACK : Staging Health Check Failed
    STAGING --> FAILED : Deployment Failure
    STAGING --> REJECTED : Scope Cancelled
    
    PRODUCTION --> ROLLBACK : Production Incident / Rollback Triggered
    PRODUCTION --> FAILED : Fatal Service Degradation
    
    FAILED --> DEVELOPMENT : Hotfix / Revision Iteration
    FAILED --> ROLLBACK : Rollback to Previous Stable State
    FAILED --> REJECTED : Discarded
    
    ROLLBACK --> DEVELOPMENT : Re-enter Pipeline
    ROLLBACK --> STAGING : Validate Prior Image in Staging
    ROLLBACK --> REJECTED : Archived
    
    REJECTED --> DEVELOPMENT : Re-open Release
```

---

## 4. Enforcement and Invariant Handling

1. **Deterministic Guard Rails**: The transition logic is enforced on the server within `backend/controllers/releaseController.js` and `backend/utils/helpers.js:isValidTransition`. Any transition not explicitly listed in `FSM_TRANSITIONS` produces an HTTP `400 Bad Request` with an exact rejection explanation.
2. **Idempotency & Race Protection**: State updates are applied atomically via Mongoose document transactions or atomic find-and-modify operations.
3. **Rollback Recovery Algorithm**: The rollback endpoint inspects `stateHistory` in reverse chronological order, locates the most recent stable `PRODUCTION` or `STAGING` state, applies the rollback state mutation, and preserves full historical provenance.

