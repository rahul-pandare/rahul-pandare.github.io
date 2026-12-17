---
title: 'Measuring particle velocities in a hopper from laser-sheet scans'
date: 2026-12-17
permalink: /posts/2026/12/hopper-velocity-measurement/
excerpt: 'A sphere that moves while a laser sheet scans through it is rebuilt as a tilted ellipse, and the tilt gives its velocity. Using only classical image processing, I map the flow above a hopper orifice, find that the hydrogel is just 0.2% denser than water, and check the discharge rate against the Beverloo law.'
tags:
  - Granular flow
  - Hopper flow
  - Image processing
  - Experiments
---

*By Rahul Pandare. Part of my PhD thesis work at the City College of New York. The full report is linked at the end. A companion post covers [finding particles with a neural network](/posts/2026/12/hopper-particle-tracking-cnn/); this analysis deliberately uses none.*

## The setup

A box about five particles wide is filled with soft hydrogel spheres (14.9 mm across) in water and split by a plate with a 47.5 mm orifice. When the orifice opens, the spheres drain into the lower chamber. The water matches the refractive index of the hydrogel, so the spheres are transparent, and a dye makes them glow where a thin laser sheet cuts them. The box moves back and forth through the sheet, scanning the whole depth about every half second, while a phone camera films.

The goal is to measure how fast each particle moves, in 3D, with classical image processing and simple maths. Each frame is cleaned by subtracting a background (the per-pixel minimum over one scan period), and the discs are found with a Hough transform and a sub-pixel circle fit.

<figure>
  <img src="/assets/velocity_measurement/figures/vel_fig1_processing.png" alt="Raw frame, background, background-subtracted frame and detected discs">
  <figcaption>(a) A raw frame. (b) The background. (c) Frame minus background: walls and shadows are gone. (d) Discs found by a Hough transform and an edge fit.</figcaption>
</figure>

## A moving sphere looks like an ellipse

In a scan, time is depth: the frame number tells you where the sheet is. A sphere at rest, sliced 3–4 times as the sheet passes, rebuilds as a circle. A sphere that **moves** during the pass rebuilds as a **tilted, stretched ellipse**. Its disc centres drift along a straight line, which gives the in-plane velocity, and the squared disc radius follows a parabola in time, which gives the depth and the sweep speed relative to the particle. So a single pass of the sheet, about 0.1 s of data, is enough to measure a velocity, with no particle linking.

<figure>
  <img src="/assets/velocity_measurement/figures/vel_fig9_ellipse.png" alt="Two crossings from the movie: a particle at rest and a falling particle">
  <figcaption>A particle at rest (blue) and a falling one (orange), each cut by four slices. The squared radius follows a parabola, the centres a straight line, and the falling particle rebuilds as a tilted ellipse.</figcaption>
</figure>

Linking the same particle from one sweep to the next (every ~0.55 s) gives a second, independent velocity. Its longer time baseline makes it **40 times more precise** for slow particles. All calibrations (the scan turnarounds, the camera's perspective, the change of magnification with depth, the sheet speed) come from the particles themselves, using particles at rest after the flow stops as references.

One honest caveat: speeds measured within one pass come out 26 ± 3% lower than speeds measured between sweeps. About half of this is explained by the camera exposure and sheet thickness; the rest is not. The between-sweep values are the primary result.

## What the flow looks like

**Above the orifice**, particles converge into a central channel that moves down at about **3 mm/s**, four times faster than near the walls. The channel widens with height, as the classic kinematic model of hopper flow predicts.

<figure>
  <img src="/assets/velocity_measurement/figures/vel_fig11_flow_field.png" alt="Mean velocity field above the orifice and velocity profiles across the hopper">
  <figcaption>(a) Mean downward speed (mm/s) and direction above the orifice. (b) Velocity profiles across the hopper at two heights, with Gaussian fits.</figcaption>
</figure>

**Below the orifice**, particles fall at a steady **26 ± 1 mm/s**. Balancing their weight against water drag (at a Reynolds number of about 390, far from the Stokes limit) shows that the hydrogel is only **0.2–0.3% denser than water**. That near-neutral buoyancy is why the whole flow is so slow.

**The discharge rate** comes out at 2.4–3.5 particles/s from counting and from the flux above the plate. The Beverloo law for hoppers, with gravity reduced by buoyancy, predicts 2.9–3.7 particles/s. The three agree, which links the density measured below the orifice to the flow above it.

<figure>
  <img src="/assets/velocity_measurement/figures/vel_fig13_trajectories.png" alt="3D trajectories in the upper and lower chambers">
  <figcaption>3D trajectories from the scans: slow, wandering paths in the upper chamber (blue) and near-vertical falls below the orifice (orange).</figcaption>
</figure>

## Read the full report

The report derives the ellipse idea, walks through each calibration step, tests the method on a synthetic scan with known answers, and lists what was ruled out as the cause of the 26% shortfall.

📄 **Report:** [Mapping particle trajectories in hopper flows (PDF)](/assets/velocity_measurement/velocity_web.pdf)
