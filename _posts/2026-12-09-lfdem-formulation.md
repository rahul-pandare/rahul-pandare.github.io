---
title: 'Math formulation of LF-DEM'
date: 2026-12-09
permalink: /posts/2026/12/lfdem-formulation/
excerpt: 'A walk through the mathematical formulation of the Lubricated Flow–Discrete Element Method (LF-DEM): overdamped force balance, lubrication and frictional contacts, the sparse resistance system, sparse Cholesky solves, the bulk stress tensor, and time integration.'
tags:
  - Dense suspensions
  - Simulation
  - Numerical methods
  - Rheology
---

*By Rahul Pandare. A summary of my technical report on LF-DEM, the code developed by R. Seto, R. Mari and co-workers. The full report is linked at the end.*

Most of my simulations of dense suspensions run on **LF-DEM** (Lubricated Flow–Discrete Element Method). People often ask me what the code actually solves, and how it differs from Stokesian Dynamics or a standard granular DEM code. This post covers the main ideas; the report has the full derivations.

## 1. No inertia: every step is a force balance

A dense suspension is solid particles in a Newtonian liquid of viscosity $$\eta_0$$. For particles of radius $$a \sim 1$$–$$100\ \mu\text{m}$$ sheared at $$\dot\gamma \sim 0.1$$–$$100\ \text{s}^{-1}$$, the particle Reynolds number is tiny:

$$
Re_p = \frac{\rho_f \dot\gamma a^2}{\eta_0} \ll 1 .
$$

The fluid then obeys the linear, quasi-static Stokes equations, $$-\nabla p + \eta_0 \nabla^2 \mathbf{u} = 0$$ with $$\nabla\cdot\mathbf{u} = 0$$, and the Stokes number is small too, so particle inertia is negligible. A particle has no acceleration. At every instant the hydrodynamic force and torque must exactly cancel everything else:

$$
\mathbf{f}_H + \mathbf{f}_C + \mathbf{f}_R + \mathbf{f}_B + \mathbf{f}_{\text{ext}} = 0, \qquad
\mathbf{t}_H + \mathbf{t}_C + \mathbf{t}_B + \mathbf{t}_{\text{ext}} = 0 .
$$

Here $$H$$ is hydrodynamic, $$C$$ contact, $$R$$ repulsive and $$B$$ Brownian. A simulation is a sequence of force equilibria, one per time step.

## 2. Setting up the box

**Bidisperse particles.** Monodisperse spheres sheared at $$\phi \gtrsim 0.5$$ crystallise into sliding layers, which lowers the viscosity artificially. LF-DEM therefore uses a 50:50 (by volume) mixture with size ratio $$a_2/a_1 = 1.4$$, which keeps the structure amorphous.

**Overlap-free initial packing.** Random insertion fails at high $$\phi$$. The generator (`-g` flag) places particles randomly, turns on a soft harmonic repulsion $$\Psi = \tfrac12 k_{\text{init}} (r_{ij} - a_i - a_j)^2$$ between overlapping pairs, and moves particles down the energy gradient until no overlaps remain.

**Lees–Edwards boundaries.** To impose simple shear $$\mathbf{u}^\infty = (\dot\gamma z, 0, 0)$$ without walls, the periodic images above and below the box slide past it by $$\Delta x(t) = \int_0^t \dot\gamma L_z\, dt'$$. A particle leaving through the top comes back through the bottom, shifted by $$-\Delta x$$, with its $$x$$-velocity reduced by $$\dot\gamma L_z$$. For planar extension, the code uses Kraynik–Reinelt boundary conditions instead.

## 3. The interactions

Particles $$i$$ and $$j$$ have gap $$h = r_{ij} - (a_i + a_j)$$ and unit normal $$\mathbf{n}_{ij} = \mathbf{r}_{ij}/r_{ij}$$.

**Lubrication.** As two surfaces approach, draining the thin liquid film between them takes a large force. The normal ("squeeze") resistance diverges as $$1/h$$:

$$
X^A \simeq 6\pi\eta_0 \left(\frac{a_i a_j}{a_i + a_j}\right)^2 \frac{1}{h} + O\!\left(\ln\frac{1}{h}\right),
$$

and the tangential modes diverge only logarithmically, $$Y^A, Y^B, Y^C \propto \ln(1/h)$$. In pure continuum theory the $$1/h$$ term stops spheres from ever touching. Real particles are rough, so LF-DEM replaces $$h$$ with $$h + \delta_{\text{reg}}$$ ($$\delta_{\text{reg}} \sim 10^{-3}a$$), and the resistance stays finite at contact.

**Contacts.** Once $$h \le 0$$, a Cundall–Strack spring-dashpot model takes over. The normal force is $$\mathbf{f}_{C,n} = (-k_n h + \gamma_n v_n)\,\mathbf{n}_{ij}$$. The tangential force $$\mathbf{f}_{C,t} = -k_t \boldsymbol{\xi}$$ comes from a spring whose stretch $$\boldsymbol\xi$$ builds up over the life of the contact from the sliding velocity, and is projected back onto the tangent plane every step.

**Friction and the critical load.** Friction is what drives discontinuous shear thickening. In the critical load model, a contact is frictionless until its normal force passes a threshold $$F_{CL}$$:

$$
\lvert \mathbf{f}_{C,t} \rvert \le
\begin{cases}
0, & F_{C,n} < F_{CL} \\
\mu\,(F_{C,n} - F_{CL}), & F_{C,n} \ge F_{CL} .
\end{cases}
$$

At low stress, contacts stay frictionless and the suspension follows the low-viscosity branch, which jams near $$\phi_J^0 \approx 0.64$$. At high stress, friction switches on, jamming moves down to $$\phi_J^\mu \approx 0.58$$ (for $$\mu = 1$$), and the viscosity rises sharply.

**Electrostatic repulsion.** Charged particles feel a screened repulsion $$\mathbf{f}_R = F_0 \frac{a_i a_j}{a_i + a_j} e^{-h/\lambda}\,\mathbf{n}_{ij}$$, where $$\lambda$$ is the Debye length. This repulsion sets the stress scale for shear thickening.

## 4. One linear system per step

Stack all translational and angular velocities into a single $$6N$$ vector $$\mathbf{u}$$, and forces and torques into $$\mathbf{f}$$. All the velocity-dependent terms (lubrication, contact dashpots, Stokes drag) are linear in $$\mathbf{u}$$, so the force balance becomes

$$
\mathbf{R}_{FU}\,(\mathbf{u} - \mathbf{u}^\infty) = \mathbf{f}_{\text{RHS}}, \qquad
\mathbf{R}_{FU} = \mathbf{R}^{\text{lub}}_{FU} + \mathbf{R}^{\text{dash}}_{FU} + \mathbf{R}^{\text{Stokes}} ,
$$

where $$\mathbf{f}_{\text{RHS}}$$ collects everything that does not depend on $$\mathbf{u}$$: the imposed strain term $$\mathbf{R}^{\text{lub}}_{FE} : \mathbf{E}^\infty$$, the contact springs and the repulsion.

**Stress control.** In rate-controlled runs (`-r`), $$\dot\gamma$$ is known and you solve once. In stress-controlled runs (`-s`), which I use most, $$\dot\gamma$$ is an unknown that fluctuates. Because the system is linear, the velocities split into a rate-independent part and a part proportional to $$\dot\gamma$$:

$$
\mathbf{u} = \mathbf{u}_0 + \dot\gamma\,\mathbf{u}_1, \qquad
\boldsymbol\Sigma = \boldsymbol\Sigma_0 + \dot\gamma\,\boldsymbol\Sigma_1 .
$$

Both parts come from the same matrix $$\mathbf{R}_{FU}$$ with different right-hand sides. Setting the shear stress equal to the target gives $$\dot\gamma = (\sigma_{\text{target}} - \Sigma_{0,xz}) / \Sigma_{1,xz}$$ in closed form, with no iteration.

## 5. Bulk stress from the microstructure

LF-DEM does not assume a viscosity law. It computes the full stress tensor from the particle configuration using Batchelor's volume average. The particle contribution is a sum of contact, lubrication, repulsion and Brownian parts. The contact part is a virial sum over touching pairs,

$$
\boldsymbol\Sigma_{\text{contact}} = \frac{1}{V} \sum_{\text{contacts}} \mathbf{r}_{ij} \otimes \mathbf{f}_C^{ij},
$$

and the lubrication part comes from the particle stresslets. From $$\boldsymbol\Sigma$$ we get the quantities a rheometer would measure (with $$x$$ = flow, $$z$$ = gradient, $$y$$ = vorticity):

$$
\eta = \frac{\Sigma_{xz}}{\dot\gamma}, \quad
N_1 = \Sigma_{xx} - \Sigma_{zz}, \quad
N_2 = \Sigma_{zz} - \Sigma_{yy}, \quad
\Pi = -\tfrac13 \operatorname{tr}\boldsymbol\Sigma .
$$

## 6. Never invert the matrix

$$\mathbf{R}_{FU}$$ has two useful properties:

- It is **symmetric**, by the Lorentz reciprocal theorem.
- It is **positive definite**: $$\mathbf{u}^T \mathbf{R}_{FU} \mathbf{u}$$ is the rate of viscous dissipation, which is positive for any motion.

The textbook answer $$\mathbf{u} = \mathbf{R}_{FU}^{-1}\mathbf{f}$$ is a poor way to compute it, for two reasons:

1. **Cost.** Inverting a $$6N \times 6N$$ matrix takes $$O(N^3)$$ operations, about $$4.6 \times 10^{12}$$ for 2000 particles, at every time step.
2. **Fill-in.** Each particle interacts with only about 10–15 neighbours, so more than 99% of $$\mathbf{R}_{FU}$$ is zeros. Its inverse is completely dense: for $$N = 10^4$$ it would take about 29 GB of memory.

Because the matrix is symmetric positive definite, LF-DEM uses a **sparse Cholesky factorisation** instead, $$\mathbf{R}_{FU} = \mathbf{L}\mathbf{L}^T$$, and solves two triangular systems:

$$
\mathbf{L}\mathbf{y} = \mathbf{f} \;\;\text{(forward substitution)}, \qquad
\mathbf{L}^T\mathbf{u} = \mathbf{y} \;\;\text{(back substitution)} .
$$

This is done by SuiteSparse **CHOLMOD** (`StokesSolver.cpp`). CHOLMOD first reorders the matrix with AMD or METIS to minimise fill-in, then factorises it, then solves. In practice the cost grows roughly as $$O(N)$$ to $$O(N^{1.2})$$, which makes systems of tens of thousands of particles possible on a workstation.

## 7. Why not Stokesian Dynamics?

Stokesian Dynamics (Brady & Bossis) keeps the long-range hydrodynamics:

$$
\mathbf{R}_{SD} = (\mathbf{M}^\infty)^{-1} + \mathbf{R}_{\text{lub}} - \mathbf{R}^\infty_{\text{lub}} .
$$

The far-field mobility $$\mathbf{M}^\infty$$ couples every particle to every other particle and has to be inverted, so the method costs $$O(N^3)$$. Accelerated variants reduce the cost but keep the dense far-field coupling. LF-DEM follows the argument of **Ball and Melrose**: in a dense suspension, gaps are tiny, and the singular lubrication and contact forces are far larger than the slowly decaying far-field terms. LF-DEM therefore drops $$(\mathbf{M}^\infty)^{-1}$$ and keeps

$$
\mathbf{R}_{\text{LF-DEM}} = \mathbf{R}^{\text{Stokes}} + \mathbf{R}^{\text{lub}} ,
$$

which is sparse from the start. It also adds full frictional contact mechanics, which Stokesian Dynamics lacks. These two choices let LF-DEM reach the dense regime ($$\phi \gtrsim 0.5$$) where shear thickening and shear jamming happen.

## 8. Time stepping without inertia

Granular DEM codes such as LAMMPS and LIGGGHTS solve Newton's second law, $$m\ddot{\mathbf{x}} = \mathbf{f}$$, and use Velocity Verlet. LF-DEM has no mass and no momentum. Its equation of motion is first order:

$$
\frac{d\mathbf{X}}{dt} = \mathbf{u}(\mathbf{X}) = \mathbf{R}_{FU}^{-1}(\mathbf{X})\,\mathbf{f}(\mathbf{X}),
$$

so Verlet does not apply. The default integrator is a **predictor–corrector (Heun) midpoint** scheme:

1. Solve for $$\mathbf{u}^-$$ at $$\mathbf{X}(t)$$ and move to a trial position $$\mathbf{X}' = \mathbf{X} + \mathbf{u}^-\Delta t$$.
2. Rebuild $$\mathbf{R}_{FU}$$ and the forces at $$\mathbf{X}'$$, and solve for $$\mathbf{u}^+$$.
3. Update with the average: $$\mathbf{X}(t+\Delta t) = \mathbf{X}(t) + \tfrac12(\mathbf{u}^- + \mathbf{u}^+)\Delta t$$. This is second-order accurate.

For Brownian suspensions, the code generates noise as $$\mathbf{f}_B = \sqrt{2k_BT/\Delta t}\;\mathbf{L}\boldsymbol\psi$$, where $$\boldsymbol\psi$$ is a vector of standard Gaussians. It reuses the Cholesky factor already computed and uses the same noise in both half-steps (**Fixman's scheme**). This reproduces the drift term $$k_BT\,\nabla\cdot\mathbf{R}_{FU}^{-1}$$ without differentiating the resistance matrix. A forward Euler option is also available; it is twice as cheap per step but less stable and not valid for Brownian runs.

The time step adapts at every step so that no particle, and no pair of particles, moves more than a set fraction of a radius (typically $$10^{-3}a$$). This keeps particles from passing through each other and keeps the lubrication forces in their regularised range.

## In short

LF-DEM keeps the physics that matters in dense suspensions (near-field lubrication and frictional contacts) and drops what does not (far-field hydrodynamics). The resistance matrix is then sparse, symmetric and positive definite, so the velocities come from a fast sparse Cholesky solve, and the stress tensor computed from the microstructure gives the viscosity, normal stress differences and pressure directly.

## Read the full report

The report includes the full derivations, figures of the Lees–Edwards geometry and the pair interactions, the complete stress-controlled decomposition, a side-by-side comparison table of LF-DEM and Stokesian Dynamics, and references.

📄 **Report:** [Mathematical Formulation of the LF-DEM Framework (PDF)](/assets/LFDEM_Report.pdf)
