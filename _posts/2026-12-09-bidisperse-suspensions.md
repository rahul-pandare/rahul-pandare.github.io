---
title: 'Interplay of small and large partciles: how mixing particle sizes changes the way dense suspensions jam'
date: 2026-12-09
permalink: /posts/2026/12/bidisperse-suspensions/
excerpt: 'An interactive tour of my J. Rheol. paper on dense bidisperse suspensions: how the size ratio and the share of small particles move the jamming point, and why suspensions can jam earlier than their average viscosity predicts.'
tags:
  - Dense suspensions
  - Rheology
  - Jamming
  - Simulation
---

*By Rahul Pandare. Based on our paper in the [Journal of Rheology (2026)](https://doi.org/10.1122/8.0001127); full citation at the end.*

## What is a dense suspension?

A dense suspension is a liquid crowded with solid particles: cement, pastes, chocolate, mudflows, landslides, lava. Push gently and they flow; push hard and lubricating liquid films between particles break down, particles touch through **frictional contacts**, and resistance to flow rises sharply (shear thickening). Push hard enough at high enough solid fraction and the suspension can stop flowing altogether and behave like a solid: **shear jamming**.

## Why mix two sizes?

Many real suspensions are dominated by two particle sizes: sand and clay in soils, excipients and active ingredients in pharmaceuticals, cocoa particles and larger sugar crystals in chocolate. A *bidisperse* suspension needs two extra numbers to describe it:

- the **size ratio** δ = a<sub>l</sub>/a<sub>s</sub>, the large-particle radius divided by the small-particle radius (δ = 1 is monodisperse), and
- the **small-particle fraction** ζ = φ<sub>s</sub>/φ, the share of the total solid area occupied by small particles.

Small particles can sit in the gaps between large ones, so the mixture packs more efficiently and can keep flowing at higher solid fractions φ. At δ = 4 the gap between four touching large particles is big enough to hold a small particle.

## What we simulated

We used the Lubricated-Flow Discrete Element Method (LF-DEM) to simulate a monolayer of 1000 particles under simple shear, including lubrication hydrodynamics, short-range electrostatic repulsion and frictional contacts. Simulations were **stress-controlled at σ = 100σ<sub>0</sub>**, well above the shear-thickening region, with infinite friction, for δ = 1, 1.4, 2 and 4, ζ = 0.25, 0.50 and 0.75, and area fractions from 0.71 to 0.82. Working in 2D lets us use the *pebble game*, a graph algorithm that finds which groups of touching particles form **rigid clusters**; 2D suspensions show the same overall behaviour as 3D ones.

## What we found

**1. Bigger size ratios push jamming to higher packing.** Fitting the viscosity to

$$\eta_r = k\left(1 - \frac{\phi}{\phi_m}\right)^{-\alpha}$$

gives a maximum flowable fraction φ<sub>m</sub> that rises from 0.787 for the monodisperse case to 0.828 for δ = 4, ζ = 0.25. The best exponent is α = 2.42 with infinite friction (1.71 with friction coefficient μ = 1), not the classic Maron–Pierce value of 2, although φ<sub>m</sub> changes little if α = 2 is used instead.

**2. Suspensions can jam *before* φ<sub>m</sub>.** As φ approaches φ<sub>m</sub>, rigid clusters appear and disappear in time. The fraction of particles in rigid clusters fluctuates strongly, and its variance peaks at a critical fraction φ<sub>c</sub> ≈ φ<sub>m</sub> − 0.02, behaviour consistent with a second-order phase transition. When a fluctuation makes a large fraction of particles rigid (around 0.8), the clusters span the system and the suspension can shear jam. Because φ<sub>m</sub> comes from fitting the *average* viscosity, it misses these fluctuations: the real jamming point falls between φ<sub>c</sub> and φ<sub>m</sub>. The viscosity's spread grows sharply in the same region, something experiments can measure even when rigid clusters cannot be seen.

**3. Size ratio reorganises the contact network.** At δ = 1.4 most contacts line up along the compression axis, 45° to the flow. At δ = 4, contacts between large particles turn to align with the flow direction, more so as ζ increases, and the overall contact anisotropy becomes weaker. In flow curves, δ = 4 also develops a strongly negative first normal stress difference N<sub>1</sub> at higher stress. Overall, δ = 1.4 behaves much like the monodisperse case, while δ = 4 stands apart.

## Explore the data

The plot below shows the simulation data behind these results.

{% include bidisperse-plot.html %}

**How to use it:**

- Pick any quantity for each axis, e.g. relative viscosity against area fraction with a log *y*-axis.
- Move the **δ** and **ζ** sliders, or click a **simulated case** button. When both sliders sit on a simulated case you see the actual data as markers. Anywhere else you see a line labelled *interpolated*: a bilinear blend of the four nearest simulated cases, drawn only over the φ range they all cover.
- At δ = 1 the ζ slider is greyed out, because a monodisperse suspension has only one particle size.
- **Pin** a curve to compare it with another. For example, pin δ = 1, then move to δ = 4, ζ = 0.50: at the same φ, the bidisperse suspension has a much lower viscosity and keeps flowing to higher φ.

Caveats: interpolated lines are a guide, not new simulations, especially between δ = 2 and 4, where the physics changes. Because the stress is fixed, the shear rate is set by the viscosity (γ̇/γ̇<sub>0</sub> ≈ 100/η<sub>r</sub>), so it mirrors the viscosity plot rather than being an independent flow curve. Negative values (e.g. N<sub>2</sub>) are hidden on log axes, with a note.

## Read more

The paper has much more, including contact-angle distributions and the finite-friction comparison. Analysis scripts are on [GitHub](https://github.com/rahul-pandare/LF-DEM_analysis).

> R. Pandare, M. Orsi, M. D. Shattuck, B. Chakraborty and J. F. Morris, "Contact network structures and rigidity development in two-dimensional bidisperse suspensions," *J. Rheol.* **70**, 343–359 (2026). [doi:10.1122/8.0001127](https://doi.org/10.1122/8.0001127)
