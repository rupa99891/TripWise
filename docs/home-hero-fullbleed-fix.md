# TripWise — Home Hero Full-Bleed Fix

**Change:** Home hero only; AppLayout main wrapper no longer constrains with `container-page` (so hero can break out). Other pages remain in normal centered flow by using their own containers. 
**Status:** Complete, uncommitted (no commits/pushes/deploys)

## Fix details
- AppLayout: removed `container-page py-8 sm:py-10` from `<main>`, kept flex column structure. Footer/header unchanged.
- Home hero: true full-bleed using `w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw]` spanning viewport width. No max-width, no rounded corners/border/shadow. Background `bg-cover bg-center bg-no-repeat`. 
- Heights: 85–90vh responsive (min-h-[85vh]/sm:88vh/lg:90vh). Text in inner centered container `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`. 
- Health pill remains below hero (outside hero). Sections below use max-w-7xl centered containers (unchanged structure). No horizontal scroll.

## Verification
- FE: typecheck OK, lint 0/0 OK, build OK.

## Notes
- Other routes still render inside their existing centered layouts (they rely on page-level containers; only hero on Home needs breakout). This matches the reference style without affecting Explore/Plan/Budget/Itinerary/My Trips.
