---
title: 'Finding particles in hopper-flow movies with a neural network'
date: 2026-12-17
permalink: /posts/2026/12/hopper-particle-tracking-cnn/
excerpt: 'A U-Net trained only on synthetic images finds every hydrogel particle in laser-sheet movies of a draining hopper: 99% precision, 96% recall, 164× faster than template matching, and a 3D reconstruction that recovers the true particle size and avalanche-like trajectories.'
tags:
  - Granular flow
  - Hopper flow
  - Machine learning
  - Image processing
---

*By Rahul Pandare. A short summary of a new analysis for my hopper-flow project. The full report is linked at the end. A companion post covers [measuring particle velocities without machine learning](/posts/2026/12/hopper-velocity-measurement/).*

## The problem

Grains draining from a hopper can stop suddenly when a few of them form an arch over the orifice: the hopper **clogs**. To see when and why arches form, we need the position of every particle over time, inside the packing and not just at the walls.

In our experiment, soft hydrogel spheres (about 15 mm across) sit in water that matches their refractive index, so they are transparent. A fluorescent dye makes them glow where a thin laser sheet cuts them, so the camera sees bright discs only in one slice of the packing. These frames are messy: particles are dim or bright depending on depth, and there are wall reflections, scratches, bubbles and a laser shadow. Classical particle finders need retuning for every movie, so I trained a convolutional neural network instead.

## A U-Net that outputs a heatmap

The network is a **U-Net**. It takes a frame and returns two maps: a *centre heatmap* that peaks at every particle centre, and a *diameter map* that gives each particle's size. Particle positions are the peaks of the heatmap, so any number of particles per frame is handled naturally. Before a frame goes in, it is rescaled so that particles are always 40 px across, which lets one network work for every movie.

<figure>
  <img src="/assets/particle_tracking_CNN/figures/fig_unet_io.png" alt="Input frame, centre heatmap, diameter map and detected particles">
  <figcaption>What the network does with one real frame: (a) input, (b) centre heatmap, (c) diameter map, (d) the detected particles.</figcaption>
</figure>

## Training with no hand labels

Hand-labelling thousands of real frames is slow and uncertain. Instead, I wrote a generator that draws an unlimited stream of images that look like the experiment: several depth layers of particles, uneven brightness, the laser shadow, wall strips, scratches, bubbles, blur, noise and compression. The true answer is known for every image. Making the training images *more* varied than the real ones (**domain randomisation**) means the real frames look like just one more variation. Training took 49 minutes on a modest GPU.

<figure>
  <img src="/assets/particle_tracking_CNN/figures/fig_synthetic.png" alt="Synthetic training images and their target heatmaps">
  <figcaption>Synthetic training images (top) with their true particles, and the heatmaps the network learns to produce (bottom). Dashed circles are ambiguous particles, ignored by the loss.</figcaption>
</figure>

## Accurate and fast

On real frames checked by eye (142 particles), the CNN reaches **99% precision and 96% recall**. A tuned template-matching (χ² convolution) method reaches 93% and 60%, and a Hough circle transform 99% and 82%.

The CNN takes **33 ms per frame**. Template matching by direct convolution takes 5.4 s at the same resolution, which is 164× slower. For all 18,580 frames, that is about 10 minutes against 28 hours (or 50 days at full camera resolution). Fast classical options do exist (FFT convolution on a GPU, Hough circles), but they are far less accurate. The CNN is the only method that is both fast and accurate.

<figure>
  <img src="/assets/particle_tracking_CNN/figures/fig_speed.png" alt="Time per frame and accuracy versus speed for each method">
  <figcaption>(a) Time per frame for each method, log scale. (b) Accuracy against speed: top-left is best.</figcaption>
</figure>

## The movies were 3D scans

The detector found only 12–17 particles per frame, far fewer than the ~100 in the hopper, and the count oscillated with a fixed period. Rather than "fixing" the model, I looked at the data: the box was being scanned back and forth through the laser sheet, so consecutive frames are consecutive depth slices, like a CT scan.

Stacking the slices of each sweep rebuilds the packing in 3D. The reconstructed particle diameter is **15.0 mm**, inside the calliper range of 14.7–15.2 mm, and each sweep recovers 80–90% of the known particle number.

<figure>
  <img src="/assets/particle_tracking_CNN/figures/fig_3d_spheres.png" alt="One laser-sheet sweep reconstructed in 3D as spheres">
  <figcaption>One sweep rebuilt in 3D: 94 particles at their measured positions and sizes, coloured by height.</figcaption>
</figure>

Linking spheres from sweep to sweep gives 3D trajectories. They show that the flow is intermittent: particles sit still for tens of seconds and then drop 10–20 mm together, the signature of arches forming and breaking above the orifice.

<figure>
  <img src="/assets/particle_tracking_CNN/figures/fig_3d_trajectories.png" alt="3D trajectories and height versus time of 23 particles">
  <figcaption>Left: 23 particles followed in 3D, coloured by time. Right: their height against time. Descent happens in sudden collective drops.</figcaption>
</figure>

## Read the full report

The report explains each idea from scratch (convolution, U-Nets, focal loss, evaluation metrics, laser-sheet scanning), diagnoses why the first model failed, and gives the full benchmarks and limitations.

📄 **Report:** [Finding particles in hopper-flow movies with a convolutional neural network (PDF)](/assets/particle_tracking_CNN/report.pdf)
