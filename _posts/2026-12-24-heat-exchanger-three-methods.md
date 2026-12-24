---
title: 'One heat exchanger, three methods: finite differences, volumes and elements'
date: 2026-12-24
permalink: /posts/2026/12/heat-exchanger-three-methods/
excerpt: 'I solve the same three-channel counterflow heat exchanger with finite differences, finite volumes and finite elements. All three agree on an effectiveness of 0.575, about 6% above the textbook estimate, and the 2D model shows that the most conductive wall is not the best one.'
tags:
  - Heat transfer
  - Numerical methods
  - CFD
  - Python
---

*By Rahul Pandare. A short summary; the full report is linked at the end.*

Liquid cooling, from GPU cold plates to data-centre heat exchangers, comes down to how heat gets from a hot solid into a moving fluid. This project takes a small version of that problem: a 50 mm long stack of three water channels separated by thin copper walls, with hot water (60 °C) in the outer channels and cold water (20 °C) flowing the opposite way in the middle. The flow in the water and the conduction in the walls are solved together. I wrote three solvers in Python, using **finite differences**, **finite volumes** and **finite elements**, and checked them against each other, against energy balances and against classical heat-exchanger theory.

<figure>
  <img src="/assets/figures/fig01_geometry.png" alt="Three-channel counterflow heat exchanger with hot outer channels, a cold middle channel and copper walls">
  <figcaption>The heat exchanger: two hot channels and one cold channel in counterflow, separated by copper walls (not to scale).</figcaption>
</figure>

All three methods converge to the same effectiveness, **0.575**: the exchanger transfers 57.5% of the maximum possible heat. They differ in the details. On the coarsest grid, finite elements were the most accurate, but they need stabilisation when the flow dominates. Finite volumes conserve energy by construction. Finite differences are the quickest to write, but need care at the boundaries: simply fixing the inlet temperature quietly loses about 0.5% of the heat.

<figure>
  <img src="/assets/figures/fig05_field.png" alt="Temperature field in the full exchanger and a zoom on the first 4 mm">
  <figcaption>Temperature in the exchanger. The cold stream warms from right to left while the hot streams cool from left to right. The copper walls are almost uniform in temperature across their thickness.</figcaption>
</figure>

The standard hand calculation (the ε–NTU method) gives 0.544, about 6% lower, because it ignores the extra heat transfer near the channel inlets. It also misses a more surprising effect: **a better conductor can make the exchanger worse**. A very conductive wall carries heat along its length, from the hot end to the cold end, which weakens the temperature difference that drives the exchange. Here the effectiveness peaks at a wall conductivity of about 60–200 W/(m K), below that of copper (400 W/(m K)), although the loss with copper is small.

<figure>
  <img src="/assets/figures/fig10_parametric.png" alt="Effectiveness against wall conductivity and against number of transfer units">
  <figcaption>Left: effectiveness against wall conductivity, which peaks and then falls in the 2D model but not in the ε–NTU estimate. Right: effectiveness against the number of transfer units (NTU), varied through the flow speed.</figcaption>
</figure>

## Read the full report

The report derives the equations, builds each method step by step, covers the grid-convergence checks, and includes the full Python code.

📄 **Report:** [One Heat Exchanger, Three Methods (PDF)](/assets/heat_transfer_proj.pdf)
