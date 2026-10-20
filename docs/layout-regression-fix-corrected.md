# TripWise — Layout Regression Fix (Corrected)

**Root cause:** Removing `container-page` from AppLayout's main wrapper affected all pages. The correct fix is to keep the global centered container in AppLayout, but make ONLY the Home hero full-bleed (not the whole page). 
**Fix:** Restored AppLayout to `container-page flex-1 py-8 sm:py-10`. Wrapped Home hero in a `w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] overflow-x-hidden` breakout (true full-bleed). Hero internal text stays in `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`. Added `container-page py-8 sm:py-10` wrappers to Explore, DestinationDetail, Plan, Budget, Itinerary, My Trips, NotFound (ensuring they remain centered). Home sections below hero remain centered via their own max-w-7xl containers. 
**Result:** Home hero full-width; all other pages centered (1280–1360 range) with balanced responsive padding. No horizontal overflow. 

FE: typecheck/lint/build OK. No commits/pushes/deploys.
