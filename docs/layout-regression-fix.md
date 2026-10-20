# TripWise — Layout Regression Fix

**Root cause:** AppLayout's main wrapper had `container-page flex-1 py-8 sm:py-10` removed globally to try to make Home hero full-bleed; that removed centered max-width/padding for ALL pages. 
**Fix:** Restored global `container-page flex-1 py-8 sm:py-10` in AppLayout. Made Home hero full-bleed by wrapping ONLY the hero section in `w-screen relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] overflow-x-hidden` and keeping its internal text in `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`. Sections below hero remain inside their original centered containers. 
**Result:** Home hero full-bleed; all other pages (Explore/Destination/Plan/Budget/Itinerary/My Trips/Not Found) back to Phase 2 centered layout with original spacing/grids. No functional changes. 

FE: typecheck/lint/build OK. No commits/pushes/deploys.
